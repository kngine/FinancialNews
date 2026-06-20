// Tests every source: parses its RSS feed, then tries to extract clean
// reader-mode main content from the first few articles. Reports which sources
// reliably yield real content and which should be disabled.
//
// Usage: npm run test:sources

import Parser from "rss-parser";
import { extractArticle } from "../server/core.mjs";
import { SOURCES } from "../server/sources.mjs";

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const rss = new Parser({
  timeout: 15000,
  headers: { "User-Agent": USER_AGENT },
});

const SAMPLES_PER_SOURCE = 3;

// Extra sources we explicitly probe to confirm they are NOT usable.
const PROBES = [
  { id: "nyt-business", name: "New York Times", url: "https://rss.nytimes.com/services/xml/rss/nyt/Business.xml" },
  { id: "bloomberg", name: "Bloomberg", url: "https://feeds.bloomberg.com/markets/news.rss" },
  { id: "wsj-markets", name: "WSJ", url: "https://feeds.a.dj.com/rss/RSSMarketsMain.xml" },
];

function pad(s, n) {
  s = String(s);
  return s.length >= n ? s.slice(0, n) : s + " ".repeat(n - s.length);
}

async function testSource(src) {
  let feed;
  try {
    feed = await rss.parseURL(src.url);
  } catch (err) {
    return { ...src, feedOk: false, error: String(err?.message || err), pass: 0, total: 0, samples: [] };
  }

  const items = (feed.items || []).filter((i) => i.link).slice(0, SAMPLES_PER_SOURCE);
  if (!items.length) {
    return { ...src, feedOk: true, error: "empty feed", pass: 0, total: 0, samples: [] };
  }

  const samples = [];
  for (const it of items) {
    const res = await extractArticle(it.link);
    samples.push({
      link: it.link,
      ok: res.ok,
      words: res.ok ? res.wordCount : 0,
      paras: res.ok ? res.paragraphs.length : 0,
      reason: res.ok ? "" : res.reason,
    });
  }
  const pass = samples.filter((s) => s.ok).length;
  return { ...src, feedOk: true, error: "", pass, total: samples.length, samples };
}

async function run() {
  const all = [...SOURCES, ...PROBES];
  console.log(`Testing ${all.length} sources (${SAMPLES_PER_SOURCE} articles each)...\n`);

  const results = [];
  for (const src of all) {
    process.stdout.write(`-> ${pad(src.id, 26)} `);
    const r = await testSource(src);
    results.push(r);
    if (!r.feedOk) {
      console.log(`FEED ERROR: ${r.error}`);
    } else if (r.total === 0) {
      console.log(`NO ITEMS (${r.error})`);
    } else {
      const avg = r.samples.filter((s) => s.ok).reduce((a, s) => a + s.words, 0) / (r.pass || 1);
      console.log(`${r.pass}/${r.total} ok  (avg ${Math.round(avg)} words)`);
      for (const s of r.samples) {
        if (!s.ok) console.log(`     x ${s.reason}  ${s.link.slice(0, 70)}`);
      }
    }
  }

  console.log("\n================ SUMMARY ================\n");
  const good = [];
  const bad = [];
  for (const r of results) {
    const verdict = r.feedOk && r.pass >= Math.ceil(r.total / 2) && r.total > 0;
    (verdict ? good : bad).push(r);
    console.log(
      `${verdict ? "PASS" : "FAIL"}  ${pad(r.id, 26)} ${pad(r.name, 18)} ${r.pass}/${r.total}` +
        (r.error ? `  (${r.error})` : "")
    );
  }

  console.log(`\nUsable sources: ${good.length}`);
  console.log(`Disable these: ${bad.map((b) => b.id).join(", ") || "none"}`);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
