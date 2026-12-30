'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Palette,
  Image as ImageIcon,
  Sliders,
  KeyRound,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import { api, clearToken, getToken } from '@/lib/api';
import { useTheme } from '@/components/ThemeProvider';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { label: 'Game Rules', href: '/admin/settings', icon: Sliders },
  { label: 'Branding & Colors', href: '/admin/branding', icon: Palette },
  { label: 'Product Images', href: '/admin/products', icon: ImageIcon },
  { label: 'Account', href: '/admin/account', icon: KeyRound },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { settings } = useTheme();
  const [checking, setChecking] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [username, setUsername] = useState('');

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace('/admin/login');
      return;
    }
    api
      .get<{ username: string }>('/auth/me', true)
      .then((me) => {
        setUsername(me.username);
        setChecking(false);
      })
      .catch(() => {
        clearToken();
        router.replace('/admin/login');
      });
  }, [router]);

  const handleSignOut = () => {
    clearToken();
    router.push('/admin/login');
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--g1-surface-low)]">
        <p className="text-sm text-[var(--g1-ink-muted)]">Checking session…</p>
      </div>
    );
  }

  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));

  const sidebar = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-[var(--g1-border-soft)] px-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--g1-primary)] font-display text-lg leading-none text-white shadow-xs">
          {(settings?.logoText || 'G').charAt(0).toUpperCase()}
        </div>
        <div className="leading-none">
          <span className="block font-display text-base tracking-wide text-[var(--g1-ink)]">
            {(settings?.logoText || 'Game1').toUpperCase()}
          </span>
          <span className="mt-0.5 block text-[11px] font-medium text-[var(--g1-ink-muted)]">Admin Console</span>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                active ? 'bg-[var(--g1-primary-container)] font-semibold text-[var(--g1-primary-deep)]' : 'text-[var(--g1-ink-muted)] hover:bg-[var(--g1-surface-container)] hover:text-[var(--g1-ink)]'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[var(--g1-primary)]' : 'text-[var(--g1-ink-secondary)]'}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[var(--g1-border-soft)] p-3">
        <Link
          href="/game"
          className="mb-1 flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[var(--g1-ink-muted)] hover:bg-[var(--g1-surface-container)] hover:text-[var(--g1-ink)]"
        >
          <ExternalLink className="h-4 w-4 shrink-0" />
          View game
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[var(--g1-ink-muted)] transition-colors hover:bg-[var(--g1-danger-bg)]/60 hover:text-[var(--g1-danger-ink)]"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--g1-surface-low)] text-[var(--g1-ink)]">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-[var(--g1-border-soft)] lg:block">
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full w-64 shadow-xl">{sidebar}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[var(--g1-border-soft)] bg-white/95 px-4 backdrop-blur-sm lg:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-[var(--g1-ink-muted)] hover:bg-[var(--g1-surface-container)] lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-medium text-[var(--g1-ink-muted)]">Signed in as {username}</span>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="hidden rounded-lg p-2 text-[var(--g1-ink-muted)] hover:bg-[var(--g1-surface-container)]"
          >
            <X className="h-5 w-5" />
          </button>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
