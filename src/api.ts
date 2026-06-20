export interface NewsItem {
  id: string;
  title: string;
  link: string;
  summary: string;
  source: string;
  sourceId: string;
  category: string;
  publishedAt: string | null;
  tickers: string[];
}

export interface Category {
  id: string;
  label: string;
}

export interface NewsResponse {
  category: string;
  ticker: string | null;
  count: number;
  categories: Category[];
  items: NewsItem[];
}

export interface Article {
  ok: boolean;
  url?: string;
  title?: string;
  paragraphs?: string[];
  contentHtml?: string;
  text?: string;
  wordCount?: number;
  reason?: string;
}

async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const data = (await res.json()) as T;
  return data;
}

export function getNews(params: { category?: string; ticker?: string }): Promise<NewsResponse> {
  const qs = new URLSearchParams();
  if (params.category) qs.set("category", params.category);
  if (params.ticker) qs.set("ticker", params.ticker);
  return getJSON<NewsResponse>(`/api/news?${qs.toString()}`);
}

export function getArticle(link: string): Promise<Article> {
  return getJSON<Article>(`/api/article?url=${encodeURIComponent(link)}`);
}
