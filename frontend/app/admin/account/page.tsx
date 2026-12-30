'use client';

import { useState } from 'react';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { api } from '@/lib/api';

export default function AccountPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaved(false);

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    setSaving(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword }, true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: any) {
      setError(err.message || 'Could not change password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-md space-y-6">
      <div>
        <h1 className="font-display text-2xl text-[var(--g1-ink)]">Account</h1>
        <p className="mt-1 text-sm text-[var(--g1-ink-muted)]">Change your admin password.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-[var(--g1-border-soft)] bg-white p-6">
        {error && (
          <div className="rounded-lg border border-[var(--g1-danger)]/30 bg-[var(--g1-danger-bg)] p-3 text-xs font-medium text-[var(--g1-danger-ink)]">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--g1-ink)]">Current password</label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            className="h-10 w-full rounded-lg border border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] px-3 text-sm focus:border-[var(--g1-primary)] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--g1-ink)]">New password</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={6}
            className="h-10 w-full rounded-lg border border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] px-3 text-sm focus:border-[var(--g1-primary)] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--g1-ink)]">Confirm new password</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={6}
            className="h-10 w-full rounded-lg border border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] px-3 text-sm focus:border-[var(--g1-primary)] focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--g1-primary)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--g1-primary-deep)] disabled:opacity-60"
        >
          <KeyRound className="h-4 w-4" />
          {saving ? 'Updating…' : 'Update Password'}
        </button>
        {saved && (
          <span className="ml-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--g1-success)]">
            <CheckCircle2 className="h-4 w-4" /> Updated
          </span>
        )}
      </form>
    </div>
  );
}
