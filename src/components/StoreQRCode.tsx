import { QRCodeSVG } from 'qrcode.react';
import { Download, Share2 } from 'lucide-react';
import { useRef } from 'react';

interface StoreQRCodeProps {
  shopId: string;
  shopName: string;
}

export default function StoreQRCode({ shopId, shopName }: StoreQRCodeProps) {
  const qrRef = useRef<HTMLDivElement>(null);
  const storeUrl = `${window.location.origin}/shop/${shopId}`;

  const handleDownload = () => {
    const svg = qrRef.current?.querySelector('svg');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = 512;
      canvas.height = 612;
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 512, 612);
      ctx.drawImage(img, 56, 30, 400, 400);
      ctx.fillStyle = '#1a1a1a';
      ctx.font = 'bold 24px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(shopName, 256, 470);
      ctx.font = '16px system-ui';
      ctx.fillStyle = '#666666';
      ctx.fillText(`Store ID: ${shopId}`, 256, 500);
      ctx.fillText('Scan to Order', 256, 530);
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${shopId}-qr-code.png`;
      a.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${shopName} - Order Online`,
          text: `Scan QR or visit to order from ${shopName}`,
          url: storeUrl,
        });
      } catch { /* cancelled */ }
    } else {
      navigator.clipboard.writeText(storeUrl);
    }
  };

  return (
    <div className="stat-card space-y-4 text-center">
      <h3 className="font-bold text-foreground text-lg">🔗 Your Store QR Code</h3>
      <p className="text-sm text-muted-foreground">Customers can scan this to order from your shop</p>

      <div ref={qrRef} className="flex justify-center">
        <div className="bg-card p-4 rounded-2xl border-2 border-primary/20 inline-block">
          <QRCodeSVG
            value={storeUrl}
            size={200}
            level="H"
            includeMargin
            fgColor="hsl(168, 65%, 36%)"
          />
        </div>
      </div>

      <p className="text-xs text-muted-foreground font-mono break-all">{storeUrl}</p>

      <div className="flex gap-2">
        <button
          onClick={handleDownload}
          className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-medium flex items-center justify-center gap-2"
        >
          <Download className="h-4 w-4" /> Download
        </button>
        <button
          onClick={handleShare}
          className="flex-1 py-2.5 bg-secondary text-secondary-foreground rounded-xl text-sm font-medium flex items-center justify-center gap-2 border border-border"
        >
          <Share2 className="h-4 w-4" /> Share
        </button>
      </div>
    </div>
  );
}
