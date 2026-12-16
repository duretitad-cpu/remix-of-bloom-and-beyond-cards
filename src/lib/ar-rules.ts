export const TRACKING_OPTIONS = {
  maxTrack: 1, warmupTolerance: 5, missTolerance: 20,
  filterMinCF: 0.0001, filterBeta: 0.001,
  uiLoading: 'no', uiScanning: 'no', uiError: 'no',
};
export const MAX_RECORDING_MS = 60_000;
export const BLOOM_FOOTPRINT = 0.88;
export function coverRect(width: number, height: number, size: number) {
  const scale = size / Math.min(width, height);
  return { x: (size - width * scale) / 2, y: (size - height * scale) / 2, width: width * scale, height: height * scale };
}
export function trackingOpacity(lostAt: number | null, now: number) {
  if (lostAt === null) return 1;
  return Math.max(0, 1 - Math.max(0, now - lostAt - 0.12) / 0.28);
}
export function recordingMime(supported: (mime: string) => boolean) {
  return ['video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(supported);
}
export const BLOOM_SECONDS = 3.5;
/** Bud (0) to open bloom (1) over BLOOM_SECONDS after the card locks. */
export function bloomProgress(elapsed: number) { return Math.max(0, Math.min(1, elapsed / BLOOM_SECONDS)); }
/** A horizontal drag of `dx` pixels spins the bouquet one full turn across the viewport width. */
export function spinFromDrag(spin: number, dx: number, width: number) { return spin + (dx / Math.max(1, width)) * Math.PI * 2; }
