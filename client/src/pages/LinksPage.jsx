import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  ExternalLink,
  BarChart3,
  QrCode,
  Pencil,
  Trash2,
  Pause,
  Play,
  HeartPulse,
  FolderPlus,
  Lock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { format } from 'date-fns';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { CopyButton } from '../components/CopyButton';
import { QrModal } from '../components/QrModal';
import { EditLinkModal } from '../components/EditLinkModal';

export function LinksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [links, setLinks] = useState([]);
  const [summary, setSummary] = useState({
    totalLinks: 0,
    totalClicks: 0,
    activeLinks: 0,
    expiredLinks: 0,
  });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, totalItems: 0, totalPages: 1 });
  const [collections, setCollections] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [collectionFilter, setCollectionFilter] = useState(searchParams.get('collectionId') || 'ALL');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [qrLink, setQrLink] = useState(null);
  const [editLink, setEditLink] = useState(null);
  const [checkingHealthId, setCheckingHealthId] = useState(null);

  // Collection management state
  const [newCollectionName, setNewCollectionName] = useState('');
  const [renamingId, setRenamingId] = useState(null);
  const [renamingValue, setRenamingValue] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [linksRes, colRes] = await Promise.all([
        api.listLinks({
          search,
          status: statusFilter,
          collectionId: collectionFilter,
          sortBy,
          sortOrder,
          page,
          limit: 10,
        }),
        api.listCollections(),
      ]);
      setLinks(linksRes.items);
      setSummary(linksRes.summary);
      setPagination(linksRes.pagination);
      setCollections(colRes.collections);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load links' });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, collectionFilter, sortBy, sortOrder, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleTogglePause = async (link) => {
    try {
      const updated = await api.updateLink(link.id, { isActive: !link.isActive });
      setLinks((prev) => prev.map((l) => (l.id === link.id ? updated.link : l)));
      setFeedback({
        type: 'success',
        text: updated.link.isActive ? 'Link resumed' : 'Link paused',
      });
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleDeleteLink = async (link) => {
    if (!window.confirm(`Delete short link "${link.shortCode}"? This cannot be undone.`)) return;
    try {
      await api.deleteLink(link.id);
      setFeedback({ type: 'success', text: `Deleted /${link.shortCode}` });
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleHealthCheck = async (link) => {
    setCheckingHealthId(link.id);
    setFeedback({ type: '', text: '' });
    try {
      const res = await api.checkHealth(link.id);
      setLinks((prev) =>
        prev.map((l) => (l.id === link.id ? { ...l, latestHealthCheck: res.healthCheck } : l))
      );
      const hc = res.healthCheck;
      setFeedback({
        type: hc.status === 'REACHABLE' ? 'success' : 'error',
        text:
          hc.status === 'REACHABLE'
            ? `/${link.shortCode} destination is reachable (HTTP ${hc.httpStatus})`
            : `/${link.shortCode} health check: ${hc.errorMessage || 'Unreachable'}`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setCheckingHealthId(null);
    }
  };

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;
    try {
      await api.createCollection(newCollectionName.trim());
      setNewCollectionName('');
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleRenameCollection = async (id) => {
    if (!renamingValue.trim()) return;
    try {
      await api.renameCollection(id, renamingValue.trim());
      setRenamingId(null);
      setRenamingValue('');
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleDeleteCollection = async (col) => {
    if (!window.confirm(`Delete collection "${col.name}"? Links inside will remain active.`)) return;
    try {
      await api.deleteCollection(col.id);
      if (collectionFilter === col.id) {
        setCollectionFilter('ALL');
        setSearchParams({});
      }
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const selectCollection = (id) => {
    setCollectionFilter(id);
    setPage(1);
    if (id === 'ALL') {
      setSearchParams({});
    } else {
      setSearchParams({ collectionId: id });
    }
  };

  return (
    <DashboardLayout
      title="Manage Links"
      subtitle="Search, filter, organize collections, and monitor link health"
    >
      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card px-4 py-3">
          <div className="text-xs text-[#737373]">Total Links</div>
          <div className="mt-1 text-lg font-semibold">{summary.totalLinks}</div>
        </div>
        <div className="card px-4 py-3">
          <div className="text-xs text-[#737373]">Total Clicks</div>
          <div className="mt-1 text-lg font-semibold text-[#2563EB]">{summary.totalClicks}</div>
        </div>
        <div className="card px-4 py-3">
          <div className="text-xs text-[#737373]">Active</div>
          <div className="mt-1 text-lg font-semibold text-[#16A34A]">{summary.activeLinks}</div>
        </div>
        <div className="card px-4 py-3">
          <div className="text-xs text-[#737373]">Expired</div>
          <div className="mt-1 text-lg font-semibold text-[#DC2626]">{summary.expiredLinks}</div>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`mt-4 rounded-md border px-3.5 py-2.5 text-xs ${
            feedback.type === 'error'
              ? 'border-[#DC2626]/20 bg-[#DC2626]/5 text-[#DC2626]'
              : 'border-[#16A34A]/20 bg-[#16A34A]/5 text-[#16A34A]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Collections Sidebar */}
        <div className="card-white h-fit p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#737373]">
            Collections
          </h2>

          <div className="mt-3 space-y-1">
            <button
              type="button"
              onClick={() => selectCollection('ALL')}
              className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs font-medium ${
                collectionFilter === 'ALL'
                  ? 'bg-[#2563EB]/10 text-[#2563EB]'
                  : 'text-[#171717] hover:bg-[#FAFAFA]'
              }`}
            >
              <span>All Links</span>
              <span>{summary.totalLinks}</span>
            </button>

            <button
              type="button"
              onClick={() => selectCollection('NONE')}
              className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs font-medium ${
                collectionFilter === 'NONE'
                  ? 'bg-[#2563EB]/10 text-[#2563EB]'
                  : 'text-[#737373] hover:bg-[#FAFAFA]'
              }`}
            >
              <span>Uncategorized</span>
            </button>

            {collections.map((col) => (
              <div
                key={col.id}
                className={`group flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs ${
                  collectionFilter === col.id
                    ? 'bg-[#2563EB]/10 text-[#2563EB]'
                    : 'text-[#171717] hover:bg-[#FAFAFA]'
                }`}
              >
                {renamingId === col.id ? (
                  <div className="flex w-full items-center gap-1">
                    <input
                      type="text"
                      className="input-field py-1 text-xs"
                      value={renamingValue}
                      onChange={(e) => setRenamingValue(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => handleRenameCollection(col.id)}
                      className="text-xs font-medium text-[#2563EB]"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => selectCollection(col.id)}
                      className="flex flex-1 items-center justify-between truncate text-left font-medium"
                    >
                      <span className="truncate">{col.name}</span>
                      <span className="ml-2 text-[#737373]">{col.linkCount}</span>
                    </button>
                    <div className="ml-1.5 flex items-center gap-1 opacity-70 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(col.id);
                          setRenamingValue(col.name);
                        }}
                        className="p-0.5 text-[#737373] hover:text-[#171717]"
                        title="Rename collection"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCollection(col)}
                        className="p-0.5 text-[#737373] hover:text-[#DC2626]"
                        title="Delete collection"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateCollection} className="mt-4 border-t border-[#E5E5E5] pt-3">
            <label className="mb-1.5 block text-[11px] font-medium text-[#737373]">
              New Collection
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                className="input-field py-1.5 text-xs"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                placeholder="e.g. Portfolio"
              />
              <button
                type="submit"
                className="btn-secondary shrink-0 px-2.5 py-1.5 text-xs"
                title="Add collection"
              >
                <FolderPlus className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>
        </div>

        {/* Links Table Column */}
        <div className="space-y-4 lg:col-span-3">
          {/* Search & Filter Controls */}
          <div className="card-white flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#737373]" />
              <input
                type="text"
                className="input-field pl-9"
                placeholder="Search by title, alias, or URL..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              className="input-field sm:w-40"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="EXPIRED">Expired</option>
              <option value="PAUSED">Paused</option>
              <option value="CLICK_LIMIT_REACHED">Click Limit Reached</option>
            </select>

            <select
              className="input-field sm:w-44"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [by, order] = e.target.value.split(':');
                setSortBy(by);
                setSortOrder(order);
                setPage(1);
              }}
              aria-label="Sort links"
            >
              <option value="createdAt:desc">Newest first</option>
              <option value="createdAt:asc">Oldest first</option>
              <option value="totalClicks:desc">Most clicks</option>
              <option value="totalClicks:asc">Fewest clicks</option>
              <option value="title:asc">Title (A–Z)</option>
            </select>
          </div>

          {/* Table */}
          <div className="card-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5E5E5] bg-[#FAFAFA] text-xs font-medium text-[#737373]">
                    <th className="px-4 py-3">Title &amp; Short URL</th>
                    <th className="px-4 py-3">Destination</th>
                    <th className="px-4 py-3">Clicks</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E5]">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-xs text-[#737373]">
                        Loading links...
                      </td>
                    </tr>
                  ) : links.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-xs text-[#737373]">
                        No links match the current filters.
                      </td>
                    </tr>
                  ) : (
                    links.map((link) => (
                      <tr key={link.id} className="hover:bg-[#FAFAFA]/60">
                        <td className="px-4 py-3 align-top">
                          <div className="flex items-center gap-1.5 font-medium text-[#171717]">
                            <span className="max-w-[180px] truncate">
                              {link.title || link.shortCode}
                            </span>
                            {link.hasPassword && (
                              <Lock className="h-3.5 w-3.5 text-[#737373]" title="Password protected" />
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5">
                            <a
                              href={link.shortUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-medium text-[#2563EB] hover:underline"
                            >
                              /{link.shortCode}
                            </a>
                            {link.collection && (
                              <span className="rounded bg-[#FAFAFA] px-1.5 py-0.5 text-[10px] text-[#737373] ring-1 ring-[#E5E5E5]">
                                {link.collection.name}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="max-w-[220px] px-4 py-3 align-top">
                          <div className="truncate text-xs text-[#737373]" title={link.originalUrl}>
                            {link.originalUrl}
                          </div>
                          {link.latestHealthCheck && (
                            <div
                              className={`mt-1 text-[11px] ${
                                link.latestHealthCheck.status === 'REACHABLE'
                                  ? 'text-[#16A34A]'
                                  : 'text-[#DC2626]'
                              }`}
                            >
                              Health: {link.latestHealthCheck.status}
                              {link.latestHealthCheck.httpStatus
                                ? ` (${link.latestHealthCheck.httpStatus})`
                                : ''}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3 align-top text-xs font-medium text-[#171717]">
                          {link.totalClicks}
                          {link.maxClicks ? ` / ${link.maxClicks}` : ''}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 align-top text-xs text-[#737373]">
                          {format(new Date(link.createdAt), 'MMM d, yyyy')}
                        </td>

                        <td className="px-4 py-3 align-top">
                          <StatusBadge status={link.status} />
                        </td>

                        <td className="px-4 py-3 align-top">
                          <div className="flex flex-wrap justify-end gap-1">
                            <CopyButton text={link.shortUrl} label="" className="px-2 py-1" />
                            <a
                              href={link.shortUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="btn-secondary px-2 py-1 text-xs"
                              title="Open link"
                            >
                              <ExternalLink className="h-3.5 w-3.5 text-[#737373]" />
                            </a>
                            <Link
                              to={`/links/${link.id}/analytics`}
                              className="btn-secondary px-2 py-1 text-xs"
                              title="View analytics"
                            >
                              <BarChart3 className="h-3.5 w-3.5 text-[#737373]" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setQrLink(link)}
                              className="btn-secondary px-2 py-1 text-xs"
                              title="Generate QR code"
                            >
                              <QrCode className="h-3.5 w-3.5 text-[#737373]" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditLink(link)}
                              className="btn-secondary px-2 py-1 text-xs"
                              title="Edit link"
                            >
                              <Pencil className="h-3.5 w-3.5 text-[#737373]" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTogglePause(link)}
                              className="btn-secondary px-2 py-1 text-xs"
                              title={link.isActive ? 'Pause link' : 'Resume link'}
                            >
                              {link.isActive ? (
                                <Pause className="h-3.5 w-3.5 text-[#D97706]" />
                              ) : (
                                <Play className="h-3.5 w-3.5 text-[#16A34A]" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={checkingHealthId === link.id}
                              onClick={() => handleHealthCheck(link)}
                              className="btn-secondary px-2 py-1 text-xs"
                              title="Run Link Health Monitor check"
                            >
                              <HeartPulse
                                className={`h-3.5 w-3.5 ${
                                  checkingHealthId === link.id
                                    ? 'animate-pulse text-[#2563EB]'
                                    : 'text-[#737373]'
                                }`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteLink(link)}
                              className="btn-secondary px-2 py-1 text-xs hover:border-[#DC2626]/30"
                              title="Delete link"
                            >
                              <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[#E5E5E5] px-4 py-3 text-xs text-[#737373]">
                <span>
                  Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} links)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="btn-secondary px-2.5 py-1 text-xs"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="btn-secondary px-2.5 py-1 text-xs"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {qrLink && <QrModal link={qrLink} onClose={() => setQrLink(null)} />}
      {editLink && (
        <EditLinkModal
          link={editLink}
          collections={collections}
          onClose={() => setEditLink(null)}
          onSaved={() => {
            setFeedback({ type: 'success', text: 'Link updated successfully' });
            loadData();
          }}
        />
      )}
    </DashboardLayout>
  );
}
