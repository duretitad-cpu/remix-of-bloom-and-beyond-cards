import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export async function isOperator(userId: string) {
  if (!userId) return false;
  const { data, error } = await supabase.rpc('has_role', { _user_id: userId, _role: 'admin' });
  if (error) throw error;
  return data;
}

export const operatorQuery = (userId: string) => queryOptions({
  queryKey: ['operator', userId],
  queryFn: () => isOperator(userId),
  staleTime: 60_000,
});

export const batchesQuery = (userId: string) => queryOptions({
  queryKey: ['batches', userId],
  queryFn: async () => {
    const { data, error } = await supabase.from('card_batches').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const cardQuery = (id: string) => queryOptions({
  queryKey: ['card', id],
  queryFn: async () => {
    const { data, error } = await supabase.from('card_batches').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data;
  },
});
