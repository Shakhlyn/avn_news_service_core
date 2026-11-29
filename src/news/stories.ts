import type { CategoryHit, Report, Story } from './news.types.js';

export const SUMMARY_CHARS = 320;

/**
 * The first `limit` characters of `text`, cut at a word. It reads words only until it has
 * more than `limit`, so a long article body costs no more CPU than a short one.
 */
export function snippet(
  text: string | null | undefined,
  limit = SUMMARY_CHARS,
): string {
  const words: string[] = [];
  let length = 0; // code points of the words joined by single spaces
  for (const [word] of (text ?? '').matchAll(/\S+/g)) {
    length += (words.length ? 1 : 0) + Array.from(word).length;
    words.push(word);
    if (length > limit) break;
  }
  const chars = Array.from(words.join(' '));
  if (chars.length <= limit) return chars.join('');
  const cut = chars.slice(0, limit).join('');
  const space = cut.lastIndexOf(' ');
  return (
    (space === -1 ? cut : cut.slice(0, space)).replace(/[ ,;:।]+$/u, '') + '…'
  );
}

/**
 * The first candidate that is a plain http(s) address, else "". Addresses come from the
 * outlets' pages, so a javascript: or data: link must never reach an href.
 */
export function safeUrl(...candidates: (string | null | undefined)[]): string {
  for (const candidate of candidates) {
    const url = (candidate ?? '').trim();
    if (!URL.canParse(url)) continue;
    const parsed = new URL(url);
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      parsed.host
    )
      return url;
  }
  return '';
}

export interface ArticleRow {
  id: string;
  url: string;
  canonical_url: string | null;
  source_id: string;
  source_name: string | null;
  language: string | null;
  title: string | null;
  summary: string | null;
  body: string | null;
  published_at: Date | string | null;
  district: string | null;
  body_missing: boolean | null;
}

export function toReport(row: ArticleRow, categories: CategoryHit[]): Report {
  const published = row.published_at;
  return {
    id: row.id,
    url: safeUrl(row.canonical_url, row.url),
    source_id: row.source_id,
    source_name: row.source_name || row.source_id,
    language: row.language ?? '',
    title: (row.title ?? '').split(/\s+/).filter(Boolean).join(' '),
    // The outlet's summary, else the start of the body.
    summary: snippet(row.summary || row.body),
    published_at:
      published instanceof Date ? published.toISOString() : (published ?? ''),
    district: row.district ?? '',
    body_missing: Boolean(row.body_missing),
    categories: [...categories].sort((a, b) => b.score - a.score),
  };
}

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * One story per cluster: reports newest first and the union of their categories in `order`.
 * Stories carried by more outlets come first, then the stronger match.
 */
export function buildStories(
  reports: Report[],
  clusterOf: (report: Report) => string,
  order: readonly string[],
): Story[] {
  const groups = new Map<string, Report[]>();
  for (const r of reports) {
    const key = clusterOf(r);
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  const rank = new Map(order.map((c, i) => [c, i]));
  const rankOf = (c: string) => rank.get(c) ?? rank.size;

  const stories: Story[] = [];
  for (const [cluster, group] of groups) {
    group.sort(
      (a, b) => compare(b.published_at, a.published_at) || compare(b.id, a.id),
    );
    const hits = group.flatMap((r) => r.categories);
    stories.push({
      id: cluster,
      categories: [...new Set(hits.map((c) => c.category))].sort(
        (a, b) => rankOf(a) - rankOf(b) || compare(a, b),
      ),
      district: group.find((r) => r.district)?.district ?? '',
      score: Math.max(0, ...hits.map((c) => c.score)),
      reports: group,
    });
  }
  const outlets = (s: Story) => new Set(s.reports.map((r) => r.source_id)).size;
  return stories.sort(
    (a, b) =>
      outlets(b) - outlets(a) || b.score - a.score || compare(a.id, b.id),
  );
}
