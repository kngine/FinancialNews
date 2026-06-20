import { useRef, useState, type ReactNode } from "react";

interface Props {
  onRefresh: () => Promise<void> | void;
  children: ReactNode;
}

const THRESHOLD = 70; // px of pull needed to trigger a refresh
const MAX_PULL = 110; // visual cap

export function PullToRefresh({ onRefresh, children }: Props) {
  const startY = useRef<number | null>(null);
  const dragging = useRef(false);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const onTouchStart = (e: React.TouchEvent) => {
    if (refreshing) return;
    // Only start a pull gesture when the page is scrolled to the very top.
    if (window.scrollY > 0) {
      startY.current = null;
      return;
    }
    startY.current = e.touches[0].clientY;
    dragging.current = true;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (!dragging.current || startY.current == null) return;
    const dy = e.touches[0].clientY - startY.current;
    if (dy <= 0) {
      setPull(0);
      return;
    }
    // Apply resistance so the pull feels rubber-banded.
    setPull(Math.min(MAX_PULL, dy * 0.5));
  };

  const onTouchEnd = async () => {
    if (!dragging.current) return;
    dragging.current = false;
    startY.current = null;
    if (pull >= THRESHOLD && !refreshing) {
      setRefreshing(true);
      setPull(THRESHOLD);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
        setPull(0);
      }
    } else {
      setPull(0);
    }
  };

  const ready = pull >= THRESHOLD;
  const progress = Math.min(1, pull / THRESHOLD);

  return (
    <div
      className="ptr"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
    >
      <div className="ptr-indicator" style={{ height: pull, opacity: pull > 4 ? 1 : 0 }}>
        <span
          className={`ptr-spinner ${refreshing ? "is-spinning" : ""}`}
          style={{ transform: refreshing ? undefined : `rotate(${progress * 270}deg)` }}
        >
          {refreshing ? "⟳" : ready ? "↑" : "↓"}
        </span>
        <span className="ptr-label">
          {refreshing ? "Refreshing…" : ready ? "Release to refresh" : "Pull to refresh"}
        </span>
      </div>
      <div
        className="ptr-content"
        style={{
          transform: `translateY(${pull}px)`,
          transition: dragging.current ? "none" : "transform 0.22s ease",
        }}
      >
        {children}
      </div>
    </div>
  );
}
