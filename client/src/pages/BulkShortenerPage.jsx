import React, { useEffect, useState } from 'react';
import Papa from 'papaparse';
import { Upload, Download, FileSpreadsheet } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import { CopyButton } from '../components/CopyButton';

const MAX_FILE_BYTES = 1024 * 1024; // 1 MB
const MAX_ROWS = 200;

export function BulkShortenerPage() {
  const [collections, setCollections] = useState([]);
  const [collectionId, setCollectionId] = useState('');
  const [parsedRows, setParsedRows] = useState([]);
  const [fileName, setFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bulkResult, setBulkResult] = useState(null);

  useEffect(() => {
    api
      .listCollections()
      .then((res) => setCollections(res.collections || []))
      .catch(() => {});
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setError('');
    setBulkResult(null);
    setParsedRows([]);
    setFileName('');

    if (!file) return;

    if (file.size > MAX_FILE_BYTES) {
      setError('CSV file exceeds the 1 MB maximum size limit.');
      return;
    }

    setFileName(file.name);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const raw = results.data || [];
        if (raw.length === 0) {
          setError('CSV file contains no rows.');
          return;
        }
        if (raw.length > MAX_ROWS) {
          setError(`CSV contains ${raw.length} rows. Maximum allowed per upload is ${MAX_ROWS} rows.`);
          return;
        }

        const mapped = raw.map((row) => ({
          originalUrl: String(
            row.originalUrl || row.url || row.URL || row.original_url || row.destination || ''
          ).trim(),
          customAlias: String(
            row.customAlias || row.alias || row.custom_alias || ''
          ).trim(),
          title: String(row.title || row.Title || '').trim(),
        }));

        setParsedRows(mapped);
      },
      error: (parseErr) => {
        setError(`Failed to parse CSV: ${parseErr.message}`);
      },
    });
  };

  const handleProcessBulk = async () => {
    if (parsedRows.length === 0) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await api.bulkShorten({
        rows: parsedRows,
        collectionId: collectionId || null,
      });
      setBulkResult(res);
    } catch (err) {
      setError(err.message || 'Bulk shortening failed');
    } finally {
      setSubmitting(false);
    }
  };

  const downloadTemplate = () => {
    const template = [
      'originalUrl,customAlias,title',
      'https://example.com/docs/getting-started,docs-start,Getting Started Docs',
      'https://example.com/blog/release-notes,,Release Notes',
    ].join('\n');
    const blob = new Blob([template], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'linkora-bulk-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadResultsCsv = () => {
    if (!bulkResult?.results) return;
    const csv = Papa.unparse(
      bulkResult.results.map((r) => ({
        rowNumber: r.rowNumber,
        status: r.status,
        title: r.title || '',
        originalUrl: r.originalUrl,
        shortUrl: r.shortUrl || '',
        shortCode: r.shortCode || '',
        error: r.error || '',
      }))
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'linkora-bulk-results.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout
      title="Bulk URL Shortener"
      subtitle="Upload a CSV file to shorten up to 200 URLs at once with row-level validation"
      actions={
        <button type="button" onClick={downloadTemplate} className="btn-secondary text-xs">
          <Download className="h-3.5 w-3.5" />
          CSV Template
        </button>
      }
    >
      <div className="card-white p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <label
              htmlFor="csv-upload"
              className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#E5E5E5] bg-[#FAFAFA] px-4 py-8 text-center transition-colors hover:border-[#2563EB]"
            >
              <Upload className="h-6 w-6 text-[#737373]" />
              <span className="mt-2 text-sm font-medium text-[#171717]">
                {fileName || 'Choose a CSV file to upload'}
              </span>
              <span className="mt-1 text-xs text-[#737373]">
                Columns: originalUrl (required), customAlias (optional), title (optional). Max 200 rows / 1 MB.
              </span>
              <input
                id="csv-upload"
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex flex-col justify-between rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-4">
            <div>
              <label htmlFor="bulk-collection" className="mb-1 block text-xs font-medium text-[#171717]">
                Assign to Collection (optional)
              </label>
              <select
                id="bulk-collection"
                className="input-field bg-white"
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

              <div className="mt-3 flex items-center gap-2 text-xs text-[#737373]">
                <FileSpreadsheet className="h-4 w-4" />
                <span>{parsedRows.length} rows parsed and ready</span>
              </div>
            </div>

            <button
              type="button"
              disabled={parsedRows.length === 0 || submitting}
              onClick={handleProcessBulk}
              className="btn-primary mt-4 w-full"
            >
              {submitting ? 'Processing...' : `Shorten ${parsedRows.length || ''} URLs`}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-md border border-[#DC2626]/20 bg-[#DC2626]/5 px-4 py-2.5 text-xs text-[#DC2626]">
            {error}
          </div>
        )}
      </div>

      {bulkResult && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4 text-sm">
              <span className="font-medium text-[#171717]">Processed: {bulkResult.total}</span>
              <span className="font-medium text-[#16A34A]">Succeeded: {bulkResult.successCount}</span>
              <span className="font-medium text-[#DC2626]">Failed: {bulkResult.failureCount}</span>
            </div>
            <button type="button" onClick={downloadResultsCsv} className="btn-secondary text-xs">
              <Download className="h-3.5 w-3.5" />
              Download Results CSV
            </button>
          </div>

          <div className="card-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E5E5] bg-[#FAFAFA] text-[#737373]">
                    <th className="px-4 py-2.5 font-medium">Row</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 font-medium">Original URL</th>
                    <th className="px-4 py-2.5 font-medium">Short URL / Error</th>
                    <th className="px-4 py-2.5 text-right font-medium">Copy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E5]">
                  {bulkResult.results.map((row) => (
                    <tr key={row.rowNumber}>
                      <td className="px-4 py-2.5 text-[#737373]">#{row.rowNumber}</td>
                      <td className="px-4 py-2.5">
                        {row.status === 'success' ? (
                          <span className="rounded border border-[#16A34A]/25 bg-[#16A34A]/10 px-2 py-0.5 text-[11px] font-medium text-[#16A34A]">
                            Success
                          </span>
                        ) : (
                          <span className="rounded border border-[#DC2626]/25 bg-[#DC2626]/10 px-2 py-0.5 text-[11px] font-medium text-[#DC2626]">
                            Failed
                          </span>
                        )}
                      </td>
                      <td className="max-w-xs truncate px-4 py-2.5 text-[#737373]">
                        {row.originalUrl || '(empty)'}
                      </td>
                      <td className="px-4 py-2.5">
                        {row.status === 'success' ? (
                          <a
                            href={row.shortUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium text-[#2563EB] hover:underline"
                          >
                            {row.shortUrl}
                          </a>
                        ) : (
                          <span className="text-[#DC2626]">{row.error}</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {row.shortUrl && <CopyButton text={row.shortUrl} label="" className="px-2 py-1" />}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
