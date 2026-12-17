import type { FlowerKind } from '@/lib/flower-selection';
import adeySticker from '@/assets/stickers/adey-abeba-sticker.png.asset.json';
import lilySticker from '@/assets/stickers/abyssinian-lily-sticker.png.asset.json';
import crinumSticker from '@/assets/stickers/highland-crinum-sticker.png.asset.json';
import thistleSticker from '@/assets/stickers/milk-thistle-sticker.png.asset.json';
import pokerSticker from '@/assets/stickers/red-hot-poker-sticker.png.asset.json';
import sedumSticker from '@/assets/stickers/sedum-sticker.png.asset.json';

const stickerAssets: Record<FlowerKind, { url: string; filename: string }> = {
  adey: { url: adeySticker.url, filename: 'ingida-adey-abeba-sticker.png' },
  lily: { url: lilySticker.url, filename: 'ingida-abyssinian-lily-sticker.png' },
  crinum: { url: crinumSticker.url, filename: 'ingida-highland-crinum-sticker.png' },
  thistle: { url: thistleSticker.url, filename: 'ingida-milk-thistle-sticker.png' },
  poker: { url: pokerSticker.url, filename: 'ingida-red-hot-poker-sticker.png' },
  sedum: { url: sedumSticker.url, filename: 'ingida-sedum-sticker.png' },
};

/** Load before the tap so iOS retains user activation for sharing or downloading. */
export async function loadFlowerSticker(flower: FlowerKind, signal?: AbortSignal) {
  const asset = stickerAssets[flower];
  const options = signal ? { signal } : undefined;
  let response: Response;
  try {
    response = await fetch(asset.url, options);
    if (!response.ok || !response.headers.get('content-type')?.includes('image/png')) throw new Error('Sticker missing at this address');
  } catch (error) {
    if (signal?.aborted) throw error;
    // Alternate deployments may not serve Lovable's asset proxy. These are already-public app assets.
    response = await fetch(new URL(asset.url, 'https://petal-quest-reveals.lovable.app').href, options);
  }
  if (!response.ok || !response.headers.get('content-type')?.includes('image/png')) throw new Error('Flower sticker could not load');
  const blob = await response.blob();
  if (!blob.size) throw new Error('Flower sticker is empty');
  return new File([blob], asset.filename, { type: 'image/png' });
}

export function downloadFlowerSticker(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export type StickerShareResult = 'shared' | 'downloaded' | 'cancelled';

/** Open the device's file share sheet, or download the PNG when unavailable. */
export async function shareFlowerSticker(file: File): Promise<StickerShareResult> {
  try {
    if (typeof navigator.share === 'function' && (typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] }))) {
      // Share the file alone: some app targets reject mixed file/text payloads.
      await navigator.share({ files: [file] });
      return 'shared';
    }
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError') return 'cancelled';
  }
  downloadFlowerSticker(file);
  return 'downloaded';
}
