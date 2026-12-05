import type { Category } from "./types";

export type DefaultCategoryId =
  | "work"
  | "people"
  | "learning"
  | "ideas"
  | "health"
  | "travel"
  | "projects"
  | "reflections";

/**
 * The starter groups. Hues are deliberately constrained to a narrow cool
 * spectrum (teal → cyan → blue → indigo) so the graph stays calm and cohesive.
 * Users can rename, recolour and delete these, or add their own.
 */
export const DEFAULT_CATEGORIES: ReadonlyArray<Category & { id: DefaultCategoryId }> = [
  { id: "work", label: "Work", description: "Career, meetings and professional moments", color: "#38bdf8" },
  { id: "people", label: "People", description: "Friends, family and relationships", color: "#67e8f9" },
  { id: "learning", label: "Learning", description: "Books, courses and new knowledge", color: "#60a5fa" },
  { id: "ideas", label: "Ideas", description: "Sparks, concepts and what-ifs", color: "#a5f3fc" },
  { id: "health", label: "Health", description: "Fitness, sleep and wellbeing", color: "#5eead4" },
  { id: "travel", label: "Travel", description: "Places visited and journeys taken", color: "#7dd3fc" },
  { id: "projects", label: "Projects", description: "Things being built or made", color: "#818cf8" },
  { id: "reflections", label: "Reflections", description: "Journal entries and inner thoughts", color: "#c7d2fe" },
];

export const DEFAULT_CATEGORY_IDS: readonly DefaultCategoryId[] = DEFAULT_CATEGORIES.map((c) => c.id);

/** Swatches offered when creating or recolouring a group. */
export const GROUP_COLORS: readonly string[] = [
  "#38bdf8", "#67e8f9", "#60a5fa", "#a5f3fc", "#5eead4", "#7dd3fc",
  "#818cf8", "#c7d2fe", "#a78bfa", "#f0abfc", "#fda4af", "#fcd34d",
  "#86efac", "#cbd5e1",
];

/** Shown for a memory whose group no longer exists. */
export const UNGROUPED: Category = {
  id: "",
  label: "Ungrouped",
  description: "Memories without a group",
  color: "#94a3b8",
};

/** Next swatch not already used by an existing group (cycles if all are taken). */
export function nextGroupColor(categories: readonly Category[]): string {
  const used = new Set(categories.map((c) => c.color.toLowerCase()));
  return GROUP_COLORS.find((c) => !used.has(c)) ?? GROUP_COLORS[categories.length % GROUP_COLORS.length];
}
