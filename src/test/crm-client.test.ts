import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteCrmContact, hasCrmAccess, loadCrmContacts, signInCrm, signOutCrm } from '@/lib/crm-client';

const pass = '7b0e3f0e-6f43-4d6a-9d5e-2f5b8d7c1a11';
const fetchMock = vi.fn();
const reply = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
beforeEach(() => { vi.stubGlobal('fetch', fetchMock); });
afterEach(async () => { fetchMock.mockResolvedValue(reply(true)); await signOutCrm(); fetchMock.mockReset(); window.sessionStorage.clear(); vi.unstubAllGlobals(); });

describe('Private PIN CRM access', () => {
  it('never asks the database about a PIN that is not four digits', async () => {
    await expect(signInCrm('123')).resolves.toBe('incorrect');
    await expect(signInCrm('abcd')).resolves.toBe('incorrect');
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('opens the CRM only when the database accepts the PIN', async () => {
    fetchMock.mockResolvedValueOnce(reply({ ok: true, token: pass }));
    await expect(signInCrm('1234')).resolves.toBe('ok');
    fetchMock.mockResolvedValueOnce(reply(true));
    await expect(hasCrmAccess()).resolves.toBe(true);
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({ p_token: pass });
  });
  it('keeps the CRM closed after a wrong PIN or a paused sign-in', async () => {
    fetchMock.mockResolvedValueOnce(reply({ ok: false, locked: false }));
    await expect(signInCrm('1234')).resolves.toBe('incorrect');
    fetchMock.mockResolvedValueOnce(reply({ ok: false, locked: true }));
    await expect(signInCrm('1234')).resolves.toBe('locked');
    await expect(hasCrmAccess()).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it('refuses to load contacts without a sign-in', async () => {
    await expect(loadCrmContacts('', 1)).rejects.toThrow('Sign in');
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('signs the owner out when the database no longer accepts the pass', async () => {
    fetchMock.mockResolvedValueOnce(reply({ ok: true, token: pass }));
    await signInCrm('1234');
    fetchMock.mockResolvedValueOnce(reply(null));
    await expect(loadCrmContacts('', 1)).rejects.toThrow('Sign in');
    await expect(hasCrmAccess()).resolves.toBe(false);
  });
  it('deletes only the selected contact with the database-issued pass', async () => {
    fetchMock.mockResolvedValueOnce(reply({ ok: true, token: pass }));
    await signInCrm('1234');
    fetchMock.mockResolvedValueOnce(reply(true));
    await deleteCrmContact('f3c36c5e-63dd-4f1f-b2aa-fa25f12858e4');
    expect(fetchMock.mock.calls[1]?.[0]).toMatch(/\/crm_delete_contact$/);
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({ p_token: pass, p_id: 'f3c36c5e-63dd-4f1f-b2aa-fa25f12858e4' });
  });
  it('never deletes a contact without a valid sign-in', async () => {
    await expect(deleteCrmContact('f3c36c5e-63dd-4f1f-b2aa-fa25f12858e4')).rejects.toThrow('Sign in');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
