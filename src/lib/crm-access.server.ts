import { useSession, setResponseHeader } from '@tanstack/react-start/server';
import { createHash, timingSafeEqual } from 'node:crypto';

export function pinMatches(input: string, expected: string) {
  return /^\d{4}$/.test(input) && timingSafeEqual(createHash('sha256').update(input).digest(), createHash('sha256').update(expected).digest());
}

export async function crmSession() {
  setResponseHeader('Cache-Control', 'no-store');
  const password = process.env['CRM_SESSION_SECRET'];
  if (!password) throw new Error('CRM login is not configured.');
  return useSession<{ owner?: boolean }>({ password, name: 'ingida-crm', maxAge: 60 * 60 * 8, cookie: { httpOnly: true, secure: true, sameSite: 'none', path: '/' } });
}

export async function requireCrmOwner() {
  const session = await crmSession();
  if (session.data.owner !== true) throw new Error('Sign in to access the CRM.');
}