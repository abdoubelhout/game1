'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Clock3, Gamepad2, Trophy, XCircle } from 'lucide-react';
import { api } from '@/lib/api';

interface DashboardStats {
  totalGames: number;
  wins: number;
  losses: number;
  winRate: number;
  avgAttempts: number;
  avgDurationSeconds: number;
  daily: { day: string; wins: number; losses: number }[];
}

function StatCard({
  icon: Icon,
  label,
  value,
  tone = 'default',
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  tone?: 'default' | 'success' | 'danger';
}) {
  const toneClasses =
    tone === 'success'
      ? 'bg-[var(--g1-success-bg)] text-[var(--g1-success-ink)]'
      : tone === 'danger'
        ? 'bg-[var(--g1-danger-bg)] text-[var(--g1-danger-ink)]'
        : 'bg-[var(--g1-primary-container)] text-[var(--g1-primary)]';

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[var(--g1-border-soft)] bg-white p-4">
      <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneClasses}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <p className="text-[11px] text-[var(--g1-ink-muted)]">{label}</p>
        <p className="font-display text-xl text-[var(--g1-ink)] tabular-nums">{value}</p>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<DashboardStats>('/dashboard/stats', true)
      .then(setStats)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-sm text-[var(--g1-ink-muted)]">Loading dashboard…</p>;
  }

  if (!stats) {
    return <p className="text-sm text-[var(--g1-danger)]">Couldn&apos;t load dashboard stats.</p>;
  }

  const maxDaily = Math.max(1, ...stats.daily.map((d) => d.wins + d.losses));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl text-[var(--g1-ink)]">Dashboard</h1>
        <p className="mt-1 text-sm text-[var(--g1-ink-muted)]">
          How players are doing against the current game rules.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard icon={Gamepad2} label="Total Games" value={stats.totalGames} />
        <StatCard icon={Trophy} label="Winners" value={stats.wins} tone="success" />
        <StatCard icon={XCircle} label="Losers" value={stats.losses} tone="danger" />
        <StatCard icon={CheckCircle2} label="Win Rate" value={`${stats.winRate}%`} />
        <StatCard icon={Clock3} label="Avg. Duration" value={`${stats.avgDurationSeconds}s`} />
      </div>

      <div className="rounded-2xl border border-[var(--g1-border-soft)] bg-white p-5">
        <h2 className="font-display text-lg text-[var(--g1-ink)]">Last 14 days</h2>
        <p className="mt-1 text-xs text-[var(--g1-ink-muted)]">Wins vs. losses per day.</p>

        {stats.daily.length === 0 ? (
          <p className="mt-6 text-sm text-[var(--g1-ink-muted)]">No games played yet.</p>
        ) : (
          <div className="mt-6 flex items-end gap-2 overflow-x-auto pb-2">
            {stats.daily.map((d) => (
              <div key={d.day} className="flex min-w-[36px] flex-col items-center gap-1">
                <div className="flex h-32 w-full flex-col-reverse gap-0.5">
                  <div
                    className="w-full rounded-t-sm bg-[var(--g1-success)]"
                    style={{ height: `${(d.wins / maxDaily) * 100}%` }}
                    title={`${d.wins} wins`}
                  />
                  <div
                    className="w-full rounded-t-sm bg-[var(--g1-danger)]"
                    style={{ height: `${(d.losses / maxDaily) * 100}%` }}
                    title={`${d.losses} losses`}
                  />
                </div>
                <span className="text-[10px] text-[var(--g1-ink-muted)]">{d.day.slice(5)}</span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 flex items-center gap-4 text-xs text-[var(--g1-ink-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[var(--g1-success)]" /> Wins
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[var(--g1-danger)]" /> Losses
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--g1-border-soft)] bg-white p-5">
        <h2 className="font-display text-lg text-[var(--g1-ink)]">Player behavior</h2>
        <p className="mt-2 text-sm text-[var(--g1-ink-muted)]">
          On average, players make <strong className="text-[var(--g1-ink)]">{stats.avgAttempts}</strong> attempts per
          round before the round ends.
        </p>
      </div>
    </div>
  );
}
