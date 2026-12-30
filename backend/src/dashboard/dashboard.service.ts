import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class DashboardService {
  constructor(private readonly db: DatabaseService) {}

  async stats() {
    const { rows: totals } = await this.db.query<{
      total: string;
      wins: string;
      losses: string;
      avg_attempts: string;
      avg_duration: string;
    }>(
      `SELECT
         COUNT(*)::text AS total,
         COUNT(*) FILTER (WHERE outcome = 'win')::text AS wins,
         COUNT(*) FILTER (WHERE outcome = 'lose')::text AS losses,
         COALESCE(AVG(attempts), 0)::text AS avg_attempts,
         COALESCE(AVG(duration_seconds), 0)::text AS avg_duration
       FROM game_sessions`,
    );

    const { rows: daily } = await this.db.query<{
      day: string;
      wins: string;
      losses: string;
    }>(
      `SELECT
         to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day,
         COUNT(*) FILTER (WHERE outcome = 'win')::text AS wins,
         COUNT(*) FILTER (WHERE outcome = 'lose')::text AS losses
       FROM game_sessions
       WHERE created_at >= now() - interval '14 days'
       GROUP BY 1
       ORDER BY 1 ASC`,
    );

    const total = Number(totals[0].total);
    const wins = Number(totals[0].wins);
    const losses = Number(totals[0].losses);

    return {
      totalGames: total,
      wins,
      losses,
      winRate: total > 0 ? Math.round((wins / total) * 1000) / 10 : 0,
      avgAttempts: Math.round(Number(totals[0].avg_attempts) * 10) / 10,
      avgDurationSeconds: Math.round(Number(totals[0].avg_duration)),
      daily: daily.map((d) => ({
        day: d.day,
        wins: Number(d.wins),
        losses: Number(d.losses),
      })),
    };
  }
}
