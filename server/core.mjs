import Parser from "rss-parser";
import { extract } from "@extractus/article-extractor";
import sanitizeHtml from "sanitize-html";
import { SOURCES, CATEGORIES, COMPANY_TICKERS } from "./sources.mjs";

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

// Rotated through on retries to get past per-client rate limits / bot checks.
const USER_AGENTS = [
  USER_AGENT,
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const rss = new Parser({
  timeout: 12000,
  headers: { "User-Agent": USER_AGENT, Accept: "application/rss+xml, application/xml, text/xml, */*" },
  customFields: {
    item: [
      ["media:content", "mediaContent", { keepArray: true }],
      ["category", "categories", { keepArray: true }],
    ],
  },
});

// ----------------------------- Ticker detection -----------------------------

const EXCHANGE_RE =
  /\((?:NASDAQ|NYSE|NYSEAMERICAN|NYSE American|AMEX|OTC|OTCMKTS|NYSE Arca|CBOE|TSX|LON|LSE|FRA)\s*:\s*([A-Z]{1,5}(?:\.[A-Z])?)\)/g;
const DOLLAR_RE = /\$([A-Z]{1,5})(?:\b)/g;

const COMPANY_RE = COMPANY_TICKERS.map(([name, ticker]) => ({
  ticker,
  re: new RegExp(`\\b${escapeRegExp(name)}\\b`, "i"),
}));

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// A small denylist so $-words and short caps don't create junk tags.
const TICKER_DENYLIST = new Set([
  "A", "I", "CEO", "CFO", "COO", "CTO", "USA", "US", "UK", "EU", "GDP", "CPI",
  "IPO", "ETF", "SEC", "FED", "FOMC", "AI", "EV", "PR", "Q1", "Q2", "Q3", "Q4",
  "AM", "PM", "EST", "PST", "ET", "PT", "NEW", "FOR", "THE", "AND", "BUY", "ALL",
]);

export function detectTickers(text, seedTicker) {
  const found = new Set();
  if (seedTicker) found.add(seedTicker.toUpperCase());
  if (!text) return [...found];

  let m;
  EXCHANGE_RE.lastIndex = 0;
  while ((m = EXCHANGE_RE.exec(text))) {
    if (!TICKER_DENYLIST.has(m[1])) found.add(m[1].toUpperCase());
  }
  DOLLAR_RE.lastIndex = 0;
  while ((m = DOLLAR_RE.exec(text))) {
    if (!TICKER_DENYLIST.has(m[1])) found.add(m[1].toUpperCase());
  }
  for (const { ticker, re } of COMPANY_RE) {
    if (re.test(text)) found.add(ticker);
  }
  return [...found].slice(0, 6);
}

// ------------------------------- News listing -------------------------------

// Non-English function words common in PR feeds (de/fr/es/nl/it/pt).
const NON_EN_RE =
  /\b(und|oder|der|die|das|für|mit|sind|auch|von|über|werden|nicht|les|des|une|pour|avec|dans|sur|nous|cette|être|cómo|según|para|con|los|las|está|también|implementó|meldt|van|het|een|voor|naar|met|zijn|della|delle|degli|sono|anche|più|società)\b/i;

function isLikelyEnglish(text) {
  if (!text) return true;
  if (NON_EN_RE.test(text)) return false;
  // Many accented characters also signal a non-English headline.
  const accents = (text.match(/[\u00C0-\u024F]/g) || []).length;
  if (accents >= 3) return false;
  return true;
}

function cleanText(html) {
  if (!html) return "";
  return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeItem(item, source) {
  const title = (item.title || "").trim();
  const link = (item.link || item.guid || "").trim();
  const summary = cleanText(item.contentSnippet || item.summary || item.content || "").slice(0, 320);
  const isoDate = item.isoDate || item.pubDate || null;
  const tickers = detectTickers(`${title} ${summary}`, source.seedTicker);
  return {
    id: hash(link || title),
    title,
    link,
    summary,
    source: source.name,
    sourceId: source.id,
    category: source.category,
    publishedAt: isoDate ? new Date(isoDate).toISOString() : null,
    tickers,
  };
}

function hash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = (h * 33) ^ str.charCodeAt(i);
  return (h >>> 0).toString(36);
}

async function fetchFeed(source) {
  try {
    const feed = await rss.parseURL(source.url);
    return (feed.items || []).map((it) => normalizeItem(it, source));
  } catch (err) {
    return { error: String(err?.message || err), sourceId: source.id };
  }
}

/**
 * Aggregate news across enabled sources.
 * @param {{category?: string, ticker?: string, limit?: number}} opts
 */
export async function fetchNews(opts = {}) {
  const { category, ticker, limit = 60 } = opts;

  const wantTicker = ticker ? ticker.toUpperCase().replace(/[^A-Z.]/g, "") : null;

  // For a ticker view we scan every working source (not just one category) so
  // we maximize the chance of finding news mentioning that symbol. For a
  // category view we only hit that category's feeds.
  let sources = SOURCES.filter((s) => s.enabled);
  if (!wantTicker) {
    if (category === "top") {
      // Top Stories = editorial outlets only (keeps press-release noise out).
      sources = sources.filter((s) => s.inTop);
    } else if (category) {
      sources = sources.filter((s) => s.category === category);
    }
  }

  const results = await Promise.all(sources.map(fetchFeed));
  let items = [];
  for (const r of results) if (Array.isArray(r)) items.push(...r);

  // Drop obviously non-English items (press-release feeds carry many).
  items = items.filter((it) => isLikelyEnglish(it.title));

  if (wantTicker) {
    items = items.filter((it) => it.tickers.includes(wantTicker));
  }

  // Deduplicate by link/title.
  const seen = new Set();
  const deduped = [];
  for (const it of items) {
    if (!it.title || !it.link) continue;
    const key = it.link.split("?")[0];
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(it);
  }

  deduped.sort((a, b) => {
    const da = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const db = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    return db - da;
  });

  return deduped.slice(0, limit);
}

// --------------------------- Reader-mode extraction -------------------------

// Phrases that signal boilerplate (disclaimers / promos) to drop from content.
const DISCLAIMER_RE =
  /(this article is|the views expressed|the motley fool owns|fool.com|disclosure:|disclaimer:|forward-looking statements|past performance|not investment advice|terms of service|all rights reserved|©|read more:|sign up for|subscribe to|follow us on|click here|contact:|investor relations|cautionary note|safe harbor|about [a-z0-9 .,&]+\binc\b)/i;

// Captions, quote-widget labels, and other non-article chrome to drop.
const NOISE_RE =
  /^(image source|image:|photo:|source:|getty images|today'?s change|current price|day'?s range|days range|52[\s-]?wk|52[\s-]?week|market cap|avg vol|average volume|volume|p\/e ratio|forward p\/e|price\/earnings|dividend yield|eps \(ttm\)|read more|advertisement|story continues|continue reading|sign up|subscribe|loading|\d+\s*min read)/i;

// Photo-credit agencies and caption signals (checked only on leading lines).
const CAPTION_RE =
  /(getty images|bloomberg via|via getty|\| reuters|\| bloomberg|\| getty|nurphoto|sopa images|anadolu agency|afp via|ap photo|associated press|\(photo)/i;

// Whether a *leading* paragraph is most likely an image caption / kicker.
function looksLikeCaption(p) {
  if (CAPTION_RE.test(p)) return true;
  // Ends with a date, e.g. "...New York, Sept. 19, 2025."
  if (/,\s*[A-Z][a-z]{2,8}\.?\s+\d{1,2},\s+\d{4}\.?$/.test(p)) return true;
  // Short verbless fragment used as a kicker/caption.
  const words = p.split(/\s+/).length;
  if (words < 16 && !/[.!?]/.test(p)) return true;
  return false;
}

// True if a line is widget/caption noise rather than real article prose.
function isNoise(p) {
  if (!p) return true;
  // Keep numbered section headings like "1. Nvidia".
  if (/^\d+\.\s+[A-Z][A-Za-z]/.test(p)) return false;
  if (NOISE_RE.test(p)) return true;
  if (DISCLAIMER_RE.test(p)) return true;
  // Standalone date/time bylines, e.g. "Jun 19, 2026, 5:51 p.m."
  if (/^[A-Z][a-z]{2,8}\.?\s+\d{1,2},\s+\d{4}/.test(p) && p.split(/\s+/).length <= 9) return true;
  const letters = (p.match(/[A-Za-z]/g) || []).length;
  if (letters < 3) return true; // "(", "%) $", lone punctuation
  if (/^[\s$()%+\-.,\d]+$/.test(p)) return true; // pure number/symbol (quote widgets)
  const words = p.split(/\s+/);
  if (words.length <= 3 && /[%$()]/.test(p)) return true; // tiny price fragments
  if (p.length < 25 && /:$/.test(p)) return true; // dangling labels
  return false;
}

function decodeEntities(s) {
  return s
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&apos;|&#0*39;|&rsquo;|&#8217;/gi, "'")
    .replace(/&lsquo;|&#8216;/gi, "'")
    .replace(/&ldquo;|&#8220;/gi, '"')
    .replace(/&rdquo;|&#8221;/gi, '"')
    .replace(/&ndash;|&#8211;/gi, "\u2013")
    .replace(/&mdash;|&#8212;/gi, "\u2014")
    .replace(/&hellip;|&#8230;/gi, "\u2026")
    .replace(/&lt;|&#60;/gi, "<")
    .replace(/&gt;|&#62;/gi, ">")
    .replace(/&#(\d+);/g, (_, n) => {
      try {
        return String.fromCodePoint(Number(n));
      } catch {
        return "";
      }
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => {
      try {
        return String.fromCodePoint(parseInt(n, 16));
      } catch {
        return "";
      }
    })
    .replace(/&amp;/gi, "&");
}

function paragraphsFromHtml(html) {
  // Remove figures/captions (image descriptions) entirely before extraction.
  const noFigures = html
    .replace(/<figure[\s\S]*?<\/figure>/gi, " ")
    .replace(/<figcaption[\s\S]*?<\/figcaption>/gi, " ");
  // Mark block boundaries with newlines, strip all tags, then split.
  // Important: we collapse whitespace *within* a line only, never across
  // lines, so paragraph boundaries survive.
  const marked = noFigures
    .replace(/<\/(p|h2|h3|h4|li|blockquote|div)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n");
  const noTags = sanitizeHtml(marked, { allowedTags: [], allowedAttributes: {} });
  return noTags
    .split("\n")
    .map((s) => decodeEntities(s).replace(/[ \t\u00a0]+/g, " ").trim())
    .filter(Boolean);
}

// Errors that are worth retrying with a different identity / after a pause.
function isRetryable(msg) {
  return /\b(401|403|408|409|425|429|5\d\d)\b|timeout|aborted|network|fetch failed|socket|ECONNRESET|ETIMEDOUT/i.test(
    msg
  );
}

// Try extraction repeatedly, rotating User-Agents and backing off, to get past
// per-client rate limits / bot checks that some sources apply to reader views.
async function extractWithRetry(url, maxAttempts = USER_AGENTS.length) {
  let lastErr = "unknown error";
  for (let i = 0; i < maxAttempts; i++) {
    const ua = USER_AGENTS[i % USER_AGENTS.length];
    try {
      const article = await extract(
        url,
        {},
        {
          headers: {
            "user-agent": ua,
            "accept-language": "en-US,en;q=0.9",
            accept:
              "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
          },
          signal: AbortSignal.timeout(20000),
        }
      );
      if (article && article.content) return article;
      lastErr = "empty content";
    } catch (err) {
      lastErr = String(err?.message || err);
      if (!isRetryable(lastErr) && i >= 1) break; // non-rate-limit failure: stop early
    }
    // Exponential-ish backoff with jitter before the next identity.
    await sleep(250 * (i + 1) + Math.floor(Math.random() * 200));
  }
  throw new Error(lastErr);
}

/**
 * Fetch an article URL and return ONLY the cleaned main content.
 * Returns { ok: true, ... } or { ok: false, reason }.
 */
export async function extractArticle(url) {
  if (!url || !/^https?:\/\//i.test(url)) {
    return { ok: false, reason: "Invalid URL" };
  }

  let article;
  try {
    article = await extractWithRetry(url);
  } catch (err) {
    return { ok: false, reason: `Fetch failed: ${err?.message || err}` };
  }

  if (!article || !article.content) {
    return { ok: false, reason: "No content found (likely paywalled or blocked)" };
  }

  // Strip all tags/images/ads/scripts to a clean paragraph list, then remove
  // boilerplate/disclaimer lines so only the main body text remains.
  const rawParas = paragraphsFromHtml(article.content);
  const paras = rawParas.filter((p) => !isNoise(p));

  // Strip up to two leading caption/kicker lines (hero-image descriptions).
  for (let i = 0; i < 2 && paras.length > 2 && looksLikeCaption(paras[0]); i++) {
    paras.shift();
  }

  const text = paras.join("\n\n");
  const wordCount = text ? text.split(/\s+/).length : 0;

  // Validate: must have real, multi-paragraph main content.
  if (paras.length < 2 || wordCount < 80) {
    return {
      ok: false,
      reason: `Insufficient main content (paragraphs=${paras.length}, words=${wordCount})`,
    };
  }

  const contentHtml = paras
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join("\n");

  return {
    ok: true,
    url,
    title: article.title || "",
    paragraphs: paras,
    contentHtml,
    text,
    wordCount,
  };
}

function escapeHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export { SOURCES, CATEGORIES };
