interface CategoryBarProps {
  categories: string[];
  active: string;
  onSelect: (cat: string) => void;
}

const CategoryBar = ({ categories, active, onSelect }: CategoryBarProps) => (
  <div className="px-4 py-2.5 flex gap-2 overflow-x-auto scrollbar-hide shrink-0 bg-card border-b border-border">
    {categories.map(cat => (
      <button
        key={cat}
        onClick={() => onSelect(cat)}
        className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${
          active === cat
            ? 'bg-primary text-primary-foreground shadow-md scale-105'
            : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
        }`}
      >
        {cat}
      </button>
    ))}
  </div>
);

export default CategoryBar;
