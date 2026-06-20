import { useEffect, useState } from "react";
import { getArticle, type Article, type NewsItem } from "../api";
import { sourceColor, sourceInitial, timeAgo } from "../utils";
import { TickerTag } from "./TickerTag";

interface Props {
  item: NewsItem;
  onClose: () => void;
  onSelectTicker: (ticker: string) => void;
}

export function ArticleView({ item, onClose, onSelectTicker }: Props) {
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setArticle(null);
    getArticle(item.link)
      .then((a) => {
        if (alive) setArticle(a);
      })
      .catch(() => {
        if (alive) setArticle({ ok: false, reason: "Network error" });
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [item.link]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="reader-overlay" onClick={onClose}>
      <div className="reader" onClick={(e) => e.stopPropagation()}>
        <div className="reader-bar">
          <button className="btn-ghost" onClick={onClose}>
            ← Back
          </button>
          <a className="btn-ghost" href={item.link} target="_blank" rel="noopener noreferrer">
            Open original ↗
          </a>
        </div>

        <article className="reader-body">
          <div className="news-meta">
            <span className="source-badge" style={{ background: sourceColor(item.source) }}>
              {sourceInitial(item.source)}
            </span>
            <span className="source-name">{item.source}</span>
            <span className="dot">·</span>
            <span className="time">{timeAgo(item.publishedAt)}</span>
          </div>

          <h1 className="reader-title">{item.title}</h1>

          {item.tickers.length > 0 && (
            <div className="ticker-row">
              {item.tickers.map((t) => (
                <TickerTag key={t} ticker={t} onClick={onSelectTicker} />
              ))}
            </div>
          )}

          {loading && (
            <div className="reader-loading">
              <div className="sk-line sk-text" />
              <div className="sk-line sk-text" />
              <div className="sk-line sk-text short" />
              <div className="sk-line sk-text" />
            </div>
          )}

          {!loading && article?.ok && (
            <div className="reader-content">
              {(article.paragraphs || []).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              <div className="reader-wordcount">{article.wordCount} words · reader mode</div>
            </div>
          )}

          {!loading && article && !article.ok && (
            <div className="reader-fallback">
              <p>This article's main content couldn't be extracted in reader mode.</p>
              <p className="footer-dim">{article.reason}</p>
              <a className="btn-primary" href={item.link} target="_blank" rel="noopener noreferrer">
                Read it on {item.source}
              </a>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
