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
import { getCategory } from "@/lib/categories";
import type { MemoryFlowEdge, MemoryFlowNode } from "@/lib/flow";
import { MemoryNode } from "./MemoryNode";
import { ZoomControls } from "./ZoomControls";

const nodeTypes: NodeTypes = { memory: MemoryNode };

interface BrainCanvasProps {
  initialNodes: MemoryFlowNode[];
  edges: MemoryFlowEdge[];
  onSelect: (id: string | null) => void;
}

/** The React Flow surface. Presentation-only: all focus state lives in BrainView. */
export function BrainCanvas({ initialNodes, edges, onSelect }: BrainCanvasProps) {
  // Node positions are local state so memories can be dragged around.
  const [nodes, , onNodesChange] = useNodesState(initialNodes);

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
      <Background variant={BackgroundVariant.Dots} gap={28} size={0.6} color="rgb(148 163 184 / 0.07)" />

      <MiniMap<MemoryFlowNode>
        position="bottom-left"
        className="hidden! lg:block! [@media(max-height:760px)]:hidden!"
        style={{ width: 168, height: 112, marginBottom: 128 }}
        nodeColor={(n) => getCategory(n.data.memory.category).color}
        nodeStrokeWidth={0}
        nodeBorderRadius={999}
        maskColor="rgb(6 8 11 / 0.72)"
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
