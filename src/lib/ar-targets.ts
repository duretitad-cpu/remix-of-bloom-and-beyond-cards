import { decode, encode } from '@msgpack/msgpack';

type TargetFile = { v: number; dataList: unknown[] };
function readTargets(buffer: Uint8Array): TargetFile {
  const value = decode(buffer) as Partial<TargetFile> | null;
  if (!value || value.v !== 2 || !Array.isArray(value.dataList) || !value.dataList.length) {
    throw new Error('Unsupported or empty image tracking file');
  }
  return value as TargetFile;
}

/** Stable indices: card = 0, welcome poster = 1. Preserve compiled descriptors. */
export function combineARTargets(card: Uint8Array, poster: Uint8Array): Uint8Array {
  const a = readTargets(card), b = readTargets(poster);
  return encode({ v: a.v, dataList: [a.dataList[0], b.dataList[0]] });
}

export async function loadCombinedARTargets(cardUrl: string, posterUrl: string, signal: AbortSignal) {
  const buffers = await Promise.all([cardUrl, posterUrl].map(async url => {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error('Image tracking file could not load');
    return new Uint8Array(await response.arrayBuffer());
  }));
  return URL.createObjectURL(new Blob([combineARTargets(buffers[0]!, buffers[1]!).slice().buffer], { type: 'application/octet-stream' }));
}