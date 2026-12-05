"use client";

import { ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { getSampleGraph } from "@/data";
import { CATEGORY_IDS } from "@/lib/categories";
import { toFlowElements, type MemoryFlowEdge, type MemoryFlowNode } from "@/lib/flow";
import { searchMemories } from "@/lib/search";
import type { CategoryId, Memory } from "@/lib/types";
import { BrainCanvas } from "./BrainCanvas";
import { BrainHighlightProvider, type BrainHighlight } from "./BrainHighlightContext";
import { CategoryFilter } from "./CategoryFilter";
import { NodeDetailPanel, type Neighbour } from "./NodeDetailPanel";
import { SearchBar } from "./SearchBar";

const DESKTOP_PANEL_WIDTH = 380;

export function BrainView() {
  return (
    <ReactFlowProvider>
      <BrainWorkspace />
    </ReactFlowProvider>
  );
}

function BrainWorkspace() {
  // ── Static data (computed once) ──────────────────────────────────────────
  const graph = useMemo(() => getSampleGraph(), []);
  const { nodes: initialNodes, edges: baseEdges } = useMemo(() => toFlowElements(graph), [graph]);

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
    const counts = Object.fromEntries(CATEGORY_IDS.map((id) => [id, 0])) as Record<CategoryId, number>;
    for (const m of graph.memories) counts[m.category]++;
    return counts;
  }, [graph]);

  // ── Interactive state ───────────────────────────────────────────────────
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [activeCategories, setActiveCategories] = useState<ReadonlySet<CategoryId>>(() => new Set(CATEGORY_IDS));
  const deferredQuery = useDeferredValue(query);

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
        const sourceCat = memoryById.get(edge.source)!.category;
        const targetCat = memoryById.get(edge.target)!.category;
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

  const ensureCategoryVisible = useCallback((category: CategoryId) => {
    setActiveCategories((prev) => (prev.has(category) ? prev : new Set([...prev, category])));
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

  const toggleCategory = useCallback((id: CategoryId) => {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next.size === 0 ? new Set(CATEGORY_IDS) : next;
    });
  }, []);

  const soloCategory = useCallback((id: CategoryId) => setActiveCategories(new Set([id])), []);
  const resetCategories = useCallback(() => setActiveCategories(new Set(CATEGORY_IDS)), []);

  // Deep link: /brain?memory=m-001 opens that memory on load.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("memory");
    const memory = id ? memoryById.get(id) : undefined;
    if (!memory) return;
    // Let React Flow measure nodes and run its initial fitView before moving the camera.
    const timer = window.setTimeout(() => selectAndFocus(memory), 400);
    return () => window.clearTimeout(timer);
  }, [memoryById, selectAndFocus]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (e.target as HTMLElement).tagName !== "INPUT") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const selected = selectedId ? memoryById.get(selectedId) : undefined;

  return (
    <BrainHighlightProvider value={highlight}>
      <div className="relative h-full w-full overflow-hidden bg-void">
        <BrainCanvas initialNodes={initialNodes} edges={edges} onSelect={handleCanvasSelect} />

        {/* Top-left overlay: search + category filter */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-col gap-2.5 md:right-auto md:w-72">
          <div className="pointer-events-auto">
            <SearchBar query={query} onQueryChange={setQuery} results={results} onChoose={selectAndFocus} />
          </div>
          <div className="pointer-events-auto">
            <CategoryFilter
              active={activeCategories}
              counts={categoryCounts}
              onToggle={toggleCategory}
              onSolo={soloCategory}
              onReset={resetCategories}
              stats={{ memories: graph.memories.length, connections: graph.connections.length }}
            />
          </div>
        </div>

        {selected && (
          <NodeDetailPanel
            memory={selected}
            neighbours={neighbours}
            onClose={() => setSelectedId(null)}
            onNavigate={(id) => {
              const memory = memoryById.get(id);
              if (memory) selectAndFocus(memory);
            }}
            onTagClick={setQuery}
          />
        )}
      </div>
    </BrainHighlightProvider>
  );
}
