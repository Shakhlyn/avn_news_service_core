import { minutes } from '@nestjs/throttler';

/** Requests per client address, kept in memory (one instance). Writes get a lower limit. */
export const DEFAULT_LIMIT = { ttl: minutes(1), limit: 120 };
export const WRITE_LIMIT = { ttl: minutes(1), limit: 30 };
