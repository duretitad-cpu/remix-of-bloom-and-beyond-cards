import { describe, expect, it } from 'vitest';
import { BLOOM_FOOTPRINT, dampingAlpha, TRACKING_OPTIONS, trackingOpacity } from '@/lib/ar-rules';
describe('Card AR tracking', () => {
  it('keeps pose damping consistent across frame rates', () => {
    const oneThirtyFrame = dampingAlpha(1 / 30, 8);
    const twoSixtyFrames = 1 - (1 - dampingAlpha(1 / 60, 8)) ** 2;
    expect(oneThirtyFrame).toBeCloseTo(twoSixtyFrames);
    expect(dampingAlpha(0, 8)).toBe(0);
  });
  it('holds a bloom through brief interruptions before fading a sustained loss', () => {
    expect(trackingOpacity(null, 10)).toBe(1);
    expect(trackingOpacity(10, 10.8)).toBe(1);
    expect(trackingOpacity(10, 11.1)).toBeCloseTo(0.5);
    expect(trackingOpacity(10, 11.4)).toBe(0);
  });
  it('acquires promptly and tolerates more detector misses for both printed targets', () => {
    expect(TRACKING_OPTIONS.maxTrack).toBe(2);
    expect(TRACKING_OPTIONS.warmupTolerance).toBeLessThanOrEqual(2);
    expect(TRACKING_OPTIONS.missTolerance).toBeGreaterThanOrEqual(45);
  });
  it('keeps the bloom footprint inside the card', () => {
    expect(BLOOM_FOOTPRINT).toBeLessThan(1);
  });
});
import { bloomProgress, spinFromDrag } from '@/lib/ar-rules';
describe('Adey Abeba bloom', () => {
  it('unfolds from bud to full bloom over about 8 seconds', () => {
    expect(bloomProgress(0)).toBe(0);
    expect(bloomProgress(4)).toBeCloseTo(0.5);
    expect(bloomProgress(8)).toBe(1);
    expect(bloomProgress(10)).toBe(1);
  });
  it('a full-width swipe spins the bouquet one full turn', () => {
    expect(spinFromDrag(0, 400, 400)).toBeCloseTo(Math.PI * 2);
    expect(spinFromDrag(1, -200, 400)).toBeCloseTo(1 - Math.PI);
  });
});
