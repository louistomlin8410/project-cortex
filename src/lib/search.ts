import type { Memory } from "./types";

/**
 * Lightweight ranked search across title, tags, people, location and content.
 * Every whitespace-separated term must match somewhere (AND semantics).
 */
export function searchMemories(memories: Memory[], query: string): Memory[] {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];

  const scored: Array<{ memory: Memory; score: number }> = [];

  for (const memory of memories) {
    const title = memory.title.toLowerCase();
    const tags = memory.tags.join(" ").toLowerCase();
    const people = (memory.people ?? []).join(" ").toLowerCase();
    const location = (memory.location ?? "").toLowerCase();
    const content = memory.content.toLowerCase();

    let score = 0;
    let matchedAll = true;

    for (const term of terms) {
      let termScore = 0;
      if (title.startsWith(term)) termScore += 6;
      else if (title.includes(term)) termScore += 4;
      if (tags.includes(term)) termScore += 3;
      if (people.includes(term)) termScore += 3;
      if (location.includes(term)) termScore += 2;
      if (content.includes(term)) termScore += 1;
      if (termScore === 0) {
        matchedAll = false;
        break;
      }
      score += termScore;
    }

    if (matchedAll) scored.push({ memory, score: score + memory.importance * 0.5 });
  }

  return scored.sort((a, b) => b.score - a.score).map((s) => s.memory);
}
