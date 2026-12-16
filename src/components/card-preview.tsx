import QRCode from 'qrcode';
import { cardUrl, type Batch } from '@/lib/cards';

export async function downloadCardQr(batch: Batch) {
  const url = await QRCode.toDataURL(cardUrl(window.location.origin, batch.id), {
    width: 1200,
    margin: 2,
    errorCorrectionLevel: 'H',
  });
  const link = document.createElement('a');
  const safeName = batch.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'card';
  link.href = url;
  link.download = `${safeName}-qr.png`;
  link.click();
}

export function CardPreview({ batch }: { batch: Batch }) {
  return (
    <div className="preview-front">
      <div className="biz-card artwork-card">
        <img src={batch.image_url} alt="INGIDA artwork used for image tracking" width={1708} height={1076} fetchPriority="high" />
      </div>
      <div className="side-label">CARD ARTWORK · IMAGE TRACKING</div>
    </div>
  );
}
