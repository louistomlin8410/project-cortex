import type { Edge, Node } from "@xyflow/react";
import { layoutMemories } from "./layout";
import { createRandom } from "./random";
import type { Importance, Memory, MemoryGraph } from "./types";

export type MemoryNodeData = {
  memory: Memory;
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
export function toFlowElements(graph: MemoryGraph): {
  nodes: MemoryFlowNode[];
  edges: MemoryFlowEdge[];
} {
  const rng = createRandom(42);
  const positions = layoutMemories(graph.memories, graph.connections, rng);

  const nodes: MemoryFlowNode[] = graph.memories.map((memory) => {
    const size = nodeSize(memory.importance);
    const p = positions.get(memory.id)!;
    return {
      id: memory.id,
      type: "memory",
      // Position is the node's top-left; offset so the coordinate is the dot centre.
      position: { x: p.x - size / 2, y: p.y - size / 2 },
      data: { memory, size, driftDelay: -rng.range(0, 8) },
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
