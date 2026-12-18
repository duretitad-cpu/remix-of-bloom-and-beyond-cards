export const TRACKING_OPTIONS = {
  // Acquire quickly, tolerate brief lighting/angle dropouts, and allow card + poster together.
  maxTrack: 2, warmupTolerance: 2, missTolerance: 45,
  filterMinCF: 0.0005, filterBeta: 0.005,
  uiLoading: 'no', uiScanning: 'no', uiError: 'no',
};
export const BLOOM_FOOTPRINT = 0.88;
export function dampingAlpha(deltaSeconds: number, responsiveness: number) {
  return 1 - Math.exp(-responsiveness * Math.max(0, deltaSeconds));
}
export function trackingOpacity(lostAt: number | null, now: number) {
  if (lostAt === null) return 1;
  // Hold through short detector gaps; fade only after a sustained target loss.
  const lostFor = now - lostAt;
  const precision = 1e-9;
  if (lostFor <= 0.8 + precision) return 1;
  if (lostFor >= 1.4 - precision) return 0;
  return 1 - (lostFor - 0.8) / 0.6;
}
export const BLOOM_SECONDS = 8;
/** Bud (0) to open bloom (1) over BLOOM_SECONDS after the card locks. */
export function bloomProgress(elapsed: number) { return Math.max(0, Math.min(1, elapsed / BLOOM_SECONDS)); }
/** A drag across one viewport dimension spins the bouquet one full turn. */
export function spinFromDrag(spin: number, dx: number, width: number) { return spin + (dx / Math.max(1, width)) * Math.PI * 2; }
