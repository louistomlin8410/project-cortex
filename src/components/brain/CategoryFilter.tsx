"use client";

import { Settings2 } from "lucide-react";
import { cn } from "@/lib/format";
import type { Category, CategoryId } from "@/lib/types";

interface CategoryFilterProps {
  categories: readonly Category[];
  active: ReadonlySet<CategoryId>;
  counts: ReadonlyMap<CategoryId, number>;
  onToggle: (id: CategoryId) => void;
  /** Show only this category (alt/shift-click). */
  onSolo: (id: CategoryId) => void;
  onReset: () => void;
  onManage: () => void;
  stats: { memories: number; connections: number };
}

/**
 * Category legend that doubles as a filter.
 * Mobile: horizontally scrolling chips. Desktop: a compact vertical card.
 */
export function CategoryFilter({ categories, active, counts, onToggle, onSolo, onReset, onManage, stats }: CategoryFilterProps) {
  const allActive = categories.every((c) => active.has(c.id));

  return (
    <div className="md:rounded-xl md:border md:border-line md:bg-base/80 md:p-2 md:backdrop-blur-xl">
      <div className="hidden items-baseline justify-between px-2 pb-2 pt-1 md:flex">
        <div>
          <h1 className="text-sm font-medium tracking-tight text-ink">Brain</h1>
          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
            {stats.memories} memories · {stats.connections} links
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            disabled={allActive}
            className="text-[11px] text-ink-faint transition-colors enabled:hover:text-accent disabled:hidden"
          >
            Show all
          </button>
          <button
            type="button"
            onClick={onManage}
            className="self-center rounded-md p-1 text-ink-faint transition-colors hover:bg-white/[0.05] hover:text-ink"
            aria-label="Manage groups"
            title="Manage groups"
          >
            <Settings2 className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>
        </div>
      </div>

      <ul className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 [scrollbar-width:none] md:mx-0 md:max-h-[50vh] md:flex-col md:gap-0.5 md:overflow-y-auto md:px-0 md:pb-0">
        {categories.length === 0 && (
          <li className="hidden px-2 py-1.5 text-xs text-ink-faint md:block">No groups yet.</li>
        )}
        {categories.map((category) => {
          const on = active.has(category.id);
          return (
            <li key={category.id} className="shrink-0">
              <button
                type="button"
                aria-pressed={on}
                title={`${category.description ? `${category.description} — ` : ""}Alt+click to show only this`}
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
                <span className="flex-1 truncate text-left">{category.label}</span>
                <span className="hidden font-mono text-[10px] text-ink-faint md:inline">{counts.get(category.id) ?? 0}</span>
              </button>
            </li>
          );
        })}
        {/* Mobile: manage entry point at the end of the chip row */}
        <li className="shrink-0 md:hidden">
          <button
            type="button"
            onClick={onManage}
            className="flex items-center gap-1.5 rounded-full border border-line bg-base/60 px-3 py-1.5 text-xs text-ink-muted backdrop-blur-xl"
          >
            <Settings2 className="h-3 w-3" strokeWidth={1.7} />
            Groups
          </button>
        </li>
      </ul>
    </div>
  );
}
