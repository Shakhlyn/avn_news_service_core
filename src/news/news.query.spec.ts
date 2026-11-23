import {
  likePattern,
  type NewsFilters,
  SqlParams,
  whereClause,
} from './news.query.js';

const NOW = new Date('2026-11-23T12:00:00Z');
const filters = (over: Partial<NewsFilters> = {}): NewsFilters => ({
  source: '',
  topic: '',
  q: '',
  page: 1,
  limit: 50,
  ...over,
});

describe('whereClause', () => {
  it('reaches past the last 24 hours only with dates or a search', () => {
    expect(whereClause(filters(), NOW, new SqlParams())).toContain(
      'scraped_at',
    );
    expect(
      whereClause(filters({ q: 'গুম' }), NOW, new SqlParams()),
    ).not.toContain('scraped_at');
    expect(
      whereClause(filters({ start: '2026-11-01' }), NOW, new SqlParams()),
    ).not.toContain('scraped_at');
  });

  it('puts every value in a parameter', () => {
    const params = new SqlParams();
    const sql = whereClause(
      filters({ source: "x' OR 1=1 --", q: 'a' }),
      NOW,
      params,
    );
    expect(sql).not.toContain('OR 1=1');
    expect(params.values).toEqual(["x' OR 1=1 --", '%a%']);
  });

  it('leaves out the filter being counted', () => {
    const params = new SqlParams();
    expect(
      whereClause(filters({ source: 's' }), NOW, params, 'source'),
    ).not.toContain('source_id');
  });
});

describe('likePattern', () => {
  it('escapes the wildcards', () => {
    expect(likePattern('50%_a\\')).toBe('%50\\%\\_a\\\\%');
  });
});
