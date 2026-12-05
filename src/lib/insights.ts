import { inferConnections } from "./connections";
import type { CategoryId, Memory, MemoryLibrary } from "./types";

/**
 * Pure, local analysis of the memory library for the Insights page.
 * Everything is derived on the fly; nothing is stored.
 */

const DAY = 86_400_000;
const YEAR = 365 * DAY;

export interface MonthBucket {
  /** "YYYY-MM" */
  key: string;
  /** ISO date of the 1st of the month, for formatting. */
  date: string;
  count: number;
}

export interface GroupTrend {
  id: CategoryId;
  count: number;
  share: number;
  recent: number;
  previous: number;
}

export interface PersonStat {
  name: string;
  count: number;
  lastSeen: string;
}

export interface CountStat {
  name: string;
  count: number;
}

export interface RisingTheme {
  tag: string;
  recent: number;
  previous: number;
}

export interface Hub {
  memory: Memory;
  degree: number;
}

export interface Insights {
  total: number;
  firstDate: string | null;
  lastDate: string | null;
  peopleCount: number;
  placeCount: number;
  connectionCount: number;
  months: MonthBucket[];
  busiestMonth: MonthBucket | null;
  averagePerMonth: number;
  recentYearCount: number;
  previousYearCount: number;
  groups: GroupTrend[];
  topPeople: PersonStat[];
  driftedPeople: PersonStat[];
  topPlaces: CountStat[];
  topThemes: CountStat[];
  risingThemes: RisingTheme[];
  onThisDay: Memory[];
  hubs: Hub[];
}

const time = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

function countBy<T>(items: Iterable<T>): Map<T, number> {
  const map = new Map<T, number>();
  for (const item of items) map.set(item, (map.get(item) ?? 0) + 1);
  return map;
}

function topEntries(map: Map<string, number>, limit: number): CountStat[] {
  return [...map]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name, count]) => ({ name, count }));
}

/** Every month from the first memory to the last (inclusive), zero-filled. */
function monthlyBuckets(memories: Memory[], first: string, last: string): MonthBucket[] {
  const counts = countBy(memories.map((m) => m.date.slice(0, 7)));
  const out: MonthBucket[] = [];
  let year = Number(first.slice(0, 4));
  let month = Number(first.slice(5, 7));
  const endKey = last.slice(0, 7);
  // Guard against malformed dates producing an endless loop.
  for (let i = 0; i < 1200; i++) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    out.push({ key, date: `${key}-01`, count: counts.get(key) ?? 0 });
    if (key >= endKey) break;
    month++;
    if (month > 12) {
      month = 1;
      year++;
    }
  }
  return out;
}

