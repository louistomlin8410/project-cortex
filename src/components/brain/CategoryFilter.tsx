"use client";

import { CATEGORIES } from "@/lib/categories";
import { cn } from "@/lib/format";
import type { CategoryId } from "@/lib/types";

interface CategoryFilterProps {
  active: ReadonlySet<CategoryId>;
  counts: Record<CategoryId, number>;
  onToggle: (id: CategoryId) => void;
  /** Show only this category (alt/shift-click). */
  onSolo: (id: CategoryId) => void;
  onReset: () => void;
  stats: { memories: number; connections: number };
}

/**
 * Category legend that doubles as a filter.
 * Mobile: horizontally scrolling chips. Desktop: a compact vertical card.
 */
export function CategoryFilter({ active, counts, onToggle, onSolo, onReset, stats }: CategoryFilterProps) {
  const allActive = active.size === CATEGORIES.length;

  return (
    <div className="md:rounded-xl md:border md:border-line md:bg-base/80 md:p-2 md:backdrop-blur-xl">
      <div className="hidden items-baseline justify-between px-2 pb-2 pt-1 md:flex">
        <div>
          <h1 className="text-sm font-medium tracking-tight text-ink">Brain</h1>
          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
            {stats.memories} memories · {stats.connections} links
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          disabled={allActive}
          className="text-[11px] text-ink-faint transition-colors enabled:hover:text-accent disabled:opacity-0"
        >
          Show all
        </button>
      </div>

      <ul className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 [scrollbar-width:none] md:mx-0 md:flex-col md:gap-0.5 md:overflow-visible md:px-0 md:pb-0">
        {CATEGORIES.map((category) => {
          const on = active.has(category.id);
          return (
            <li key={category.id} className="shrink-0">
              <button
                type="button"
                aria-pressed={on}
                title={`${category.description} — Alt+click to show only this`}
                onClick={(e) => (e.altKey || e.shiftKey ? onSolo(category.id) : onToggle(category.id))}
                className={cn(
                  "group flex w-full items-center gap-2.5 rounded-full border px-3 py-1.5 text-xs transition-all duration-200 md:rounded-lg md:border-transparent md:px-2",
                  on
                    ? "border-line-strong bg-base/80 text-ink backdrop-blur-xl md:bg-transparent md:hover:bg-white/[0.04]"
                    : "border-line bg-base/60 text-ink-faint backdrop-blur-xl md:bg-transparent md:hover:bg-white/[0.03]",
                )}
              >
                <span
                  className={cn("h-2 w-2 shrink-0 rounded-full transition-all duration-200", on ? "" : "opacity-30")}
                  style={{
                    background: category.color,
                    boxShadow: on ? `0 0 8px ${category.color}80` : "none",
                  }}
                />
                <span className="flex-1 text-left">{category.label}</span>
                <span className="hidden font-mono text-[10px] text-ink-faint md:inline">{counts[category.id]}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
