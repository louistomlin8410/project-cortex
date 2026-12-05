"use client";

import { ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { Plus } from "lucide-react";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/editor/Modal";
import { GroupManager } from "@/components/editor/GroupManager";
import { MemoryEditor, blankDraft, draftFromMemory, type MemoryDraft } from "@/components/editor/MemoryEditor";
import { inferConnections } from "@/lib/connections";
import { toFlowElements, type MemoryFlowEdge, type MemoryFlowNode } from "@/lib/flow";
import { searchMemories } from "@/lib/search";
import { memoryActions, useCategoryLookup, useLibrary, useLibraryReady, type MemoryInput } from "@/lib/store";
import type { CategoryId, Memory, MemoryGraph } from "@/lib/types";
import { BrainCanvas } from "./BrainCanvas";
import { BrainHighlightProvider, type BrainHighlight } from "./BrainHighlightContext";
import { CategoryFilter } from "./CategoryFilter";
import { NodeDetailPanel, type Neighbour } from "./NodeDetailPanel";
import { SearchBar } from "./SearchBar";

const DESKTOP_PANEL_WIDTH = 380;

type EditorState = { mode: "create"; draft: MemoryDraft } | { mode: "edit"; id: string; draft: MemoryDraft };

export function BrainView() {
  // The library lives in localStorage, so the map renders only in the browser.
  const ready = useLibraryReady();
  if (!ready) return <div className="h-full w-full bg-void" />;
  return (
    <ReactFlowProvider>
      <BrainWorkspace />
    </ReactFlowProvider>
  );
}

function BrainWorkspace() {
  // ── Data ────────────────────────────────────────────────────────────────
  const { memories, categories, links } = useLibrary();
  const getCategory = useCategoryLookup(categories);

  const graph: MemoryGraph = useMemo(
    () => ({ memories, connections: inferConnections(memories, links) }),
    [memories, links],
  );

  const categoryIds = useMemo(() => categories.map((c) => c.id), [categories]);
  const { nodes: layoutNodes, edges: baseEdges } = useMemo(
    () => toFlowElements(graph, getCategory, categoryIds),
    [graph, getCategory, categoryIds],
  );

  const memoryById = useMemo(() => new Map(graph.memories.map((m) => [m.id, m])), [graph]);

  const adjacency = useMemo(() => {
    const map = new Map<string, Neighbour[]>();
    for (const c of graph.connections) {
      const a = memoryById.get(c.source);
      const b = memoryById.get(c.target);
      if (!a || !b) continue;
      if (!map.has(a.id)) map.set(a.id, []);
      if (!map.has(b.id)) map.set(b.id, []);
      map.get(a.id)!.push({ memory: b, strength: c.strength, kind: c.kind });
      map.get(b.id)!.push({ memory: a, strength: c.strength, kind: c.kind });
    }
    for (const list of map.values()) list.sort((x, y) => y.strength - x.strength);
    return map;
  }, [graph, memoryById]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<CategoryId, number>();
    for (const m of graph.memories) counts.set(m.category, (counts.get(m.category) ?? 0) + 1);
    return counts;
  }, [graph]);

  // ── Interactive state ───────────────────────────────────────────────────
  const [rawSelectedId, setSelectedId] = useState<string | null>(null);
  // A selected memory can vanish (deleted, or its group was deleted).
  const selectedId = rawSelectedId && memoryById.has(rawSelectedId) ? rawSelectedId : null;
  const [query, setQuery] = useState("");
  // Track hidden groups (not visible ones) so newly created groups start visible.
  const [hiddenCategories, setHiddenCategories] = useState<ReadonlySet<CategoryId>>(() => new Set());
  const deferredQuery = useDeferredValue(query);

  const activeCategories = useMemo(() => {
    const all = new Set<CategoryId>([...categoryIds, ...categoryCounts.keys()]);
    for (const id of hiddenCategories) all.delete(id);
    return all;
  }, [categoryIds, categoryCounts, hiddenCategories]);

  const [editor, setEditor] = useState<EditorState | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Memory | null>(null);
  const [groupsOpen, setGroupsOpen] = useState(false);

  const results = useMemo(() => searchMemories(graph.memories, deferredQuery), [graph, deferredQuery]);
  const matchIds = useMemo(
    () => (deferredQuery.trim() ? new Set(results.map((m) => m.id)) : null),
    [deferredQuery, results],
  );

  const neighbours = useMemo(() => (selectedId ? adjacency.get(selectedId) ?? [] : []), [adjacency, selectedId]);
  const neighbourIds = useMemo(() => new Set(neighbours.map((n) => n.memory.id)), [neighbours]);

  const highlight: BrainHighlight = useMemo(
    () => ({ selectedId, neighbourIds, matchIds, activeCategories }),
    [selectedId, neighbourIds, matchIds, activeCategories],
  );

  // Edge styling is derived, so the canvas stays a pure view.
  const edges: MemoryFlowEdge[] = useMemo(
    () =>
      baseEdges.map((edge) => {
        const sourceCat = memoryById.get(edge.source)?.category ?? "";
        const targetCat = memoryById.get(edge.target)?.category ?? "";
        const hidden = !activeCategories.has(sourceCat) || !activeCategories.has(targetCat);

        let className: string | undefined;
        if (selectedId) {
          className = edge.source === selectedId || edge.target === selectedId ? "edge-active" : "edge-dim";
        } else if (matchIds) {
          className = matchIds.has(edge.source) && matchIds.has(edge.target) ? "edge-match" : "edge-dim";
        }
        return { ...edge, hidden, className, zIndex: className === "edge-active" ? 1 : 0 };
      }),
    [baseEdges, memoryById, activeCategories, selectedId, matchIds],
  );

  // ── Camera ──────────────────────────────────────────────────────────────
  const { getNode, getZoom, setCenter } = useReactFlow<MemoryFlowNode, MemoryFlowEdge>();

  const focusNode = useCallback(
    (id: string) => {
      const node = getNode(id);
      if (!node) return;
      const zoom = Math.max(getZoom(), 1.7);
      let x = node.position.x + node.data.size / 2;
      let y = node.position.y + node.data.size / 2;

      // Keep the node visible beside the detail panel / above the bottom sheet.
      if (window.matchMedia("(min-width: 768px)").matches) {
        x += DESKTOP_PANEL_WIDTH / 2 / zoom;
      } else {
        y += (window.innerHeight * 0.22) / zoom;
      }
      void setCenter(x, y, { zoom, duration: 800 });
    },
    [getNode, getZoom, setCenter],
  );

  /** After an edit, wait until the canvas holds this exact memory, then fly to it. */
  const focusWhenPlaced = useCallback(
    (memory: Memory) => {
      let frames = 0;
      const tick = () => {
        if (getNode(memory.id)?.data.memory === memory) focusNode(memory.id);
        else if (frames++ < 30) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    [getNode, focusNode],
  );

  const ensureCategoryVisible = useCallback((category: CategoryId) => {
    setHiddenCategories((prev) => {
      if (!prev.has(category)) return prev;
      const next = new Set(prev);
      next.delete(category);
      return next;
    });
  }, []);

  const selectAndFocus = useCallback(
    (memory: Memory) => {
      ensureCategoryVisible(memory.category);
      setSelectedId(memory.id);
      focusNode(memory.id);
    },
    [ensureCategoryVisible, focusNode],
  );

  // ── Handlers ────────────────────────────────────────────────────────────
  const handleCanvasSelect = useCallback((id: string | null) => {
    setSelectedId((current) => (id === current ? null : id));
  }, []);

  const toggleCategory = useCallback(
    (id: CategoryId) => {
      setHiddenCategories((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        // Hiding the last visible group would leave an empty map: show all instead.
        return categoryIds.every((c) => next.has(c)) ? new Set() : next;
      });
    },
    [categoryIds],
  );

  const soloCategory = useCallback(
    (id: CategoryId) => setHiddenCategories(new Set(categoryIds.filter((c) => c !== id))),
    [categoryIds],
  );
  const resetCategories = useCallback(() => setHiddenCategories(new Set()), []);

  const openCreate = () => {
    // Pre-select the group of the memory being viewed, if any.
    const current = selectedId ? memoryById.get(selectedId) : undefined;
    setEditor({ mode: "create", draft: blankDraft(categories, current?.category) });
  };

  const handleEditorSubmit = (input: MemoryInput) => {
    if (!editor) return;
    const memory =
      editor.mode === "create" ? memoryActions.addMemory(input) : memoryActions.updateMemory(editor.id, input);
    setEditor(null);
    ensureCategoryVisible(memory.category);
    setSelectedId(memory.id);
    focusWhenPlaced(memory);
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    memoryActions.deleteMemory(pendingDelete.id);
    setPendingDelete(null);
    setSelectedId(null);
  };

  // Deep link: /brain?memory=m-001 opens that memory on load (once).
  const deepLinkHandled = useRef(false);
  useEffect(() => {
    if (deepLinkHandled.current) return;
    const id = new URLSearchParams(window.location.search).get("memory");
    const memory = id ? memoryById.get(id) : undefined;
    if (!memory) {
      deepLinkHandled.current = true;
      return;
    }
    // Let React Flow measure nodes and run its initial fitView before moving the camera.
    const timer = window.setTimeout(() => {
      deepLinkHandled.current = true;
      selectAndFocus(memory);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [memoryById, selectAndFocus]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("dialog")) return;
      const typing = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
      if (e.key === "Escape" && !typing) setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const selected = selectedId ? memoryById.get(selectedId) : undefined;

  return (
    <BrainHighlightProvider value={highlight}>
      <div className="relative h-full w-full overflow-hidden bg-void">
        <BrainCanvas layoutNodes={layoutNodes} edges={edges} onSelect={handleCanvasSelect} />

        {/* Top-left overlay: search + new memory + category filter */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-col gap-2.5 md:right-auto md:w-72">
          <div className="pointer-events-auto flex gap-2">
            <div className="min-w-0 flex-1">
              <SearchBar
                query={query}
                onQueryChange={setQuery}
                results={results}
                onChoose={selectAndFocus}
                getCategory={getCategory}
              />
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-accent/30 bg-accent-soft text-accent backdrop-blur-xl transition-colors hover:border-accent/60 hover:bg-accent/20"
              aria-label="New memory"
              title="New memory"
            >
              <Plus className="h-5 w-5" strokeWidth={1.8} />
            </button>
          </div>
          <div className="pointer-events-auto">
            <CategoryFilter
              categories={categories}
              active={activeCategories}
              counts={categoryCounts}
              onToggle={toggleCategory}
              onSolo={soloCategory}
              onReset={resetCategories}
              onManage={() => setGroupsOpen(true)}
              stats={{ memories: graph.memories.length, connections: graph.connections.length }}
            />
          </div>
        </div>

        {selected && (
          <NodeDetailPanel
            memory={selected}
            neighbours={neighbours}
            getCategory={getCategory}
            onClose={() => setSelectedId(null)}
            onNavigate={(id) => {
              const memory = memoryById.get(id);
              if (memory) selectAndFocus(memory);
            }}
            onTagClick={setQuery}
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
                <span className="text-ink">“{pendingDelete.title}”</span> will be removed from your brain, along with
                its links. This can&apos;t be undone.
              </>
            }
            confirmLabel="Delete memory"
            onConfirm={confirmDelete}
            onClose={() => setPendingDelete(null)}
          />
        )}

        {groupsOpen && (
          <GroupManager categories={categories} counts={categoryCounts} onClose={() => setGroupsOpen(false)} />
        )}
      </div>
    </BrainHighlightProvider>
  );
}
