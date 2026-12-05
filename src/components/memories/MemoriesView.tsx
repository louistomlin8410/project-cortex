"use client";

import {
  ArrowUpRight,
  BrainCircuit,
  Calendar,
  LayoutGrid,
  List,
  MapPin,
  Pencil,
  Plus,
  Search,
  Settings2,
  Trash2,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { IMPORTANCE_LABEL, SOURCE_META } from "@/components/brain/NodeDetailPanel";
import { GroupManager } from "@/components/editor/GroupManager";
import { ConfirmDialog } from "@/components/editor/Modal";
import { MemoryEditor, blankDraft, draftFromMemory, type MemoryDraft } from "@/components/editor/MemoryEditor";
import { cn, formatDate, formatMonthYear } from "@/lib/format";
import { searchMemories } from "@/lib/search";
import { memoryActions, useCategoryLookup, useLibrary, useLibraryReady, type MemoryInput } from "@/lib/store";
import type { Category, CategoryId, Memory } from "@/lib/types";

type SortKey = "newest" | "oldest" | "importance" | "relevance";
type ViewMode = "list" | "grid";
type EditorState = { mode: "create"; draft: MemoryDraft } | { mode: "edit"; id: string; draft: MemoryDraft };

const VIEW_KEY = "cortex.memories.view";

const SORT_LABEL: Record<SortKey, string> = {
  relevance: "Best match",
  newest: "Newest first",
  oldest: "Oldest first",
  importance: "Most important",
};

export function MemoriesView() {
  // The library lives in localStorage, so render only in the browser.
  const ready = useLibraryReady();
  if (!ready) return <div className="h-full bg-void" />;
  return <Library />;
}

function loadViewMode(): ViewMode {
  try {
    return window.localStorage.getItem(VIEW_KEY) === "grid" ? "grid" : "list";
  } catch {
    return "list";
  }
}

function Library() {
  const { memories, categories } = useLibrary();
  const getCategory = useCategoryLookup(categories);

  // Deep link: /memories?q=Sarah opens with that search (used by Insights).
  const [initialQuery] = useState(() => new URLSearchParams(window.location.search).get("q") ?? "");
  const [query, setQuery] = useState(initialQuery);
  const deferredQuery = useDeferredValue(query);
  const searching = deferredQuery.trim().length > 0;
  const [groupFilter, setGroupFilter] = useState<CategoryId | null>(null);
  const [sort, setSort] = useState<SortKey>(initialQuery.trim() ? "relevance" : "newest");
  const [view, setView] = useState<ViewMode>(loadViewMode);
  const [rawSelectedId, setSelectedId] = useState<string | null>(null);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Memory | null>(null);
  const [groupsOpen, setGroupsOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(VIEW_KEY, view);
    } catch {
      // Preference just won't persist.
    }
  }, [view]);

  const memoryById = useMemo(() => new Map(memories.map((m) => [m.id, m])), [memories]);
  // The selected memory can vanish (deleted here, or in another tab).
  const selected = rawSelectedId ? memoryById.get(rawSelectedId) : undefined;

  const counts = useMemo(() => {
    const map = new Map<CategoryId, number>();
    for (const m of memories) map.set(m.category, (map.get(m.category) ?? 0) + 1);
    return map;
  }, [memories]);

  const knownGroups = useMemo(() => new Set(categories.map((c) => c.id)), [categories]);
  const ungroupedCount = useMemo(
    () => memories.filter((m) => !knownGroups.has(m.category)).length,
    [memories, knownGroups],
  );

  // A filter on a group that has since been deleted falls back to "All".
  const activeGroup = groupFilter === null || groupFilter === "" || knownGroups.has(groupFilter) ? groupFilter : null;

  // "Best match" only makes sense while searching.
  const effectiveSort: SortKey = sort === "relevance" && !searching ? "newest" : sort;

  const visible = useMemo(() => {
    let list = searching ? searchMemories(memories, deferredQuery) : memories;
    if (activeGroup !== null) {
      list = list.filter((m) => (activeGroup === "" ? !knownGroups.has(m.category) : m.category === activeGroup));
    }
    if (effectiveSort === "relevance") return list;
    const sorted = [...list];
    if (effectiveSort === "newest") sorted.sort((a, b) => b.date.localeCompare(a.date) || b.importance - a.importance);
    else if (effectiveSort === "oldest") sorted.sort((a, b) => a.date.localeCompare(b.date) || b.importance - a.importance);
    else sorted.sort((a, b) => b.importance - a.importance || b.date.localeCompare(a.date));
    return sorted;
  }, [memories, deferredQuery, searching, activeGroup, knownGroups, effectiveSort]);

  // Group into month sections only when ordered by date.
  const sections = useMemo(() => {
    if (effectiveSort !== "newest" && effectiveSort !== "oldest") return [{ key: "all", label: null, items: visible }];
    const out: Array<{ key: string; label: string | null; items: Memory[] }> = [];
    for (const m of visible) {
      const key = m.date.slice(0, 7);
      const last = out[out.length - 1];
      if (last?.key === key) last.items.push(m);
      else out.push({ key, label: formatMonthYear(m.date), items: [m] });
    }
    return out;
  }, [visible, effectiveSort]);

  const openCreate = () =>
    setEditor({ mode: "create", draft: blankDraft(categories, activeGroup || selected?.category) });

  const handleEditorSubmit = (input: MemoryInput) => {
    if (!editor) return;
    const memory =
      editor.mode === "create" ? memoryActions.addMemory(input) : memoryActions.updateMemory(editor.id, input);
    setEditor(null);
    setSelectedId(memory.id);
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    memoryActions.deleteMemory(pendingDelete.id);
    setPendingDelete(null);
    setSelectedId(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("dialog")) return;
      const typing = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT";
      if (e.key === "Escape" && !typing) setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = searching || activeGroup !== null;

  return (
    <div className="relative flex h-full overflow-hidden">
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="space-y-3 border-b border-line px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="text-sm font-medium tracking-tight text-ink">Memories</h1>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
                {filtered ? `${visible.length} of ${memories.length}` : memories.length}{" "}
                {memories.length === 1 ? "memory" : "memories"} · {categories.length}{" "}
                {categories.length === 1 ? "group" : "groups"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGroupsOpen(true)}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-ink-faint transition-colors hover:bg-ink/[0.04] hover:text-ink"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Groups</span>
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
              New memory
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex min-w-0 flex-1 basis-56 items-center gap-2 rounded-xl border border-line bg-surface px-3 focus-within:border-line-strong">
              <Search className="h-4 w-4 shrink-0 text-ink-faint" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (e.target.value.trim() && sort === "newest") setSort("relevance");
                }}
                placeholder="Search titles, tags, people, places…"
                aria-label="Search memories"
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-ink placeholder:text-ink-faint focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="rounded p-0.5 text-ink-faint hover:text-ink"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </label>

            <select
              value={effectiveSort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label="Sort memories"
              className="rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink-muted focus:border-line-strong focus:outline-none"
            >
              {(Object.keys(SORT_LABEL) as SortKey[])
                .filter((k) => k !== "relevance" || searching)
                .map((k) => (
                  <option key={k} value={k}>
                    {SORT_LABEL[k]}
                  </option>
                ))}
            </select>

            <div className="flex rounded-xl border border-line bg-surface p-0.5" role="radiogroup" aria-label="Layout">
              {(
                [
                  ["list", List],
                  ["grid", LayoutGrid],
                ] as const
              ).map(([mode, Icon]) => (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={view === mode}
                  aria-label={mode === "list" ? "List view" : "Grid view"}
                  onClick={() => setView(mode)}
                  className={cn(
                    "rounded-lg p-1.5 transition-colors",
                    view === mode ? "bg-accent-soft text-accent" : "text-ink-faint hover:text-ink",
                  )}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.7} />
                </button>
              ))}
            </div>
          </div>

          {/* Group filter chips */}
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
            <FilterChip active={activeGroup === null} onClick={() => setGroupFilter(null)} count={memories.length}>
              All
            </FilterChip>
            {categories.map((c) => (
              <FilterChip
                key={c.id}
                active={activeGroup === c.id}
                onClick={() => setGroupFilter(activeGroup === c.id ? null : c.id)}
                count={counts.get(c.id) ?? 0}
                color={c.color}
              >
                {c.label}
              </FilterChip>
            ))}
            {ungroupedCount > 0 && (
              <FilterChip
                active={activeGroup === ""}
                onClick={() => setGroupFilter(activeGroup === "" ? null : "")}
                count={ungroupedCount}
                color={getCategory("").color}
              >
                Ungrouped
              </FilterChip>
            )}
          </div>
        </header>

        {/* Results */}
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-4xl px-4 py-5 md:px-6">
            {visible.length === 0 ? (
              <EmptyState
                hasMemories={memories.length > 0}
                onClear={() => {
                  setQuery("");
                  setGroupFilter(null);
                }}
                onCreate={openCreate}
              />
            ) : (
              <div className="space-y-6">
                {sections.map((section) => (
                  <section key={section.key}>
                    {section.label && (
                      <h2 className="sticky top-0 z-10 -mx-1 mb-2 bg-void/90 px-1 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint backdrop-blur">
                        {section.label}
                        <span className="ml-2 text-ink-faint/60">{section.items.length}</span>
                      </h2>
                    )}
                    <ul className={cn(view === "grid" ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "space-y-2")}>
                      {section.items.map((m) => (
                        <li key={m.id}>
                          <MemoryCard
                            memory={m}
                            category={getCategory(m.category)}
                            layout={view}
                            selected={m.id === selected?.id}
                            onSelect={() => setSelectedId(m.id === selected?.id ? null : m.id)}
                          />
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {selected && (
        <DetailPanel
          memory={selected}
          category={getCategory(selected.category)}
          onClose={() => setSelectedId(null)}
          onTagClick={(tag) => {
            setQuery(tag);
            setSort("relevance");
          }}
          onEdit={() => setEditor({ mode: "edit", id: selected.id, draft: draftFromMemory(selected) })}
          onDelete={() => setPendingDelete(selected)}
        />
      )}

      {editor && (
        <MemoryEditor
          key={editor.mode === "edit" ? editor.id : "new"}
          mode={editor.mode}
          initial={editor.draft}
          categories={categories}
          onSubmit={handleEditorSubmit}
          onClose={() => setEditor(null)}
        />
      )}

      {pendingDelete && (
        <ConfirmDialog
          title="Delete this memory?"
          message={
            <>
              <span className="text-ink">“{pendingDelete.title}”</span> will be removed from your library, along with
              its links. This can&apos;t be undone.
            </>
          }
          confirmLabel="Delete memory"
          onConfirm={confirmDelete}
          onClose={() => setPendingDelete(null)}
        />
      )}

      {groupsOpen && <GroupManager categories={categories} counts={counts} onClose={() => setGroupsOpen(false)} />}
    </div>
  );
}

// ── Pieces ───────────────────────────────────────────────────────────────────

function FilterChip({
  active,
  onClick,
  count,
  color,
  children,
}: {
  active: boolean;
  onClick: () => void;
  count: number;
  color?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors",
        active
          ? "border-accent/40 bg-accent-soft text-ink"
          : "border-line text-ink-muted hover:border-line-strong hover:text-ink",
      )}
    >
      {color && <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />}
      {children}
      <span className="font-mono text-[10px] text-ink-faint">{count}</span>
    </button>
  );
}

function ImportanceDots({ value }: { value: number }) {
  return (
    <span className="flex gap-0.5" aria-label={`Importance: ${IMPORTANCE_LABEL[value]}`} title={IMPORTANCE_LABEL[value]}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={cn("h-1 w-1 rounded-full", i <= value ? "bg-accent/80" : "bg-ink/10")} />
      ))}
    </span>
  );
}

function MemoryCard({
  memory,
  category,
  layout,
  selected,
  onSelect,
}: {
  memory: Memory;
  category: Category;
  layout: ViewMode;
  selected: boolean;
  onSelect: () => void;
}) {
  const SourceIcon = SOURCE_META[memory.source].icon;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-expanded={selected}
      className={cn(
        "group flex w-full flex-col rounded-xl border px-4 py-3 text-left transition-colors",
        layout === "grid" && "h-full",
        selected
          ? "border-accent/40 bg-accent-soft/50"
          : "border-line bg-surface/60 hover:border-line-strong hover:bg-surface",
      )}
    >
      <span className="flex items-center gap-2">
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: category.color }} />
        <span className="min-w-0 flex-1 truncate text-sm text-ink">{memory.title}</span>
        <span className="shrink-0 font-mono text-[10px] text-ink-faint">{formatDate(memory.date)}</span>
      </span>
      {memory.content && (
        <span
          className={cn(
            "mt-1.5 pl-4 text-[13px] leading-relaxed text-ink-muted",
            layout === "grid" ? "line-clamp-3" : "line-clamp-2",
          )}
        >
          {memory.content}
        </span>
      )}
      <span className={cn("mt-2.5 flex items-center gap-3 pl-4 text-[11px] text-ink-faint", layout === "grid" && "mt-auto pt-2.5")}>
        <span className="flex items-center gap-1">
          <SourceIcon className="h-3 w-3" strokeWidth={1.7} />
          {category.label}
        </span>
        {memory.location && (
          <span className="hidden min-w-0 items-center gap-1 truncate sm:flex">
            <MapPin className="h-3 w-3 shrink-0" strokeWidth={1.7} />
            <span className="truncate">{memory.location}</span>
          </span>
        )}
        <span className="flex-1" />
        <ImportanceDots value={memory.importance} />
      </span>
    </button>
  );
}

