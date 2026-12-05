import type { Category, CategoryId } from "./types";

/**
 * Category palette. Hues are deliberately constrained to a narrow cool
 * spectrum (teal → cyan → blue → indigo) so the graph stays calm and cohesive.
 */
export const CATEGORIES: readonly Category[] = [
  { id: "work", label: "Work", description: "Career, meetings and professional moments", color: "#38bdf8" },
  { id: "people", label: "People", description: "Friends, family and relationships", color: "#67e8f9" },
  { id: "learning", label: "Learning", description: "Books, courses and new knowledge", color: "#60a5fa" },
  { id: "ideas", label: "Ideas", description: "Sparks, concepts and what-ifs", color: "#a5f3fc" },
  { id: "health", label: "Health", description: "Fitness, sleep and wellbeing", color: "#5eead4" },
  { id: "travel", label: "Travel", description: "Places visited and journeys taken", color: "#7dd3fc" },
  { id: "projects", label: "Projects", description: "Things being built or made", color: "#818cf8" },
  { id: "reflections", label: "Reflections", description: "Journal entries and inner thoughts", color: "#c7d2fe" },
] as const;

export const CATEGORY_IDS: readonly CategoryId[] = CATEGORIES.map((c) => c.id);

const byId = new Map(CATEGORIES.map((c) => [c.id, c]));

export function getCategory(id: CategoryId): Category {
  const category = byId.get(id);
  if (!category) throw new Error(`Unknown category: ${id}`);
  return category;
}
