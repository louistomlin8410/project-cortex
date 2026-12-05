import { inferConnections } from "@/lib/connections";
import { createRandom } from "@/lib/random";
import type { MemoryGraph } from "@/lib/types";
import { generateMemories } from "./generateMemories";
import { SEED_LINKS, SEED_MEMORIES } from "./seedMemories";

/**
 * Sample data source. This module is the single seam to replace with a
 * SQLite-backed repository in a later stage.
 */
const GENERATED_COUNT = 300;
const SEED = 20261205;

function buildSampleGraph(): MemoryGraph {
  const rng = createRandom(SEED);
  const memories = [...SEED_MEMORIES, ...generateMemories(rng, GENERATED_COUNT, 100)];
  const connections = inferConnections(memories, SEED_LINKS);
  return { memories, connections };
}

let cached: MemoryGraph | null = null;

export function getSampleGraph(): MemoryGraph {
  cached ??= buildSampleGraph();
  return cached;
}
