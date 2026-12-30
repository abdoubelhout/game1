import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

export interface RecordSessionInput {
  outcome: 'win' | 'lose';
  durationSeconds: number;
  attempts: number;
  matchedPairs: number;
  totalPairs: number;
}

@Injectable()
export class GameService {
  constructor(private readonly db: DatabaseService) {}

  async recordSession(input: RecordSessionInput) {
    const { rows } = await this.db.query(
      `INSERT INTO game_sessions (outcome, duration_seconds, attempts, matched_pairs, total_pairs)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [
        input.outcome,
        input.durationSeconds,
        input.attempts,
        input.matchedPairs,
        input.totalPairs,
      ],
    );
    return { id: rows[0].id };
  }

  async list(limit = 50) {
    const { rows } = await this.db.query(
      `SELECT * FROM game_sessions ORDER BY created_at DESC LIMIT $1`,
      [limit],
    );
    return rows;
  }
}
