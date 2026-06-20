import type { Category } from "../api";

interface Props {
  categories: Category[];
  active: string;
  onSelect: (id: string) => void;
}

export function CategoryNav({ categories, active, onSelect }: Props) {
  return (
    <nav className="catnav" aria-label="News categories">
      {categories.map((c) => (
        <button
          key={c.id}
          className={`catnav-tab ${active === c.id ? "is-active" : ""}`}
          onClick={() => onSelect(c.id)}
        >
          {c.label}
        </button>
      ))}
    </nav>
  );
}
