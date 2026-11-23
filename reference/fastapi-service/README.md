# FastAPI service (reference copy)

A copy of the news service from `avn_news_scraper` at commit `815b1ad`
(`src/avn_scraper/`), kept only to port from. Nothing here runs or is
built. The scraper repo stays the source of truth for it.

| Here | What it was | Ported to |
|---|---|---|
| `main.py` | app, middleware, lifespan | `src/main.ts`, `src/app.module.ts`, `src/common/` |
| `core/config.py` | settings from .env | `src/config/` |
| `core/database.py` | psycopg pool | `src/database/` |
| `core/errors.py` | `{"error": "..."}` responses | `src/common/http-exception.filter.ts` |
| `core/security.py` | same-origin and review checks | `src/common/guards/` |
| `core/limiter.py` | rate limits | `@nestjs/throttler` in `src/app.module.ts` |
| `api/v1/endpoints/news.py`, `repositories/news.py`, `services/stories.py` | `GET /news` | `src/news/` |
| `api/v1/endpoints/accepted.py`, `repositories/accepted.py` | review desk | `src/accepted/` |
| `api/v1/endpoints/runs.py`, `repositories/runs.py` | `GET /runs` | `src/runs/` |
| `api/v1/endpoints/health.py` | `GET /health` | `src/health/` |
| `api/v1/endpoints/scrape.py`, `services/scheduler.py`, `services/scrape_manager.py` | manual and daily scrape | not ported: scraping stays on the local machine |
| `migrations/` | the database schema | not ported: the scraper owns the schema (`avn migrate`); the tests load these files |
| `tests/` | API tests | `src/**/*.spec.ts`, `test/` |
