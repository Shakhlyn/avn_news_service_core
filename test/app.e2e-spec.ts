import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApp, SITE } from './support/app.js';
import { TestDatabase } from './support/database.js';

describe('the app around the routes', () => {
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

  it('is healthy when the database answers, and is never rate limited', async () => {
    const codes = new Set<number>();
    for (let i = 0; i < 130; i++)
      codes.add(
        (await request(app.getHttpServer()).get('/api/v1/health')).status,
      );
    expect([...codes]).toEqual([200]);
    const res = await request(app.getHttpServer()).get('/api/v1/health');
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('refuses another host', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health')
      .set('host', 'evil.test');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid host header.' });
  });

  it('allows browser calls from the site only', async () => {
    const preflight = (origin: string) =>
      request(app.getHttpServer())
        .options('/api/v1/health')
        .set('origin', origin)
        .set('access-control-request-method', 'POST')
        .set('access-control-request-headers', 'content-type');
    expect((await preflight(SITE)).headers['access-control-allow-origin']).toBe(
      SITE,
    );
    expect(
      (await preflight('https://evil.test')).headers[
        'access-control-allow-origin'
      ],
    ).toBeUndefined();
  });

  it('sends no-store and nosniff, and does not say what it runs on', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health');
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('answers an unknown route with a plain error', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/nothing');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: expect.any(String) });
  });
});

describe('settings', () => {
  it('refuses a wildcard host', async () => {
    await expect(
      createApp('postgresql://x@127.0.0.1:1/x', { ALLOWED_HOSTS: '["*"]' }),
    ).rejects.toThrow(/not allowed/);
  });

  it('refuses a missing CORS_ORIGINS', async () => {
    await expect(
      createApp('postgresql://x@127.0.0.1:1/x', { CORS_ORIGINS: '' }),
    ).rejects.toThrow(/CORS_ORIGINS/);
  });

  it('answers 503 when the database is down', async () => {
    const app = await createApp('postgresql://nobody@127.0.0.1:1/none');
    const res = await request(app.getHttpServer()).get('/api/v1/health');
    await app.close();
    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      error: 'The news database could not be reached.',
    });
  });
});
