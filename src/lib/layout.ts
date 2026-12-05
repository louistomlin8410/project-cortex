import type { Random } from "./random";
import type { CategoryId, Connection, Memory } from "./types";

export interface Point {
  x: number;
  y: number;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** Reflections sit at the centre: they tend to tie every other area together. */
const CENTRE_CATEGORY: CategoryId = "reflections";

/**
 * Deterministic "brain-like" layout:
 *  1. Each category gets a cluster centre on an ellipse (one in the middle).
 *  2. Within a cluster, memories are placed on a sunflower spiral with the most
 *     important memories closest to the centre.
 *  3. A light pull along cross-cluster connections makes clusters bleed into
 *     each other organically instead of looking like separate islands.
 */
/** Groups beyond this many sit on a second, outer ring. */
const INNER_RING_SIZE = 7;

export function layoutMemories(
  memories: Memory[],
  connections: Connection[],
  categoryIds: readonly CategoryId[],
  rng: Random,
): Map<string, Point> {
  // Include ids of memories whose group was deleted so they still get placed.
  const ids = [...new Set([...categoryIds, ...memories.map((m) => m.category)])];
  const centres = new Map<CategoryId, Point>();
  if (ids.includes(CENTRE_CATEGORY)) centres.set(CENTRE_CATEGORY, { x: 0, y: 0 });

  const ring = ids.filter((id) => !centres.has(id));
  const inner = ring.slice(0, INNER_RING_SIZE);
  const outer = ring.slice(INNER_RING_SIZE);
  inner.forEach((id, i) => {
    const angle = (i / inner.length) * Math.PI * 2 - Math.PI / 2;
    centres.set(id, { x: Math.cos(angle) * 640, y: Math.sin(angle) * 430 });
  });
  outer.forEach((id, i) => {
    const angle = ((i + 0.5) / outer.length) * Math.PI * 2 - Math.PI / 2;
    centres.set(id, { x: Math.cos(angle) * 1080, y: Math.sin(angle) * 760 });
  });

  const positions = new Map<string, Point>();

  for (const category of ids) {
    const centre = centres.get(category)!;
    const members = memories
      .filter((m) => m.category === category)
      .sort((a, b) => b.importance - a.importance);

    members.forEach((memory, i) => {
      // Minor memories drift further out, so neighbouring clusters overlap at the edges.
      const scatter = memory.importance <= 2 ? rng.range(1, 1.45) : 1;
      const radius = 40 * Math.sqrt(i + 0.6) * scatter;
      const angle = i * GOLDEN_ANGLE + rng.range(-0.35, 0.35);
      positions.set(memory.id, {
        x: centre.x + Math.cos(angle) * radius + rng.range(-16, 16),
        y: centre.y + Math.sin(angle) * radius * 0.85 + rng.range(-16, 16),
      });
    });
  }

  const categoryOf = new Map(memories.map((m) => [m.id, m.category]));
  for (const c of connections) {
    if (categoryOf.get(c.source) === categoryOf.get(c.target)) continue;
    const a = positions.get(c.source);
    const b = positions.get(c.target);
    if (!a || !b) continue;
    const pull = 0.14 * c.strength;
    const dx = (b.x - a.x) * pull;
    const dy = (b.y - a.y) * pull;
    a.x += dx;
    a.y += dy;
    b.x -= dx;
    b.y -= dy;
  }

  return positions;
}
