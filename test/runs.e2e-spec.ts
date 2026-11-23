import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApp } from './support/app.js';
import { TestDatabase } from './support/database.js';

describe('GET /api/v1/runs', () => {
  let db: TestDatabase;
  let app: NestExpressApplication;

  beforeEach(async () => {
    db = await TestDatabase.create();
    app = await createApp(db.url);
  });

  afterEach(async () => {
    await app.close();
    await db.drop();
  });

  it('lists the runs newest first, with their outcome', async () => {
    const run = (id: string, at: string, stats: object) =>
      db.query('INSERT INTO runs VALUES ($1, $2, $2, $3)', [
        id,
        at,
        JSON.stringify(stats),
      ]);
    await run('old', '2026-11-20T17:30:00.123456Z', { outcome: { saved: 3 } });
    await run('new', '2026-11-21T17:30:00Z', {
      outcome: { saved: 5 },
      backfill: { month: '2025-05' },
    });

    const res = await request(app.getHttpServer())
      .get('/api/v1/runs')
      .query({ limit: 5 });
    expect(res.status).toBe(200);
    expect(res.body.map((r: { run_id: string }) => r.run_id)).toEqual([
      'new',
      'old',
    ]);
    expect(res.body[0]).toMatchObject({
      outcome: { saved: 5 },
      backfill: { month: '2025-05' },
      only_sources: null,
    });
    expect(res.body[1].started_at).toBe('2026-11-20T17:30:00.123456Z');
  });

  it('caps the limit', async () => {
    expect(
      (
        await request(app.getHttpServer())
          .get('/api/v1/runs')
          .query({ limit: 101 })
      ).status,
    ).toBe(400);
  });
});
