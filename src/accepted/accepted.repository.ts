import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import { utcIso } from '../database/sql.js';

const COLUMNS = `id, story, ${utcIso('accepted_at')} AS accepted_at, accepted_by`;
import type { Story } from '../news/news.types.js';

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

  list(): Promise<AcceptedRow[]> {
    return this.db.query<AcceptedRow>(
      `SELECT ${COLUMNS} FROM accepted ORDER BY accepted.accepted_at DESC, id`,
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
