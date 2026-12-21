import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login({ email: email.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed');
    } finally {
      setLoading(false);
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
          <h1 className="text-lg font-semibold text-[#171717]">Sign in to your account</h1>
          <p className="mt-1 text-xs text-[#737373]">
            Access your shortened links, analytics, and collections.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div className="rounded-md border border-[#DC2626]/20 bg-[#DC2626]/5 px-3 py-2 text-xs text-[#DC2626]">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="mb-1 block text-xs font-medium text-[#171717]">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1 block text-xs font-medium text-[#171717]">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-[#737373]">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-medium text-[#2563EB] hover:underline">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
