import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import pg from 'pg';
import { Settings } from '../config/settings.js';

// DATE columns as 'YYYY-MM-DD' strings. pg would make them a Date at local midnight,
// which shifts the day for any server not on UTC.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

/**
 * The connection pool. It connects on the first query, so the service starts even while
 * the database is still coming up. A query waits 5 seconds at most for a connection, and
 * Postgres cancels one that runs over 30 seconds (a stuck lock), so a request can't hang.
 */
@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseService.name);
  readonly pool: pg.Pool;

  constructor(settings: Settings) {
    this.pool = new pg.Pool({
      connectionString: settings.databaseUrl,
      max: settings.dbPoolMax,
      connectionTimeoutMillis: 5_000,
      idleTimeoutMillis: 30_000,
      statement_timeout: 30_000,
      application_name: 'avn-news-service-core',
    });
    // An idle connection the server drops emits here; unhandled, it would end the process.
    this.pool.on('error', (err) =>
      this.logger.warn(`idle database connection lost: ${err.message}`),
    );
  }

  async query<T extends pg.QueryResultRow>(
    text: string,
    values: unknown[] = [],
  ): Promise<T[]> {
    const result = await this.pool.query<T>(text, values);
    return result.rows;
  }

  async queryOne<T extends pg.QueryResultRow>(
    text: string,
    values: unknown[] = [],
  ): Promise<T | undefined> {
    return (await this.query<T>(text, values))[0];
  }

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
