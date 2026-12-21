import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Lock,
  QrCode,
  CalendarClock,
  FolderKanban,
  ShieldCheck,
  ExternalLink,
  Tag,
  FileSpreadsheet,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { CopyButton } from '../components/CopyButton';

const FEATURES = [
  {
    icon: BarChart3,
    title: 'Privacy-First Analytics',
    description:
      'Track daily clicks, unique visitors, devices, browsers, OS, and referrers without storing full IP addresses.',
  },
  {
    icon: Lock,
    title: 'Password Protection',
    description:
      'Gate sensitive destinations with hashed passwords and rate-limited verification before redirecting.',
  },
  {
    icon: CalendarClock,
    title: 'Scheduling & Click Limits',
    description:
      'Set activation windows, expiration dates, and maximum click caps with automatic enforcement.',
  },
  {
    icon: QrCode,
    title: 'Instant QR Codes',
    description:
      'Every short link includes high-resolution PNG and vector SVG QR codes ready for print or web.',
  },
  {
    icon: Tag,
    title: 'UTM Campaign Builder',
    description:
      'Construct properly encoded UTM tracking URLs, save campaigns, and shorten them in one click.',
  },
  {
    icon: FolderKanban,
    title: 'Collections & Bulk CSV',
    description:
      'Organize links into folders, upload CSV batches, and verify destination reachability with SSRF-safe health checks.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Paste any long URL',
    description:
      'Enter an HTTP or HTTPS destination. Add an optional custom alias, password, schedule, or collection.',
  },
  {
    step: '02',
    title: 'Share link or QR code',
    description:
      'Copy your compact Linkora URL or download a crisp PNG/SVG QR code for campaigns, docs, or print.',
  },
  {
    step: '03',
    title: 'Measure & monitor',
    description:
      'Inspect real redirect events, export reports, pause links anytime, and check destination health.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdLink, setCreatedLink] = useState(null);

  const handleQuickShorten = async (e) => {
    e.preventDefault();
    setError('');
    setCreatedLink(null);
    setLoading(true);

    try {
      const data = await api.createLink({ originalUrl: url.trim() });
      setCreatedLink(data.link);
      setUrl('');
    } catch (err) {
      setError(err.message || 'Unable to shorten URL');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#171717]">
      {/* Navigation */}
      <header className="border-b border-[#E5E5E5] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#2563EB] text-xs font-bold text-white">
              L
            </span>
            <span className="text-base font-semibold tracking-tight">Linkora</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-[#737373] md:flex">
            <a href="#features" className="hover:text-[#171717]">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#171717]">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link to="/dashboard" className="btn-primary">
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b border-[#E5E5E5] bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <div className="mb-4 inline-flex items-center gap-1.5 rounded-md border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-1 text-xs font-medium text-[#737373]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB]" />
            Smart URL management &amp; privacy-conscious analytics
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-[#171717] sm:text-5xl">
            Shorten links. Understand every click.
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#737373] sm:text-lg">
            Create smart, secure, and trackable links with powerful analytics and easy management.
          </p>

          {/* Guest URL Shortener */}
          <form
            onSubmit={handleQuickShorten}
            className="mx-auto mt-8 flex max-w-2xl flex-col gap-2.5 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-2.5 sm:flex-row"
          >
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/products/software/development"
              aria-label="Long URL to shorten"
              className="input-field flex-1 bg-white"
            />
            <button type="submit" disabled={loading} className="btn-primary shrink-0 px-5">
              {loading ? 'Shortening...' : 'Shorten URL'}
            </button>
          </form>

          {!user && (
            <p className="mt-2.5 text-xs text-[#737373]">
              Guests can shorten up to 5 links per hour.{' '}
              <Link to="/register" className="font-medium text-[#2563EB] hover:underline">
                Create a free account
              </Link>{' '}
              for custom aliases, passwords, QR codes, and analytics.
            </p>
          )}

          {error && (
            <div className="mx-auto mt-4 max-w-2xl rounded-md border border-[#DC2626]/20 bg-[#DC2626]/5 px-4 py-2.5 text-left text-sm text-[#DC2626]">
              {error}
            </div>
          )}

          {createdLink && (
            <div className="mx-auto mt-5 flex max-w-2xl flex-col items-start justify-between gap-3 rounded-lg border border-[#E5E5E5] bg-white p-4 text-left sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-[#16A34A]">Short link ready</div>
                <a
                  href={createdLink.shortUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-0.5 block truncate text-sm font-semibold text-[#2563EB] hover:underline"
                >
                  {createdLink.shortUrl}
                </a>
                <div className="mt-0.5 truncate text-xs text-[#737373]">{createdLink.originalUrl}</div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <CopyButton text={createdLink.shortUrl} label="Copy" />
                <a
                  href={createdLink.shortUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open
                </a>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Product Explanation */}
      <section className="border-b border-[#E5E5E5] bg-[#FAFAFA] py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-lg border border-[#E5E5E5] bg-white p-5">
              <div className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                Built for Clarity
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#171717]">
                No cluttered dashboards or fabricated metrics. Every click count, breakdown, and link state reflects live database events.
              </p>
            </div>
            <div className="rounded-lg border border-[#E5E5E5] bg-white p-5">
              <div className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                Security First
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#171717]">
                Strict HTTP/HTTPS URL validation, bcrypt link passwords, rate-limited access gates, and SSRF-hardened destination checks.
              </p>
            </div>
            <div className="rounded-lg border border-[#E5E5E5] bg-white p-5">
              <div className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                Complete Toolkit
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#171717]">
                Combine custom aliases, UTM campaign tagging, bulk CSV imports, collections, and QR exports in a single workspace.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-b border-[#E5E5E5] bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-[#171717]">
              Everything needed to manage links with precision
            </h2>
            <p className="mt-2 text-sm text-[#737373]">
              Designed for developers, marketers, students, and teams who want reliable link infrastructure.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="card p-5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E5E5] bg-white text-[#2563EB]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-[#171717]">{feat.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#737373]">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-b border-[#E5E5E5] bg-[#FAFAFA] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-[#171717]">How It Works</h2>
            <p className="mt-2 text-sm text-[#737373]">
              Three straightforward steps from a raw URL to measurable performance.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((item) => (
              <div key={item.step} className="rounded-lg border border-[#E5E5E5] bg-white p-6">
                <div className="text-xs font-semibold text-[#2563EB]">STEP {item.step}</div>
                <h3 className="mt-2 text-base font-semibold text-[#171717]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#737373]">{item.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-lg border border-[#E5E5E5] bg-white p-6 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-base font-semibold text-[#171717]">Ready to organize your links?</h3>
              <p className="mt-1 text-sm text-[#737373]">
                Start managing links, QR codes, UTMs, and bulk imports in seconds.
              </p>
            </div>
            <Link to={user ? '/dashboard' : '/register'} className="btn-primary shrink-0">
              {user ? 'Open Workspace' : 'Create Free Account'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-[#737373] sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-[#2563EB] text-[10px] font-bold text-white">
              L
            </span>
            <span className="font-medium text-[#171717]">Linkora</span>
            <span>— Smart URL Shortener &amp; Link Management</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#features" className="hover:text-[#171717]">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#171717]">
              How It Works
            </a>
            <Link to="/login" className="hover:text-[#171717]">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-[#171717]">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
