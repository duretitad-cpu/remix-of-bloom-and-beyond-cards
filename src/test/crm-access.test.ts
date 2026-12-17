import { describe, expect, it, vi, beforeEach } from 'vitest';
const { session } = vi.hoisted(() => ({ session: { data: {} as { owner?: boolean }, update: vi.fn(), clear: vi.fn() } }));
vi.mock('@tanstack/react-start/server', () => ({ useSession: vi.fn(async () => session), setResponseHeader: vi.fn() }));
import { pinMatches, requireCrmOwner } from '@/lib/crm-access.server';
beforeEach(() => { session.data = {}; vi.stubEnv('CRM_SESSION_SECRET', 'test-only-session-key-not-a-real-secret'); });
describe('Private PIN CRM access', () => {
  it('requires exactly four digits and the matching secret', () => {
    expect(pinMatches('1234', '1234')).toBe(true);
    expect(pinMatches('1235', '1234')).toBe(false);
    expect(pinMatches('123', '123')).toBe(false);
    expect(pinMatches('abcd', 'abcd')).toBe(false);
  });
  it('denies data access without a verified owner session', async () => {
    await expect(requireCrmOwner()).rejects.toThrow('Sign in');
  });
  it('allows data access for a verified owner session', async () => {
    session.data = { owner: true };
    await expect(requireCrmOwner()).resolves.toBeUndefined();
  });
});