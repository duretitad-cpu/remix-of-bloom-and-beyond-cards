import { z } from 'zod';
import { cloudUrl, publishableKey } from '@/lib/cloud-public';
import type { Database } from '@/integrations/supabase/types';

export type BloomContact = Database['public']['Tables']['bloom_signups']['Row'];
export type CrmSignIn = 'ok' | 'incorrect' | 'locked';

const STORAGE_KEY = 'ingida-crm-pass';
let memoryPass: string | null = null;

// The pass is an opaque, 8-hour sign-in receipt issued by the database; it is never the PIN.
function readPass() {
  if (memoryPass) return memoryPass;
  try {
    const stored = window.sessionStorage.getItem(STORAGE_KEY);
    return z.uuid().safeParse(stored).success ? stored : null;
  } catch { return null; }
}
function writePass(pass: string | null) {
  memoryPass = pass;
  try {
    if (pass) window.sessionStorage.setItem(STORAGE_KEY, pass);
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch { /* private browsing: the in-memory pass still works until the tab closes */ }
}

async function rpc(name: string, payload: unknown): Promise<unknown> {
  const response = await fetch(`${cloudUrl}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: publishableKey },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('The CRM could not be reached. Please try again.');
  return response.json();
}

const signInResult = z.object({ ok: z.boolean(), locked: z.boolean().optional(), token: z.uuid().optional() });
const contactsResult = z.object({ total: z.number(), rows: z.array(z.custom<BloomContact>(row => typeof row === 'object' && row !== null)) });

export async function signInCrm(pin: string): Promise<CrmSignIn> {
  if (!/^\d{4}$/.test(pin)) return 'incorrect';
  const result = signInResult.parse(await rpc('crm_sign_in', { p_pin: pin }));
  if (result.ok && result.token) { writePass(result.token); return 'ok'; }
  return result.locked ? 'locked' : 'incorrect';
}

export async function hasCrmAccess() {
  const pass = readPass();
  if (!pass) return false;
  const ok = (await rpc('crm_check', { p_token: pass })) === true;
  if (!ok) writePass(null);
  return ok;
}

export async function signOutCrm() {
  const pass = readPass();
  writePass(null);
  if (pass) await rpc('crm_sign_out', { p_token: pass }).catch(() => undefined);
}

export async function loadCrmContacts(search: string, page: number) {
  const pass = readPass();
  if (!pass) throw new Error('Sign in to access the CRM.');
  const result = await rpc('crm_contacts', { p_token: pass, p_search: search, p_page: page });
  if (result === null) { writePass(null); throw new Error('Sign in to access the CRM.'); }
  return contactsResult.parse(result);
}

export async function saveCrmNotes(id: string, notes: string) {
  const pass = readPass();
  if (!pass) throw new Error('Sign in to access the CRM.');
  const saved = await rpc('crm_save_notes', { p_token: pass, p_id: id, p_notes: notes.slice(0, 1000) });
  if (saved === null) { writePass(null); throw new Error('Sign in to access the CRM.'); }
  if (saved !== true) throw new Error('Notes could not be saved.');
}

export async function deleteCrmContact(id: string) {
  const pass = readPass();
  if (!pass) throw new Error('Sign in to access the CRM.');
  const deleted = await rpc('crm_delete_contact', { p_token: pass, p_id: id });
  if (deleted === null) { writePass(null); throw new Error('Sign in to access the CRM.'); }
  if (deleted !== true) throw new Error('Contact could not be deleted.');
}
