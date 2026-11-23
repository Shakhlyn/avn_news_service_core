import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';

// The scraper owns the schema; tests build it from the same migration files.
const MIGRATIONS = join(
  import.meta.dirname,
  '../../reference/fastapi-service/migrations',
);

export interface Article {
  id: string;
  url?: string;
  canonical_url?: string | null;
  source_id?: string;
  source_name?: string | null;
  language?: string | null;
  title?: string | null;
  summary?: string | null;
  body?: string | null;
  published_at?: string | null;
  published_date?: string;
  scraped_at?: string;
  district?: string | null;
  story_cluster_id?: string | null;
  body_missing?: boolean;
  categories?: { category: string; score: number; matched_terms: string[] }[];
}

/** A throwaway schema with the real migrations. `url` points at it; `drop()` removes it. */
export class TestDatabase {
  private constructor(
    readonly url: string,
    private readonly schema: string,
    private readonly admin: pg.Client,
    private readonly client: pg.Client,
  ) {}

  static async create(): Promise<TestDatabase> {
    const base = process.env.TEST_DATABASE_URL;
    if (!base) throw new Error('set TEST_DATABASE_URL (see .env.example)');
    const schema = `test_${randomUUID().replaceAll('-', '')}`;
    const admin = new pg.Client({ connectionString: base });
    await admin.connect();
    await admin.query(`CREATE SCHEMA ${schema}`);
    const url = `${base}${base.includes('?') ? '&' : '?'}options=-c%20search_path%3D${schema}`;
    const client = new pg.Client({ connectionString: url });
    await client.connect();
    for (const file of readdirSync(MIGRATIONS)
      .filter((f) => f.endsWith('.sql'))
      .sort()) {
      await client.query(readFileSync(join(MIGRATIONS, file), 'utf8'));
    }
    return new TestDatabase(url, schema, admin, client);
  }

  query(sql: string, values: unknown[] = []): Promise<pg.QueryResult> {
    return this.client.query(sql, values);
  }

  /** An article as the scraper saves it, matched to death_penalty unless told otherwise. */
  async saveArticle(over: Article): Promise<void> {
    const now = new Date().toISOString();
    const a = {
      url: `https://x.test/${over.id}`,
      canonical_url: `https://x.test/${over.id}`,
      source_id: 'x',
      source_name: 'X',
      language: 'bn',
      title: `title ${over.id}`,
      summary: 's',
      body: 'b',
      published_at: now,
      published_date: now.slice(0, 10),
      scraped_at: now,
      district: null,
      story_cluster_id: over.id,
      body_missing: false,
      categories: [
        { category: 'death_penalty', score: 10, matched_terms: ['ফাঁসি'] },
      ],
      ...over,
    };
    await this.query(
      `INSERT INTO articles (id, url, canonical_url, source_id, source_name, language, title, summary,
         body, published_at, published_date, scraped_at, district, story_cluster_id, body_missing)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [
        a.id,
        a.url,
        a.canonical_url,
        a.source_id,
        a.source_name,
        a.language,
        a.title,
        a.summary,
        a.body,
        a.published_at,
        a.published_date,
        a.scraped_at,
        a.district,
        a.story_cluster_id,
        a.body_missing,
      ],
    );
    for (const c of a.categories) {
      await this.query(
        'INSERT INTO article_categories (article_id, category, score, matched_terms) VALUES ($1,$2,$3,$4)',
        [a.id, c.category, c.score, JSON.stringify(c.matched_terms)],
      );
    }
  }

  async drop(): Promise<void> {
    await this.client.end();
    await this.admin.query(`DROP SCHEMA ${this.schema} CASCADE`);
    await this.admin.end();
  }
}
