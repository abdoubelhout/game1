// The three board sizes an admin can choose from. Keep these in sync with the
// backend's allowed `grid_size` values (see backend/src/settings/settings.service.ts).
export const GRID_OPTIONS = {
  '3x4': { rows: 3, cols: 4, label: '3 × 4', description: '12 cards · 6 pairs' },
  '4x5': { rows: 4, cols: 5, label: '4 × 5', description: '20 cards · 10 pairs' },
  '5x6': { rows: 5, cols: 6, label: '5 × 6', description: '30 cards · 15 pairs' },
} as const;

export type GridSizeKey = keyof typeof GRID_OPTIONS;

export const GRID_SIZE_KEYS = Object.keys(GRID_OPTIONS) as GridSizeKey[];

export function resolveGridSize(value: string | null | undefined): GridSizeKey {
  if (value && (value as GridSizeKey) in GRID_OPTIONS) return value as GridSizeKey;
  return '3x4';
}

export function pairsFor(key: GridSizeKey): number {
  const { rows, cols } = GRID_OPTIONS[key];
  return (rows * cols) / 2;
}
