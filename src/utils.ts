export function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "";
  const secs = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(then).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const SOURCE_COLORS: Record<string, string> = {
  CNBC: "#005594",
  CoinDesk: "#f7931a",
  "The Guardian": "#052962",
  BBC: "#bb1919",
  NPR: "#cd3030",
  Fortune: "#8a6d3b",
  Benzinga: "#f04e23",
  Nasdaq: "#0096d6",
  "Business Insider": "#1a8917",
  GlobeNewswire: "#5a3fb8",
  "PR Newswire": "#c8102e",
  "The Motley Fool": "#2b3a4a",
  "Yahoo Finance": "#6001d2",
};

export function sourceColor(name: string): string {
  return SOURCE_COLORS[name] || "#3a3f47";
}

export function sourceInitial(name: string): string {
  return (name || "?").trim().charAt(0).toUpperCase();
}
