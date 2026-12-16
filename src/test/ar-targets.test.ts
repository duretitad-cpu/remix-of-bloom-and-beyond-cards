import { describe, expect, it } from 'vitest';
import { decode, encode } from '@msgpack/msgpack';
import { combineARTargets } from '@/lib/ar-targets';

describe('One unlocked camera for card and poster', () => {
  it('keeps the card at anchor 0 and supplied poster at anchor 1 without altering descriptors', () => {
    const card = { targetImage: { width: 1708, height: 1076 }, matchingData: [1, 2], trackingData: [3] };
    const poster = { targetImage: { width: 800, height: 1200 }, matchingData: [4, 5], trackingData: [6] };
    expect(decode(combineARTargets(encode({ v: 2, dataList: [card] }), encode({ v: 2, dataList: [poster] })))).toEqual({ v: 2, dataList: [card, poster] });
  });
  it('rejects invalid targets rather than starting a camera with mismatched indices', () => {
    const good = encode({ v: 2, dataList: [{}] });
    expect(() => combineARTargets(good, encode({ v: 1, dataList: [{}] }))).toThrow();
    expect(() => combineARTargets(encode({ v: 2, dataList: [] }), good)).toThrow();
  });
});