import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApp, ORIGIN, SITE } from './support/app.js';
import { TestDatabase } from './support/database.js';

describe('/api/v1/accepted', () => {
  let db: TestDatabase;
  let app: NestExpressApplication;
  const http = () => request(app.getHttpServer());
  const accept = (body: object, headers: Record<string, string> = ORIGIN) =>
    http().post('/api/v1/accepted').set(headers).send(body);
  const withdraw = (id: string, headers: Record<string, string> = ORIGIN) =>
    http().delete(`/api/v1/accepted/${id}`).set(headers);

  beforeEach(async () => {
    db = await TestDatabase.create();
    app = await createApp(db.url);
  });

  afterEach(async () => {
    await app.close();
    await db.drop();
  });

  it('copies the story from the database, not the request', async () => {
    await db.saveArticle({ id: 'a' });
    const made = await accept({ id: 'a', story: { title: 'forged' } });
    expect(made.status).toBe(201);
    const first = made.body.accepted;
    expect(first).toEqual({ at: expect.any(String), by: '' });

    // accepting again keeps the first acceptance
    expect((await accept({ id: 'a' })).body.accepted).toEqual(first);

    const listed = (await http().get('/api/v1/accepted')).body;
    expect(listed.reviewing).toBe(true);
    expect(listed.stories[0].reports[0].title).toBe('title a');
    expect(listed.stories[0].accepted.at).toBe(first.at);

    expect((await withdraw('a')).body).toEqual({ id: 'a', accepted: null });
    expect((await http().get('/api/v1/accepted')).body.stories).toEqual([]);
  });

  it('lists stories by when they happened, not when they were accepted', async () => {
    const story = (id: string, ...published: string[]) =>
      JSON.stringify({
        id,
        categories: [],
        district: '',
        score: 1,
        reports: published.map((at, i) => ({
          id: `${id}${i}`,
          published_at: at,
        })),
      });
    const add = (id: string, json: string, acceptedAt: string) =>
      db.query("INSERT INTO accepted VALUES ($1, $2, $3, '')", [
        id,
        json,
        acceptedAt,
      ]);
    // published 8 November, accepted last
    await add(
      'old',
      story('old', '2026-11-08T05:00:00Z'),
      '2026-11-23T06:00:00Z',
    );
    // first report 20 November, a later one 22 November
    await add(
      'mid',
      story('mid', '2026-11-22T05:00:00Z', '2026-11-20T05:00:00Z'),
      '2026-11-22T06:00:00Z',
    );
    // no dated report: its acceptance stands in
    await add('undated', story('undated', ''), '2026-11-21T06:00:00Z');
    await add(
      'new',
      story('new', '2026-11-22T09:00:00Z'),
      '2026-11-22T10:00:00Z',
    );

    const listed = (await http().get('/api/v1/accepted')).body.stories;
    expect(listed.map((s: { id: string }) => s.id)).toEqual([
      'new',
      'undated',
      'mid',
      'old',
    ]);
  });

  it('refuses an unknown story and a bad id', async () => {
    expect((await accept({ id: 'nope' })).status).toBe(404);
    const bad = await accept({ id: 'bad id!' });
    expect(bad.status).toBe(400);
    expect(bad.body.error).toMatch(/^Bad id:/);
    expect((await withdraw('bad%20id!')).status).toBe(400);
  });

  it.each<Record<string, string>>([{}, { origin: 'https://evil.test' }])(
    'refuses writes from another site (%j)',
    async (headers) => {
      await db.saveArticle({ id: 'a' });
      expect((await accept({ id: 'a' }, headers)).status).toBe(403);
      expect((await withdraw('a', headers)).status).toBe(403);
    },
  );

  it('takes writes from the site and from its own origin', async () => {
    await db.saveArticle({ id: 'a' });
    await db.saveArticle({ id: 'b' });
    expect((await accept({ id: 'a' }, { origin: SITE })).status).toBe(201);
    const own = { host: '127.0.0.1:8800', origin: 'http://127.0.0.1:8800' };
    expect((await accept({ id: 'b' }, own)).status).toBe(201);
  });

  it('limits writes to 30 a minute', async () => {
    const codes: number[] = [];
    for (let i = 0; i < 31; i++) codes.push((await withdraw('a')).status);
    expect(codes.slice(0, 30)).not.toContain(429);
    const last = await withdraw('a');
    expect(last.status).toBe(429);
    expect(last.body.error).toMatch(/^Too many requests/);
  });

  it('is read-only with reviewing off, and hides who accepted', async () => {
    await db.saveArticle({ id: 'a' });
    const story = {
      id: 'a',
      categories: [],
      district: '',
      score: 1,
      reports: [],
    };
    await db.query("INSERT INTO accepted VALUES ('a', $1, now(), 'someone')", [
      JSON.stringify(story),
    ]);
    await app.close();
    app = await createApp(db.url, { AVN_REVIEW: '' });

    expect((await accept({ id: 'a' })).status).toBe(403);
    expect((await withdraw('a')).status).toBe(403);
    const body = (await http().get('/api/v1/accepted')).body;
    expect(body.reviewing).toBe(false);
    expect(body.stories[0].accepted).not.toHaveProperty('by');
  });
});
