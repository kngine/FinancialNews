import type { NewsItem } from "../api";
import { sourceColor, sourceInitial, timeAgo } from "../utils";
import { TickerTag } from "./TickerTag";

interface Props {
  item: NewsItem;
  onOpen: (item: NewsItem) => void;
  onSelectTicker: (ticker: string) => void;
}

export function NewsCard({ item, onOpen, onSelectTicker }: Props) {
  return (
    <article
      className="card news-card"
      onClick={() => onOpen(item)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter") onOpen(item);
      }}
    >
      <div className="news-meta">
        <span className="source-badge" style={{ background: sourceColor(item.source) }}>
          {sourceInitial(item.source)}
        </span>
        <span className="source-name">{item.source}</span>
        <span className="dot">·</span>
        <span className="time">{timeAgo(item.publishedAt)}</span>
      </div>

      <h2 className="news-title">{item.title}</h2>
      {item.summary && <p className="news-summary">{item.summary}</p>}

      {item.tickers.length > 0 && (
        <div className="ticker-row">
          {item.tickers.map((t) => (
            <TickerTag key={t} ticker={t} onClick={onSelectTicker} />
          ))}
        </div>
      )}
    </article>
  );
}
