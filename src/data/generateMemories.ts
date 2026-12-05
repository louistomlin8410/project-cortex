import { DEFAULT_CATEGORY_IDS as CATEGORY_IDS, type DefaultCategoryId } from "@/lib/categories";
import type { Random } from "@/lib/random";
import type { Importance, Memory } from "@/lib/types";
import { TEMPLATES, VOCAB, type VocabKey } from "./templates";

/** Relative share of generated memories per category. */
const CATEGORY_WEIGHTS: Record<DefaultCategoryId, number> = {
  work: 1.3,
  people: 1.3,
  learning: 1,
  ideas: 0.8,
  health: 1,
  travel: 0.8,
  projects: 0.9,
  reflections: 0.9,
};

const PERSON_KEYS: ReadonlySet<VocabKey> = new Set(["person", "colleague", "friend"]);

const START = Date.UTC(2021, 0, 1);
const END = Date.UTC(2026, 11, 4);

function pickImportance(rng: Random): Importance {
  const r = rng.next();
  if (r < 0.36) return 1;
  if (r < 0.7) return 2;
  if (r < 0.9) return 3;
  if (r < 0.98) return 4;
  return 5;
}

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

/** Replace {token}s, reusing the same value for repeated tokens within one memory. */
function fill(text: string, chosen: Map<string, string>, rng: Random): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => {
    if (!chosen.has(key)) {
      const value = key === "n" ? String(rng.int(3, 42)) : rng.pick(VOCAB[key as VocabKey] ?? [key]);
      chosen.set(key, value);
    }
    return chosen.get(key)!;
  });
}

export function generateMemories(rng: Random, total: number, startIndex: number): Memory[] {
  const weightSum = CATEGORY_IDS.reduce((sum, id) => sum + CATEGORY_WEIGHTS[id], 0);
  const memories: Memory[] = [];
  const usedTitles = new Set<string>();
  let index = startIndex;

  for (const category of CATEGORY_IDS) {
    const count = Math.round((CATEGORY_WEIGHTS[category] / weightSum) * total);
    const pool = TEMPLATES[category];

    for (let i = 0; i < count; i++) {
      // Retry a few times to avoid identical-looking memories.
      let template = rng.pick(pool);
      let chosen = new Map<string, string>();
      let title = fill(template.title, chosen, rng);
      for (let attempt = 0; attempt < 12 && usedTitles.has(title); attempt++) {
        template = rng.pick(pool);
        chosen = new Map<string, string>();
        title = fill(template.title, chosen, rng);
      }
      if (usedTitles.has(title)) continue;
      usedTitles.add(title);
      const content = fill(template.content, chosen, rng);

      const people = [...chosen.entries()]
        .filter(([key]) => PERSON_KEYS.has(key as VocabKey))
        .map(([, value]) => value);

      const tags = new Set(template.tags);
      for (const person of people) tags.add(slug(person));
      if (chosen.has("city")) tags.add(slug(chosen.get("city")!));
      if (chosen.has("place")) tags.add(slug(chosen.get("place")!));
      if (chosen.has("subject")) tags.add(slug(chosen.get("subject")!));

      const date = new Date(rng.range(START, END)).toISOString().slice(0, 10);

      memories.push({
        id: `m-${String(index++).padStart(3, "0")}`,
        title,
        content,
        category,
        tags: [...tags],
        date,
        importance: pickImportance(rng),
        source: template.source ?? rng.pick(["note", "journal", "note", "photo", "voice"] as const),
        people: people.length ? [...new Set(people)] : undefined,
        location: chosen.get("city") ?? chosen.get("place") ?? chosen.get("venue"),
      });
    }
  }

  return memories;
}
