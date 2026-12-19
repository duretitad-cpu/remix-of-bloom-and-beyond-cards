import { describe, expect, it } from 'vitest';
import { BLOOM_FOOTPRINT, bloomElapsed, bloomProgress, spinFromDrag, TRACKING_OPTIONS, trackingOpacity } from '@/lib/ar-rules';
describe('Card AR tracking', () => {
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
describe('Adey Abeba bloom', () => {
  it('starts every newly selected flower at its bud on first appearance', () => {
    expect(bloomProgress(bloomElapsed(null, 12))).toBe(0);
    expect(bloomProgress(bloomElapsed(12, 12))).toBe(0);
    expect(bloomProgress(bloomElapsed(12, 16))).toBeCloseTo(0.5);
  });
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
