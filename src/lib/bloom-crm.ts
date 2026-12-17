import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

export type BloomContact = Database['public']['Tables']['bloom_signups']['Row'];
export async function fetchCrmPage(search: string, page: number) {
  const rows: BloomContact[] = []; let total = 0;
  while (rows.length < 25) {
    let query = supabase.from('bloom_signups').select('*', { count: 'exact' }).order('created_at', { ascending: false }).order('id', { ascending: false });
    const safe = search.replace(/[^\p{L}\p{N}@+ .-]/gu, '').trim();
    if (safe) query = query.or(`name.ilike.%${safe}%,phone.ilike.%${safe}%,flower.ilike.%${safe}%`);
    const offset = (page - 1) * 25 + rows.length;
    const { data, error, count } = await query.range(offset, page * 25 - 1);
    if (error) throw new Error('Contacts could not be loaded. Please try again.');
    total = count ?? 0; rows.push(...(data ?? []));
    if (!data?.length || offset + data.length >= total) break;
  }
  return { rows, total };
}
export function crmQuery(search: string, page: number) {
  return queryOptions({ queryKey: ['bloom-crm', search, page], queryFn: () => fetchCrmPage(search, page) });
}
export function crmCsv(rows: BloomContact[]) {
  const escape = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? "'" + value : value).replace(/"/g, '""')}"`;
  const header = ['Date', 'Name', 'Phone', 'Email', 'Type', 'Signed up from', 'Flower', 'Quiz Answers', 'Notes'];
  return [header.join(','), ...rows.map(row => [row.created_at, row.name, row.phone, row.email, row.contact_type, 'Bloom', row.flower, JSON.stringify(row.answer_details), row.notes].map(escape).join(','))].join('\r\n');
}
