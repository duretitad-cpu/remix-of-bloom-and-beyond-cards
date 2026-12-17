import { afterEach, describe, expect, it, vi } from 'vitest';
import { bloomSignupPayload } from '@/lib/bloom-signup';
import { saveInternalBloomSignup } from '@/lib/bloom-signup.server';
const input = { name: '  Bloom Test  ', phone: '+251 911 000 014', answers: [0, 1, 2, 0] };
const receipt = '31797ba6-7e6a-4a33-a732-0f158a9b010b';
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
describe('Internal Bloom signup', () => {
  it('stores contacts, flower, answers and return access together internally, without Rewards', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(receipt)));
    vi.stubGlobal('fetch', fetcher);
    await expect(saveInternalBloomSignup(input, 'home')).resolves.toEqual({ saved: true, receipt });
    const [url, options] = fetcher.mock.calls[0]!;
    expect(url).toContain('/rpc/submit_internal_bloom');
    expect(JSON.parse(options.body)).toEqual({ p_name: 'Bloom Test', p_phone: '+251911000014', p_flower: 'Abyssinian Lily', p_answers: [0, 1, 2, 0], p_journey: 'home', p_details: bloomSignupPayload(input)._answers });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(options.headers).not.toHaveProperty('Authorization');
  });
  it('never unlocks when internal storage fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 500 })));
    await expect(saveInternalBloomSignup(input, 'home')).rejects.toThrow('could not be saved');
  });
  it('rejects an invalid receipt rather than treating it as saved access', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('true')));
    await expect(saveInternalBloomSignup(input, 'home')).rejects.toThrow();
  });
  it('rejects invalid quiz answers before sending contact data', () => {
    expect(() => bloomSignupPayload({ ...input, answers: [0] })).toThrow();
  });
});
