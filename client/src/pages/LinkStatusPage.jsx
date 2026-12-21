import React from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';

const REASON_MESSAGES = {
  not_found: {
    title: 'Short link not found',
    description: 'This Linkora short URL does not exist or may have been deleted by its owner.',
  },
  expired: {
    title: 'This link has expired',
    description: 'The expiration window for this short URL has passed, so redirects are disabled.',
  },
  scheduled: {
    title: 'This link is not active yet',
    description: 'The owner has scheduled this link to activate at a future date and time.',
  },
  paused: {
    title: 'This link is paused',
    description: 'Redirects for this link have been temporarily paused by its owner.',
  },
  click_limit_reached: {
    title: 'Click limit reached',
    description: 'This short link has reached the maximum number of clicks allowed.',
  },
};

export function LinkStatusPage() {
  const { shortCode } = useParams();
  const [searchParams] = useSearchParams();
  const reason = searchParams.get('reason') || 'not_found';
  const info = REASON_MESSAGES[reason] || REASON_MESSAGES.not_found;

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#FAFAFA] px-4 py-12">
      <div className="mx-auto w-full max-w-md rounded-lg border border-[#E5E5E5] bg-white p-6 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-md border border-[#E5E5E5] bg-[#FAFAFA] text-[#D97706]">
          <AlertCircle className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-[#171717]">{info.title}</h1>
        <p className="mt-2 text-sm text-[#737373]">{info.description}</p>
        {shortCode && (
          <div className="mt-3 inline-block rounded bg-[#FAFAFA] px-2.5 py-1 text-xs font-medium text-[#737373] ring-1 ring-[#E5E5E5]">
            /{shortCode}
          </div>
        )}
        <div className="mt-6">
          <Link to="/" className="btn-primary text-xs">
            Back to Linkora Home
          </Link>
        </div>
      </div>
    </div>
  );
}
