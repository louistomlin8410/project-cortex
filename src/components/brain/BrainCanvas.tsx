"use client";

import {
  Background,
  BackgroundVariant,
  MiniMap,
  Panel,
  ReactFlow,
  useNodesState,
  type NodeMouseHandler,
  type NodeTypes,
} from "@xyflow/react";
import { useEffect, useRef } from "react";
import { mergeNodePositions, type MemoryFlowEdge, type MemoryFlowNode } from "@/lib/flow";
import { MemoryNode } from "./MemoryNode";
import { ZoomControls } from "./ZoomControls";

const nodeTypes: NodeTypes = { memory: MemoryNode };

interface BrainCanvasProps {
  /** Freshly laid-out nodes; recomputed whenever the library changes. */
  layoutNodes: MemoryFlowNode[];
  edges: MemoryFlowEdge[];
  onSelect: (id: string | null) => void;
}

/** The React Flow surface. Presentation-only: all focus state lives in BrainView. */
export function BrainCanvas({ layoutNodes, edges, onSelect }: BrainCanvasProps) {
  // Node positions are local state so memories can be dragged around.
  const [nodes, setNodes, onNodesChange] = useNodesState(layoutNodes);

  const edgesRef = useRef(edges);
  useEffect(() => {
    edgesRef.current = edges;
  }, [edges]);

  // When memories are added, edited or deleted, keep everyone else where they are.
  const isFirstLayout = useRef(true);
  useEffect(() => {
    if (isFirstLayout.current) {
      isFirstLayout.current = false;
      return;
    }
    setNodes((prev) => mergeNodePositions(prev, layoutNodes, edgesRef.current));
  }, [layoutNodes, setNodes]);

  const handleNodeClick: NodeMouseHandler<MemoryFlowNode> = (_, node) => onSelect(node.id);

  return (
    <ReactFlow<MemoryFlowNode, MemoryFlowEdge>
      className="cortex-flow"
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      onNodeClick={handleNodeClick}
      onPaneClick={() => onSelect(null)}
      nodesConnectable={false}
      elementsSelectable={false}
      zoomOnDoubleClick={false}
      fitView
      fitViewOptions={{ padding: 0.12 }}
      minZoom={0.15}
      maxZoom={4}
      proOptions={{ hideAttribution: false }}
    >
      <Background variant={BackgroundVariant.Dots} gap={28} size={0.6} color="var(--color-grid-dot)" />

      <MiniMap<MemoryFlowNode>
        position="bottom-left"
        className="hidden! lg:block! [@media(max-height:760px)]:hidden!"
        style={{ width: 168, height: 112, marginBottom: 128 }}
        nodeColor={(n) => n.data.color}
        nodeStrokeWidth={0}
        nodeBorderRadius={999}
        maskColor="var(--color-minimap-mask)"
        pannable
        zoomable
        ariaLabel="Brain overview"
      />

      <Panel position="bottom-left" className="hidden md:block">
        <ZoomControls />
      </Panel>
      <Panel position="bottom-right" className="md:hidden">
        <ZoomControls />
      </Panel>
    </ReactFlow>
  );
}
