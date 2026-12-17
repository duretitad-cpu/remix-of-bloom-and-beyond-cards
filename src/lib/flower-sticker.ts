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
  const response = await fetch(asset.url, signal ? { signal } : undefined);
  if (!response.ok) throw new Error('Flower sticker could not load');
  const blob = await response.blob();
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

/** The native sheet contains installed apps such as Instagram Stories and Snapchat. */
export async function shareFlowerSticker(file: File): Promise<StickerShareResult> {
  if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: 'My INGIDA Flower',
        text: 'My native flower, blooming with INGIDA.',
      });
      return 'shared';
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError') return 'cancelled';
    }
  }
  downloadFlowerSticker(file);
  return 'downloaded';
}
