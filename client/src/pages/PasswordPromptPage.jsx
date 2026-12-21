import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { api } from '../services/api';

export function PasswordPromptPage() {
  const { shortCode } = useParams();
  const [meta, setMeta] = useState(null);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getPublicLinkMeta(shortCode)
      .then((data) => setMeta(data))
      .catch((err) => setError(err.message || 'Link is unavailable'))
      .finally(() => setLoading(false));
  }, [shortCode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.verifyLinkPassword(shortCode, password);
      window.location.href = res.redirectUrl;
    } catch (err) {
      setError(err.message || 'Incorrect password');
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#FAFAFA] px-4 py-12">
      <div className="mx-auto w-full max-w-sm">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#2563EB] text-xs font-bold text-white">
            L
          </span>
          <span className="text-lg font-semibold tracking-tight text-[#171717]">Linkora</span>
        </Link>

        <div className="rounded-lg border border-[#E5E5E5] bg-white p-6">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-[#E5E5E5] bg-[#FAFAFA] text-[#171717]">
            <Lock className="h-5 w-5" />
          </div>

          <h1 className="text-base font-semibold text-[#171717]">Password-Protected Link</h1>
          <p className="mt-1 text-xs text-[#737373]">
            {meta?.title
              ? `Enter the password to access "${meta.title}" (/${shortCode}).`
              : `Enter the password to continue to /${shortCode}.`}
          </p>

          {loading ? (
            <p className="mt-5 text-xs text-[#737373]">Checking link...</p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="rounded-md border border-[#DC2626]/20 bg-[#DC2626]/5 px-3 py-2 text-xs text-[#DC2626]">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="access-password" className="mb-1 block text-xs font-medium text-[#171717]">
                  Password
                </label>
                <input
                  id="access-password"
                  type="password"
                  required
                  className="input-field"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter link password"
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? 'Verifying...' : 'Unlock Destination'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
