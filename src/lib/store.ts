"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { getSampleLibrary } from "@/data";
import { UNGROUPED } from "./categories";
import type { Category, CategoryId, Memory, MemoryLibrary } from "./types";

/**
 * Local-first memory store.
 *
 * The library lives in localStorage and is seeded from the sample data on
 * first run. All edits go through the actions below so every view stays in
 * sync (including other open tabs).
 */

const STORAGE_KEY = "cortex.library.v1";

export type MemoryInput = Omit<Memory, "id">;
export type CategoryInput = Omit<Category, "id">;

type Listener = () => void;

let library: MemoryLibrary | null = null;
const listeners = new Set<Listener>();

function isLibrary(value: unknown): value is MemoryLibrary {
  const v = value as MemoryLibrary | null;
  return !!v && Array.isArray(v.memories) && Array.isArray(v.categories) && Array.isArray(v.links);
}

function load(): MemoryLibrary {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isLibrary(parsed)) return parsed;
    }
  } catch {
    // Corrupt or unavailable storage: fall back to the sample library.
  }
  return getSampleLibrary();
}

function getSnapshot(): MemoryLibrary {
  library ??= load();
  return library;
}

const EMPTY: MemoryLibrary = { memories: [], categories: [], links: [] };
// The library is browser-only; the server renders an empty shell (see useLibraryReady).
const getServerSnapshot = () => EMPTY;

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    library = load();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function commit(next: MemoryLibrary) {
  library = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    console.error("Cortex: could not save memories to local storage", error);
  }
  for (const l of listeners) l();
}

function update(fn: (current: MemoryLibrary) => MemoryLibrary) {
  commit(fn(getSnapshot()));
}

function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

// ── Actions (call from event handlers only) ──────────────────────────────────

export const memoryActions = {
  addMemory(input: MemoryInput): Memory {
    const memory: Memory = { ...input, id: newId("m") };
    update((lib) => ({ ...lib, memories: [...lib.memories, memory] }));
    return memory;
  },

  updateMemory(id: string, input: MemoryInput): Memory {
    const memory: Memory = { ...input, id };
    update((lib) => ({
      ...lib,
      memories: lib.memories.map((m) => (m.id === id ? memory : m)),
    }));
    return memory;
  },

  deleteMemory(id: string) {
    update((lib) => ({
      ...lib,
      memories: lib.memories.filter((m) => m.id !== id),
      links: lib.links.filter(([a, b]) => a !== id && b !== id),
    }));
  },

  addCategory(input: CategoryInput): Category {
    const category: Category = { ...input, id: newId("g") };
    update((lib) => ({ ...lib, categories: [...lib.categories, category] }));
    return category;
  },

  updateCategory(id: CategoryId, input: CategoryInput) {
    update((lib) => ({
      ...lib,
      categories: lib.categories.map((c) => (c.id === id ? { ...input, id } : c)),
    }));
  },

  /**
   * Delete a group. Its memories are moved to `moveTo`, or deleted along with
   * the group when `moveTo` is null.
   */
  deleteCategory(id: CategoryId, moveTo: CategoryId | null) {
    update((lib) => {
      const categories = lib.categories.filter((c) => c.id !== id);
      if (moveTo) {
        return {
          ...lib,
          categories,
          memories: lib.memories.map((m) => (m.category === id ? { ...m, category: moveTo } : m)),
        };
      }
      const removed = new Set(lib.memories.filter((m) => m.category === id).map((m) => m.id));
      return {
        categories,
        memories: lib.memories.filter((m) => !removed.has(m.id)),
        links: lib.links.filter(([a, b]) => !removed.has(a) && !removed.has(b)),
      };
    });
  },

  /** Discard all edits and restore the sample library. */
  reset() {
    commit(getSampleLibrary());
  },
};

// ── Hooks ────────────────────────────────────────────────────────────────────

export function useLibrary(): MemoryLibrary {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

const noopSubscribe = () => () => {};

/** False during SSR and hydration; true once the browser library is readable. */
export function useLibraryReady(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/** Group lookup that never throws: unknown ids resolve to "Ungrouped". */
export function useCategoryLookup(categories: readonly Category[]): (id: CategoryId) => Category {
  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  return useCallback((id: CategoryId) => byId.get(id) ?? UNGROUPED, [byId]);
}
