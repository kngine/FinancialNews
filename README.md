# Finlight — Markets News

A clean financial-news reader: a focused clone of **Yahoo Finance's News tab** with a
**Robinhood-style UI** (dark, minimal, green accents). News is aggregated from reliable
sources, categorized, and tagged with the company stock symbols mentioned. Opening a story
shows it in **reader mode** — only the main article body, with ads, author bylines, image
captions, disclaimers, and quote-widgets stripped out.

## Features

- **Robinhood-style UI** — dark theme by default (light theme toggle), card feed, underline
  category tabs, green ticker pills.
- **Categories** — Top Stories, Markets, Economy, Technology, Earnings, Crypto.
- **Clickable ticker tags** — stock symbols detected in each story (e.g. `$NVDA`) are shown
  as pills; clicking one filters the feed to news mentioning that symbol. There's also a
  symbol search box in the header.
- **Reader mode** — articles are fetched server-side and reduced to clean main-content
  paragraphs. If a source can't be reduced to real, multi-paragraph content, it is rejected
  (and the UI shows a fallback link to the original).

## Architecture

```
src/                 React + TypeScript frontend (Vite)
server/
  sources.mjs        Curated source list (enabled/disabled) + ticker maps
  core.mjs           RSS aggregation, ticker detection, reader-mode extraction
  handlers.mjs       Request handlers shared by Netlify functions AND local dev
  dev-server.mjs     Local API server (mirrors the functions) used by `npm run dev`
netlify/functions/   news.mjs + article.mjs (thin wrappers over handlers.mjs)
scripts/
  test-sources.mjs   Source reliability test (RSS + content extraction)
  verify.mjs         Quick per-category extraction check
netlify.toml         Build + functions + redirects config
```

The same `server/*` logic powers both local dev and the deployed Netlify functions, so
**local behavior matches production**.

## Reliable sources (tested)

Each candidate source was tested by fetching real articles and checking that clean,
multi-paragraph main content could be extracted (`npm run test:sources`).

**Enabled (content extracts cleanly):**

- **CNBC** — Top, Markets, Economy, Technology, Earnings, Finance
- **The Guardian** — Business (Economy) + Technology
- **BBC** — Business (Economy) + Technology
- **NPR** — Economy
- **Fortune** — Markets
- **Benzinga** — Markets (ticker-rich)
- **Nasdaq** — Markets (aggregator; note: republishes some third-party contributors)
- **Business Insider** — Markets
- **CoinDesk** (crypto)
- **GlobeNewswire** & **PR Newswire** (press releases → Earnings; non-English items filtered)

**Disabled (cannot fetch main content):**

| Source        | Reason                                          |
| ------------- | ----------------------------------------------- |
| New York Times| HTTP 403 — blocks server fetch (as expected)    |
| Bloomberg     | HTTP 403 — bot block                            |
| WSJ           | HTTP 401 — paywall                              |
| MarketWatch   | HTTP 401 — paywall / bot block                  |
| Investing.com | HTTP 403 — bot block                            |
| Yahoo Finance | article pages block server fetch (empty content)|
| TheStreet / Quartz / Axios / CNN | fetch blocked (4xx)          |
| Forbes / Investopedia / Reuters  | feed 4xx / blocked           |
| Seeking Alpha | paywalled                                       |
| The Motley Fool| excluded by request                            |

Disabled sources remain in `server/sources.mjs` with `enabled: false` so the decision is
documented and easy to revisit.

## Run locally

Requires Node 18+ (developed on Node 24).

```bash
npm install
npm run dev          # starts the API (:8787) and Vite (:5173) together
# open http://localhost:5173
```

Re-test which sources still work at any time:

```bash
npm run test:sources
```

## Deploy to Netlify

This repo is configured to work on Netlify out of the box (`netlify.toml`):

- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **Functions directory:** `netlify/functions` (bundled with esbuild)
- **Redirects:** `/api/news` and `/api/article` → serverless functions, with an SPA
  fallback (`/* → /index.html`) so client routes don't 404.

Just connect the repo in Netlify (or `netlify deploy`). No environment variables are needed.
