import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { vi } from 'vitest';
import { AppModule } from '../../src/app.module.js';
import { setupApp } from '../../src/setup.js';

/** The page origin the tests write from: one of CORS_ORIGINS. */
export const SITE = 'http://localhost:4321';
export const ORIGIN = { origin: SITE };

/** The real app (same setup as main.ts) on the given database, with env overrides. */
export async function createApp(
  databaseUrl: string,
  env: Record<string, string> = {},
): Promise<NestExpressApplication> {
  const settings = {
    DATABASE_URL: databaseUrl,
    DB_POOL_MAX: '4',
    AVN_REVIEW: 'on',
    CORS_ORIGINS: JSON.stringify([SITE]),
    // supertest sends Host: 127.0.0.1:<port>
    ALLOWED_HOSTS: '["127.0.0.1"]',
    TRUST_PROXY: '',
    ...env,
  };
  for (const [key, value] of Object.entries(settings)) vi.stubEnv(key, value);
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule.forRoot()],
  }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({
    bodyParser: false,
    logger: false,
  });
  setupApp(app);
  await app.init();
  return app;
}
