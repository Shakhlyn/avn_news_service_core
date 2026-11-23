import { z } from 'zod';

/** The scraper's categories in config/keywords.yaml order: how a story lists them. */
export const DEFAULT_CATEGORY_ORDER = [
  'extrajudicial_killing',
  'border_killing',
  'enforced_disappearance',
  'custodial_torture_death',
  'kneecapping',
  'death_penalty',
  'digital_security_act',
  'july_uprising',
];

/** A JSON list of strings in one variable, e.g. ["https://avnbd.org"]. */
const stringList = z
  .string()
  .transform((raw, ctx) => {
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      ctx.issues.push({
        code: 'custom',
        message: 'must be a JSON list, e.g. ["a","b"]',
        input: raw,
      });
      return z.NEVER;
    }
  })
  .pipe(z.array(z.string().trim().min(1)));

/** "" or "false" off, a number of hops, or what Express takes: "loopback", addresses, subnets. */
const trustProxy = z
  .string()
  .trim()
  .default('')
  .transform((v): boolean | number | string => {
    if (v === '' || v === 'false') return false;
    if (v === 'true') return true;
    return /^\d+$/.test(v) ? Number(v) : v;
  });

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(8100),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // The most database connections the API holds at once.
  DB_POOL_MAX: z.coerce.number().int().positive(),
  // "on" behaves like staging: all news and the Accept button. Anything else, like
  // production: accepted stories only, read-only.
  AVN_REVIEW: z.string().default(''),
  // Sites whose pages may call the API from a browser. No default: each deployment names its own.
  CORS_ORIGINS: stringList.pipe(
    z.array(z.url({ protocol: /^https?$/ })).min(1),
  ),
  // The names this service answers to, as they arrive in the Host header. No default. A page
  // elsewhere can point a domain of its own at this machine (DNS rebinding); its requests then
  // carry that domain as Host. The same-origin check trusts Host, so "*" is refused.
  ALLOWED_HOSTS: stringList
    .pipe(z.array(z.string()).min(1))
    .refine(
      (hosts) => !hosts.includes('*'),
      'name the hosts; * is not allowed',
    ),
  CATEGORY_ORDER: stringList
    .optional()
    .transform((v) => v ?? DEFAULT_CATEGORY_ORDER),
  // Behind nginx, Caddy or Cloudflare, so rate limits see the client, not the proxy.
  TRUST_PROXY: trustProxy,
  LOG_JSON: z
    .enum(['', 'true', 'false'])
    .default('')
    .transform((v) => v === 'true'),
});

export type Env = z.infer<typeof envSchema>;
