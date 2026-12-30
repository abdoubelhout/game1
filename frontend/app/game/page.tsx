'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Clock,
  Layers,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { ProductMedia } from '@/components/ProductMedia';
import { useTheme } from '@/components/ThemeProvider';
import { api, Product } from '@/lib/api';
import { GRID_OPTIONS, GridSizeKey, pairsFor, resolveGridSize } from '@/lib/gridOptions';

const SHUFFLE_ANIMATION_MS = 1000;

interface DeckCard {
  uid: string;
  pairId: number;
  label: string;
  shortCode: string;
  image?: string | null;
  isFlipped: boolean;
  isMatched: boolean;
}

type GamePhase = 'loading' | 'memorize' | 'shuffling' | 'playing' | 'won' | 'lost';

const CONFETTI_PIECES = [
  { id: 0, x: -240, y: -110, rotate: 140, color: '#FDE68A', size: 10, delay: 0.02 },
  { id: 1, x: -180, y: -140, rotate: -210, color: '#BBD7FF', size: 12, delay: 0.06 },
  { id: 2, x: -120, y: -95, rotate: 280, color: '#FFFFFF', size: 8, delay: 0.1 },
  { id: 3, x: -75, y: -155, rotate: -120, color: '#86EFAC', size: 11, delay: 0.04 },
  { id: 4, x: -30, y: -120, rotate: 195, color: '#CEBDFF', size: 9, delay: 0.12 },
  { id: 5, x: 25, y: -150, rotate: -250, color: '#FDE68A', size: 11, delay: 0.05 },
  { id: 6, x: 75, y: -115, rotate: 310, color: '#BBD7FF', size: 10, delay: 0.08 },
  { id: 7, x: 130, y: -145, rotate: -165, color: '#FCA5A5', size: 9, delay: 0.14 },
  { id: 8, x: 185, y: -100, rotate: 220, color: '#86EFAC', size: 12, delay: 0.03 },
  { id: 9, x: 240, y: -135, rotate: -290, color: '#FFFFFF', size: 9, delay: 0.09 },
  { id: 10, x: -210, y: 15, rotate: 160, color: '#CEBDFF', size: 9, delay: 0.16 },
  { id: 11, x: -145, y: -25, rotate: -180, color: '#FDE68A', size: 8, delay: 0.11 },
  { id: 12, x: 155, y: -15, rotate: 240, color: '#BBD7FF', size: 10, delay: 0.13 },
  { id: 13, x: 220, y: 20, rotate: -200, color: '#86EFAC', size: 8, delay: 0.17 },
  { id: 14, x: -95, y: 30, rotate: 120, color: '#FFFFFF', size: 7, delay: 0.18 },
  { id: 15, x: 100, y: 35, rotate: -140, color: '#FDE68A', size: 8, delay: 0.15 },
];

const TEAR_DROPS = [
  { id: 'l1', side: -28, delay: 0, duration: 1.35 },
  { id: 'r1', side: 28, delay: 0.45, duration: 1.35 },
  { id: 'l2', side: -22, delay: 0.75, duration: 1.5 },
  { id: 'r2', side: 22, delay: 1.05, duration: 1.5 },
];

// Builds exactly `pairsNeeded` pairs (the chosen board's full card count / 2).
// When there are fewer active products than pairs needed, products are
// reused — the deck just shows the same picture on more than one pair, which
// still plays correctly since a match only ever compares two flipped cards.
function buildOrderedDeck(products: Product[], pairsNeeded: number): DeckCard[] {
  const doubled: DeckCard[] = [];
  for (let slot = 0; slot < pairsNeeded; slot += 1) {
    const p = products[slot % products.length];
    const uidBase = `${p.id}-${slot}`;
    doubled.push({ uid: `${uidBase}-a`, pairId: p.id, label: p.name, shortCode: p.sku, image: api.fileUrl(p.imageUrl), isFlipped: true, isMatched: false });
    doubled.push({ uid: `${uidBase}-b`, pairId: p.id, label: p.name, shortCode: p.sku, image: api.fileUrl(p.imageUrl), isFlipped: true, isMatched: false });
  }
  return doubled;
}

