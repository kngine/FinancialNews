import { useState } from "react";

interface Props {
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onSearchTicker: (ticker: string) => void;
  onHome: () => void;
}

export function Header({ theme, onToggleTheme, onSearchTicker, onHome }: Props) {
  const [query, setQuery] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = query.trim().toUpperCase().replace(/[^A-Z.]/g, "");
    if (t) {
      onSearchTicker(t);
      setQuery("");
    }
  };

  return (
    <header className="header">
      <div className="header-inner container">
        <button className="brand" onClick={onHome} aria-label="Finlight home">
          <span className="brand-mark" aria-hidden>
            <svg viewBox="0 0 32 32" width="22" height="22">
              <rect width="32" height="32" rx="8" fill="#00c805" />
              <path
                d="M7 21l6-7 4 4 8-9"
                fill="none"
                stroke="#031b08"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="brand-name">Finlight</span>
        </button>

        <form className="search" onSubmit={submit}>
          <svg className="search-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden>
            <path
              d="M21 21l-4.3-4.3M11 19a8 8 0 100-16 8 8 0 000 16z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a stock symbol (e.g. AAPL)"
            aria-label="Search a stock symbol"
            spellCheck={false}
          />
        </form>

        <button className="theme-toggle" onClick={onToggleTheme} aria-label="Toggle theme">
          {theme === "dark" ? "☀" : "☾"}
        </button>
      </div>
    </header>
  );
}
