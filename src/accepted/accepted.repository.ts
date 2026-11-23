import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import { utcIso } from '../database/sql.js';
import type { Story } from '../news/news.types.js';

const COLUMNS = `id, story, ${utcIso('accepted_at')} AS accepted_at, accepted_by`;

/**
 * When a story happened: its earliest report's published_at, the date /news files it
 * under. A story with no dated report falls back to when it was accepted.
 */
const STORY_DATE = `COALESCE(
  (SELECT min(NULLIF(r->>'published_at', '')::timestamptz)
   FROM jsonb_array_elements(accepted.story->'reports') r),
  accepted.accepted_at)`;

export interface AcceptedRow {
  id: string;
  story: Story;
  /** UTC, with microseconds. */
  accepted_at: string;
  accepted_by: string;
}

@Injectable()
export class AcceptedRepository {
  constructor(private readonly db: DatabaseService) {}

  /** Newest story first, by when it happened, not when it was accepted. */
  list(): Promise<AcceptedRow[]> {
    return this.db.query<AcceptedRow>(
      `SELECT ${COLUMNS} FROM accepted ORDER BY ${STORY_DATE} DESC, accepted.accepted_at DESC, id`,
    );
  }

  /** A story accepted twice keeps its first acceptance. */
  async add(storyId: string, story: Story, by: string): Promise<AcceptedRow> {
    const inserted = await this.db.queryOne<AcceptedRow>(
      `INSERT INTO accepted (id, story, accepted_at, accepted_by) VALUES ($1, $2, now(), $3)
       ON CONFLICT (id) DO NOTHING RETURNING ${COLUMNS}`,
      [storyId, JSON.stringify(story), by],
    );
    if (inserted) return inserted;
    const existing = await this.db.queryOne<AcceptedRow>(
      `SELECT ${COLUMNS} FROM accepted WHERE id = $1`,
      [storyId],
    );
    if (!existing) throw new Error(`accepted story ${storyId} vanished`); // withdrawn in between
    return existing;
  }

  async remove(storyId: string): Promise<void> {
    await this.db.query('DELETE FROM accepted WHERE id = $1', [storyId]);
  }
}
