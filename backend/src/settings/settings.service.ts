import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

export interface SettingsRow {
  primary_color: string;
  primary_deep_color: string;
  primary_container_color: string;
  surface_low_color: string;
  surface_container_color: string;
  danger_color: string;
  ink_color: string;
  logo_text: string;
  logo_url: string | null;
  memorize_seconds: number;
  round_seconds: number;
  matches_to_win: number;
  grid_size: string;
  card_back_mode: string;
  card_back_image_url: string | null;
  updated_at: string;
}

// Keep in sync with frontend/lib/gridOptions.ts.
export const ALLOWED_GRID_SIZES = ['3x4', '4x5', '5x6'] as const;
export const ALLOWED_CARD_BACK_MODES = ['color', 'image'] as const;

export interface SettingsInput {
  primaryColor?: string;
  primaryDeepColor?: string;
  primaryContainerColor?: string;
  surfaceLowColor?: string;
  surfaceContainerColor?: string;
  dangerColor?: string;
  inkColor?: string;
  logoText?: string;
  logoUrl?: string;
  memorizeSeconds?: number;
  roundSeconds?: number;
  matchesToWin?: number;
  gridSize?: string;
  cardBackMode?: string;
  cardBackImageUrl?: string | null;
}

function toCamel(row: SettingsRow) {
  return {
    primaryColor: row.primary_color,
    primaryDeepColor: row.primary_deep_color,
    primaryContainerColor: row.primary_container_color,
    surfaceLowColor: row.surface_low_color,
    surfaceContainerColor: row.surface_container_color,
    dangerColor: row.danger_color,
    inkColor: row.ink_color,
    logoText: row.logo_text,
    logoUrl: row.logo_url,
    memorizeSeconds: row.memorize_seconds,
    roundSeconds: row.round_seconds,
    matchesToWin: row.matches_to_win,
    gridSize: row.grid_size,
    cardBackMode: row.card_back_mode,
    cardBackImageUrl: row.card_back_image_url,
    updatedAt: row.updated_at,
  };
}

@Injectable()
export class SettingsService {
  constructor(private readonly db: DatabaseService) {}

  async get() {
    const { rows } = await this.db.query<SettingsRow>(
      'SELECT * FROM settings WHERE id = 1',
    );
    return toCamel(rows[0]);
  }

  async update(input: SettingsInput) {
    const fields: string[] = [];
    const values: any[] = [];
    let i = 1;

    const map: Record<keyof SettingsInput, string> = {
      primaryColor: 'primary_color',
      primaryDeepColor: 'primary_deep_color',
      primaryContainerColor: 'primary_container_color',
      surfaceLowColor: 'surface_low_color',
      surfaceContainerColor: 'surface_container_color',
      dangerColor: 'danger_color',
      inkColor: 'ink_color',
      logoText: 'logo_text',
      logoUrl: 'logo_url',
      memorizeSeconds: 'memorize_seconds',
      roundSeconds: 'round_seconds',
      matchesToWin: 'matches_to_win',
      gridSize: 'grid_size',
      cardBackMode: 'card_back_mode',
      cardBackImageUrl: 'card_back_image_url',
    };

    for (const key of Object.keys(map) as (keyof SettingsInput)[]) {
      if (input[key] !== undefined) {
        if (key === 'gridSize' && !ALLOWED_GRID_SIZES.includes(input.gridSize as any)) {
          continue; // ignore an unrecognised grid size instead of corrupting the row
        }
        if (key === 'cardBackMode' && !ALLOWED_CARD_BACK_MODES.includes(input.cardBackMode as any)) {
          continue; // ignore an unrecognised card-back mode
        }
        fields.push(`${map[key]} = $${i}`);
        values.push(input[key]);
        i += 1;
      }
    }

    if (fields.length === 0) return this.get();

    fields.push(`updated_at = now()`);
    await this.db.query(
      `UPDATE settings SET ${fields.join(', ')} WHERE id = 1`,
      values,
    );
    return this.get();
  }
}
