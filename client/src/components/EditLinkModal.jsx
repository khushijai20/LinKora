import React, { useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../services/api';

function toLocalDateTimeInput(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EditLinkModal({ link, collections = [], onClose, onSaved }) {
  const [title, setTitle] = useState(link?.title || '');
  const [originalUrl, setOriginalUrl] = useState(link?.originalUrl || '');
  const [customAlias, setCustomAlias] = useState(link?.shortCode || '');
  const [collectionId, setCollectionId] = useState(link?.collectionId || '');
  const [password, setPassword] = useState('');
  const [removePassword, setRemovePassword] = useState(false);
  const [startsAt, setStartsAt] = useState(toLocalDateTimeInput(link?.startsAt));
  const [expiresAt, setExpiresAt] = useState(toLocalDateTimeInput(link?.expiresAt));
  const [maxClicks, setMaxClicks] = useState(link?.maxClicks ? String(link.maxClicks) : '');
  const [isActive, setIsActive] = useState(Boolean(link?.isActive));
  const [analyticsEnabled, setAnalyticsEnabled] = useState(Boolean(link?.analyticsEnabled));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!link) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const payload = {
        title: title.trim() || null,
        originalUrl: originalUrl.trim(),
        customAlias: customAlias.trim(),
        collectionId: collectionId || null,
        startsAt: startsAt ? new Date(startsAt).toISOString() : null,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        maxClicks: maxClicks ? Number(maxClicks) : null,
        isActive,
        analyticsEnabled,
        removePassword,
      };
      if (password.trim()) {
        payload.password = password.trim();
        payload.removePassword = false;
      }

      const data = await api.updateLink(link.id, payload);
      onSaved(data.link);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update link');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-[#E5E5E5] bg-white p-6">
        <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
          <h3 className="text-base font-semibold text-[#171717]">Edit Link</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#737373] hover:bg-[#FAFAFA] hover:text-[#171717]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-md border border-[#DC2626]/20 bg-[#DC2626]/5 px-3 py-2 text-sm text-[#DC2626]">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#171717]">Title</label>
            <input
              type="text"
              className="input-field"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Optional link title"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#171717]">Destination URL</label>
            <input
              type="url"
              required
              className="input-field"
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#171717]">Short Code / Alias</label>
              <input
                type="text"
                required
                className="input-field"
                value={customAlias}
                onChange={(e) => setCustomAlias(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#171717]">Collection</label>
              <select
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#171717]">Scheduled Start</label>
              <input
                type="datetime-local"
                className="input-field"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#171717]">Expiration</label>
              <input
                type="datetime-local"
                className="input-field"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#171717]">Max Clicks</label>
              <input
                type="number"
                min="1"
                className="input-field"
                value={maxClicks}
                onChange={(e) => setMaxClicks(e.target.value)}
                placeholder="Unlimited"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#171717]">
                {link.hasPassword ? 'New Password (optional)' : 'Set Password (optional)'}
              </label>
              <input
                type="password"
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={link.hasPassword ? 'Leave blank to keep existing' : 'Min 4 characters'}
              />
            </div>
          </div>

          {link.hasPassword && (
            <label className="flex items-center gap-2 text-xs text-[#737373]">
              <input
                type="checkbox"
                checked={removePassword}
                onChange={(e) => setRemovePassword(e.target.checked)}
                className="rounded border-[#E5E5E5]"
              />
              Remove password protection
            </label>
          )}

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="flex items-center gap-2 text-xs font-medium text-[#171717]">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-[#E5E5E5]"
              />
              Link active (uncheck to pause)
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-[#171717]">
              <input
                type="checkbox"
                checked={analyticsEnabled}
                onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                className="rounded border-[#E5E5E5]"
              />
              Record click analytics
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E5E5E5] pt-4">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
