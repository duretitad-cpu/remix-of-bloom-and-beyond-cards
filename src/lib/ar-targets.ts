import { decode, encode } from '@msgpack/msgpack';

type TargetFile = { v: number; dataList: unknown[] };
function readTargets(buffer: Uint8Array): TargetFile {
  const value = decode(buffer) as Partial<TargetFile> | null;
  if (!value || value.v !== 2 || !Array.isArray(value.dataList) || !value.dataList.length) {
    throw new Error('Unsupported or empty image tracking file');
  }
  return value as TargetFile;
}

/** Stable indices: original card = 0, welcome poster = 1, additional cards = 2 onward. */
export function combineARTargets(card: Uint8Array, poster: Uint8Array, ...additional: Uint8Array[]): Uint8Array {
  const files = [card, poster, ...additional].map(readTargets);
  return encode({ v: files[0]!.v, dataList: files.map(file => file.dataList[0]!) });
}

async function fetchTarget(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Image tracking file could not load');
  return new Uint8Array(await response.arrayBuffer());
}

export async function loadCombinedARTargets(cardUrl: string, posterUrl: string, signal: AbortSignal, additionalUrls: string[] = []) {
  const buffers = await Promise.all([cardUrl, posterUrl].map(url => fetchTarget(url, signal)));
  let targetCount = 2;
  if (additionalUrls.length) {
    try {
      buffers.push(...await Promise.all(additionalUrls.map(url => fetchTarget(url, signal))));
      targetCount += additionalUrls.length;
    } catch (error) {
      if (signal.aborted) throw error;
      // Additional artwork must never disable the established card and poster.
      console.warn('Additional card tracking unavailable; using the original card and poster.', error);
    }
  }
  const [card, poster, ...additional] = buffers;
  const bytes = combineARTargets(card!, poster!, ...additional);
  return {
    url: URL.createObjectURL(new Blob([bytes.slice().buffer], { type: 'application/octet-stream' })),
    targetCount,
  };
}
