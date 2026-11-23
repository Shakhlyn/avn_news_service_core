export interface CategoryHit {
  category: string;
  score: number;
  terms: string[];
}

/** One outlet's article, trimmed to what the page shows: no body, no image. */
export interface Report {
  id: string;
  url: string;
  source_id: string;
  source_name: string;
  language: string;
  title: string;
  summary: string;
  published_at: string;
  district: string;
  body_missing: boolean;
  categories: CategoryHit[];
}

/** One story: every report sharing a story_cluster_id. */
export interface Story {
  id: string;
  categories: string[];
  district: string;
  score: number;
  reports: Report[];
}

export interface NewsPage {
  generatedAt: string;
  latest: boolean;
  total: number;
  page: number;
  pages: number;
  stories: Story[];
  sources: { id: string; name: string | null; count: number }[];
  topics: { key: string; count: number }[];
}
