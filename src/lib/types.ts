/**
 * Core domain types for Project Cortex.
 *
 * These are intentionally storage-agnostic so the in-memory seed data can be
 * swapped for a SQLite-backed repository later without touching the UI.
 */

/** Memory groups are user-editable, so their ids are free-form strings. */
export type CategoryId = string;

export type MemorySource = "note" | "journal" | "conversation" | "photo" | "voice" | "web";

/** 1 = passing thought, 5 = defining memory. */
export type Importance = 1 | 2 | 3 | 4 | 5;

export interface Memory {
  id: string;
  title: string;
  content: string;
  category: CategoryId;
  tags: string[];
  /** ISO 8601 date (YYYY-MM-DD). */
  date: string;
  importance: Importance;
  source: MemorySource;
  people?: string[];
  location?: string;
}

export type ConnectionKind = "explicit" | "shared-tag" | "shared-person" | "temporal" | "thematic";

export interface Connection {
  id: string;
  source: string;
  target: string;
  /** 0–1, how strongly the two memories relate. */
  strength: number;
  kind: ConnectionKind;
}

export interface Category {
  id: CategoryId;
  label: string;
  description: string;
  /** Hex colour (#rrggbb) used for the node core. */
  color: string;
}

/** A user-declared link between two memories: [source, target, strength 0–1]. */
export type MemoryLink = [string, string, number];

/** Everything the user can edit, as persisted locally. */
export interface MemoryLibrary {
  memories: Memory[];
  categories: Category[];
  links: MemoryLink[];
}

export interface MemoryGraph {
  memories: Memory[];
  connections: Connection[];
}
