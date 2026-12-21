import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LandingPage } from '../pages/LandingPage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { StatusBadge } from '../components/StatusBadge';
import { AuthProvider } from '../hooks/useAuth';

beforeEach(() => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: false,
    status: 401,
    headers: { get: () => 'application/json' },
    json: async () => ({ error: 'Not logged in' }),
  });
});

describe('Linkora Frontend Components', () => {
  it('renders the LandingPage hero heading, subtitle, and URL shortener form', async () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Shorten links. Understand every click.')).toBeInTheDocument();
    });

    expect(
      screen.getByText(
        'Create smart, secure, and trackable links with powerful analytics and easy management.'
      )
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Long URL to shorten')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Shorten URL' })).toBeInTheDocument();
  });

  it('renders Login and Register pages cleanly', async () => {
    const { unmount } = render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Sign in to your account')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    unmount();

    render(
      <AuthProvider>
        <MemoryRouter>
          <RegisterPage />
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Create your account')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Create Account' })).toBeInTheDocument();
  });

  it('renders all 5 link status labels accurately', () => {
    const { rerender } = render(<StatusBadge status="ACTIVE" />);
    expect(screen.getByText('Active')).toBeInTheDocument();

    rerender(<StatusBadge status="SCHEDULED" />);
    expect(screen.getByText('Scheduled')).toBeInTheDocument();

    rerender(<StatusBadge status="EXPIRED" />);
    expect(screen.getByText('Expired')).toBeInTheDocument();

    rerender(<StatusBadge status="PAUSED" />);
    expect(screen.getByText('Paused')).toBeInTheDocument();

    rerender(<StatusBadge status="CLICK_LIMIT_REACHED" />);
    expect(screen.getByText('Click limit reached')).toBeInTheDocument();
  });
});
