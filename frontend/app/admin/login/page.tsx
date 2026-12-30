'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';
import { api, setToken } from '@/lib/api';
import { useTheme } from '@/components/ThemeProvider';

export default function AdminLoginPage() {
  const router = useRouter();
  const { settings } = useTheme();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post<{ token: string }>('/auth/login', { username, password });
      setToken(res.token);
      router.push('/admin');
    } catch {
      setError('Invalid username or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--g1-surface-low)] p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--g1-primary)] font-display text-2xl text-white shadow-sm">
            {(settings?.logoText || 'G').charAt(0).toUpperCase()}
          </div>
          <h1 className="font-display text-2xl text-[var(--g1-ink)]">
            Sign in to {settings?.logoText || 'Game'} Admin
          </h1>
          <p className="mt-1 text-center text-sm text-[var(--g1-ink-muted)]">
            Manage colors, branding, images and game rules.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--g1-border-soft)] bg-white p-6 shadow-sm">
          {error && (
            <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-[var(--g1-danger)]/30 bg-[var(--g1-danger-bg)] p-3 text-xs font-medium text-[var(--g1-danger-ink)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--g1-ink)]">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
                placeholder="admin"
                className="h-10 w-full rounded-lg border border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] px-3 text-sm text-[var(--g1-ink)] focus:border-[var(--g1-primary)] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--g1-ink)]">Password</label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="h-10 w-full rounded-lg border border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] px-3 pr-10 text-sm text-[var(--g1-ink)] focus:border-[var(--g1-primary)] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--g1-ink-secondary)] hover:text-[var(--g1-ink)]"
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[var(--g1-primary)] text-sm font-semibold text-white transition-colors hover:bg-[var(--g1-primary-deep)] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {loading ? 'Signing in…' : 'Sign in to Console'}
            </button>
          </form>
        </div>

        <div className="mt-5 flex items-center justify-center">
          <a
            href="/game"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--g1-ink-muted)] transition-colors hover:text-[var(--g1-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to the game
          </a>
        </div>
      </div>
    </div>
  );
}
