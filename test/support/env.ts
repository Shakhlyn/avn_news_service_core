// Vitest setup: TEST_DATABASE_URL from .env, if there is one.
import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');
