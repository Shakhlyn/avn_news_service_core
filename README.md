# AVN news service (core)

The API behind the news watch on the AVN site (`/dashboard`): the news found by the
scraper, and the stories the team accepts. NestJS 12 on Node 26, Postgres through `pg`.

It used to live inside [`avn_news_scraper`](../avn_news_scraper) as a FastAPI service. A
server's address gets blocked by the outlets when it scrapes, so scraping stays on a local
machine and this service is the part that can live on a server:

```
local machine                                server
avn_news_scraper ── writes ──►  Postgres  ◄── reads, writes `accepted` ── avn-news-service-core ◄── avnbd.org
(daily 23:30 scrape, `avn migrate`)                                        (this repo)
```

Both talk to the same database. The scraper owns the schema; this service never migrates.

## Set up

Needs Node 26.13.1 (LTS) or newer and the scraper's Postgres (the `avn-postgres` container
from `avn_postgres_db/pg-stack` when local).

```sh
npm ci
cp .env.example .env      # then fill in DATABASE_URL and TEST_DATABASE_URL
npm run start:dev         # http://127.0.0.1:8800/api/v1/health
```

Every setting is in `.env.example` with what it does. Required: `DATABASE_URL`,
`DB_POOL_MAX`, `CORS_ORIGINS`, `ALLOWED_HOSTS`. Values in the environment win over `.env`.
A missing or bad value stops the service at startup and names the variable.

## Commands

| | |
|---|---|
| `npm run start:dev` | run with reload |
| `npm run build && npm run start:prod` | build to `dist/` and run that |
| `npm test` | unit tests (no database) |
| `npm run test:e2e` | the real app against Postgres, each test in a throwaway schema built from the scraper's migrations |
| `npm run lint`, `npm run typecheck`, `npm run format` | oxlint, tsc, prettier |

## API

Everything is under `/api/v1`, answers JSON, and every error is `{"error": "..."}`.

| Route | What |
|---|---|
| `GET /news?from&to&source&topic&q&page&limit` | stories, widest reported first. No dates and no search: the last 24 hours of scraping. Review desk only (404 otherwise). |
| `GET /accepted` | the accepted stories, newest first. `reviewing` says which mode the service is in. |
| `POST /accepted` `{"id": "..."}` | accept a story (copied from the database). Review desk only. |
| `DELETE /accepted/:id` | withdraw it. Review desk only. |
| `GET /runs?limit` | the scraper's latest runs and their outcome |
| `GET /health` | 200 when the database answers, 503 when not. Not rate limited. |

`AVN_REVIEW=on` is the review desk (like staging): all news and the Accept button. Off, it is
read-only and shows accepted stories only (like production), without who accepted them.

The scrape routes of the old service (`POST/GET /scrape`) and its daily scheduler are not
here: run `./serve.sh` or `avn run` in the scraper on the local machine.

## Security

- No sign-in. Writes need `AVN_REVIEW=on`, an `Origin` that is in `CORS_ORIGINS` (or the
  service itself), and come under a rate limit of 30 a minute. Anyone who can load the
  site from an allowed origin can accept stories on a reviewing instance, so keep
  `AVN_REVIEW` off on a public server until there is a sign-in.
- Requests whose `Host` is not in `ALLOWED_HOSTS` get a 400 (DNS rebinding). `*` is refused.
- Rate limits: 120 requests a minute per address, in memory (one instance). Behind a proxy
  set `TRUST_PROXY` so the limit counts clients, not the proxy.
- helmet headers, `cache-control: no-store`, JSON bodies up to 10 kB, every SQL value a
  parameter, and only `http(s)` links reach the page.

## Deploy

```sh
docker build -t avn-news-service-core .
docker run -d --env-file .env -p 127.0.0.1:8800:8800 avn-news-service-core
```

The image runs `node dist/main.js` as the `node` user and listens on `0.0.0.0:8800` inside
the container. Put a reverse proxy (TLS) in front, set `ALLOWED_HOSTS` to the public name,
`CORS_ORIGINS` to the site, and `TRUST_PROXY=1`. The database must be reachable from both
the server and the machine that scrapes.

## Layout

```
src/
  main.ts, setup.ts, app.module.ts   start-up and everything around the routes
  config/      settings from the environment, checked with Zod
  database/    pg pool, "database down" detection, utcIso()
  common/      error filter, validation, Host check, guards, rate limits
  news/        GET /news: SQL, story building
  accepted/    the review desk
  runs/        GET /runs
  health/      GET /health
test/          e2e tests and their helpers
reference/fastapi-service/   the FastAPI service this was ported from (read-only)
```
