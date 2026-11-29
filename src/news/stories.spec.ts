import type { Report } from './news.types.js';
import {
  buildStories,
  safeUrl,
  snippet,
  SUMMARY_CHARS,
  toReport,
} from './stories.js';

describe('snippet', () => {
  it('cuts at a word', () => {
    expect(snippet('one  two\nthree')).toBe('one two three');
    expect(snippet('alpha beta gamma', 12)).toBe('alpha beta…');
    expect(snippet(null)).toBe('');
  });

  it('drops a trailing danda or comma before the ellipsis', () => {
    expect(snippet('এক দুই। তিন', 9)).toBe('এক দুই…');
  });

  it('cuts a long body the same as a short one', () => {
    const body = '  alpha\n\nbeta gamma '.repeat(200_000);
    expect(snippet(body, 12)).toBe('alpha beta…');
    expect(snippet(body, 17)).toBe('alpha beta gamma…');
    expect(snippet(body).length).toBeLessThanOrEqual(SUMMARY_CHARS + 1);
  });

  it('keeps text that fits exactly', () => {
    expect(snippet(' alpha  beta ', 10)).toBe('alpha beta');
    expect(snippet('😀 😀', 3)).toBe('😀 😀');
  });
});

describe('safeUrl', () => {
  it('passes only http addresses', () => {
    expect(safeUrl('javascript:alert(1)', 'https://x.test/a')).toBe(
      'https://x.test/a',
    );
    expect(safeUrl('data:text/html,x', '')).toBe('');
    expect(safeUrl(null, 'not a url')).toBe('');
  });
});

describe('toReport', () => {
  it('has no body and tidies the title', () => {
    const report = toReport(
      {
        id: 'a',
        url: 'https://x.test/a',
        canonical_url: null,
        source_id: 'x',
        source_name: null,
        language: null,
        title: ' a  b ',
        summary: null,
        body: 'the body',
        published_at: null,
        district: null,
        body_missing: false,
      },
      [],
    );
    expect(report).not.toHaveProperty('body');
    expect(report).toMatchObject({
      summary: 'the body',
      title: 'a b',
      source_name: 'x',
      published_at: '',
    });
  });
});

describe('buildStories', () => {
  const r = (
    id: string,
    source: string,
    score = 10,
    category = 'death_penalty',
    at = '2026-10-29',
  ): Report => ({
    id,
    url: '',
    source_id: source,
    source_name: source,
    language: '',
    title: '',
    summary: '',
    published_at: at,
    district: '',
    body_missing: false,
    categories: [{ category, score, terms: [] }],
  });

  it('makes a cluster one story, and the widest reported leads', () => {
    const clusters: Record<string, string> = { solo: 'solo', x1: 'x', x2: 'x' };
    const reports = [
      r('solo', 'a', 30),
      r('x1', 'a'),
      r('x2', 'b', 10, 'border_killing', '2026-10-30'),
    ];
    const stories = buildStories(reports, (x) => clusters[x.id], [
      'border_killing',
      'death_penalty',
    ]);
    expect(stories.map((s) => s.id)).toEqual(['x', 'solo']);
    expect(stories[0].reports.map((x) => x.id)).toEqual(['x2', 'x1']);
    expect(stories[0].categories).toEqual(['border_killing', 'death_penalty']);
  });
});
