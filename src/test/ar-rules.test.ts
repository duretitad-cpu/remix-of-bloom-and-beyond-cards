import { describe, expect, it } from 'vitest';
import { BLOOM_FOOTPRINT, coverRect, MAX_RECORDING_MS, recordingMime, trackingOpacity } from '@/lib/ar-rules';
describe('Square card AR', () => {
  it('records a centered square without stretching camera footage', () => {
    expect(coverRect(720, 1280, 1080)).toEqual({ x: 0, y: -420, width: 1080, height: 1920 });
    expect(coverRect(1280, 720, 1080)).toEqual({ x: -420, y: 0, width: 1920, height: 1080 });
  });
  it('briefly holds then fades a lost pose', () => {
    expect(trackingOpacity(null, 10)).toBe(1);
    expect(trackingOpacity(10, 10.1)).toBe(1);
    expect(trackingOpacity(10, 10.26)).toBeCloseTo(0.5);
    expect(trackingOpacity(10, 10.5)).toBe(0);
  });
  it('prefers MP4 and falls back to supported WebM', () => {
    expect(recordingMime(m => m === 'video/mp4')).toBe('video/mp4');
    expect(recordingMime(m => m === 'video/webm')).toBe('video/webm');
    expect(recordingMime(() => false)).toBeUndefined();
  });
  it('fits inside the card and caps clips at one minute', () => {
    expect(BLOOM_FOOTPRINT).toBeLessThan(1);
    expect(MAX_RECORDING_MS).toBe(60_000);
  });
});
import { bloomProgress, spinFromDrag } from '@/lib/ar-rules';
describe('Adey Abeba bloom', () => {
  it('unfolds from bud to full bloom over about 3.5 seconds', () => {
    expect(bloomProgress(0)).toBe(0);
    expect(bloomProgress(1.75)).toBeCloseTo(0.5);
    expect(bloomProgress(3.5)).toBe(1);
    expect(bloomProgress(10)).toBe(1);
  });
  it('a full-width swipe spins the bouquet one full turn', () => {
    expect(spinFromDrag(0, 400, 400)).toBeCloseTo(Math.PI * 2);
    expect(spinFromDrag(1, -200, 400)).toBeCloseTo(1 - Math.PI);
  });
});
