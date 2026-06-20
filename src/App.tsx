import { useCallback, useEffect, useState } from "react";
import { getNews, type Category, type NewsItem } from "./api";
import { Header } from "./components/Header";
import { CategoryNav } from "./components/CategoryNav";
import { NewsList } from "./components/NewsList";
import { ArticleView } from "./components/ArticleView";
import { PullToRefresh } from "./components/PullToRefresh";

const DEFAULT_CATEGORIES: Category[] = [
  { id: "top", label: "Top Stories" },
  { id: "markets", label: "Markets" },
  { id: "economy", label: "Economy" },
  { id: "technology", label: "Technology" },
  { id: "earnings", label: "Earnings" },
  { id: "crypto", label: "Crypto" },
];

export default function App() {
  const [theme, setTheme] = useState<"dark" | "light">(
    () => (localStorage.getItem("theme") as "dark" | "light") || "dark"
  );
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [category, setCategory] = useState("top");
  const [ticker, setTicker] = useState<string | null>(null);

  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<NewsItem | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getNews(ticker ? { ticker } : { category });
      if (res.categories?.length) setCategories(res.categories);
      setItems(res.items || []);
    } catch (e) {
      setError("Couldn't load news. Please try again.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [category, ticker]);

  useEffect(() => {
    load();
  }, [load]);

  const onSelectCategory = (id: string) => {
    setTicker(null);
    setCategory(id);
    window.scrollTo({ top: 0 });
  };

  const onSelectTicker = (t: string) => {
    setTicker(t);
    window.scrollTo({ top: 0 });
  };

  const clearTicker = () => {
    setTicker(null);
  };

  return (
    <div className="app">
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        onSearchTicker={onSelectTicker}
        onHome={() => onSelectCategory("top")}
      />

      <PullToRefresh onRefresh={load}>
        <main className="container">
          {!ticker && (
            <CategoryNav categories={categories} active={category} onSelect={onSelectCategory} />
          )}

          {ticker && (
            <div className="ticker-banner">
              <div>
                <span className="ticker-banner-symbol">${ticker}</span>
                <span className="ticker-banner-label">Latest news mentioning this stock</span>
              </div>
              <button className="btn-ghost" onClick={clearTicker}>
                Clear
              </button>
            </div>
          )}

          {error && <div className="state state-error">{error}</div>}

          <NewsList
            items={items}
            loading={loading}
            onOpen={setSelected}
            onSelectTicker={onSelectTicker}
          />
        </main>
      </PullToRefresh>

      {selected && (
        <ArticleView
          item={selected}
          onClose={() => setSelected(null)}
          onSelectTicker={(t) => {
            setSelected(null);
            onSelectTicker(t);
          }}
        />
      )}

      <footer className="footer">
        <span>Finlight aggregates reliable financial sources in reader mode.</span>
        <span className="footer-dim">News belongs to its respective publishers.</span>
      </footer>
    </div>
  );
}
