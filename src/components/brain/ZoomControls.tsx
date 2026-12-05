"use client";

import { useReactFlow } from "@xyflow/react";
import { Maximize2, Minus, Plus } from "lucide-react";

const buttonClass =
  "flex h-9 w-9 items-center justify-center text-ink-muted transition-colors hover:bg-white/[0.05] hover:text-ink focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/60";

export function ZoomControls() {
  const { zoomIn, zoomOut, fitView } = useReactFlow();

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-line bg-base/80 backdrop-blur-xl">
      <button type="button" className={buttonClass} onClick={() => zoomIn({ duration: 250 })} aria-label="Zoom in">
        <Plus className="h-4 w-4" strokeWidth={1.6} />
      </button>
      <div className="h-px bg-line" />
      <button type="button" className={buttonClass} onClick={() => zoomOut({ duration: 250 })} aria-label="Zoom out">
        <Minus className="h-4 w-4" strokeWidth={1.6} />
      </button>
      <div className="h-px bg-line" />
      <button
        type="button"
        className={buttonClass}
        onClick={() => fitView({ duration: 600, padding: 0.12 })}
        aria-label="Fit whole brain in view"
      >
        <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
      </button>
    </div>
  );
}
