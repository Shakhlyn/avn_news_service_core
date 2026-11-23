import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './env.js';

/** The validated settings, typed. Read once at startup. */
@Injectable()
export class Settings {
  readonly databaseUrl: string;
  readonly dbPoolMax: number;
  /** On behaves like staging: all news and Accept. Off, like production. */
  readonly reviewing: boolean;
  readonly corsOrigins: readonly string[];
  readonly allowedHosts: readonly string[];
  readonly categoryOrder: readonly string[];
  readonly trustProxy: boolean | number | string;

  constructor(config: ConfigService<Env, true>) {
    this.databaseUrl = config.get('DATABASE_URL', { infer: true });
    this.dbPoolMax = config.get('DB_POOL_MAX', { infer: true });
    this.reviewing = config.get('AVN_REVIEW', { infer: true }) === 'on';
    this.corsOrigins = config.get('CORS_ORIGINS', { infer: true });
    this.allowedHosts = config
      .get('ALLOWED_HOSTS', { infer: true })
      .map((h) => h.toLowerCase());
    this.categoryOrder = config.get('CATEGORY_ORDER', { infer: true });
    this.trustProxy = config.get('TRUST_PROXY', { infer: true });
  }
}
