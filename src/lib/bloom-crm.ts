import { queryOptions } from '@tanstack/react-query';
import { loadCrmPage } from '@/lib/crm-access.functions';
import type { Database } from '@/integrations/supabase/types';

export type BloomContact = Database['public']['Tables']['bloom_signups']['Row'];
export async function fetchCrmPage(search: string, page: number) {
  return loadCrmPage({ data: { search, page } });
}
export function crmQuery(search: string, page: number) {
  return queryOptions({ queryKey: ['bloom-crm', search, page], queryFn: () => fetchCrmPage(search, page) });
}
export function crmCsv(rows: BloomContact[]) {
  const escape = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? "'" + value : value).replace(/"/g, '""')}"`;
  const header = ['Date', 'Name', 'Phone', 'Email', 'Type', 'Signed up from', 'Flower', 'Quiz Answers', 'Notes'];
  return [header.join(','), ...rows.map(row => [row.created_at, row.name, row.phone, row.email, row.contact_type, 'Bloom', row.flower, JSON.stringify(row.answer_details), row.notes].map(escape).join(','))].join('\r\n');
}
