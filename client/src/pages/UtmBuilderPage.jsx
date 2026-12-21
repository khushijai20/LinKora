import React, { useEffect, useMemo, useState } from 'react';
import { Link2, Trash2, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import { CopyButton } from '../components/CopyButton';

export function UtmBuilderPage() {
  const [originalUrl, setOriginalUrl] = useState('');
  const [campaignSource, setCampaignSource] = useState('');
  const [campaignMedium, setCampaignMedium] = useState('');
  const [campaignName, setCampaignName] = useState('');
  const [campaignTerm, setCampaignTerm] = useState('');
  const [campaignContent, setCampaignContent] = useState('');

  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [shortenedLink, setShortenedLink] = useState(null);
  const [saving, setSaving] = useState(false);
  const [shortening, setShortening] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadCampaigns = async () => {
    try {
      const res = await api.listCampaigns();
      setCampaigns(res.campaigns || []);
    } catch {
      // handled silently if empty
    }
  };

  useEffect(() => {
    loadCampaigns();
  }, []);

  const livePreviewUrl = useMemo(() => {
    if (!originalUrl.trim()) return '';
    try {
      const parsed = new URL(originalUrl.trim());
      if (!['http:', 'https:'].includes(parsed.protocol)) return '';
      if (campaignSource.trim()) parsed.searchParams.set('utm_source', campaignSource.trim());
      if (campaignMedium.trim()) parsed.searchParams.set('utm_medium', campaignMedium.trim());
      if (campaignName.trim()) parsed.searchParams.set('utm_campaign', campaignName.trim());
      if (campaignTerm.trim()) parsed.searchParams.set('utm_term', campaignTerm.trim());
      if (campaignContent.trim()) parsed.searchParams.set('utm_content', campaignContent.trim());
      return parsed.toString();
    } catch {
      return '';
    }
  }, [originalUrl, campaignSource, campaignMedium, campaignName, campaignTerm, campaignContent]);

  const handleSaveCampaign = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const res = await api.generateUtm({
        originalUrl: originalUrl.trim(),
        campaignSource: campaignSource.trim(),
        campaignMedium: campaignMedium.trim(),
        campaignName: campaignName.trim(),
        campaignTerm: campaignTerm.trim(),
        campaignContent: campaignContent.trim(),
        save: true,
      });
      setMessage('Campaign saved successfully');
      setSelectedCampaign(res.campaign);
      loadCampaigns();
    } catch (err) {
      setError(err.message || 'Failed to save UTM campaign');
    } finally {
      setSaving(false);
    }
  };

  const handleShortenUtm = async () => {
    setError('');
    setMessage('');
    setShortenedLink(null);
    setShortening(true);
    try {
      const generated = await api.generateUtm({
        originalUrl: originalUrl.trim(),
        campaignSource: campaignSource.trim(),
        campaignMedium: campaignMedium.trim(),
        campaignName: campaignName.trim(),
        campaignTerm: campaignTerm.trim(),
        campaignContent: campaignContent.trim(),
        save: false,
      });
      const created = await api.createLink({
        originalUrl: generated.generatedUrl,
        title: `${campaignName.trim()} (${campaignSource.trim()})`,
      });
      setShortenedLink(created.link);
    } catch (err) {
      setError(err.message || 'Could not shorten UTM URL');
    } finally {
      setShortening(false);
    }
  };

  const handleDeleteCampaign = async (id) => {
    try {
      await api.deleteCampaign(id);
      if (selectedCampaign?.id === id) setSelectedCampaign(null);
      loadCampaigns();
    } catch (err) {
      setError(err.message);
    }
  };

  const canShorten = Boolean(
    livePreviewUrl && campaignSource.trim() && campaignMedium.trim() && campaignName.trim()
  );

  return (
    <DashboardLayout
      title="UTM Campaign Builder"
      subtitle="Build properly encoded UTM tracking URLs, save campaigns, and shorten in one click"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleSaveCampaign} className="card-white space-y-4 p-6 lg:col-span-2">
          {error && (
            <div className="rounded-md border border-[#DC2626]/20 bg-[#DC2626]/5 px-3.5 py-2.5 text-xs text-[#DC2626]">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-md border border-[#16A34A]/20 bg-[#16A34A]/5 px-3.5 py-2.5 text-xs text-[#16A34A]">
              {message}
            </div>
          )}

          <div>
            <label htmlFor="utm-url" className="mb-1 block text-xs font-medium text-[#171717]">
              Website URL <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="utm-url"
              type="url"
              required
              className="input-field"
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
              placeholder="https://example.com/"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="utm-source" className="mb-1 block text-xs font-medium text-[#171717]">
                Campaign Source <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="utm-source"
                type="text"
                required
                className="input-field"
                value={campaignSource}
                onChange={(e) => setCampaignSource(e.target.value)}
                placeholder="instagram"
              />
            </div>

            <div>
              <label htmlFor="utm-medium" className="mb-1 block text-xs font-medium text-[#171717]">
                Campaign Medium <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="utm-medium"
                type="text"
                required
                className="input-field"
                value={campaignMedium}
                onChange={(e) => setCampaignMedium(e.target.value)}
                placeholder="social"
              />
            </div>

            <div>
              <label htmlFor="utm-name" className="mb-1 block text-xs font-medium text-[#171717]">
                Campaign Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="utm-name"
                type="text"
                required
                className="input-field"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder="launch"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="utm-term" className="mb-1 block text-xs font-medium text-[#171717]">
                Campaign Term (optional)
              </label>
              <input
                id="utm-term"
                type="text"
                className="input-field"
                value={campaignTerm}
                onChange={(e) => setCampaignTerm(e.target.value)}
                placeholder="url shortener"
              />
            </div>

            <div>
              <label htmlFor="utm-content" className="mb-1 block text-xs font-medium text-[#171717]">
                Campaign Content (optional)
              </label>
              <input
                id="utm-content"
                type="text"
                className="input-field"
                value={campaignContent}
                onChange={(e) => setCampaignContent(e.target.value)}
                placeholder="hero_cta"
              />
            </div>
          </div>

          {/* Generated URL Preview */}
          <div className="rounded-md border border-[#E5E5E5] bg-[#FAFAFA] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#737373]">Generated UTM URL</span>
              {livePreviewUrl && <CopyButton text={livePreviewUrl} label="Copy URL" />}
            </div>
            <p className="mt-2 break-all text-xs font-medium text-[#171717]">
              {livePreviewUrl || 'Enter a valid http(s) website URL and UTM parameters above.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={!canShorten || shortening}
              onClick={handleShortenUtm}
              className="btn-secondary"
            >
              <Link2 className="h-4 w-4" />
              {shortening ? 'Shortening...' : 'Shorten Generated URL'}
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Campaign'}
            </button>
          </div>

          {shortenedLink && (
            <div className="flex items-center justify-between gap-2 rounded-md border border-[#16A34A]/25 bg-[#16A34A]/5 px-3.5 py-2.5">
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[#16A34A]">Shortened UTM link ready</div>
                <a
                  href={shortenedLink.shortUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-semibold text-[#2563EB] hover:underline"
                >
                  {shortenedLink.shortUrl}
                </a>
              </div>
              <CopyButton text={shortenedLink.shortUrl} label="Copy" />
            </div>
          )}
        </form>

        {/* Saved Campaigns */}
        <div className="card-white flex flex-col">
          <div className="border-b border-[#E5E5E5] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-[#171717]">Saved Campaigns</h2>
          </div>

          <div className="flex-1 divide-y divide-[#E5E5E5]">
            {campaigns.length === 0 ? (
              <p className="p-5 text-xs text-[#737373]">No saved UTM campaigns yet.</p>
            ) : (
              campaigns.map((camp) => (
                <div key={camp.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedCampaign(camp)}
                      className="text-left"
                    >
                      <div className="text-sm font-medium text-[#171717] hover:text-[#2563EB]">
                        {camp.campaignName}
                      </div>
                      <div className="mt-0.5 text-xs text-[#737373]">
                        {camp.campaignSource} / {camp.campaignMedium}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCampaign(camp.id)}
                      className="p-1 text-[#737373] hover:text-[#DC2626]"
                      title="Delete campaign"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-[#737373]">
                    <span>{format(new Date(camp.createdAt), 'MMM d, yyyy')}</span>
                    <CopyButton text={camp.generatedUrl} label="Copy" className="px-2 py-0.5" />
                  </div>
                </div>
              ))
            )}
          </div>

          {selectedCampaign && (
            <div className="border-t border-[#E5E5E5] bg-[#FAFAFA] p-4 text-xs">
              <div className="font-semibold text-[#171717]">Campaign Details</div>
              <dl className="mt-2 space-y-1 text-[#737373]">
                <div>
                  <dt className="inline font-medium text-[#171717]">Source:</dt>{' '}
                  <dd className="inline">{selectedCampaign.campaignSource}</dd>
                </div>
                <div>
                  <dt className="inline font-medium text-[#171717]">Medium:</dt>{' '}
                  <dd className="inline">{selectedCampaign.campaignMedium}</dd>
                </div>
                <div>
                  <dt className="inline font-medium text-[#171717]">Name:</dt>{' '}
                  <dd className="inline">{selectedCampaign.campaignName}</dd>
                </div>
                {selectedCampaign.campaignTerm && (
                  <div>
                    <dt className="inline font-medium text-[#171717]">Term:</dt>{' '}
                    <dd className="inline">{selectedCampaign.campaignTerm}</dd>
                  </div>
                )}
                {selectedCampaign.campaignContent && (
                  <div>
                    <dt className="inline font-medium text-[#171717]">Content:</dt>{' '}
                    <dd className="inline">{selectedCampaign.campaignContent}</dd>
                  </div>
                )}
              </dl>
              <a
                href={selectedCampaign.generatedUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 font-medium text-[#2563EB] hover:underline"
              >
                Open UTM URL
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
