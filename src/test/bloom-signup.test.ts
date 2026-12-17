import { afterEach, describe, expect, it, vi } from 'vitest';
import { bloomSignupPayload } from '@/lib/bloom-signup';
import { saveRewardsBloomSignup } from '@/lib/bloom-signup.server';

const input = { name: '  Bloom Test  ', phone: '+251 911 000 014', answers: [0, 1, 2, 0] };
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('Rewards Bloom signup', () => {
  it('sends the contact, selected flower and readable quiz answers to the Rewards RPC', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('true', { status: 200 }));
    vi.stubGlobal('fetch', fetcher);
    await expect(saveRewardsBloomSignup(input)).resolves.toEqual({ saved: true });
    const [url, options] = fetcher.mock.calls[0]!;
    expect(url).toMatch(/\/rest\/v1\/rpc\/submit_bloom_signup$/);
    expect(JSON.parse(options.body)).toEqual({
      _name: 'Bloom Test', _phone: '+251911000014', _flower: 'Abyssinian Lily',
      _answers: {
        'Where do you spend the most?': 'Dine',
        'How much do you spend on that monthly?': '10,000 ETB',
        'If you could earn on your spending, where would you like to?': 'Dining out',
        'Where would you like to redeem?': 'Fuel',
      },
    });
    expect(options.headers).not.toHaveProperty('Authorization');
  });
  it('does not report an unsaved contact as saved', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('false', { status: 200 })));
    await expect(saveRewardsBloomSignup(input)).rejects.toThrow('could not be saved');
  });
  it('handles a failed Rewards request without claiming success', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 500 })));
    await expect(saveRewardsBloomSignup(input)).rejects.toThrow('could not be saved');
  });
  it('rejects invalid quiz answers before sending contact data', () => {
    expect(() => bloomSignupPayload({ ...input, answers: [0] })).toThrow();
  });
});