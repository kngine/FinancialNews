// Probes additional candidate news sources to see which allow clean
// reader-mode extraction. Run: node scripts/test-candidates.mjs
import Parser from "rss-parser";
import { extractArticle } from "../server/core.mjs";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const rss = new Parser({ timeout: 15000, headers: { "User-Agent": UA } });

const CANDIDATES = [
  ["Guardian Business", "https://www.theguardian.com/uk/business/rss"],
  ["Guardian Markets", "https://www.theguardian.com/business/stock-markets/rss"],
  ["BBC Business", "https://feeds.bbci.co.uk/news/business/rss.xml"],
  ["NPR Economy", "https://feeds.npr.org/1017/rss.xml"],
  ["Fortune", "https://fortune.com/feed/"],
  ["Benzinga", "https://www.benzinga.com/feed"],
  ["Nasdaq Markets", "https://www.nasdaq.com/feed/rssoutbound?category=Markets"],
  ["TheStreet", "https://www.thestreet.com/.rss/full/"],
  ["Quartz", "https://qz.com/rss"],
  ["Business Insider Mkts", "https://markets.businessinsider.com/rss/news"],
  ["Forbes Markets", "https://www.forbes.com/markets/feed/"],
  ["CNN Business", "http://rss.cnn.com/rss/money_latest.rss"],
  ["Investopedia", "https://www.investopedia.com/feedbuilder/feed/getfeed?feedName=rss_headline"],
  ["Axios", "https://api.axios.com/feed/"],
  ["Seeking Alpha", "https://seekingalpha.com/feed.xml"],
  ["Reuters Agency", "https://www.reutersagency.com/feed/"],
  ["The Hill Finance", "https://thehill.com/policy/finance/feed/"],
  ["Yahoo (per-ticker)", "https://feeds.finance.yahoo.com/rss/2.0/headline?s=AAPL&region=US&lang=en-US"],
];

const N = 3;
function pad(s, n) { s = String(s); return s.length >= n ? s.slice(0, n) : s + " ".repeat(n - s.length); }

for (const [name, url] of CANDIDATES) {
  process.stdout.write(`-> ${pad(name, 24)} `);
  let feed;
  try {
    feed = await rss.parseURL(url);
  } catch (e) {
    console.log(`FEED ERROR: ${String(e.message || e).slice(0, 50)}`);
    continue;
  }
  const items = (feed.items || []).filter((i) => i.link).slice(0, N);
  if (!items.length) { console.log("NO ITEMS"); continue; }
  let pass = 0, words = 0;
  const reasons = [];
  for (const it of items) {
    const r = await extractArticle(it.link);
    if (r.ok) { pass++; words += r.wordCount; } else reasons.push(r.reason);
  }
  const verdict = pass >= Math.ceil(items.length / 2);
  console.log(`${verdict ? "PASS" : "FAIL"} ${pass}/${items.length}  avg ${pass ? Math.round(words / pass) : 0}w  ${reasons[0] ? "(" + reasons[0].slice(0, 45) + ")" : ""}`);
}
