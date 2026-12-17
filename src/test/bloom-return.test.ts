import { afterEach, describe, expect, it, vi } from 'vitest';
import { readBloomReturnPass } from '@/lib/bloom-signup.server';
afterEach(() => vi.unstubAllGlobals());
describe('Verified internal return passes', () => {
  it.each(['home', '916b6d32-5d56-48b5-842a-56e4a2aa0195'])('restores only matching answers for %s without privileged server credentials', async journey => {
    const fetcher = vi.fn().mockResolvedValue(new Response('[0,1,2,0]'));
    vi.stubGlobal('fetch', fetcher);
    expect(await readBloomReturnPass('receipt', journey)).toEqual({ answers: [0, 1, 2, 0] });
    const [url, options] = fetcher.mock.calls[0]!;
    expect(url).toContain('/rpc/restore_internal_bloom');
    expect(JSON.parse(options.body)).toEqual({ p_receipt: 'receipt', p_journey: journey });
  });
  it.each(['null', '[0]'])('rejects missing or invalid receipt data %s', async response => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(response)));
    expect(await readBloomReturnPass('missing', 'home')).toBeNull();
  });
});
