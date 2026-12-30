'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import { api, Product } from '@/lib/api';
import { useTheme } from '@/components/ThemeProvider';
import { GRID_OPTIONS, GridSizeKey, pairsFor, resolveGridSize } from '@/lib/gridOptions';

export default function GameRulesPage() {
  const { settings, refresh } = useTheme();
  const [memorizeSeconds, setMemorizeSeconds] = useState(10);
  const [roundSeconds, setRoundSeconds] = useState(30);
  const [matchesToWin, setMatchesToWin] = useState(8);
  const [gridSize, setGridSize] = useState<GridSizeKey>('3x4');
  const [activeProductCount, setActiveProductCount] = useState(8);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const pairsOnBoard = pairsFor(gridSize);

  useEffect(() => {
    if (settings) {
      setMemorizeSeconds(settings.memorizeSeconds);
      setRoundSeconds(settings.roundSeconds);
      setMatchesToWin(settings.matchesToWin);
      setGridSize(resolveGridSize(settings.gridSize));
    }
  }, [settings]);

  useEffect(() => {
    api.get<Product[]>('/products/all', true).then((products) => {
      setActiveProductCount(products.filter((p) => p.active).length || 1);
    });
  }, []);

  // Whenever the chosen board shrinks, keep the win target on the board.
  useEffect(() => {
    setMatchesToWin((prev) => Math.min(prev, pairsOnBoard));
  }, [pairsOnBoard]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await api.put(
        '/settings',
        {
          memorizeSeconds,
          roundSeconds,
          matchesToWin: Math.min(matchesToWin, pairsOnBoard),
          gridSize,
        },
        true,
      );
      await refresh();
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="font-display text-2xl text-[var(--g1-ink)]">Game Rules</h1>
        <p className="mt-1 text-sm text-[var(--g1-ink-muted)]">
          Control how hard the memory challenge is for players.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-5 rounded-2xl border border-[var(--g1-border-soft)] bg-white p-6">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-[var(--g1-ink)]">
            Memorize time (seconds)
          </label>
          <p className="mb-2 text-xs text-[var(--g1-ink-muted)]">
            How long the cards stay face-up before shuffling, so players can memorize positions.
          </p>
          <input
            type="number"
            min={2}
            max={60}
            value={memorizeSeconds}
            onChange={(e) => setMemorizeSeconds(Number(e.target.value))}
            className="h-10 w-32 rounded-lg border border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] px-3 text-sm text-[var(--g1-ink)] focus:border-[var(--g1-primary)] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-[var(--g1-ink)]">
            Round time limit (seconds)
          </label>
          <p className="mb-2 text-xs text-[var(--g1-ink-muted)]">
            Total time players have to find the required matches once the cards are shuffled.
          </p>
          <input
            type="number"
            min={5}
            max={300}
            value={roundSeconds}
            onChange={(e) => setRoundSeconds(Number(e.target.value))}
            className="h-10 w-32 rounded-lg border border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] px-3 text-sm text-[var(--g1-ink)] focus:border-[var(--g1-primary)] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-[var(--g1-ink)]">
            Board size (number of cards)
          </label>
          <p className="mb-2 text-xs text-[var(--g1-ink-muted)]">
            A bigger board shrinks each card to stay inside the same play area.
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {(Object.keys(GRID_OPTIONS) as GridSizeKey[]).map((key) => {
              const option = GRID_OPTIONS[key];
              const selected = gridSize === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setGridSize(key)}
                  className={`rounded-xl border-2 px-4 py-3 text-left transition ${
                    selected
                      ? 'border-[var(--g1-primary)] bg-[var(--g1-primary-container)]'
                      : 'border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] hover:border-[var(--g1-primary)]/50'
                  }`}
                >
                  <p
                    className={`font-display text-lg ${
                      selected ? 'text-[var(--g1-primary-deep)]' : 'text-[var(--g1-ink)]'
                    }`}
                  >
                    {option.label}
                  </p>
                  <p className="text-xs text-[var(--g1-ink-muted)]">{option.description}</p>
                </button>
              );
            })}
          </div>
          {activeProductCount < pairsOnBoard && (
            <p className="mt-2.5 rounded-lg border border-[var(--g1-primary)]/20 bg-[var(--g1-primary-container)] px-3 py-2 text-xs text-[var(--g1-primary-deep)]">
              You have {activeProductCount} active product{activeProductCount === 1 ? '' : 's'} but this board needs{' '}
              {pairsOnBoard} pairs — some images will repeat. Add more under Product Images for full variety.
            </p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-[var(--g1-ink)]">
            Correct matches needed to win
          </label>
          <p className="mb-2 text-xs text-[var(--g1-ink-muted)]">
            The {GRID_OPTIONS[gridSize].label} board has <strong className="text-[var(--g1-ink)]">{pairsOnBoard}</strong>{' '}
            pairs on it. This can&apos;t be higher than that.
          </p>
          <input
            type="number"
            min={1}
            max={pairsOnBoard}
            value={matchesToWin}
            onChange={(e) => setMatchesToWin(Number(e.target.value))}
            className="h-10 w-32 rounded-lg border border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] px-3 text-sm text-[var(--g1-ink)] focus:border-[var(--g1-primary)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="rounded-lg border border-[var(--g1-primary)]/20 bg-[var(--g1-primary-container)] p-3 text-xs text-[var(--g1-primary-deep)]">
          There is no limit on wrong matches — players can try as many times as they like within the round time.
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--g1-primary)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--g1-primary-deep)] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving…' : 'Save Game Rules'}
        </button>
        {saved && (
          <span className="ml-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--g1-success)]">
            <CheckCircle2 className="h-4 w-4" /> Saved
          </span>
        )}
      </form>
    </div>
  );
}
