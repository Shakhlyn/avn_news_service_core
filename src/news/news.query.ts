/** Builds $1, $2, ... placeholders: every value goes in as a parameter, never into the SQL. */
export class SqlParams {
  readonly values: unknown[] = [];

  add(value: unknown): string {
    this.values.push(value);
    return `$${this.values.length}`;
  }
}

export interface NewsFilters {
  start?: string;
  end?: string;
  source: string;
  topic: string;
  q: string;
  page: number;
  limit: number;
}

/** With no dates and no search, the page shows the latest scrape. */
export const isLatest = (f: NewsFilters): boolean => !(f.start || f.end || f.q);

/** Articles the page lists: not marked a false positive, and matched to some category. */
export const LISTED =
  'COALESCE(r.verified, 1) <> 0 AND EXISTS (SELECT 1 FROM article_categories c WHERE c.article_id = a.id)';
/** The story an article belongs to. */
export const STORY = "COALESCE(NULLIF(a.story_cluster_id, ''), a.id)";
export const HITS = 'FROM articles a LEFT JOIN review r ON r.article_id = a.id';

export function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/**
 * With no dates and no search, the last 24 hours of scraping; dates or a search reach all
 * of the history. `skip` leaves one filter out, for that filter's own choices.
 */
export function whereClause(
  f: NewsFilters,
  now: Date,
  params: SqlParams,
  skip?: 'source' | 'topic',
): string {
  const conds = [LISTED];
  if (f.start) conds.push(`a.published_date >= ${params.add(f.start)}`);
  if (f.end) conds.push(`a.published_date <= ${params.add(f.end)}`);
  if (isLatest(f))
    conds.push(
      `a.scraped_at >= ${params.add(new Date(now.getTime() - 24 * 3600_000))}`,
    );
  if (f.source && skip !== 'source')
    conds.push(`a.source_id = ${params.add(f.source)}`);
  if (f.topic && skip !== 'topic') {
    conds.push(
      `EXISTS (SELECT 1 FROM article_categories c WHERE c.article_id = a.id AND c.category = ${params.add(f.topic)})`,
    );
  }
  if (f.q) {
    const q = params.add(likePattern(f.q));
    conds.push(
      `(a.title ILIKE ${q} OR a.summary ILIKE ${q} OR a.body ILIKE ${q})`,
    );
  }
  return conds.join(' AND ');
}