function DetailPanel({
  memory,
  category,
  onClose,
  onTagClick,
  onEdit,
  onDelete,
}: {
  memory: Memory;
  category: Category;
  onClose: () => void;
  onTagClick: (tag: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const source = SOURCE_META[memory.source];
  const SourceIcon = source.icon;

  return (
    <aside
      key={memory.id}
      aria-label="Memory details"
      className="absolute inset-x-0 bottom-0 z-30 flex max-h-[70%] animate-slide-up flex-col rounded-t-2xl border-t border-line-strong bg-surface/95 shadow-2xl shadow-shade/70 backdrop-blur-2xl md:static md:max-h-none md:w-[380px] md:shrink-0 md:animate-slide-in md:rounded-none md:border-l md:border-t-0 md:shadow-none"
    >
      <div className="mx-auto mt-2 h-1 w-9 rounded-full bg-ink/10 md:hidden" />

      <header className="flex items-start gap-3 px-5 pb-4 pt-4">
        <div className="min-w-0 flex-1">
          <div className="mb-2.5 flex items-center gap-2 text-[11px] text-ink-muted">
            <span className="h-2 w-2 rounded-full" style={{ background: category.color, boxShadow: `0 0 8px ${category.color}` }} />
            <span className="uppercase tracking-[0.14em]">{category.label}</span>
          </div>
          <h2 className="text-lg font-medium leading-snug tracking-tight text-ink">{memory.title}</h2>
        </div>
        <div className="-mr-1.5 flex items-center gap-0.5">
          <IconButton label="Edit memory" onClick={onEdit}>
            <Pencil className="h-4 w-4" strokeWidth={1.7} />
          </IconButton>
          <IconButton label="Delete memory" onClick={onDelete} danger>
            <Trash2 className="h-4 w-4" strokeWidth={1.7} />
          </IconButton>
          <IconButton label="Close" onClick={onClose}>
            <X className="h-4 w-4" />
          </IconButton>
        </div>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-5">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
          <Meta icon={<Calendar className="h-3.5 w-3.5" />} label="Date" value={formatDate(memory.date)} />
          <Meta icon={<SourceIcon className="h-3.5 w-3.5" />} label="Source" value={source.label} />
          {memory.location && <Meta icon={<MapPin className="h-3.5 w-3.5" />} label="Place" value={memory.location} />}
          <Meta
            icon={<ImportanceDots value={memory.importance} />}
            label="Importance"
            value={IMPORTANCE_LABEL[memory.importance]}
          />
        </dl>

        {memory.content ? (
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink/85">{memory.content}</p>
        ) : (
          <p className="text-sm italic text-ink-faint">No details written yet.</p>
        )}

        {memory.people && memory.people.length > 0 && (
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-ink-faint">
              <Users className="h-3.5 w-3.5" /> People
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {memory.people.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onTagClick(p)}
                  className="rounded-full border border-line px-2.5 py-1 text-xs text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {memory.tags.length > 0 && (
          <div>
            <h3 className="mb-2 text-[11px] uppercase tracking-[0.14em] text-ink-faint">Tags</h3>
            <div className="flex flex-wrap gap-1.5">
              {memory.tags.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onTagClick(t)}
                  className="rounded-full bg-ink/[0.04] px-2.5 py-1 font-mono text-[11px] text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent"
                >
                  #{t}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <footer className="border-t border-line px-5 py-3">
        <Link
          href={`/brain/?memory=${encodeURIComponent(memory.id)}`}
          className="flex items-center justify-center gap-2 rounded-lg border border-line px-3 py-2 text-sm text-ink-muted transition-colors hover:border-accent/40 hover:text-ink"
        >
          <BrainCircuit className="h-4 w-4" strokeWidth={1.7} />
          See connections in Brain
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </footer>
    </aside>
  );
}

function Meta({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="mb-0.5 text-[10px] uppercase tracking-[0.14em] text-ink-faint">{label}</dt>
      <dd className="flex items-center gap-1.5 text-ink-muted">
        <span className="shrink-0 text-ink-faint">{icon}</span>
        <span className="truncate">{value}</span>
      </dd>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "rounded-lg p-1.5 text-ink-faint transition-colors",
        danger ? "hover:bg-danger/10 hover:text-danger" : "hover:bg-ink/[0.05] hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

function EmptyState({ hasMemories, onClear, onCreate }: { hasMemories: boolean; onClear: () => void; onCreate: () => void }) {
  return (
    <div className="animate-fade-in pt-[10vh] text-center">
      <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface text-accent">
        <Search className="h-5 w-5" strokeWidth={1.6} />
      </div>
      <h2 className="text-base font-medium tracking-tight text-ink">
        {hasMemories ? "Nothing matches" : "No memories yet"}
      </h2>
      <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-ink-muted">
        {hasMemories ? "Try a different word, or clear the filters." : "Capture your first memory to start building your library."}
      </p>
      <div className="mt-6 flex justify-center gap-2">
        {hasMemories && (
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg px-3.5 py-2 text-sm text-ink-muted transition-colors hover:bg-ink/[0.05] hover:text-ink"
          >
            Clear filters
          </button>
        )}
        <button
          type="button"
          onClick={onCreate}
          className="flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" />
          New memory
        </button>
      </div>
    </div>
  );
}
