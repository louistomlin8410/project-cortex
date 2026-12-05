import type { Edge, Node } from "@xyflow/react";
import { layoutMemories } from "./layout";
import { createRandom } from "./random";
import type { Category, Importance, Memory, MemoryGraph } from "./types";

export type MemoryNodeData = {
  memory: Memory;
  /** Group colour for the node core. */
  color: string;
  /** Diameter of the node core in px. */
  size: number;
  /** Random phase so nodes don't drift in sync. */
  driftDelay: number;
};

export type MemoryFlowNode = Node<MemoryNodeData, "memory">;
export type MemoryFlowEdge = Edge<{ strength: number }>;

const SIZE_BY_IMPORTANCE: Record<Importance, number> = {
  1: 6,
  2: 9,
  3: 13,
  4: 19,
  5: 27,
};

export function nodeSize(importance: Importance): number {
  return SIZE_BY_IMPORTANCE[importance];
}

/** Convert the domain graph into React Flow nodes and edges. */
export function toFlowElements(
  graph: MemoryGraph,
  getCategory: (id: string) => Category,
  categoryIds: readonly string[],
): {
  nodes: MemoryFlowNode[];
  edges: MemoryFlowEdge[];
} {
  const rng = createRandom(42);
  const positions = layoutMemories(graph.memories, graph.connections, categoryIds, rng);

  const nodes: MemoryFlowNode[] = graph.memories.map((memory) => {
    const size = nodeSize(memory.importance);
    const p = positions.get(memory.id)!;
    return {
      id: memory.id,
      type: "memory",
      // Position is the node's top-left; offset so the coordinate is the dot centre.
      position: { x: p.x - size / 2, y: p.y - size / 2 },
      data: { memory, color: getCategory(memory.category).color, size, driftDelay: -rng.range(0, 8) },
      width: size,
      height: size,
      zIndex: memory.importance,
    };
  });

  const edges: MemoryFlowEdge[] = graph.connections.map((c) => ({
    id: c.id,
    source: c.source,
    target: c.target,
    type: "straight",
    selectable: false,
    focusable: false,
    data: { strength: c.strength },
  }));

  return { nodes, edges };
}

/** Stable pseudo-random angle per id, so placement is deterministic. */
function angleFor(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ((h >>> 0) % 360) * (Math.PI / 180);
}

const centreOf = (n: MemoryFlowNode) => ({ x: n.position.x + n.data.size / 2, y: n.position.y + n.data.size / 2 });

/**
 * Apply fresh node data after the library changes without disturbing the map:
 *  - existing nodes keep their current (possibly dragged) position;
 *  - new memories, or ones moved to another group, appear beside their most
 *    strongly connected neighbour, falling back to the computed layout.
 */
export function mergeNodePositions(
  prev: MemoryFlowNode[],
  next: MemoryFlowNode[],
  edges: MemoryFlowEdge[],
): MemoryFlowNode[] {
  const prevById = new Map(prev.map((n) => [n.id, n]));

  return next.map((node) => {
    const old = prevById.get(node.id);
    const size = node.data.size;

    if (old && old.data.memory.category === node.data.memory.category) {
      const c = centreOf(old);
      return { ...node, position: { x: c.x - size / 2, y: c.y - size / 2 } };
    }

    let anchor: MemoryFlowNode | undefined;
    let best = -1;
    for (const e of edges) {
      const otherId = e.source === node.id ? e.target : e.target === node.id ? e.source : null;
      const other = otherId ? prevById.get(otherId) : undefined;
      const strength = e.data?.strength ?? 0;
      if (other && strength > best) {
        anchor = other;
        best = strength;
      }
    }
    if (!anchor) return node;

    const c = centreOf(anchor);
    const angle = angleFor(node.id);
    const distance = 36 + anchor.data.size;
    return {
      ...node,
      position: { x: c.x + Math.cos(angle) * distance - size / 2, y: c.y + Math.sin(angle) * distance - size / 2 },
    };
  });
}
