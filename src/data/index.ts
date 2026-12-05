import { DEFAULT_CATEGORIES } from "@/lib/categories";
import { createRandom } from "@/lib/random";
import type { MemoryLibrary } from "@/lib/types";
import { generateMemories } from "./generateMemories";
import { SEED_LINKS, SEED_MEMORIES } from "./seedMemories";

/**
 * Sample data source. Used to seed the local memory store on first run (and
 * on "reset"). This module is the seam to replace with a SQLite-backed
 * repository in a later stage.
 */
const GENERATED_COUNT = 300;
const SEED = 20261205;

function buildSampleLibrary(): MemoryLibrary {
  const rng = createRandom(SEED);
  return {
    memories: [...SEED_MEMORIES, ...generateMemories(rng, GENERATED_COUNT, 100)],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    links: SEED_LINKS.map(([a, b, s]) => [a, b, s]),
  };
}

let cached: MemoryLibrary | null = null;

export function getSampleLibrary(): MemoryLibrary {
  cached ??= buildSampleLibrary();
  return cached;
}
