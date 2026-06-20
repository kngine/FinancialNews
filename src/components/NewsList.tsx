import type { NewsItem } from "../api";
import { NewsCard } from "./NewsCard";

interface Props {
  items: NewsItem[];
  loading: boolean;
  onOpen: (item: NewsItem) => void;
  onSelectTicker: (ticker: string) => void;
}

export function NewsList({ items, loading, onOpen, onSelectTicker }: Props) {
  if (loading) {
    return (
      <div className="news-list">
        {Array.from({ length: 6 }).map((_, i) => (
          <div className="card skeleton" key={i}>
            <div className="sk-line sk-meta" />
            <div className="sk-line sk-title" />
            <div className="sk-line sk-title short" />
            <div className="sk-line sk-text" />
          </div>
        ))}
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="state">
        <p>No stories found here right now.</p>
        <p className="footer-dim">Try another category or stock symbol.</p>
      </div>
    );
  }

  return (
    <div className="news-list">
      {items.map((item) => (
        <NewsCard key={item.id} item={item} onOpen={onOpen} onSelectTicker={onSelectTicker} />
      ))}
    </div>
  );
}
