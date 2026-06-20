interface Props {
  ticker: string;
  onClick: (ticker: string) => void;
}

export function TickerTag({ ticker, onClick }: Props) {
  return (
    <button
      className="ticker-tag"
      onClick={(e) => {
        e.stopPropagation();
        onClick(ticker);
      }}
    >
      ${ticker}
    </button>
  );
}
