import { DEFAULT_CATEGORY_ORDER, envSchema } from './env.js';

const base = {
  DATABASE_URL: 'postgresql://avn:x@localhost:5435/avndb',
  DB_POOL_MAX: '10',
  CORS_ORIGINS: '["https://avnbd.org"]',
  ALLOWED_HOSTS: '["news-api.avnbd.org"]',
};

describe('envSchema', () => {
  it('fills the defaults', () => {
    const env = envSchema.parse(base);
    expect(env).toMatchObject({
      PORT: 8800,
      HOST: '127.0.0.1',
      DB_POOL_MAX: 10,
      AVN_REVIEW: '',
      TRUST_PROXY: false,
    });
    expect(env.CATEGORY_ORDER).toEqual(DEFAULT_CATEGORY_ORDER);
    expect(env.CORS_ORIGINS).toEqual(['https://avnbd.org']);
  });

  it.each([
    ['DATABASE_URL', 'mysql://x@y/z'],
    ['DB_POOL_MAX', '0'],
    ['CORS_ORIGINS', 'https://avnbd.org'],
    ['CORS_ORIGINS', '[]'],
    ['CORS_ORIGINS', '["javascript:alert(1)"]'],
    ['ALLOWED_HOSTS', '["*"]'],
  ])('refuses %s=%s', (key, value) => {
    expect(envSchema.safeParse({ ...base, [key]: value }).success).toBe(false);
  });

  it.each([
    ['', false],
    ['1', 1],
    ['loopback', 'loopback'],
    ['true', true],
  ])('reads TRUST_PROXY=%j', (value, expected) => {
    expect(envSchema.parse({ ...base, TRUST_PROXY: value }).TRUST_PROXY).toBe(
      expected,
    );
  });
});
