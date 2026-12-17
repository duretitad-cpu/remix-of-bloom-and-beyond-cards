import { afterEach, describe, expect, it, vi } from 'vitest';
import { downloadFlowerSticker, loadFlowerSticker, shareFlowerSticker } from '@/lib/flower-sticker';
import type { FlowerKind } from '@/lib/flower-selection';

const flowers: FlowerKind[] = ['adey', 'lily', 'crinum', 'poker', 'thistle', 'sedum'];

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Flower stickers', () => {
  it.each(flowers)('loads a transparent PNG for %s', async flower => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('png', { status: 200, headers: { 'content-type': 'image/png' } }));
    vi.stubGlobal('fetch', fetchMock);
    const file = await loadFlowerSticker(flower);
    expect(file.type).toBe('image/png');
    expect(file.name).toContain(flower === 'lily' ? 'abyssinian-lily' : flower === 'poker' ? 'red-hot-poker' : flower);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('uses native file sharing when the phone supports it', async () => {
    const file = new File(['png'], 'flower.png', { type: 'image/png' });
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { share, canShare: vi.fn().mockReturnValue(true) });
    await expect(shareFlowerSticker(file)).resolves.toBe('shared');
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ files: [file] }));
  });

  it('shares the file without extra text even when canShare is absent', async () => {
    const file = new File(['png'], 'flower.png', { type: 'image/png' });
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { share });
    await expect(shareFlowerSticker(file)).resolves.toBe('shared');
    expect(share).toHaveBeenCalledWith({ files: [file] });
  });

  it('loads the public sticker fallback when this address returns a missing file', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response('missing', { status: 404 }))
      .mockResolvedValueOnce(new Response('png', { headers: { 'content-type': 'image/png' } }));
    vi.stubGlobal('fetch', fetchMock);
    const file = await loadFlowerSticker('adey');
    expect(file.size).toBe(3);
    expect(fetchMock.mock.calls[1]?.[0]).toMatch(/^https:\/\/petal-quest-reveals\.lovable\.app\//);
  });

  it('rejects an HTML response rather than sharing it as a PNG', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html/>', { headers: { 'content-type': 'text/html' } })));
    await expect(loadFlowerSticker('adey')).rejects.toThrow('Flower sticker could not load');
  });

  it('downloads when the native sharing capability check throws', async () => {
    const file = new File(['png'], 'flower.png', { type: 'image/png' });
    vi.stubGlobal('navigator', { share: vi.fn(), canShare: () => { throw new Error('Blocked'); } });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.stubGlobal('URL', { createObjectURL: vi.fn().mockReturnValue('blob:sticker'), revokeObjectURL: vi.fn() });
    await expect(shareFlowerSticker(file)).resolves.toBe('downloaded');
    expect(click).toHaveBeenCalledOnce();
  });

  it('downloads instead when native file sharing is unavailable', async () => {
    const file = new File(['png'], 'flower.png', { type: 'image/png' });
    vi.stubGlobal('navigator', { canShare: vi.fn().mockReturnValue(false) });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.stubGlobal('URL', { createObjectURL: vi.fn().mockReturnValue('blob:sticker'), revokeObjectURL: vi.fn() });
    await expect(shareFlowerSticker(file)).resolves.toBe('downloaded');
    expect(click).toHaveBeenCalledOnce();
  });

  it('does not download when the visitor cancels the share sheet', async () => {
    const file = new File(['png'], 'flower.png', { type: 'image/png' });
    vi.stubGlobal('navigator', {
      share: vi.fn().mockRejectedValue(new DOMException('Cancelled', 'AbortError')),
      canShare: vi.fn().mockReturnValue(true),
    });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await expect(shareFlowerSticker(file)).resolves.toBe('cancelled');
    expect(click).not.toHaveBeenCalled();
  });

  it('downloads the sticker if native file sharing is rejected', async () => {
    const file = new File(['png'], 'flower.png', { type: 'image/png' });
    vi.stubGlobal('navigator', {
      share: vi.fn().mockRejectedValue(new DOMException('Not allowed', 'NotAllowedError')),
      canShare: vi.fn().mockReturnValue(true),
    });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.stubGlobal('URL', { createObjectURL: vi.fn().mockReturnValue('blob:sticker'), revokeObjectURL: vi.fn() });
    await expect(shareFlowerSticker(file)).resolves.toBe('downloaded');
    expect(click).toHaveBeenCalledOnce();
  });

  it('keeps a direct PNG download with the selected flower filename', () => {
    const file = new File(['png'], 'ingida-sedum-sticker.png', { type: 'image/png' });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const append = vi.spyOn(document.body, 'appendChild');
    vi.stubGlobal('URL', { createObjectURL: vi.fn().mockReturnValue('blob:sticker'), revokeObjectURL: vi.fn() });
    downloadFlowerSticker(file);
    const link = append.mock.calls.find((call): call is [HTMLAnchorElement] => call[0] instanceof HTMLAnchorElement)?.[0];
    expect(link?.download).toBe('ingida-sedum-sticker.png');
    expect(click).toHaveBeenCalledOnce();
  });
});
