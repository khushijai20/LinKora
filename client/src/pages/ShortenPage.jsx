import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, QrCode, BarChart3, CheckCircle2, AlertCircle } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import { CopyButton } from '../components/CopyButton';
import { QrModal } from '../components/QrModal';

export function ShortenPage() {
  const [originalUrl, setOriginalUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [title, setTitle] = useState('');
  const [collectionId, setCollectionId] = useState('');
  const [password, setPassword] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [maxClicks, setMaxClicks] = useState('');
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);

  const [collections, setCollections] = useState([]);
  const [aliasStatus, setAliasStatus] = useState(null);
  const [checkingAlias, setCheckingAlias] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdLink, setCreatedLink] = useState(null);
  const [qrLink, setQrLink] = useState(null);

  useEffect(() => {
    api
      .listCollections()
      .then((res) => setCollections(res.collections || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const trimmed = customAlias.trim();
    if (!trimmed) {
      setAliasStatus(null);
      return;
    }

    const timer = setTimeout(async () => {
      setCheckingAlias(true);
      try {
        const res = await api.checkAlias(trimmed);
        setAliasStatus(res);
      } catch {
        setAliasStatus(null);
      } finally {
        setCheckingAlias(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [customAlias]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setCreatedLink(null);
    setSubmitting(true);

    try {
      const payload = {
        originalUrl: originalUrl.trim(),
        customAlias: customAlias.trim() || undefined,
        title: title.trim() || undefined,
        collectionId: collectionId || undefined,
        password: password || undefined,
        startsAt: startsAt ? new Date(startsAt).toISOString() : undefined,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined,
        maxClicks: maxClicks ? Number(maxClicks) : undefined,
        analyticsEnabled,
      };

      const res = await api.createLink(payload);
      setCreatedLink(res.link);
      setOriginalUrl('');
      setCustomAlias('');
      setTitle('');
      setPassword('');
      setStartsAt('');
      setExpiresAt('');
      setMaxClicks('');
      setAliasStatus(null);
    } catch (err) {
      setError(err.message || 'Failed to shorten URL');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Shorten URL"
      subtitle="Create smart links with custom aliases, password protection, scheduling, and click limits"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleSubmit} className="card-white space-y-5 p-6 lg:col-span-2">
          {error && (
            <div className="rounded-md border border-[#DC2626]/20 bg-[#DC2626]/5 px-3.5 py-2.5 text-sm text-[#DC2626]">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="orig-url" className="mb-1 block text-xs font-medium text-[#171717]">
              Destination URL <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="orig-url"
              type="url"
              required
              className="input-field"
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
              placeholder="https://example.com/products/software/development"
            />
            <p className="mt-1 text-[11px] text-[#737373]">
              Only valid http:// and https:// URLs are permitted.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="link-title" className="mb-1 block text-xs font-medium text-[#171717]">
                Link Title (optional)
              </label>
              <input
                id="link-title"
                type="text"
                maxLength={120}
                className="input-field"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Portfolio Launch"
              />
            </div>

            <div>
              <label htmlFor="link-collection" className="mb-1 block text-xs font-medium text-[#171717]">
                Collection (optional)
              </label>
              <select
                id="link-collection"
                className="input-field"
                value={collectionId}
                onChange={(e) => setCollectionId(e.target.value)}
              >
                <option value="">No collection</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="custom-alias" className="mb-1 block text-xs font-medium text-[#171717]">
              Custom Alias (optional)
            </label>
            <div className="flex items-center rounded-md border border-[#E5E5E5] bg-[#FAFAFA] focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/15">
              <span className="border-r border-[#E5E5E5] px-3 py-2 text-xs text-[#737373]">
                linkora/
              </span>
              <input
                id="custom-alias"
                type="text"
                className="w-full bg-white px-3 py-2 text-sm text-[#171717] placeholder-[#737373] focus:outline-none rounded-r-md"
                value={customAlias}
                onChange={(e) => setCustomAlias(e.target.value)}
                placeholder="myportfolio (leave blank for random code)"
              />
            </div>
            {checkingAlias && <p className="mt-1 text-xs text-[#737373]">Checking availability...</p>}
            {!checkingAlias && aliasStatus && (
              <p
                className={`mt-1 flex items-center gap-1 text-xs ${
                  aliasStatus.available ? 'text-[#16A34A]' : 'text-[#DC2626]'
                }`}
              >
                {aliasStatus.available ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Alias is available
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-3.5 w-3.5" />
                    {aliasStatus.reason}
                  </>
                )}
              </p>
            )}
          </div>

          <div className="border-t border-[#E5E5E5] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#737373]">
              Access Control &amp; Scheduling (Optional)
            </h3>

            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="link-password" className="mb-1 block text-xs font-medium text-[#171717]">
                  Password Protection
                </label>
                <input
                  id="link-password"
                  type="password"
                  className="input-field"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 4 characters"
                />
              </div>

              <div>
                <label htmlFor="max-clicks" className="mb-1 block text-xs font-medium text-[#171717]">
                  Maximum Click Limit
                </label>
                <input
                  id="max-clicks"
                  type="number"
                  min="1"
                  className="input-field"
                  value={maxClicks}
                  onChange={(e) => setMaxClicks(e.target.value)}
                  placeholder="Unlimited"
                />
              </div>

              <div>
                <label htmlFor="starts-at" className="mb-1 block text-xs font-medium text-[#171717]">
                  Activation Date &amp; Time
                </label>
                <input
                  id="starts-at"
                  type="datetime-local"
                  className="input-field"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="expires-at" className="mb-1 block text-xs font-medium text-[#171717]">
                  Expiration Date &amp; Time
                </label>
                <input
                  id="expires-at"
                  type="datetime-local"
                  className="input-field"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
              </div>
            </div>

            <label className="mt-4 flex items-center gap-2 text-xs font-medium text-[#171717]">
              <input
                type="checkbox"
                checked={analyticsEnabled}
                onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                className="rounded border-[#E5E5E5]"
              />
              Enable privacy-conscious click analytics for this link
            </label>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={submitting || (aliasStatus && !aliasStatus.available)}
              className="btn-primary"
            >
              {submitting ? 'Shortening...' : 'Create Short Link'}
            </button>
          </div>
        </form>

        {/* Result / Help Column */}
        <div className="space-y-4">
          {createdLink ? (
            <div className="card-white p-5">
              <div className="text-xs font-semibold text-[#16A34A]">Link Created Successfully</div>
              <h3 className="mt-1 text-sm font-semibold text-[#171717]">
                {createdLink.title || createdLink.shortCode}
              </h3>

              <div className="mt-3 rounded-md border border-[#E5E5E5] bg-[#FAFAFA] p-3">
                <a
                  href={createdLink.shortUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block truncate text-sm font-semibold text-[#2563EB] hover:underline"
                >
                  {createdLink.shortUrl}
                </a>
                <p className="mt-1 truncate text-xs text-[#737373]">{createdLink.originalUrl}</p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <CopyButton text={createdLink.shortUrl} label="Copy URL" />
                <a
                  href={createdLink.shortUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open
                </a>
                <button
                  type="button"
                  onClick={() => setQrLink(createdLink)}
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  QR Code
                </button>
                <Link
                  to={`/links/${createdLink.id}/analytics`}
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  Analytics
                </Link>
              </div>
            </div>
          ) : (
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-[#171717]">Link Tips</h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#737373]">
                <li>• Leave custom alias blank to auto-generate a unique 7-character short code.</li>
                <li>• Passwords are hashed with bcrypt and never appear in the short URL.</li>
                <li>• Scheduled and expired dates use your local timezone and convert to UTC.</li>
                <li>• You can pause, edit, or check destination health anytime from Manage Links.</li>
              </ul>
            </div>
          )}
        </div>
      </div>

      {qrLink && <QrModal link={qrLink} onClose={() => setQrLink(null)} />}
    </DashboardLayout>
  );
}
