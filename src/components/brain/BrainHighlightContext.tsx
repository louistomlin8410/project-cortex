"use client";

import { createContext, useContext } from "react";
import type { CategoryId } from "@/lib/types";

export type NodeVisualState = "default" | "selected" | "neighbour" | "match" | "dim";

export interface BrainHighlight {
  selectedId: string | null;
  neighbourIds: ReadonlySet<string>;
  /** `null` means no active search. */
  matchIds: ReadonlySet<string> | null;
  activeCategories: ReadonlySet<CategoryId>;
}

const BrainHighlightContext = createContext<BrainHighlight | null>(null);

export const BrainHighlightProvider = BrainHighlightContext.Provider;

export function useBrainHighlight(): BrainHighlight {
  const value = useContext(BrainHighlightContext);
  if (!value) throw new Error("useBrainHighlight must be used within BrainHighlightProvider");
  return value;
}

/** Single source of truth for how a node should look given the current focus. */
export function resolveNodeState(id: string, category: CategoryId, h: BrainHighlight): NodeVisualState {
  if (id === h.selectedId) return "selected";
  if (!h.activeCategories.has(category)) return "dim";
  if (h.selectedId) {
    if (h.neighbourIds.has(id)) return "neighbour";
    return h.matchIds?.has(id) ? "match" : "dim";
  }
  if (h.matchIds) return h.matchIds.has(id) ? "match" : "dim";
  return "default";
}
