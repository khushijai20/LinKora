import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Link2,
  ListFilter,
  BarChart3,
  QrCode,
  Tag,
  FileSpreadsheet,
  Settings,
  LogOut,
  Menu,
  X,
  Plus,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/shorten', label: 'Shorten URL', icon: Link2 },
  { to: '/links', label: 'Manage Links', icon: ListFilter },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/qr', label: 'QR Generator', icon: QrCode },
  { to: '/utm', label: 'UTM Builder', icon: Tag },
  { to: '/bulk', label: 'Bulk Shortener', icon: FileSpreadsheet },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function DashboardLayout({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-[#FAFAFA] px-3 py-4">
      <div>
        <Link to="/" className="mb-6 flex items-center gap-2 px-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#2563EB] text-xs font-bold text-white">
            L
          </span>
          <span className="text-base font-semibold tracking-tight text-[#171717]">Linkora</span>
        </Link>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-white text-[#171717] shadow-sm ring-1 ring-[#E5E5E5]'
                      : 'text-[#737373] hover:bg-white/70 hover:text-[#171717]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#E5E5E5] pt-4">
        <div className="mb-3 px-2.5">
          <div className="truncate text-sm font-medium text-[#171717]">{user?.name}</div>
          <div className="truncate text-xs text-[#737373]">{user?.email}</div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-[#737373] transition-colors hover:bg-white hover:text-[#DC2626]"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-white text-[#171717]">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-[#E5E5E5] lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/30" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64 border-r border-[#E5E5E5] bg-[#FAFAFA]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1 text-[#737373] hover:text-[#171717]"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#E5E5E5] bg-white px-4 py-3 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md border border-[#E5E5E5] p-1.5 text-[#737373] hover:text-[#171717] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-[#171717]">{title}</h1>
              {subtitle && <p className="text-xs text-[#737373]">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {actions}
            <Link to="/shorten" className="btn-primary text-xs sm:text-sm">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">New Link</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
