import { DynamicModule, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AcceptedModule } from './accepted/accepted.module.js';
import { DEFAULT_LIMIT } from './common/rate-limits.js';
import { SettingsModule } from './config/config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { NewsModule } from './news/news.module.js';
import { RunsModule } from './runs/runs.module.js';

@Module({})
export class AppModule {
  /** Built when called, so the settings are read then (tests change them between apps). */
  static forRoot(): DynamicModule {
    return {
      module: AppModule,
      imports: [
        SettingsModule.forRoot(),
        ThrottlerModule.forRoot({ throttlers: [DEFAULT_LIMIT] }),
        DatabaseModule,
        NewsModule,
        AcceptedModule,
        RunsModule,
        HealthModule,
      ],
      providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
    };
  }
}
