import { afterEach, describe, expect, it, vi } from 'vitest';
import { decode, encode } from '@msgpack/msgpack';
import { combineARTargets, loadCombinedARTargets } from '@/lib/ar-targets';

afterEach(() => vi.unstubAllGlobals());

describe('One unlocked camera for every INGIDA card and the poster', () => {
  it('preserves stable anchor indices and every supplied descriptor', () => {
    const card = { targetImage: { width: 1708, height: 1076 }, matchingData: [1, 2], trackingData: [3] };
    const poster = { targetImage: { width: 800, height: 1200 }, matchingData: [4, 5], trackingData: [6] };
    const loyalty = { targetImage: { width: 700, height: 400 }, matchingData: [7], trackingData: [8] };
    const redeem = { targetImage: { width: 700, height: 400 }, matchingData: [9], trackingData: [10] };
    const combined = combineARTargets(
      encode({ v: 2, dataList: [card] }),
      encode({ v: 2, dataList: [poster] }),
      encode({ v: 2, dataList: [loyalty] }),
      encode({ v: 2, dataList: [redeem] }),
    );
    expect(decode(combined)).toEqual({ v: 2, dataList: [card, poster, loyalty, redeem] });
  });
  it('keeps the original card and poster indices when no additional cards are supplied', () => {
    const card = { matchingData: [1] };
    const poster = { matchingData: [2] };
    expect(decode(combineARTargets(encode({ v: 2, dataList: [card] }), encode({ v: 2, dataList: [poster] })))).toEqual({ v: 2, dataList: [card, poster] });
  });
  it('rejects invalid targets rather than starting a camera with mismatched indices', () => {
    const good = encode({ v: 2, dataList: [{}] });
    expect(() => combineARTargets(good, encode({ v: 1, dataList: [{}] }))).toThrow();
    expect(() => combineARTargets(encode({ v: 2, dataList: [] }), good)).toThrow();
    expect(() => combineARTargets(good, good, encode({ v: 2, dataList: [] }))).toThrow();
  });
  it('keeps the established card and poster when an additional design is unavailable', async () => {
    const target = encode({ v: 2, dataList: [{ matchingData: [1] }] });
    const fetchMock = vi.fn((url: RequestInfo | URL) => Promise.resolve(String(url).includes('extra')
      ? new Response(null, { status: 404 })
      : new Response(target.slice().buffer as ArrayBuffer)));
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('URL', { createObjectURL: vi.fn().mockReturnValue('blob:targets') });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const result = await loadCombinedARTargets('card', 'poster', new AbortController().signal, ['extra-1', 'extra-2']);
    expect(result).toEqual({ url: 'blob:targets', targetCount: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});
