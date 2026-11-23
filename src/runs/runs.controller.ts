import { Controller, Get, Injectable, Query } from '@nestjs/common';
import { z } from 'zod';
import { DatabaseService } from '../database/database.service.js';
import { utcIso } from '../database/sql.js';

export interface Run {
  run_id: string;
  started_at: string | null;
  finished_at: string | null;
  outcome: Record<string, unknown> | null;
  only_sources: string[] | null;
  /** Set for `avn backfill` runs, e.g. {"month": "2025-05"}. */
  backfill: Record<string, unknown> | null;
}

const runsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

@Injectable()
export class RunsRepository {
  constructor(private readonly db: DatabaseService) {}

  /** The scraper's runs, newest first. The scraper writes them from the local machine. */
  list(limit: number): Promise<Run[]> {
    return this.db.query<Run>(
      `SELECT run_id, ${utcIso('started_at')} AS started_at, ${utcIso('finished_at')} AS finished_at,
              stats->'outcome' AS outcome, stats->'only_sources' AS only_sources, stats->'backfill' AS backfill
       FROM runs ORDER BY runs.started_at DESC NULLS LAST LIMIT $1`,
      [limit],
    );
  }
}

@Controller('runs')
export class RunsController {
  constructor(private readonly runs: RunsRepository) {}

  @Get()
  list(
    @Query({ schema: runsQuerySchema }) query: z.infer<typeof runsQuerySchema>,
  ): Promise<Run[]> {
    return this.runs.list(query.limit);
  }
}
