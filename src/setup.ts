import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { HttpExceptionFilter } from './common/http-exception.filter.js';
import { trustedHost } from './common/trusted-host.js';
import { validationPipe } from './common/validation.js';
import { Settings } from './config/settings.js';

/** Everything around the routes. main.ts and the tests both call it, so tests run the real thing. */
export function setupApp(app: NestExpressApplication): void {
  const settings = app.get(Settings);

  app.set('trust proxy', settings.trustProxy);
  app.set('x-powered-by', false);
  app.useBodyParser('json', { limit: '10kb' });

  app.enableCors({
    origin: [...settings.corsOrigins],
    methods: ['GET', 'POST', 'DELETE'],
    allowedHeaders: ['content-type'],
    maxAge: 600,
  });
  app.use(trustedHost(settings.allowedHosts));
  app.use(helmet());
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('cache-control', 'no-store');
    next();
  });

  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(validationPipe());
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableShutdownHooks();
}
