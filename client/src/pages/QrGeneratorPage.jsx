import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import { CopyButton } from '../components/CopyButton';

export function QrGeneratorPage() {
  const [links, setLinks] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [qrData, setQrData] = useState(null);
  const [loadingLinks, setLoadingLinks] = useState(true);
  const [loadingQr, setLoadingQr] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .listLinks({ page: 1, limit: 100 })
      .then((res) => {
        const items = res.items || [];
        setLinks(items);
        if (items.length > 0) {
          setSelectedId(items[0].id);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingLinks(false));
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setQrData(null);
      return;
    }
    let cancelled = false;
    setLoadingQr(true);
    setError('');

    api
      .getQr(selectedId)
      .then((data) => {
        if (!cancelled) setQrData(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to generate QR code');
      })
      .finally(() => {
        if (!cancelled) setLoadingQr(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedId]);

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
    <DashboardLayout
      title="QR Code Generator"
      subtitle="Generate downloadable PNG and SVG QR codes for any shortened Linkora URL"
    >
      {error && (
        <div className="mb-4 rounded-md border border-[#DC2626]/20 bg-[#DC2626]/5 px-4 py-2.5 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      {loadingLinks ? (
        <div className="text-sm text-[#737373]">Loading your links...</div>
      ) : links.length === 0 ? (
        <div className="card-white p-8 text-center">
          <p className="text-sm text-[#737373]">Create a short link first to generate a QR code.</p>
          <Link to="/shorten" className="btn-primary mt-4 inline-flex text-xs">
            Create Short Link
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="card-white p-6">
            <label htmlFor="qr-link-select" className="mb-2 block text-xs font-medium text-[#171717]">
              Select Shortened Link
            </label>
            <select
              id="qr-link-select"
              className="input-field"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {links.map((link) => (
                <option key={link.id} value={link.id}>
                  {link.title ? `${link.title} (/${link.shortCode})` : `/${link.shortCode}`} —{' '}
                  {link.originalUrl}
                </option>
              ))}
            </select>

            {qrData && (
              <div className="mt-6 space-y-4">
                <div>
                  <div className="text-xs font-medium text-[#737373]">Associated Short URL</div>
                  <div className="mt-1.5 flex items-center justify-between gap-2 rounded-md border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2">
                    <a
                      href={qrData.shortUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="truncate text-sm font-medium text-[#2563EB] hover:underline"
                    >
                      {qrData.shortUrl}
                    </a>
                    <CopyButton text={qrData.shortUrl} label="Copy" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <a
                    href={`/api/links/${qrData.linkId}/qr?format=png&download=1`}
                    className="btn-primary"
                  >
                    <Download className="h-4 w-4" />
                    Download PNG
                  </a>
                  <button type="button" onClick={downloadSvg} className="btn-secondary">
                    <Download className="h-4 w-4" />
                    Download SVG
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="card flex flex-col items-center justify-center p-8">
            {loadingQr ? (
              <div className="text-sm text-[#737373]">Generating QR code...</div>
            ) : qrData ? (
              <div className="text-center">
                <div className="inline-block rounded-lg border border-[#E5E5E5] bg-white p-4">
                  <img
                    src={qrData.pngDataUrl}
                    alt={`QR code for ${qrData.shortUrl}`}
                    className="h-56 w-56"
                  />
                </div>
                <p className="mt-3 text-xs text-[#737373]">
                  Scan to open <span className="font-medium text-[#171717]">{qrData.shortUrl}</span>
                </p>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
