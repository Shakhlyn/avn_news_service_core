import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApp } from './support/app.js';
import { TestDatabase } from './support/database.js';

describe('GET /api/v1/news', () => {
  let db: TestDatabase;
  let app: NestExpressApplication;
  const get = (query: Record<string, string | number> = {}) =>
    request(app.getHttpServer()).get('/api/v1/news').query(query);

  beforeEach(async () => {
    db = await TestDatabase.create();
    app = await createApp(db.url);
  });

  afterEach(async () => {
    await app.close();
    await db.drop();
  });

  it('lists, filters and pages', async () => {
    await db.saveArticle({ id: 'a', source_id: 'one', body: 'বিশেষ শব্দ' });
    await db.saveArticle({ id: 'b', source_id: 'two' });
    await db.saveArticle({
      id: 'old',
      scraped_at: '2020-01-01T00:00:00Z',
      published_date: '2020-01-01',
    });

    expect((await get()).body.total).toBe(2);
    expect((await get({ q: 'বিশেষ' })).body.total).toBe(1);
    expect((await get({ source: 'two' })).body.stories[0].id).toBe('b');
    expect((await get({ from: '2020-01-01' })).body.total).toBe(3);

    const paged = (await get({ limit: 1, page: 2 })).body;
    expect([paged.pages, paged.stories.length]).toEqual([2, 1]);
    const pastEnd = (await get({ page: 9 })).body;
    expect([pastEnd.total, pastEnd.stories]).toEqual([2, []]);
    expect((await get()).body.stories[0].reports[0]).not.toHaveProperty('body');
  });

  it('counts the sources and topics for the filters', async () => {
    await db.saveArticle({ id: 'a', source_id: 'one', source_name: 'One' });
    await db.saveArticle({
      id: 'b',
      source_id: 'two',
      source_name: 'Two',
      categories: [
        { category: 'border_killing', score: 8, matched_terms: ['বিএসএফ'] },
      ],
    });
    const body = (await get({ source: 'one' })).body;
    expect(body.total).toBe(1);
    expect(body.sources).toEqual([
      { id: 'one', name: 'One', count: 1 },
      { id: 'two', name: 'Two', count: 1 },
    ]);
    expect(body.topics).toEqual([{ key: 'death_penalty', count: 1 }]);
  });

  it('puts the reports of one cluster in one story', async () => {
    await db.saveArticle({ id: 'a1', source_id: 'one', story_cluster_id: 'c' });
    await db.saveArticle({ id: 'a2', source_id: 'two', story_cluster_id: 'c' });
    const body = (await get()).body;
    expect(body.total).toBe(1);
    expect(body.stories[0].reports).toHaveLength(2);
  });

  it('leaves out false positives', async () => {
    await db.saveArticle({ id: 'keep' });
    await db.saveArticle({ id: 'wrong' });
    await db.query(
      "INSERT INTO review (article_id, verified) VALUES ('wrong', 0)",
    );
    expect((await get()).body.stories.map((s: { id: string }) => s.id)).toEqual(
      ['keep'],
    );
  });

  it('answers bad input with a plain error', async () => {
    const res = await get({ from: 'yesterday' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/^Bad from:/);
    expect((await get({ limit: 1000 })).status).toBe(400);
  });

  it('is on the review desk only', async () => {
    await app.close();
    app = await createApp(db.url, { AVN_REVIEW: '' });
    expect((await get()).status).toBe(404);
  });
});
