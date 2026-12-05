import type { Connection, ConnectionKind, Memory } from "./types";

const DAY = 86_400_000;

interface Score {
  value: number;
  kind: ConnectionKind;
}

/** Heuristic relatedness between two memories. Stand-in for embedding similarity later. */
function scorePair(a: Memory, b: Memory): Score {
  const tagsA = new Set(a.tags);
  const sharedTags = b.tags.filter((t) => tagsA.has(t)).length;

  const peopleA = new Set(a.people ?? []);
  const sharedPeople = (b.people ?? []).filter((p) => peopleA.has(p)).length;

  const days = Math.abs(Date.parse(a.date) - Date.parse(b.date)) / DAY;
  const temporal = days < 10 ? 0.2 : days < 30 ? 0.08 : 0;
  const thematic = a.category === b.category ? 0.1 : 0;

  const parts: Array<[ConnectionKind, number]> = [
    ["shared-tag", sharedTags * 0.22],
    ["shared-person", sharedPeople * 0.28],
    ["temporal", temporal],
    ["thematic", thematic],
  ];
  const value = parts.reduce((sum, [, v]) => sum + v, 0);
  const kind = parts.reduce((best, cur) => (cur[1] > best[1] ? cur : best))[0];
  return { value, kind };
}

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export function inferConnections(
  memories: Memory[],
  explicit: Array<[string, string, number]> = [],
): Connection[] {
  const connections = new Map<string, Connection>();

  for (const [source, target, strength] of explicit) {
    connections.set(pairKey(source, target), {
      id: `c-${pairKey(source, target)}`,
      source,
      target,
      strength,
      kind: "explicit",
    });
  }

  for (let i = 0; i < memories.length; i++) {
    const a = memories[i];
    const candidates: Array<{ b: Memory; score: Score }> = [];
    let best: { b: Memory; score: Score } | null = null;

    for (let j = 0; j < memories.length; j++) {
      if (i === j) continue;
      const candidate = { b: memories[j], score: scorePair(a, memories[j]) };
      if (candidate.score.value >= 0.34) candidates.push(candidate);
      if (!best || candidate.score.value > best.score.value) best = candidate;
    }
    // Never leave a memory isolated: fall back to its single closest match.
    if (candidates.length === 0 && best) candidates.push(best);

    candidates.sort((x, y) => y.score.value - x.score.value);
    // More important memories are allowed more connections.
    const limit = 1 + Math.ceil(a.importance / 2);

    for (const { b, score } of candidates.slice(0, limit)) {
      const key = pairKey(a.id, b.id);
      if (connections.has(key)) continue;
      connections.set(key, {
        id: `c-${key}`,
        source: a.id,
        target: b.id,
        strength: Math.min(1, score.value),
        kind: score.kind,
      });
    }
  }

  return [...connections.values()];
}
