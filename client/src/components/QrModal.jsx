import React, { useEffect, useState } from 'react';
import { X, Download } from 'lucide-react';
import { api } from '../services/api';
import { CopyButton } from './CopyButton';

export function QrModal({ link, onClose }) {
  const [qrData, setQrData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!link) return;
    let cancelled = false;
    setLoading(true);
    setError('');

    api
      .getQr(link.id)
      .then((data) => {
        if (!cancelled) setQrData(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to generate QR code');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [link]);

  if (!link) return null;

  const downloadSvg = () => {
    if (!qrData?.svg) return;
    const blob = new Blob([qrData.svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `linkora-${qrData.shortCode}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="w-full max-w-md rounded-lg border border-[#E5E5E5] bg-white p-6">
        <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
          <div>
            <h3 className="text-base font-semibold text-[#171717]">QR Code</h3>
            <p className="text-xs text-[#737373]">{link.title || link.shortCode}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#737373] hover:bg-[#FAFAFA] hover:text-[#171717]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="py-5">
          {loading && (
            <div className="flex h-56 items-center justify-center text-sm text-[#737373]">
              Generating QR code...
            </div>
          )}
          {error && (
            <div className="rounded-md border border-[#DC2626]/20 bg-[#DC2626]/5 p-3 text-sm text-[#DC2626]">
              {error}
            </div>
          )}
          {qrData && !loading && (
            <div className="flex flex-col items-center gap-4">
              <div className="rounded-lg border border-[#E5E5E5] bg-white p-3">
                <img
                  src={qrData.pngDataUrl}
                  alt={`QR code for ${qrData.shortUrl}`}
                  className="h-48 w-48"
                />
              </div>

              <div className="flex w-full items-center justify-between gap-2 rounded-md border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2">
                <span className="truncate text-xs font-medium text-[#171717]">{qrData.shortUrl}</span>
                <CopyButton text={qrData.shortUrl} label="Copy" />
              </div>

              <div className="grid w-full grid-cols-2 gap-2">
                <a
                  href={`/api/links/${link.id}/qr?format=png&download=1`}
                  className="btn-primary text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PNG
                </a>
                <button type="button" onClick={downloadSvg} className="btn-secondary text-xs">
                  <Download className="h-3.5 w-3.5" />
                  Download SVG
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
