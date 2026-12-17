import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

export const loginCrm = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => z.object({ pin: z.string().regex(/^\d{4}$/) }).parse(input))
  .handler(async ({ data }) => {
    const { crmSession, pinMatches } = await import('./crm-access.server');
    const session = await crmSession();
    const expected = process.env['CRM_PIN'];
    if (!expected) throw new Error('CRM login is not configured.');
    if (!pinMatches(data.pin, expected)) return { ok: false };
    await session.update({ owner: true });
    return { ok: true };
  });

export const checkCrmAccess = createServerFn({ method: 'GET' }).handler(async () => {
  const { crmSession } = await import('./crm-access.server');
  return { ok: (await crmSession()).data.owner === true };
});

export const logoutCrm = createServerFn({ method: 'POST' }).handler(async () => {
  const { crmSession } = await import('./crm-access.server');
  await (await crmSession()).clear();
  return { ok: true };
});

export const loadCrmPage = createServerFn({ method: 'GET' })
  .inputValidator((input: unknown) => z.object({ search: z.string().max(200), page: z.number().int().min(1).max(100000) }).parse(input))
  .handler(async ({ data }) => {
    const { requireCrmOwner } = await import('./crm-access.server');
    await requireCrmOwner();
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const rows = []; let total = 0;
    while (rows.length < 25) {
      let query = supabaseAdmin.from('bloom_signups').select('*', { count: 'exact' }).order('created_at', { ascending: false }).order('id', { ascending: false });
      const safe = data.search.replace(/[^\p{L}\p{N}@+ .-]/gu, '').trim();
      if (safe) query = query.or(`name.ilike.%${safe}%,phone.ilike.%${safe}%,flower.ilike.%${safe}%`);
      const offset = (data.page - 1) * 25 + rows.length;
      const result = await query.range(offset, data.page * 25 - 1);
      if (result.error) throw new Error('Contacts could not be loaded. Please try again.');
      total = result.count ?? 0; rows.push(...(result.data ?? []));
      if (!result.data?.length || offset + result.data.length >= total) break;
    }
    return { rows, total };
  });

export const saveCrmNotes = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => z.object({ id: z.uuid(), notes: z.string().max(1000) }).parse(input))
  .handler(async ({ data }) => {
    const { requireCrmOwner } = await import('./crm-access.server');
    await requireCrmOwner();
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.from('bloom_signups').update({ notes: data.notes }).eq('id', data.id);
    if (error) throw new Error('Notes could not be saved.');
    return { ok: true };
  });