function shuffleCardsOnce(cards: DeckCard[]): DeckCard[] {
  const next = cards.map((card) => ({ ...card, isFlipped: true, isMatched: false }));
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function MemoryGamePage() {
  const { settings } = useTheme();
  const [products, setProducts] = useState<Product[]>([]);

  const [deck, setDeck] = useState<DeckCard[]>([]);
  const [phase, setPhase] = useState<GamePhase>('loading');
  const [memorizeSeconds, setMemorizeSeconds] = useState(10);
  const [roundSeconds, setRoundSeconds] = useState(30);
  const [timeLeft, setTimeLeft] = useState(30);
  const [mismatchedUids, setMismatchedUids] = useState<string[]>([]);
  const [wrongMatches, setWrongMatches] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [mistakeFlash, setMistakeFlash] = useState(false);
  const [sessionSent, setSessionSent] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const hasShuffledRef = useRef(false);
  const lockBoardRef = useRef(false);
  const mismatchTimerRef = useRef<number | null>(null);
  const phaseTimerRef = useRef<number | null>(null);

  const gridKey: GridSizeKey = resolveGridSize(settings?.gridSize);
  const grid = GRID_OPTIONS[gridKey];
  const pairsNeeded = pairsFor(gridKey);
  const gapClass = grid.cols >= 6 ? 'gap-1.5 sm:gap-2' : grid.cols >= 5 ? 'gap-2 sm:gap-2.5' : 'gap-3 sm:gap-4';
  const useImageCardBack = settings?.cardBackMode === 'image' && !!settings?.cardBackImageUrl;

  const matchesToWin = Math.min(settings?.matchesToWin || pairsNeeded, pairsNeeded);
  const totalPairs = pairsNeeded;
  const matchedPairs = deck.filter((card) => card.isMatched).length / 2;
  const timerPct = Math.max(0, Math.min(100, (timeLeft / roundSeconds) * 100));
  const isUrgent = phase === 'playing' && timeLeft <= 10;

  const loadGame = useCallback(async () => {
    setLoadError(null);
    try {
      const [settingsData, productsData] = await Promise.all([
        api.get<typeof settings>('/settings'),
        api.get<Product[]>('/products'),
      ]);
      const list = (productsData as Product[]) || [];
      if (list.length < 2) {
        setLoadError(
          'There are fewer than 2 active products configured, so no pairs can be built. Add or activate products from the admin console.',
        );
        setPhase('loading');
        return;
      }
      setProducts(list);
      const s = settingsData as any;
      setMemorizeSeconds(s?.memorizeSeconds ?? 10);
      setRoundSeconds(s?.roundSeconds ?? 30);
      setTimeLeft(s?.roundSeconds ?? 30);
      setDeck(buildOrderedDeck(list, pairsFor(resolveGridSize(s?.gridSize))));
      setPhase('memorize');
    } catch (err) {
      setLoadError(
        "Couldn't reach the game server. Make sure the backend is running and NEXT_PUBLIC_API_URL points at it, then try again.",
      );
      setPhase('loading');
    }
  }, [settings]);

  useEffect(() => {
    loadGame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Memorize countdown, then shuffle once while face-up.
  useEffect(() => {
    if (phase !== 'memorize') return;
    const timer = window.setTimeout(() => {
      if (memorizeSeconds <= 1) {
        if (!hasShuffledRef.current) {
          hasShuffledRef.current = true;
          setDeck((prev) => shuffleCardsOnce(prev));
        }
        setMismatchedUids([]);
        setPhase('shuffling');
      } else {
        setMemorizeSeconds((s) => s - 1);
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [phase, memorizeSeconds]);

  // After the shuffle settles, flip every card face-down in place.
  useEffect(() => {
    if (phase !== 'shuffling') return;
    const timer = window.setTimeout(() => {
      setDeck((prev) => prev.map((card) => ({ ...card, isFlipped: false })));
      lockBoardRef.current = false;
      setPhase('playing');
    }, SHUFFLE_ANIMATION_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = window.setTimeout(() => {
      if (timeLeft <= 1) {
        lockBoardRef.current = true;
        setTimeLeft(0);
        setPhase('lost');
      } else {
        setTimeLeft((s) => s - 1);
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [phase, timeLeft]);

  useEffect(() => {
    return () => {
      if (mismatchTimerRef.current !== null) window.clearTimeout(mismatchTimerRef.current);
      if (phaseTimerRef.current !== null) window.clearTimeout(phaseTimerRef.current);
    };
  }, []);

  // Bring the win/lose screen into view: on a tall board the player is often
  // scrolled down to see the cards, and the result screen replaces the board
  // in place, so without this it renders above or below the visible area.
  useEffect(() => {
    if (phase !== 'won' && phase !== 'lost') return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [phase]);

  // Report the finished round to the backend once, for the admin dashboard.
  useEffect(() => {
    if ((phase !== 'won' && phase !== 'lost') || sessionSent) return;
    setSessionSent(true);
    api
      .post('/game/sessions', {
        outcome: phase === 'won' ? 'win' : 'lose',
        durationSeconds: roundSeconds - timeLeft,
        attempts,
        matchedPairs,
        totalPairs,
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const clearPendingTimers = () => {
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
    if (phaseTimerRef.current !== null) {
      window.clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = null;
    }
  };

  const handleRestart = () => {
    clearPendingTimers();
    hasShuffledRef.current = false;
    lockBoardRef.current = false;
    setDeck(buildOrderedDeck(products, pairsNeeded));
    setMismatchedUids([]);
    setWrongMatches(0);
    setAttempts(0);
    setTimeLeft(roundSeconds);
    setMemorizeSeconds(settings?.memorizeSeconds ?? 10);
    setMistakeFlash(false);
    setSessionSent(false);
    setPhase('memorize');
  };

  const handleCardClick = (uid: string) => {
    if (phase !== 'playing' || lockBoardRef.current) return;

    const currentlyFlipped = deck.filter((c) => c.isFlipped && !c.isMatched);
    if (currentlyFlipped.length >= 2) return;

    const target = deck.find((c) => c.uid === uid);
    if (!target || target.isMatched || target.isFlipped) return;

    const nextDeck = deck.map((c) => (c.uid === uid ? { ...c, isFlipped: true } : c));
    setDeck(nextDeck);

    const activePair = nextDeck.filter((c) => c.isFlipped && !c.isMatched);
    if (activePair.length < 2) return;

    setAttempts((prev) => prev + 1);
    const [firstCard, secondCard] = activePair;

    if (firstCard.pairId === secondCard.pairId) {
      const matchedDeck = nextDeck.map((c) =>
        c.uid === firstCard.uid || c.uid === secondCard.uid ? { ...c, isMatched: true, isFlipped: true } : c,
      );
      setDeck(matchedDeck);

      const newMatchedPairs = matchedDeck.filter((c) => c.isMatched).length / 2;
      if (newMatchedPairs >= matchesToWin) {
        lockBoardRef.current = true;
        phaseTimerRef.current = window.setTimeout(() => {
          setPhase('won');
          phaseTimerRef.current = null;
        }, 420);
      }
    } else {
      // No limit on wrong matches — they just count for the stats.
      const pairUids = [firstCard.uid, secondCard.uid];
      setWrongMatches((w) => w + 1);
      setMismatchedUids(pairUids);
      setMistakeFlash(true);
      lockBoardRef.current = true;

      mismatchTimerRef.current = window.setTimeout(() => {
        setMistakeFlash(false);
        setMismatchedUids([]);
        setDeck((prev) =>
          prev.map((c) => (pairUids.includes(c.uid) && !c.isMatched ? { ...c, isFlipped: false } : c)),
        );
        mismatchTimerRef.current = null;
        lockBoardRef.current = false;
      }, 680);
    }
  };

  if (loadError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[var(--g1-surface-low)] px-6 text-center text-[var(--g1-ink)]">
        <p className="max-w-sm text-sm text-[var(--g1-danger)]">{loadError}</p>
        <button
          type="button"
          onClick={loadGame}
          className="rounded-full bg-[var(--g1-primary)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--g1-primary-deep)]"
        >
          Retry
        </button>
      </div>
    );
  }

  if (phase === 'loading' || !settings) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--g1-surface-low)] text-[var(--g1-ink)]">
        <p className="text-sm text-[var(--g1-ink-muted)]">Loading game…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--g1-surface-low)] text-[var(--g1-ink)]">
      <header className="border-b border-[var(--g1-surface-container)] bg-white">
        {/*
          Static game-provider badge: not tied to the admin-configurable
          BrandMark/logo settings below — this is a fixed image and a fixed
          orange, always the same regardless of what any tenant's branding
          settings are set to. position: fixed pins it to the bottom-right
          of the browser window itself (not any particular container), so
          it stays put in that corner regardless of scrolling or where it
          sits in the component tree.
        */}
        <img
          src="/game-provider-logo.png"
          alt="Game provided by E-Business Lab"
          className="fixed bottom-4 right-4 z-50 h-[35px] w-[35px] rounded-full border-2 bg-white object-cover shadow-[0_10px_28px_-6px_rgba(0,0,0,0.35)]"
          style={{ borderColor: '#F1582D' }}
        />

        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <BrandMark />
          <span className="hidden text-xs text-[var(--g1-ink-muted)] sm:inline">
            Click the logo for admin access
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        {/*
          Not mode="wait": the playing screen can have an in-progress
          infinite-repeat animation (the "under 10 seconds" pulse) at the
          exact moment it's replaced by the win/lose screen. mode="wait"
          holds the incoming screen back until the outgoing one's exit
          animation fully resolves, so a stuck exit would hold the win/lose
          screen back forever. Default (simultaneous) mode lets the new
          screen mount right away regardless.

          The grid-stack below is a second, independent safety net: every
          screen shares the same single grid cell ([grid-area:stack] on
          each, grid-template-areas: "stack" on this wrapper), so they sit
          directly on top of one another instead of one after another in
          normal document flow. In practice a screen's exit here doesn't
          reliably finish (framer-motion can leave it mounted, invisible,
          indefinitely), so each screen's `exit` also flips it to
          `position: absolute` the instant it starts leaving — that pulls
          it out of the grid's sizing calculation entirely, so a screen
          stuck exiting can no longer add its own height to the page or
          affect how tall this container is. Only whichever screen is
          actually current stays in normal flow and sets the height.

          Each exit also sets pointerEvents: 'none'. opacity: 0 alone
          doesn't stop a click from landing on an element — so a stuck
          exiting screen, still overlapping the same area at inset: 0,
          was silently catching clicks meant for the button on the
          screen now showing on top of it (e.g. "Play Again" appearing
          to do nothing). Once invisible, a screen can no longer intercept
          anything underneath or beside it either.
        */}
        <div className="relative grid w-full" style={{ gridTemplateAreas: '"stack"' }}>
        <AnimatePresence>
          {phase === 'won' ? (
            <motion.section
              key="won-screen"
              style={{ gridArea: 'stack' }}
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, position: 'absolute', inset: 0, pointerEvents: 'none' }}
              transition={{ type: 'spring', stiffness: 280, damping: 24 }}
              className="mx-auto max-w-2xl overflow-hidden rounded-[32px] bg-white shadow-[0_28px_80px_-24px_rgba(56,32,120,0.42)]"
            >
              {/*
                repeat: 40 below, not Infinity: this screen itself becomes
                the exiting one when "Play Again" is clicked, and an
                infinite-repeat animation still running at that moment can
                stop AnimatePresence from ever finishing its removal (see
                the note above the outer AnimatePresence). 40 reps runs for
                well over a minute, long enough nobody will ever notice it
                end, but it does end, so a later "Play Again" always works.
              */}
              <div className="success-gradient relative overflow-hidden px-8 py-14 text-center text-white">
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  {CONFETTI_PIECES.map((piece) => (
                    <motion.span
                      key={piece.id}
                      initial={{ x: 0, y: 0, opacity: 0, scale: 0, rotate: 0 }}
                      animate={{
                        x: [0, piece.x * 0.65, piece.x],
                        y: [0, piece.y, piece.y + 45],
                        opacity: [0, 1, 1, 0],
                        scale: [0, 1.25, 1, 0.7],
                        rotate: [0, piece.rotate],
                      }}
                      transition={{ duration: 1.9, delay: piece.delay, repeat: 40, repeatDelay: 1.2, ease: 'easeOut' }}
                      style={{ backgroundColor: piece.color, width: piece.size, height: piece.size * 0.65 }}
                      className="absolute rounded-[3px] shadow-sm"
                    />
                  ))}
                </div>

                <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
                  <motion.span
                    animate={{ scale: [1, 1.38, 1], opacity: [0.55, 0.1, 0.55] }}
                    transition={{ duration: 2, repeat: 40, ease: 'easeInOut' }}
                    className="absolute inset-0 rounded-full bg-[var(--g1-accent-amber)]/35"
                  />
                  <motion.div
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: [0, -8, 8, -4, 4, 0], y: [0, -6, 0] }}
                    transition={{
                      scale: { type: 'spring', stiffness: 320, damping: 16 },
                      rotate: { duration: 1.6, repeat: 40, repeatDelay: 1.2 },
                      y: { duration: 1.8, repeat: 40, ease: 'easeInOut' },
                    }}
                    className="relative flex h-20 w-20 items-center justify-center rounded-3xl border border-white/30 bg-white/15 shadow-lg backdrop-blur-sm"
                  >
                    <span role="img" aria-label="Happy face" className="relative select-none text-[48px] leading-none drop-shadow-sm">
                      😄
                    </span>
                  </motion.div>
                </div>

                <motion.span
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.18 }}
                  className="relative mt-5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 font-mono-g1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--g1-accent-blue)]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Victory · Challenge Complete
                </motion.span>
                <motion.h1
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 }}
                  className="relative mt-3 font-display text-4xl sm:text-5xl"
                >
                  You Win!
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.32 }}
                  className="relative mt-2 text-sm text-white/80"
                >
                  Great memory — you matched {matchesToWin} {matchesToWin === 1 ? 'pair' : 'pairs'} with{' '}
                  {timeLeft}s to spare.
                </motion.p>
              </div>

              <div className="px-6 py-8 sm:px-8">
                <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
                  <div className="rounded-2xl border border-[var(--g1-surface-container)] bg-[var(--g1-surface-low)] p-3.5">
                    <p className="font-mono-g1 text-[10px] uppercase tracking-[0.12em] text-[var(--g1-ink-muted)]">Matched</p>
                    <p className="mt-1 font-display text-2xl text-[var(--g1-ink)] tabular-nums">
                      {matchedPairs} / {totalPairs}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[var(--g1-success)]/20 bg-[var(--g1-success-bg)] p-3.5">
                    <p className="font-mono-g1 text-[10px] uppercase tracking-[0.12em] text-[var(--g1-success-ink)]">Attempts</p>
                    <p className="mt-1 font-display text-2xl text-[var(--g1-success-ink)] tabular-nums">{attempts}</p>
                  </div>
                  <div className="rounded-2xl border border-[var(--g1-surface-container)] bg-[var(--g1-surface-low)] p-3.5">
                    <p className="font-mono-g1 text-[10px] uppercase tracking-[0.12em] text-[var(--g1-ink-muted)]">Wrong Tries</p>
                    <p className="mt-1 font-display text-2xl text-[var(--g1-ink)] tabular-nums">{wrongMatches}</p>
                  </div>
                  <div className="rounded-2xl border border-[var(--g1-surface-container)] bg-[var(--g1-surface-low)] p-3.5">
                    <p className="font-mono-g1 text-[10px] uppercase tracking-[0.12em] text-[var(--g1-ink-muted)]">Time Left</p>
                    <p className="mt-1 font-display text-2xl text-[var(--g1-ink)] tabular-nums">{timeLeft}s</p>
                  </div>
                </div>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--g1-primary)] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[var(--g1-primary-deep)]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Play Again
                  </button>
                </div>
              </div>
            </motion.section>
          ) : phase === 'lost' ? (
            <motion.section
              key="lost-screen"
              style={{ gridArea: 'stack' }}
              initial={{ opacity: 0, scale: 0.92, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, position: 'absolute', inset: 0, pointerEvents: 'none' }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              className="mx-auto max-w-xl overflow-hidden rounded-[32px] border border-[var(--g1-danger-bg)] bg-white shadow-[0_28px_70px_-24px_rgba(147,0,10,0.22)]"
            >
              <div className="relative overflow-hidden bg-gradient-to-br from-[var(--g1-danger-bg)] via-white to-[var(--g1-primary-container)] px-8 py-12 text-center">
                <div className="relative mx-auto flex h-32 w-32 items-center justify-center">
                  <motion.span
                    animate={{ scale: [1, 1.14, 1], opacity: [0.4, 0.15, 0.4] }}
                    transition={{ duration: 2.2, repeat: 40, ease: 'easeInOut' }}
                    className="absolute inset-2 rounded-full bg-[var(--g1-accent-blue)]/60 blur-lg"
                  />
                  <motion.span
                    role="img"
                    aria-label="Crying face"
                    animate={{ y: [0, 6, 0, 4, 0], rotate: [-5, 5, -4, 4, 0], scale: [1, 1.05, 0.98, 1.03, 1] }}
                    transition={{ duration: 1.8, repeat: 40, ease: 'easeInOut' }}
                    className="relative select-none text-[84px] leading-none drop-shadow-sm"
                  >
                    😭
                  </motion.span>
                  {TEAR_DROPS.map((drop) => (
                    <motion.span
                      key={drop.id}
                      initial={{ x: drop.side, y: 4, opacity: 0, scale: 0.6 }}
                      animate={{ x: drop.side, y: [4, 28, 56], opacity: [0, 0.95, 0], scale: [0.6, 1.1, 0.7] }}
                      transition={{ duration: drop.duration, delay: drop.delay, repeat: 40, ease: 'easeIn' }}
                      className="pointer-events-none absolute top-14 select-none text-lg"
                    >
                      💧
                    </motion.span>
                  ))}
                </div>

                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--g1-danger-bg)] px-3.5 py-1 font-mono-g1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--g1-danger-ink)]">
                  <XCircle className="h-3.5 w-3.5" />
                  Time Expired
                </span>

                <h1 className="mt-3 font-display text-3xl text-[var(--g1-ink)] sm:text-4xl">Oh no! Time&apos;s Up!</h1>
                <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--g1-ink-muted)]">
                  The {roundSeconds}-second clock ran out before you matched {matchesToWin}{' '}
                  {matchesToWin === 1 ? 'pair' : 'pairs'}. Give it another shot!
                </p>
              </div>

              <div className="border-t border-[var(--g1-surface-container)] px-6 py-7 sm:px-8">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-2xl border border-[var(--g1-surface-container)] bg-[var(--g1-surface-low)] p-3.5">
                    <p className="font-mono-g1 text-[10px] uppercase tracking-[0.12em] text-[var(--g1-ink-muted)]">Matched</p>
                    <p className="mt-1 font-display text-2xl text-[var(--g1-ink)] tabular-nums">
                      {matchedPairs} / {totalPairs}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[var(--g1-danger-bg)] bg-[var(--g1-danger-bg)]/40 p-3.5">
                    <p className="font-mono-g1 text-[10px] uppercase tracking-[0.12em] text-[var(--g1-danger-ink)]">Wrong Tries</p>
                    <p className="mt-1 font-display text-2xl text-[var(--g1-danger)] tabular-nums">{wrongMatches}</p>
                  </div>
                  <div className="rounded-2xl border border-[var(--g1-surface-container)] bg-[var(--g1-surface-low)] p-3.5">
                    <p className="font-mono-g1 text-[10px] uppercase tracking-[0.12em] text-[var(--g1-ink-muted)]">Time Left</p>
                    <p className="mt-1 font-display text-2xl text-[var(--g1-ink)] tabular-nums">{formatClock(timeLeft)}</p>
                  </div>
                </div>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--g1-primary)] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[var(--g1-primary-deep)]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Play Again
                  </button>
                </div>
              </div>
            </motion.section>
          ) : (
            <motion.section
              key="playing-screen"
              style={{ gridArea: 'stack' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, position: 'absolute', inset: 0, pointerEvents: 'none' }}
            >
              <div className="flex flex-wrap items-center justify-end gap-4">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--g1-border-soft)] bg-white px-4 py-2 text-xs font-semibold text-[var(--g1-ink)] transition hover:border-[var(--g1-primary)] hover:text-[var(--g1-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Shuffle &amp; Restart
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                <div className="flex items-center gap-3 rounded-2xl border border-[var(--g1-surface-container)] bg-white p-4">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--g1-primary-container)] text-[var(--g1-primary)]">
                    <Layers className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[11px] text-[var(--g1-ink-muted)]">Matched Pairs</p>
                    <p className="font-display text-xl text-[var(--g1-ink)] tabular-nums">
                      {matchedPairs} / {matchesToWin}
                    </p>
                  </div>
                </div>

                <motion.div
                  animate={mistakeFlash ? { x: [-6, 6, -4, 4, 0] } : { x: 0 }}
                  transition={{ duration: 0.35 }}
                  className="flex items-center gap-3 rounded-2xl border border-[var(--g1-surface-container)] bg-white p-4"
                >
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--g1-surface-container)] text-[var(--g1-primary)]">
                    <XCircle className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[11px] text-[var(--g1-ink-muted)]">Number of tries</p>
                    <p className="font-display text-xl text-[var(--g1-ink)] tabular-nums">{attempts}</p>
                  </div>
                </motion.div>

                <div
                  className={`flex items-center gap-3 rounded-2xl border p-4 transition-colors ${
                    isUrgent ? 'urgent-pulse border-[var(--g1-danger)]/50 bg-[var(--g1-danger-bg)]/40' : 'border-[var(--g1-surface-container)] bg-white'
                  }`}
                >
                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isUrgent ? 'bg-[var(--g1-danger-bg)] text-[var(--g1-danger)]' : 'bg-[var(--g1-success-bg)] text-[var(--g1-success-ink)]'
                    }`}
                  >
                    <Clock className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[11px] text-[var(--g1-ink-muted)]">
                      {phase === 'memorize' ? 'Starts In' : phase === 'shuffling' ? 'Shuffling' : 'Time Remaining'}
                    </p>
                    <p className={`font-display text-xl tabular-nums ${isUrgent ? 'text-[var(--g1-danger)]' : 'text-[var(--g1-ink)]'}`}>
                      {phase === 'memorize'
                        ? formatClock(memorizeSeconds)
                        : phase === 'shuffling'
                          ? formatClock(roundSeconds)
                          : formatClock(timeLeft)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 overflow-hidden rounded-full bg-[var(--g1-surface-container)] p-0.5">
                <div
                  className={`h-2.5 rounded-full transition-all duration-700 ${isUrgent ? 'bg-[var(--g1-danger)]' : 'bg-[var(--g1-primary)]'}`}
                  style={{ width: `${phase === 'playing' ? timerPct : 100}%` }}
                />
              </div>

              {phase === 'memorize' ? (
                <div className="mt-4 rounded-2xl border border-[var(--g1-primary)]/20 bg-[var(--g1-primary-container)] px-4 py-2.5 text-center text-xs font-semibold text-[var(--g1-primary-deep)]">
                  Memorize the positions — cards shuffle once in {memorizeSeconds}s!
                </div>
              ) : phase === 'shuffling' ? (
                <div className="mt-4 rounded-2xl border border-[var(--g1-primary)]/20 bg-[var(--g1-primary-container)] px-4 py-2.5 text-center text-xs font-semibold text-[var(--g1-primary-deep)]">
                  Shuffling cards into their fixed positions...
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--g1-ink-muted)]">
                  <span className="tabular-nums">
                    Attempts made: <strong className="text-[var(--g1-ink)]">{attempts}</strong>
                  </span>
                  <span className={isUrgent ? 'font-semibold text-[var(--g1-danger)]' : ''}>
                    {isUrgent ? 'Hurry — under 10 seconds left!' : 'Match pairs carefully · wrong tries have no limit'}
                  </span>
                </div>
              )}

              <div
                className={`mt-6 grid ${gapClass}`}
                style={{ gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))` }}
              >
                {deck.map((card) => {
                  const isFaceUp = phase === 'memorize' || phase === 'shuffling' || card.isMatched || card.isFlipped;
                  const isMismatched = mismatchedUids.includes(card.uid);
                  const shouldAnimateShuffle = phase === 'memorize' || phase === 'shuffling';

                  return (
                    <motion.button
                      key={card.uid}
                      layout={shouldAnimateShuffle}
                      type="button"
                      animate={isMismatched ? { x: [-5, 5, -4, 4, 0] } : { x: 0 }}
                      transition={
                        shouldAnimateShuffle
                          ? { layout: { type: 'spring', stiffness: 220, damping: 26 } }
                          : { duration: 0.3 }
                      }
                      onClick={() => handleCardClick(card.uid)}
                      aria-label={isFaceUp ? card.label : 'Hidden memory card'}
                      className="perspective-1000 aspect-[4/4.3] w-full focus:outline-none sm:aspect-square"
                    >
                      <div
                        className={`preserve-3d relative h-full w-full transition-transform duration-500 ${isFaceUp ? 'rotate-y-180' : ''}`}
                      >
                        <div
                          className={`backface-hidden absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/25 text-white shadow-md sm:rounded-3xl ${
                            useImageCardBack ? '' : 'card-back-gradient'
                          }`}
                          style={
                            useImageCardBack
                              ? { backgroundImage: `url(${api.fileUrl(settings.cardBackImageUrl)})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                              : undefined
                          }
                        >
                          {/*
                            An image card back shows only the image itself —
                            no darkening overlay, no logo initial, no brand
                            text on top of it. Those stay for the plain
                            color-gradient card back, where they're the only
                            thing giving it any identity.
                          */}
                          {!useImageCardBack && (
                            <>
                              <span className="relative font-display text-2xl sm:text-3xl">
                                {(settings.logoText || 'V').charAt(0).toUpperCase()}
                              </span>
                              <span className="relative mt-1 hidden font-mono-g1 text-[10px] tracking-[0.16em] text-[var(--g1-accent-blue)] sm:block">
                                {(settings.logoText || 'VEKTOR').toUpperCase()}
                              </span>
                            </>
                          )}
                        </div>

                        <div
                          className={`backface-hidden rotate-y-180 absolute inset-0 flex flex-col overflow-hidden rounded-2xl border-2 bg-white shadow-sm sm:rounded-3xl ${
                            card.isMatched
                              ? 'border-[var(--g1-success)] ring-2 ring-[var(--g1-success-bg)]'
                              : isMismatched
                                ? 'border-[var(--g1-danger)] ring-2 ring-[var(--g1-danger-bg)]'
                                : 'border-[var(--g1-surface-container)]'
                          }`}
                        >
                          <ProductMedia src={card.image} alt={card.label} className="w-full flex-1" />
                          <div className="flex items-center justify-between gap-1 bg-white px-2.5 py-2">
                            <span className="truncate text-[10px] font-semibold text-[var(--g1-ink)] sm:text-xs">{card.label}</span>
                            {card.isMatched ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--g1-success)]" />
                            ) : isMismatched ? (
                              <XCircle className="h-3.5 w-3.5 shrink-0 text-[var(--g1-danger)]" />
                            ) : (
                              <span className="hidden font-mono-g1 text-[9px] text-[var(--g1-ink-secondary)] sm:inline">{card.shortCode}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </motion.section>
          )}
        </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
