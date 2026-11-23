import { Injectable } from '@nestjs/common';
import { Settings } from '../config/settings.js';
import { DatabaseService } from '../database/database.service.js';
import {
  HITS,
  isLatest,
  LISTED,
  type NewsFilters,
  SqlParams,
  STORY,
  whereClause,
} from './news.query.js';
import type { CategoryHit, NewsPage, Report, Story } from './news.types.js';
import { type ArticleRow, buildStories, toReport } from './stories.js';

// UTC with microseconds, as Postgres stores it. A JS Date would drop the microseconds,
// and reports sort by this string.
const PUBLISHED_AT = `to_char(a.published_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;

interface CategoryRow {
  article_id: string;
  category: string;
  score: number | null;
  matched_terms: string[] | null;
}

@Injectable()
export class NewsRepository {
  constructor(
    private readonly db: DatabaseService,
    private readonly settings: Settings,
  ) {}

  async listNews(f: NewsFilters, now = new Date()): Promise<NewsPage> {
    const pageParams = new SqlParams();
    const where = whereClause(f, now, pageParams);
    const page = await this.db.query<{ story: string }>(
      `WITH hits AS (SELECT a.id, a.source_id, ${STORY} AS story ${HITS} WHERE ${where})
       SELECT h.story
       FROM hits h JOIN article_categories c ON c.article_id = h.id
       GROUP BY h.story
       ORDER BY count(DISTINCT h.source_id) DESC, max(c.score) DESC, h.story
       LIMIT ${pageParams.add(f.limit)} OFFSET ${pageParams.add((f.page - 1) * f.limit)}`,
      pageParams.values,
    );
    const ids = page.map((r) => r.story);

    const countParams = new SqlParams();
    const counted = await this.db.queryOne<{ n: number }>(
      `SELECT count(DISTINCT ${STORY})::int AS n ${HITS} WHERE ${whereClause(f, now, countParams)}`,
      countParams.values,
    );
    const total = counted?.n ?? 0;

    let stories: Story[] = [];
    if (ids.length) {
      const params = new SqlParams();
      const clause = `${whereClause(f, now, params)} AND ${STORY} = ANY(${params.add(ids)})`;
      const built = new Map(
        (await this.stories(clause, params)).map((s) => [s.id, s]),
      );
      stories = ids.flatMap((id) => built.get(id) ?? []);
    }

    const sourceParams = new SqlParams();
    const sources = await this.db.query<{
      id: string;
      name: string | null;
      count: number;
    }>(
      `SELECT a.source_id AS id, max(a.source_name) AS name, count(*)::int AS count
       ${HITS} WHERE ${whereClause(f, now, sourceParams, 'source')}
       GROUP BY a.source_id ORDER BY name`,
      sourceParams.values,
    );
    const topicParams = new SqlParams();
    const topics = await this.db.query<{ key: string; count: number }>(
      `SELECT c.category AS key, count(DISTINCT ${STORY})::int AS count
       ${HITS} JOIN article_categories c ON c.article_id = a.id
       WHERE ${whereClause(f, now, topicParams, 'topic')} GROUP BY c.category`,
      topicParams.values,
    );

    return {
      generatedAt: now.toISOString(),
      latest: isLatest(f),
      total,
      page: f.page,
      pages: Math.max(1, Math.ceil(total / f.limit)),
      stories,
      sources,
      topics,
    };
  }

  /** Every report of a story, whichever day it came in. */
  async findStory(storyId: string): Promise<Story | undefined> {
    const params = new SqlParams();
    return (
      await this.stories(
        `${LISTED} AND ${STORY} = ${params.add(storyId)}`,
        params,
      )
    )[0];
  }

  private async stories(where: string, params: SqlParams): Promise<Story[]> {
    const rows = await this.db.query<ArticleRow & { story: string }>(
      `SELECT a.id, a.url, a.canonical_url, a.source_id, a.source_name, a.language, a.title,
              a.summary, a.body, ${PUBLISHED_AT} AS published_at, a.district, a.body_missing, ${STORY} AS story
       ${HITS} WHERE ${where}`,
      params.values,
    );
    if (!rows.length) return [];
    const hits = new Map<string, CategoryHit[]>();
    const categoryRows = await this.db.query<CategoryRow>(
      'SELECT article_id, category, score, matched_terms FROM article_categories WHERE article_id = ANY($1)',
      [rows.map((r) => r.id)],
    );
    for (const c of categoryRows) {
      const list = hits.get(c.article_id) ?? [];
      list.push({
        category: c.category,
        score: c.score ?? 0,
        terms: c.matched_terms ?? [],
      });
      hits.set(c.article_id, list);
    }
    const clusterOf = new Map(rows.map((r) => [r.id, r.story]));
    const reports: Report[] = rows.map((r) =>
      toReport(r, hits.get(r.id) ?? []),
    );
    return buildStories(
      reports,
      (report) => clusterOf.get(report.id) ?? report.id,
      this.settings.categoryOrder,
    );
  }
}
