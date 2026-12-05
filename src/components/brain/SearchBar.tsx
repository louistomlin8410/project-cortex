"use client";

import { Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn, formatDate } from "@/lib/format";
import type { Category, Memory } from "@/lib/types";

const MAX_RESULTS = 8;

interface SearchBarProps {
  query: string;
  onQueryChange: (query: string) => void;
  results: Memory[];
  onChoose: (memory: Memory) => void;
  getCategory: (id: string) => Category;
}

export function SearchBar({ query, onQueryChange, results, onChoose, getCategory }: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const visible = results.slice(0, MAX_RESULTS);
  const showDropdown = open && query.trim().length > 0;

  // "/" or Ctrl/Cmd+K focuses search from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
      if ((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const choose = (memory: Memory) => {
    onChoose(memory);
    setOpen(false);
    inputRef.current?.blur();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => Math.min(i + 1, visible.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && visible[activeIndex]) {
      e.preventDefault();
      choose(visible[activeIndex]);
    } else if (e.key === "Escape") {
      if (query) onQueryChange("");
      else inputRef.current?.blur();
      setOpen(false);
    }
  };

  return (
    <div className="relative w-full">
      <div
        className={cn(
          "flex h-11 items-center gap-2.5 rounded-xl border bg-base/80 px-3.5 backdrop-blur-xl transition-colors",
          showDropdown ? "border-line-strong" : "border-line focus-within:border-line-strong",
        )}
      >
        <Search className="h-4 w-4 shrink-0 text-ink-faint" strokeWidth={1.6} />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label="Search memories"
          placeholder="Search memories, people, places…"
          value={query}
          onChange={(e) => {
            onQueryChange(e.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-faint focus:outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            className="rounded-md p-1 text-ink-faint transition-colors hover:text-ink"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <kbd className="hidden rounded-md border border-line px-1.5 py-0.5 font-mono text-[10px] text-ink-faint sm:block">/</kbd>
        )}
      </div>

      {showDropdown && (
        <div
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-20 mt-2 animate-fade-in overflow-hidden rounded-xl border border-line-strong bg-surface/95 shadow-2xl shadow-black/60 backdrop-blur-xl"
        >
          <div className="flex items-center justify-between border-b border-line px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
            <span>{results.length === 0 ? "No matches" : `${results.length} ${results.length === 1 ? "match" : "matches"}`}</span>
            {results.length > 0 && <span className="hidden sm:inline">↑↓ · enter</span>}
          </div>
          <ul className="max-h-80 overflow-y-auto py-1">
            {visible.map((memory, i) => (
              <li key={memory.id} role="option" aria-selected={i === activeIndex}>
                <button
                  type="button"
                  // Prevent the input blur from closing the list before the click lands.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(memory)}
                  onMouseEnter={() => setActiveIndex(i)}
                  className={cn(
                    "flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors",
                    i === activeIndex ? "bg-white/[0.04]" : "",
                  )}
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ background: getCategory(memory.category).color }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-ink">{memory.title}</span>
                    <span className="block truncate text-xs text-ink-faint">
                      {getCategory(memory.category).label} · {formatDate(memory.date)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
