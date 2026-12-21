import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import { Download, ShieldCheck, ExternalLink, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { CopyButton } from '../components/CopyButton';

function BreakdownCard({ title, items }) {
  const max = items.reduce((m, i) => Math.max(m, i.count), 0) || 1;
  return (
    <div className="card-white p-5">
      <h3 className="text-sm font-semibold text-[#171717]">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-4 text-xs text-[#737373]">No click events recorded yet.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item) => (
            <div key={item.name}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="truncate font-medium text-[#171717]">{item.name}</span>
                <span className="text-[#737373]">{item.count}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#FAFAFA] ring-1 ring-[#E5E5E5]">
                <div
                  className="h-full rounded-full bg-[#2563EB]"
                  style={{ width: `${Math.round((item.count / max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AnalyticsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [userLinks, setUserLinks] = useState([]);
  const [selectedId, setSelectedId] = useState(id || '');
  const [days, setDays] = useState(30);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .listLinks({ page: 1, limit: 100 })
      .then((res) => {
        const items = res.items || [];
        setUserLinks(items);
        if (!id && items.length > 0) {
          setSelectedId(items[0].id);
        } else if (id) {
          setSelectedId(id);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    setLoading(true);
    setError('');

    api
      .getAnalytics(selectedId, days)
      .then((data) => {
        if (!cancelled) setAnalytics(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load analytics');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedId, days]);

  const handleSelectChange = (newId) => {
    setSelectedId(newId);
    navigate(`/links/${newId}/analytics`);
  };

  const handleToggleAnalytics = async () => {
    if (!analytics?.link) return;
    setToggling(true);
    try {
      const nextVal = !analytics.link.analyticsEnabled;
      const updated = await api.updateLink(analytics.link.id, { analyticsEnabled: nextVal });
      setAnalytics((prev) => ({
        ...prev,
        link: updated.link,
        summary: { ...prev.summary, analyticsEnabled: updated.link.analyticsEnabled },
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setToggling(false);
    }
  };

  const handleExportCsv = () => {
    if (!analytics) return;
    const rows = [
      ['Date', 'Clicks', 'Unique Visitors'],
      ...analytics.dailyClicks.map((d) => [d.date, d.clicks, d.uniqueVisitors]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `linkora-analytics-${analytics.link.shortCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout
      title="Link Analytics"
      subtitle="Real redirect metrics collected without storing full IP addresses"
      actions={
        analytics && (
          <button type="button" onClick={handleExportCsv} className="btn-secondary text-xs">
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        )
      }
    >
      {/* Top Selector Bar */}
      <div className="card-white flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3">
          <Link to="/links" className="btn-secondary px-2.5 py-1.5 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" />
            Links
          </Link>
          <select
            className="input-field max-w-md"
            value={selectedId}
            onChange={(e) => handleSelectChange(e.target.value)}
            aria-label="Select link for analytics"
          >
            {userLinks.length === 0 ? (
              <option value="">No links available</option>
            ) : (
              userLinks.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title ? `${l.title} (/${l.shortCode})` : `/${l.shortCode}`} — {l.totalClicks} clicks
                </option>
              ))
            )}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <select
            className="input-field w-36"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            aria-label="Date range"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-md border border-[#DC2626]/20 bg-[#DC2626]/5 px-4 py-3 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 text-center text-sm text-[#737373]">Loading analytics...</div>
      ) : !analytics ? (
        <div className="card-white mt-6 p-8 text-center">
          <p className="text-sm text-[#737373]">Create a short link first to view click analytics.</p>
          <Link to="/shorten" className="btn-primary mt-4 inline-flex text-xs">
            Shorten a URL
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {/* Link Header */}
          <div className="card-white flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-base font-semibold text-[#171717]">
                  {analytics.link.title || analytics.link.shortCode}
                </h2>
                <StatusBadge status={analytics.link.status} />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                <a
                  href={analytics.link.shortUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#2563EB] hover:underline"
                >
                  {analytics.link.shortUrl}
                </a>
                <CopyButton text={analytics.link.shortUrl} label="Copy" />
                <a
                  href={analytics.link.shortUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#737373] hover:text-[#171717]"
                >
                  <ExternalLink className="h-3 w-3" />
                  Open
                </a>
              </div>
              <p className="mt-1 truncate text-xs text-[#737373]">{analytics.link.originalUrl}</p>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <button
                type="button"
                disabled={toggling}
                onClick={handleToggleAnalytics}
                className="btn-secondary text-xs"
              >
                {analytics.summary.analyticsEnabled
                  ? 'Disable Detailed Analytics'
                  : 'Enable Detailed Analytics'}
              </button>
            </div>
          </div>

          {/* Summary KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="card p-4">
              <div className="text-xs text-[#737373]">Total Clicks</div>
              <div className="mt-1 text-2xl font-semibold text-[#171717]">
                {analytics.summary.totalClicks}
              </div>
            </div>
            <div className="card p-4">
              <div className="text-xs text-[#737373]">Unique Visitors (Daily Pseudonymous)</div>
              <div className="mt-1 text-2xl font-semibold text-[#2563EB]">
                {analytics.summary.uniqueVisitors}
              </div>
            </div>
            <div className="card p-4">
              <div className="text-xs text-[#737373]">Detailed Analytics</div>
              <div className="mt-1 text-base font-semibold text-[#171717]">
                {analytics.summary.analyticsEnabled ? 'Enabled' : 'Disabled for this link'}
              </div>
            </div>
          </div>

          {/* Daily Clicks Chart */}
          <div className="card-white p-5">
            <h3 className="text-sm font-semibold text-[#171717]">Clicks Over Time</h3>
            <p className="text-xs text-[#737373]">Daily clicks and unique visitors over the last {days} days</p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.dailyClicks} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#737373' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#737373' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5E5E5',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="clicks"
                    name="Clicks"
                    stroke="#2563EB"
                    fill="#2563EB"
                    fillOpacity={0.1}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="uniqueVisitors"
                    name="Unique Visitors"
                    stroke="#16A34A"
                    fill="#16A34A"
                    fillOpacity={0.05}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Breakdowns */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <BreakdownCard title="Device Type" items={analytics.deviceBreakdown} />
            <BreakdownCard title="Referrer Source" items={analytics.referrerBreakdown} />
            <BreakdownCard title="Browser" items={analytics.browserBreakdown} />
            <BreakdownCard title="Operating System" items={analytics.osBreakdown} />
          </div>

          {/* Device Bar Chart if data exists */}
          {analytics.browserBreakdown.length > 0 && (
            <div className="card-white p-5">
              <h3 className="text-sm font-semibold text-[#171717]">Browser Distribution</h3>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.browserBreakdown} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#737373' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#737373' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E5E5E5',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" name="Clicks" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Recent Click Activity */}
          <div className="card-white overflow-hidden">
            <div className="border-b border-[#E5E5E5] px-5 py-3.5">
              <h3 className="text-sm font-semibold text-[#171717]">Recent Click Activity</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E5E5] bg-[#FAFAFA] text-[#737373]">
                    <th className="px-4 py-2.5 font-medium">Timestamp</th>
                    <th className="px-4 py-2.5 font-medium">Device</th>
                    <th className="px-4 py-2.5 font-medium">Browser</th>
                    <th className="px-4 py-2.5 font-medium">OS</th>
                    <th className="px-4 py-2.5 font-medium">Referrer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E5]">
                  {analytics.recentActivity.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-[#737373]">
                        No recent clicks recorded yet.
                      </td>
                    </tr>
                  ) : (
                    analytics.recentActivity.map((event) => (
                      <tr key={event.id}>
                        <td className="whitespace-nowrap px-4 py-2.5 text-[#171717]">
                          {format(new Date(event.createdAt), 'MMM d, yyyy HH:mm:ss')}
                        </td>
                        <td className="px-4 py-2.5 text-[#737373]">{event.device}</td>
                        <td className="px-4 py-2.5 text-[#737373]">{event.browser}</td>
                        <td className="px-4 py-2.5 text-[#737373]">{event.operatingSystem}</td>
                        <td className="px-4 py-2.5 text-[#737373]">{event.referrer}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Privacy Disclosure */}
          <div className="card flex items-start gap-3 p-4">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
            <div className="text-xs leading-relaxed text-[#737373]">
              <span className="font-semibold text-[#171717]">Privacy-Conscious Analytics: </span>
              {analytics.privacy.explanation}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