export function computeInsights(library: MemoryLibrary, today: Date): Insights {
  const memories = library.memories.filter((m) => /^\d{4}-\d{2}-\d{2}$/.test(m.date));
  const now = today.getTime();
  const recentStart = now - YEAR;
  const previousStart = now - 2 * YEAR;
  const isRecent = (m: Memory) => time(m.date) > recentStart && time(m.date) <= now;
  const isPrevious = (m: Memory) => time(m.date) > previousStart && time(m.date) <= recentStart;

  const sortedDates = memories.map((m) => m.date).sort();
  const firstDate = sortedDates[0] ?? null;
  const lastDate = sortedDates[sortedDates.length - 1] ?? null;

  // ── Activity ──────────────────────────────────────────────────────────────
  const months = firstDate && lastDate ? monthlyBuckets(memories, firstDate, lastDate) : [];
  const busiestMonth = months.reduce<MonthBucket | null>((best, m) => (!best || m.count > best.count ? m : best), null);
  const averagePerMonth = months.length ? memories.length / months.length : 0;
  const recentYearCount = memories.filter(isRecent).length;
  const previousYearCount = memories.filter(isPrevious).length;

  // ── Groups ────────────────────────────────────────────────────────────────
  const groupCounts = countBy(memories.map((m) => m.category));
  const groupIds = new Set<CategoryId>([...library.categories.map((c) => c.id), ...groupCounts.keys()]);
  const groups: GroupTrend[] = [...groupIds]
    .map((id) => {
      const inGroup = memories.filter((m) => m.category === id);
      return {
        id,
        count: inGroup.length,
        share: memories.length ? inGroup.length / memories.length : 0,
        recent: inGroup.filter(isRecent).length,
        previous: inGroup.filter(isPrevious).length,
      };
    })
    .filter((g) => g.count > 0 || library.categories.some((c) => c.id === g.id))
    .sort((a, b) => b.count - a.count);

  // ── People ────────────────────────────────────────────────────────────────
  const people = new Map<string, PersonStat>();
  for (const m of memories) {
    for (const name of new Set(m.people ?? [])) {
      const stat = people.get(name);
      if (!stat) people.set(name, { name, count: 1, lastSeen: m.date });
      else {
        stat.count++;
        if (m.date > stat.lastSeen) stat.lastSeen = m.date;
      }
    }
  }
  const peopleList = [...people.values()];
  const topPeople = [...peopleList].sort((a, b) => b.count - a.count || b.lastSeen.localeCompare(a.lastSeen)).slice(0, 8);
  const driftedPeople = peopleList
    .filter((p) => p.count >= 2 && time(p.lastSeen) <= recentStart)
    .sort((a, b) => b.count - a.count || a.lastSeen.localeCompare(b.lastSeen))
    .slice(0, 6);

  // ── Places & themes ───────────────────────────────────────────────────────
  const places = countBy(memories.map((m) => m.location?.trim()).filter((l): l is string => !!l));
  const tags = countBy(memories.flatMap((m) => [...new Set(m.tags)]));
  const recentTags = countBy(memories.filter(isRecent).flatMap((m) => [...new Set(m.tags)]));
  const previousTags = countBy(memories.filter(isPrevious).flatMap((m) => [...new Set(m.tags)]));
  const risingThemes: RisingTheme[] = [...recentTags]
    .map(([tag, recent]) => ({ tag, recent, previous: previousTags.get(tag) ?? 0 }))
    .filter((t) => t.recent >= 2 && t.recent > t.previous)
    .sort((a, b) => b.recent - b.previous - (a.recent - a.previous) || b.recent - a.recent)
    .slice(0, 6);

  // ── On this day (same calendar week in earlier years) ─────────────────────
  const todayIso = today.toISOString().slice(0, 10);
  const dayOfYear = (iso: string) => {
    const d = new Date(`${iso}T00:00:00Z`);
    return Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY);
  };
  const todayDoy = dayOfYear(todayIso);
  const onThisDay = memories
    .filter((m) => {
      if (m.date.slice(0, 4) >= todayIso.slice(0, 4)) return false;
      const diff = Math.abs(dayOfYear(m.date) - todayDoy);
      return Math.min(diff, 365 - diff) <= 3;
    })
    .sort((a, b) => b.importance - a.importance || b.date.localeCompare(a.date))
    .slice(0, 4);

  // ── Connections ───────────────────────────────────────────────────────────
  const connections = inferConnections(memories, library.links);
  const degree = countBy(connections.flatMap((c) => [c.source, c.target]));
  const byId = new Map(memories.map((m) => [m.id, m]));
  const hubs: Hub[] = [...degree]
    .map(([id, d]) => ({ memory: byId.get(id), degree: d }))
    .filter((h): h is Hub => !!h.memory)
    .sort((a, b) => b.degree - a.degree || b.memory.importance - a.memory.importance)
    .slice(0, 5);

  return {
    total: memories.length,
    firstDate,
    lastDate,
    peopleCount: people.size,
    placeCount: places.size,
    connectionCount: connections.length,
    months,
    busiestMonth,
    averagePerMonth,
    recentYearCount,
    previousYearCount,
    groups,
    topPeople,
    driftedPeople,
    topPlaces: topEntries(places, 6),
    topThemes: topEntries(tags, 12),
    risingThemes,
    onThisDay,
    hubs,
  };
}
