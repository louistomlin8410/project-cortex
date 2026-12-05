"use client";

import { Handle, Position, useViewportStore, type NodeProps } from "@xyflow/react";
import { memo, type CSSProperties } from "react";
import { getCategory } from "@/lib/categories";
import type { MemoryFlowNode } from "@/lib/flow";
import { hexToRgba } from "@/lib/format";
import { resolveNodeState, useBrainHighlight } from "./BrainHighlightContext";

/**
 * Labels appear progressively as you zoom in: only defining memories at
 * overview level, everything once you're close. Returning a small integer
 * from the selector means nodes only re-render when crossing a threshold.
 */
function labelThreshold(zoom: number): number {
  if (zoom >= 2.4) return 1;
  if (zoom >= 1.6) return 3;
  if (zoom >= 1.0) return 4;
  if (zoom >= 0.6) return 5;
  return 6; // no labels
}

function MemoryNodeComponent({ id, data }: NodeProps<MemoryFlowNode>) {
  const { memory, size, driftDelay } = data;
  const highlight = useBrainHighlight();
  const threshold = useViewportStore((s) => labelThreshold(s.transform[2]));

  const state = resolveNodeState(id, memory.category, highlight);
  const color = getCategory(memory.category).color;
  const showLabel = memory.importance >= threshold || state === "neighbour" || state === "match";

  const style = {
    "--node-color": color,
    "--node-glow": hexToRgba(color, 0.35),
    "--node-ring": hexToRgba(color, 0.3),
    "--node-size": `${size}px`,
    animationDelay: `${driftDelay}s`,
  } as CSSProperties;

  return (
    <div
      className="memory-node"
      data-state={state}
      data-importance={memory.importance}
      data-label={showLabel}
      style={style}
    >
      <Handle type="target" position={Position.Top} className="cortex-handle" isConnectable={false} />
      <span className="memory-node__ring" />
      <span className="memory-node__core" />
      <span className="memory-node__label">{memory.title}</span>
      <Handle type="source" position={Position.Bottom} className="cortex-handle" isConnectable={false} />
    </div>
  );
}

export const MemoryNode = memo(MemoryNodeComponent);
