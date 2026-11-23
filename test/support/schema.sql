-- The tables this service reads and writes, as avn_news_scraper's migrations make them
-- (src/avn_scraper/migrations/001_news.sql there). The scraper owns the real schema; keep
-- this in step when it changes a column used here.
CREATE TABLE articles (
    id TEXT PRIMARY KEY,
    url TEXT NOT NULL,
    canonical_url TEXT,
    source_id TEXT,
    source_name TEXT,
    source_type TEXT,
    language TEXT,
    title TEXT,
    summary TEXT,
    body TEXT,
    author TEXT,
    image TEXT,
    published_at TIMESTAMPTZ,
    published_date DATE NOT NULL,
    scraped_at TIMESTAMPTZ NOT NULL,
    discovered_via TEXT,
    district TEXT,
    districts_mentioned TEXT[] NOT NULL DEFAULT '{}',
    story_cluster_id TEXT,
    body_missing BOOLEAN NOT NULL DEFAULT FALSE,
    raw_path TEXT,
    run_id TEXT
);

CREATE TABLE article_categories (
    article_id TEXT REFERENCES articles(id) ON DELETE CASCADE,
    category TEXT,
    score INTEGER,
    matched_terms JSONB NOT NULL DEFAULT '[]',
    PRIMARY KEY (article_id, category)
);

CREATE TABLE review (
    article_id TEXT PRIMARY KEY REFERENCES articles(id) ON DELETE CASCADE,
    verified INTEGER,
    notes TEXT,
    reviewed_at TIMESTAMPTZ
);

CREATE TABLE runs (
    run_id TEXT PRIMARY KEY, started_at TIMESTAMPTZ, finished_at TIMESTAMPTZ, stats JSONB
);

CREATE TABLE accepted (
    id TEXT PRIMARY KEY,
    story JSONB NOT NULL,
    accepted_at TIMESTAMPTZ NOT NULL,
    accepted_by TEXT NOT NULL DEFAULT ''
);
