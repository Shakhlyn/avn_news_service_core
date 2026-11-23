import { DynamicModule, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { minutes, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { SettingsModule } from './config/config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { NewsModule } from './news/news.module.js';

/** Requests per client address per minute, kept in memory. Writes have their own, lower limit. */
export const DEFAULT_LIMIT = 120;
export const WRITE_LIMIT = 30;

@Module({})
export class AppModule {
  /** Built when called, so the settings are read then (tests change them between apps). */
  static forRoot(): DynamicModule {
    return {
      module: AppModule,
      imports: [
        SettingsModule.forRoot(),
        ThrottlerModule.forRoot({
          throttlers: [{ ttl: minutes(1), limit: DEFAULT_LIMIT }],
        }),
        DatabaseModule,
        NewsModule,
        HealthModule,
      ],
      providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
    };
  }
}
