import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed');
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
          <h1 className="text-lg font-semibold text-[#171717]">Create your account</h1>
          <p className="mt-1 text-xs text-[#737373]">
            Start shortening, protecting, and analyzing your links.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div className="rounded-md border border-[#DC2626]/20 bg-[#DC2626]/5 px-3 py-2 text-xs text-[#DC2626]">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="reg-name" className="mb-1 block text-xs font-medium text-[#171717]">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                className="input-field"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Morgan"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="mb-1 block text-xs font-medium text-[#171717]">
                Email address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="email"
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.com"
              />
            </div>

            <div>
              <label htmlFor="reg-password" className="mb-1 block text-xs font-medium text-[#171717]">
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </div>

            <div>
              <label htmlFor="reg-confirm" className="mb-1 block text-xs font-medium text-[#171717]">
                Confirm password
              </label>
              <input
                id="reg-confirm"
                type="password"
                required
                autoComplete="new-password"
                className="input-field"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-[#737373]">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[#2563EB] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
