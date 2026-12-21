import React, { useState } from 'react';
import { format } from 'date-fns';
import { ShieldCheck } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/api';

export function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const payload = { name: name.trim() };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }
      const res = await api.updateProfile(payload);
      setUser(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setSuccess('Profile settings updated');
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Settings"
      subtitle="Manage your account details, password, and privacy defaults"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleSave} className="card-white space-y-4 p-6 lg:col-span-2">
          <h2 className="text-sm font-semibold text-[#171717]">Account Profile</h2>

          {error && (
            <div className="rounded-md border border-[#DC2626]/20 bg-[#DC2626]/5 px-3.5 py-2.5 text-xs text-[#DC2626]">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-md border border-[#16A34A]/20 bg-[#16A34A]/5 px-3.5 py-2.5 text-xs text-[#16A34A]">
              {success}
            </div>
          )}

          <div>
            <label htmlFor="settings-name" className="mb-1 block text-xs font-medium text-[#171717]">
              Full Name
            </label>
            <input
              id="settings-name"
              type="text"
              required
              className="input-field"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#171717]">Email Address</label>
            <input type="email" disabled className="input-field" value={user?.email || ''} />
          </div>

          <div className="border-t border-[#E5E5E5] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#737373]">
              Change Password (Optional)
            </h3>

            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cur-pass" className="mb-1 block text-xs font-medium text-[#171717]">
                  Current Password
                </label>
                <input
                  id="cur-pass"
                  type="password"
                  className="input-field"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="new-pass" className="mb-1 block text-xs font-medium text-[#171717]">
                  New Password
                </label>
                <input
                  id="new-pass"
                  type="password"
                  minLength={8}
                  className="input-field"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 characters"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#E5E5E5] pt-4">
            <button type="button" onClick={logout} className="btn-danger text-xs">
              Sign Out
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#171717]">
              <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
              <span>Security &amp; Privacy</span>
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#737373]">
              <li>• Sessions are stored in HTTP-only cookies signed with JWT.</li>
              <li>• Account and link passwords are hashed using bcrypt.</li>
              <li>• Visitor IP addresses are never stored in full.</li>
              <li>
                • Member since{' '}
                {user?.createdAt ? format(new Date(user.createdAt), 'MMM d, yyyy') : '—'}.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
