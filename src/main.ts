import { ConsoleLogger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import type { Env } from './config/env.js';
import { setupApp } from './setup.js';

async function bootstrap(): Promise<void> {
  // Logs wait until .env is read, so LOG_JSON from it applies to the first line too.
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule.forRoot(),
    {
      bodyParser: false,
      bufferLogs: true,
    },
  );
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  app.useLogger(
    new ConsoleLogger({ json: config.get('LOG_JSON', { infer: true }) }),
  );
  setupApp(app);
  await app.listen(
    config.get('PORT', { infer: true }),
    config.get('HOST', { infer: true }),
  );
}
await bootstrap();
