// Self-contained verification: calls core directly (no dev server needed).
import { fetchNews, extractArticle } from "../server/core.mjs";

const cats = ["top", "economy", "technology", "earnings", "crypto"];
for (const c of cats) {
  const items = await fetchNews({ category: c, limit: 5 });
  const item = items[0];
  if (!item) {
    console.log(`\n[${c}] no items`);
    continue;
  }
  const art = await extractArticle(item.link);
  console.log(`\n[${c}] ${item.source} — ${item.title.slice(0, 60)}`);
  console.log(`   tickers: [${item.tickers.join(",")}]`);
  if (art.ok) {
    console.log(`   OK ${art.wordCount} words / ${art.paragraphs.length} paras`);
    console.log(`   p0: ${art.paragraphs[0].slice(0, 110)}`);
    console.log(`   p1: ${(art.paragraphs[1] || "").slice(0, 110)}`);
  } else {
    console.log(`   FAIL: ${art.reason}`);
  }
}
