import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Link2,
  MousePointerClick,
  CheckCircle2,
  Clock,
  ExternalLink,
  BarChart3,
  QrCode,
  ArrowRight,
} from 'lucide-react';
import { format } from 'date-fns';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { CopyButton } from '../components/CopyButton';
import { QrModal } from '../components/QrModal';

export function DashboardPage() {
  const [links, setLinks] = useState([]);
  const [summary, setSummary] = useState({
    totalLinks: 0,
    totalClicks: 0,
    activeLinks: 0,
    expiredLinks: 0,
  });
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quickUrl, setQuickUrl] = useState('');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickError, setQuickError] = useState('');
  const [quickCreated, setQuickCreated] = useState(null);
  const [creating, setCreating] = useState(false);
  const [qrLink, setQrLink] = useState(null);

  const loadDashboard = async () => {
    try {
      const [linksRes, colRes] = await Promise.all([
        api.listLinks({ page: 1, limit: 6, sortBy: 'createdAt', sortOrder: 'desc' }),
        api.listCollections(),
      ]);
      setLinks(linksRes.items);
      setSummary(linksRes.summary);
      setCollections(colRes.collections);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleQuickCreate = async (e) => {
    e.preventDefault();
    setQuickError('');
    setQuickCreated(null);
    setCreating(true);
    try {
      const res = await api.createLink({
        originalUrl: quickUrl.trim(),
        title: quickTitle.trim() || undefined,
      });
      setQuickCreated(res.link);
      setQuickUrl('');
      setQuickTitle('');
      loadDashboard();
    } catch (err) {
      setQuickError(err.message || 'Could not create link');
    } finally {
      setCreating(false);
    }
  };

  const statCards = [
    { label: 'Total Links', value: summary.totalLinks, icon: Link2, color: 'text-[#171717]' },
    { label: 'Total Clicks', value: summary.totalClicks, icon: MousePointerClick, color: 'text-[#2563EB]' },
    { label: 'Active Links', value: summary.activeLinks, icon: CheckCircle2, color: 'text-[#16A34A]' },
    { label: 'Expired Links', value: summary.expiredLinks, icon: Clock, color: 'text-[#DC2626]' },
  ];

  return (
    <DashboardLayout
      title="Dashboard"
      subtitle="Overview of your shortened links and recent click activity"
    >
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#737373]">{card.label}</span>
                <Icon className={`h-4 w-4 ${card.color}`} />
              </div>
              <div className="mt-2 text-2xl font-semibold tracking-tight text-[#171717]">
                {loading ? '—' : card.value.toLocaleString()}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Shorten Box */}
      <div className="card-white mt-6 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#171717]">Quick Shorten</h2>
            <p className="text-xs text-[#737373]">
              Shorten a URL immediately, or open the full shortener for passwords and scheduling.
            </p>
          </div>
          <Link to="/shorten" className="text-xs font-medium text-[#2563EB] hover:underline">
            Advanced options →
          </Link>
        </div>

        <form onSubmit={handleQuickCreate} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
          <input
            type="url"
            required
            className="input-field md:col-span-6"
            placeholder="https://example.com/long-destination-url"
            value={quickUrl}
            onChange={(e) => setQuickUrl(e.target.value)}
          />
          <input
            type="text"
            className="input-field md:col-span-4"
            placeholder="Optional title (e.g. Portfolio)"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
          />
          <button type="submit" disabled={creating} className="btn-primary md:col-span-2">
            {creating ? 'Creating...' : 'Shorten'}
          </button>
        </form>

        {quickError && (
          <div className="mt-3 rounded-md border border-[#DC2626]/20 bg-[#DC2626]/5 px-3 py-2 text-xs text-[#DC2626]">
            {quickError}
          </div>
        )}

        {quickCreated && (
          <div className="mt-3 flex flex-col items-start justify-between gap-2 rounded-md border border-[#E5E5E5] bg-[#FAFAFA] px-3.5 py-2.5 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <span className="text-xs font-medium text-[#16A34A]">Created: </span>
              <a
                href={quickCreated.shortUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium text-[#2563EB] hover:underline"
              >
                {quickCreated.shortUrl}
              </a>
            </div>
            <div className="flex items-center gap-2">
              <CopyButton text={quickCreated.shortUrl} label="Copy" />
              <button
                type="button"
                onClick={() => setQrLink(quickCreated)}
                className="btn-secondary px-2.5 py-1.5 text-xs"
              >
                <QrCode className="h-3.5 w-3.5" />
                QR
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Recent Links & Collections */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card-white lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-[#171717]">Recent Links</h2>
            <Link
              to="/links"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline"
            >
              View all
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {loading ? (
            <div className="p-6 text-sm text-[#737373]">Loading recent links...</div>
          ) : links.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-[#737373]">You haven&apos;t created any links yet.</p>
              <Link to="/shorten" className="btn-primary mt-3 inline-flex text-xs">
                Create your first short link
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E5E5]">
              {links.map((link) => (
                <div
                  key={link.id}
                  className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-[#171717]">
                        {link.title || link.shortCode}
                      </span>
                      <StatusBadge status={link.status} />
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs">
                      <a
                        href={link.shortUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-[#2563EB] hover:underline"
                      >
                        {link.shortUrl}
                      </a>
                      <span className="text-[#737373]">•</span>
                      <span className="truncate text-[#737373]">{link.originalUrl}</span>
                    </div>
                    <div className="mt-1 text-[11px] text-[#737373]">
                      {link.totalClicks} clicks • Created {format(new Date(link.createdAt), 'MMM d, yyyy')}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <CopyButton text={link.shortUrl} label="" />
                    <Link
                      to={`/links/${link.id}/analytics`}
                      className="btn-secondary px-2.5 py-1.5 text-xs"
                      title="Analytics"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setQrLink(link)}
                      className="btn-secondary px-2.5 py-1.5 text-xs"
                      title="QR Code"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                    </button>
                    <a
                      href={link.shortUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary px-2.5 py-1.5 text-xs"
                      title="Open short URL"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Collections Panel */}
        <div className="card-white">
          <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-[#171717]">Collections</h2>
            <Link to="/links" className="text-xs font-medium text-[#2563EB] hover:underline">
              Manage
            </Link>
          </div>
          <div className="p-4">
            {collections.length === 0 ? (
              <p className="text-xs text-[#737373]">
                No collections yet. Group links into collections like Portfolio or Marketing Campaigns from the Links page.
              </p>
            ) : (
              <ul className="space-y-2">
                {collections.map((col) => (
                  <li key={col.id}>
                    <Link
                      to={`/links?collectionId=${col.id}`}
                      className="flex items-center justify-between rounded-md border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-xs hover:bg-white"
                    >
                      <span className="font-medium text-[#171717]">{col.name}</span>
                      <span className="text-[#737373]">{col.linkCount} links</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {qrLink && <QrModal link={qrLink} onClose={() => setQrLink(null)} />}
    </DashboardLayout>
  );
}
