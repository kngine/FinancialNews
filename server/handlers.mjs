// Shared request handlers used by BOTH the Netlify functions (production) and
// the local dev server. Keeping the logic here guarantees local and deployed
// behavior are identical.

import { fetchNews, extractArticle, CATEGORIES, SOURCES } from "./core.mjs";

// Simple in-memory cache (per warm instance) to avoid hammering feeds and to
// avoid re-querying a source for an article we've already extracted.
const cache = new Map();
const NEWS_TTL_MS = 90 * 1000; // headlines refresh often
const ARTICLE_TTL_MS = 6 * 60 * 60 * 1000; // extracted bodies rarely change

function cacheGet(key) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < hit.ttl) return hit.v;
  return null;
}
function cacheSet(key, v, ttl = NEWS_TTL_MS) {
  cache.set(key, { t: Date.now(), v, ttl });
}

export function listSources() {
  return SOURCES.filter((s) => s.enabled).map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
  }));
}

export async function handleNews(params) {
  const category = params.category || "top";
  const ticker = params.ticker || "";
  const key = `news:${category}:${ticker}`;
  const cached = cacheGet(key);
  if (cached) return { status: 200, body: cached };

  const items = await fetchNews({ category, ticker, limit: 60 });
  const payload = {
    category,
    ticker: ticker || null,
    count: items.length,
    categories: CATEGORIES,
    items,
  };
  cacheSet(key, payload);
  return { status: 200, body: payload };
}

export async function handleArticle(params) {
  const url = params.url || "";
  if (!url) return { status: 400, body: { ok: false, reason: "Missing url parameter" } };

  const key = `article:${url}`;
  const cached = cacheGet(key);
  if (cached) return { status: 200, body: cached };

  const result = await extractArticle(url);
  if (result.ok) cacheSet(key, result, ARTICLE_TTL_MS);
  return { status: result.ok ? 200 : 422, body: result };
}
