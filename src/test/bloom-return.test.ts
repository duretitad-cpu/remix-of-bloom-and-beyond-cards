import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createBloomReturnPass, readBloomReturnPass } from '@/lib/bloom-signup.server';

const { from, query } = vi.hoisted(() => {
  const query = { insert: vi.fn(), select: vi.fn(), eq: vi.fn(), single: vi.fn(), maybeSingle: vi.fn() };
  return { from: vi.fn(), query };
});
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: { from } }));
beforeEach(() => {
  vi.resetAllMocks(); from.mockReturnValue(query);
  query.insert.mockReturnValue(query); query.select.mockReturnValue(query); query.eq.mockReturnValue(query);
});
describe('Verified Bloom return passes', () => {
  it('stores only valid quiz answers in a private return pass', async () => {
    query.single.mockResolvedValue({ data: { id: 'receipt' }, error: null });
    expect(await createBloomReturnPass([0, 1, 2, 0])).toBe('receipt');
    expect(query.insert).toHaveBeenCalledWith({ answers: [0, 1, 2, 0] });
  });
  it('restores home answers only from the matching database receipt', async () => {
    query.maybeSingle.mockResolvedValue({ data: { answers: [0, 1, 2, 0] }, error: null });
    expect(await readBloomReturnPass('receipt', 'home')).toEqual({ answers: [0, 1, 2, 0] });
    expect(from).toHaveBeenCalledWith('bloom_return_passes');
    expect(query.eq).toHaveBeenCalledWith('id', 'receipt');
  });
  it('verifies both the saved unlock and printed-card batch for card returns', async () => {
    query.maybeSingle.mockResolvedValue({ data: { answers: [0, 1, 2, 0] }, error: null });
    await readBloomReturnPass('unlock', 'batch');
    expect(from).toHaveBeenCalledWith('card_unlocks');
    expect(query.eq.mock.calls).toEqual([['id', 'unlock'], ['batch_id', 'batch']]);
  });
  it('rejects a missing or invalid unlock instead of bypassing signup', async () => {
    query.maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await readBloomReturnPass('missing', 'home')).toBeNull();
    query.maybeSingle.mockResolvedValue({ data: { answers: [0] }, error: null });
    expect(await readBloomReturnPass('invalid', 'home')).toBeNull();
  });
});