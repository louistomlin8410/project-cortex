import { formatDate, formatMonthYear, timeAgo } from "./format";
import type { Category, Memory, MemoryLibrary } from "./types";

/**
 * Memory recall: a small, fully local "chatbot" with no AI model.
 *
 *  1. Understand the question: pull out people, places, groups, time ranges
 *     ("2024", "last month", "in March") and intent ("when did I last…",
 *     "how often…", "most important…").
 *  2. Rank memories with BM25 over weighted fields (title, tags, people,
 *     location, content), restricted by any people/place/time filters.
 *  3. Write a short extractive summary from templates: counts, date span,
 *     groups, people and themes, plus the best-matching sentence from the
 *     top memories.
 */

// ── Public types ─────────────────────────────────────────────────────────────

export interface RecallHighlight {
  id: string;
  date: string;
  title: string;
  snippet: string;
  category: string;
}

export interface RecallAnswer {
  /** Paragraphs. `**text**` marks emphasis. */
  paragraphs: string[];
  highlights: RecallHighlight[];
  /** Every relevant memory id, best first (used for "show more"). */
  rankedIds: string[];
  /** How many of `rankedIds` have been shown as highlights so far. */
  shown: number;
  /** What the question was understood to mean, e.g. ["Elena", "2024"]. */
  understood: string[];
  suggestions: string[];
}

// ── Text processing ──────────────────────────────────────────────────────────

const STOPWORDS = new Set(
  `a about above after again all also am an and any anything are around as at be been before being between both but by
  can could did do does doing done during each else ever every everything for from get got had has have having he her
  here hers him his how i i'd i'm i've if in into is it it's its just me more most much my myself no nor not now of off
  on once only or other our out over own same she should so some something than that that's the their them then there
  these they thing things this those through to too under until up us very was we were what what's whats when where
  which while who whom why will with would you your yours
  tell show find give list remember recall memory memories know think thought summary summarise summarize overview
  please anything ever happened happen happening see saw seen met meet time times last first recent recently lately
  latest earliest often many important biggest defining significant year years month months week weeks day days
  again went go going did doing talk talked may might`
    .split(/\s+/)
    .filter(Boolean),
);

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** Full month names plus three-letter forms ("mar", "sept" too). */
const MONTH_ALIASES = new Map<string, number>([
  ...MONTHS.map((m, i) => [m, i] as const),
  ...MONTHS.map((m, i) => [m.slice(0, 3), i] as const),
  ["sept", 8],
]);

/** Very small English stemmer: enough to match "designing" with "design". */
export function stem(word: string): string {
  let w = word.replace(/'s$/, "");
  if (w.length <= 3) return w;
  if (w.endsWith("ies") && w.length > 4) w = `${w.slice(0, -3)}y`;
  else if (w.endsWith("sses")) w = w.slice(0, -2);
  else if (w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") && !w.endsWith("is")) w = w.slice(0, -1);

  if (w.endsWith("ing") && w.length > 5) w = w.slice(0, -3);
  else if (w.endsWith("ed") && w.length > 4) w = w.slice(0, -2);

  // "runn" → "run", "plann" → "plan"
  if (w.length > 3 && w.at(-1) === w.at(-2) && !"lsz".includes(w.at(-1)!)) w = w.slice(0, -1);
  if (w.length > 3 && w.endsWith("e")) w = w.slice(0, -1);
  return w;
}

function words(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9]+(?:'[a-z]+)?/g) ?? [];
}

function terms(text: string): string[] {
  return words(text)
    .filter((w) => !STOPWORDS.has(w))
    .map(stem);
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRegex = (phrase: string) => new RegExp(`(^|[^a-z0-9])${escapeRegex(phrase.toLowerCase())}($|[^a-z0-9])`);

// ── Index (cached per library) ───────────────────────────────────────────────

const FIELD_WEIGHTS = { title: 3, tags: 2.2, people: 2.5, location: 1.5, content: 1 } as const;
type Field = keyof typeof FIELD_WEIGHTS;

interface IndexedMemory {
  memory: Memory;
  fields: Record<Field, Map<string, number>>;
  length: number;
  haystack: string;
}

interface RecallIndex {
  docs: IndexedMemory[];
  df: Map<string, number>;
  avgLength: number;
  people: string[];
  places: string[];
  vocabulary: string[];
}

function countTerms(list: string[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const t of list) map.set(t, (map.get(t) ?? 0) + 1);
  return map;
}

const indexCache = new WeakMap<Memory[], RecallIndex>();

function buildIndex(memories: Memory[]): RecallIndex {
  const cached = indexCache.get(memories);
  if (cached) return cached;

  const df = new Map<string, number>();
  const people = new Set<string>();
  const places = new Set<string>();
  let totalLength = 0;

  const docs = memories.map((memory) => {
    const fields: Record<Field, Map<string, number>> = {
      title: countTerms(terms(memory.title)),
      tags: countTerms(memory.tags.flatMap((t) => terms(t.replace(/-/g, " ")))),
      people: countTerms((memory.people ?? []).flatMap(terms)),
      location: countTerms(terms(memory.location ?? "")),
      content: countTerms(terms(memory.content)),
    };
    let length = 0;
    const seen = new Set<string>();
    for (const map of Object.values(fields)) {
      for (const [t, n] of map) {
        length += n;
        seen.add(t);
      }
    }
    for (const t of seen) df.set(t, (df.get(t) ?? 0) + 1);
    totalLength += length;
    memory.people?.forEach((p) => people.add(p));
    if (memory.location) places.add(memory.location);

    const haystack = [memory.title, memory.content, memory.location ?? "", ...(memory.people ?? [])].join(" \n ").toLowerCase();
    return { memory, fields, length, haystack };
  });

  const index: RecallIndex = {
    docs,
    df,
    avgLength: totalLength / Math.max(1, docs.length),
    // Longest first so "Grandma Rose" wins over "Rose".
    people: [...people].sort((a, b) => b.length - a.length),
    places: [...places].sort((a, b) => b.length - a.length),
    vocabulary: [...df.keys()],
  };
  indexCache.set(memories, index);
  return index;
}

// ── Question understanding ───────────────────────────────────────────────────

type Intent = "latest" | "earliest" | "count" | "important" | "general";

interface TimeRange {
  from: string;
  to: string;
  label: string;
}

interface Query {
  terms: string[];
  people: string[];
  places: string[];
  groups: Category[];
  range: TimeRange | null;
  month: number | null;
  intent: Intent;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

function parseTime(text: string, today: Date): { range: TimeRange | null; month: number | null; consumed: string[] } {
  const y = today.getUTCFullYear();
  const m = today.getUTCMonth();
  const daysAgo = (n: number) => iso(new Date(today.getTime() - n * 86_400_000));
  const consumed: string[] = [];

  const yearMatch = text.match(/\b(19|20)\d{2}\b/);
  const year = yearMatch ? Number(yearMatch[0]) : null;
  if (yearMatch) consumed.push(yearMatch[0]);

  let month: number | null = null;
  for (const w of words(text)) {
    if (MONTH_ALIASES.has(w)) {
      // "may" is usually a verb unless it follows "in"/"of" or sits next to a year.
      if (w === "may" && !/\b(in|of|during|since)\s+may\b|\bmay\s+(19|20)\d{2}\b/.test(text)) continue;
      month = MONTH_ALIASES.get(w)!;
      consumed.push(w);
      break;
    }
  }

  if (year !== null && month !== null) {
    const from = iso(new Date(Date.UTC(year, month, 1)));
    const to = iso(new Date(Date.UTC(year, month + 1, 0)));
    return { range: { from, to, label: formatMonthYear(from) }, month: null, consumed };
  }
  if (year !== null) return { range: { from: `${year}-01-01`, to: `${year}-12-31`, label: String(year) }, month, consumed };

  const relative: Array<[RegExp, () => TimeRange]> = [
    [/\blast year\b/, () => ({ from: `${y - 1}-01-01`, to: `${y - 1}-12-31`, label: String(y - 1) })],
    [/\bthis year\b/, () => ({ from: `${y}-01-01`, to: iso(today), label: String(y) })],
    [/\blast month\b/, () => {
      const from = iso(new Date(Date.UTC(y, m - 1, 1)));
      return { from, to: iso(new Date(Date.UTC(y, m, 0))), label: formatMonthYear(from) };
    }],
    [/\bthis month\b/, () => {
      const from = iso(new Date(Date.UTC(y, m, 1)));
      return { from, to: iso(today), label: formatMonthYear(from) };
    }],
    [/\b(last|this|past) week\b/, () => ({ from: daysAgo(7), to: iso(today), label: "the past week" })],
    [/\b(recently|lately|recent|past few months)\b/, () => ({ from: daysAgo(90), to: iso(today), label: "the last 3 months" })],
  ];
  for (const [re, make] of relative) {
    const match = text.match(re);
    if (match) {
      consumed.push(...words(match[0]));
      return { range: make(), month, consumed };
    }
  }
  return { range: null, month, consumed };
}

function parseIntent(text: string): Intent {
  if (/\bhow (many|often|much)\b|\bcount\b|\bnumber of\b/.test(text)) return "count";
  if (/\b(first time|first|earliest|start(ed)?)\b/.test(text) && /\bwhen\b|\bfirst\b/.test(text)) return "earliest";
  if (/\b(last time|when did i last|most recent|latest|last saw|last see)\b/.test(text) || /^when\b/.test(text)) return "latest";
  if (/\b(most important|biggest|defining|significant|milestones?|highlights?|key moments?)\b/.test(text)) return "important";
  return "general";
}

function parseQuery(raw: string, index: RecallIndex, categories: readonly Category[], today: Date): Query {
  let text = ` ${raw.toLowerCase().replace(/[“”"]/g, " ")} `;

  const takeAll = (names: string[]) => {
    const found: string[] = [];
    for (const name of names) {
      const bare = name.toLowerCase().replace(/^the\s+/, "");
      const re = wordRegex(bare);
      if (re.test(text)) {
        found.push(name);
        text = text.replace(re, "$1 $2");
      }
    }
    return found;
  };

  const people = takeAll(index.people);
  const places = takeAll(index.places);

  const time = parseTime(text, today);
  const intent = parseIntent(text);

  const groups = categories.filter((c) => {
    const label = stem(c.label.toLowerCase());
    return words(text).some((w) => stem(w) === label);
  });

  // Group names ("work", "health") steer ranking via a boost instead of acting as keywords.
  const consumed = new Set(time.consumed);
  const groupStems = new Set(groups.map((g) => stem(g.label.toLowerCase())));
  const queryTerms = words(text)
    .filter((w) => !STOPWORDS.has(w) && !consumed.has(w) && !/^\d+$/.test(w))
    .map(stem)
    .filter((t) => !groupStems.has(t));

  return { terms: [...new Set(queryTerms)], people, places, groups, range: time.range, month: time.month, intent };
}

// ── Ranking ──────────────────────────────────────────────────────────────────

const K1 = 1.2;
const B = 0.75;

type ExpandedTerm = ReadonlyArray<readonly [term: string, factor: number]>;

/** Exact stem match, or prefix matches ("typo" → "typography") at reduced weight. */
function expandTerms(queryTerms: string[], index: RecallIndex): ExpandedTerm[] {
  return queryTerms.map((term) =>
    index.df.has(term)
      ? [[term, 1] as const]
      : term.length >= 4
        ? index.vocabulary.filter((v) => v.startsWith(term)).slice(0, 6).map((v) => [v, 0.6] as const)
        : [],
  );
}

function bm25(doc: IndexedMemory, expanded: ExpandedTerm[], index: RecallIndex): number {
  const N = index.docs.length;
  let score = 0;
  let matched = 0;
  for (const candidates of expanded) {
    let termScore = 0;
    for (const [t, factor] of candidates) {
      let tf = 0;
      for (const field of Object.keys(FIELD_WEIGHTS) as Field[]) tf += (doc.fields[field].get(t) ?? 0) * FIELD_WEIGHTS[field];
      if (tf === 0) continue;
      const df = index.df.get(t) ?? 0;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      const norm = tf * (K1 + 1) / (tf + K1 * (1 - B + B * (doc.length / index.avgLength)));
      termScore += idf * norm * factor;
    }
    if (termScore > 0) matched++;
    score += termScore;
  }
  // Favour memories that match more of the question's words.
  return expanded.length > 1 ? score * (matched / expanded.length) ** 1.5 : score;
}

function passesFilters(doc: IndexedMemory, q: Query): boolean {
  const m = doc.memory;
  if (q.range && (m.date < q.range.from || m.date > q.range.to)) return false;
  if (q.month !== null && Number(m.date.slice(5, 7)) - 1 !== q.month) return false;
  for (const person of q.people) {
    if (!(m.people ?? []).includes(person) && !wordRegex(person).test(doc.haystack)) return false;
  }
  for (const place of q.places) {
    if (m.location !== place && !wordRegex(place.replace(/^the\s+/i, "")).test(doc.haystack)) return false;
  }
  return true;
}

interface Scored {
  doc: IndexedMemory;
  score: number;
}

function rank(index: RecallIndex, q: Query): Scored[] {
  const groupIds = new Set(q.groups.map((g) => g.id));
  const keywordMode = q.terms.length > 0;
  // Without other keywords, a group name is a filter ("my health memories");
  // alongside keywords it's a boost ("what have I learned about typography").
  const groupIsFilter = groupIds.size > 0 && !keywordMode;
  const hasFilters = q.people.length > 0 || q.places.length > 0 || q.range !== null || q.month !== null || groupIsFilter;

  const expanded = expandTerms(q.terms, index);
  const scored: Scored[] = [];
  for (const doc of index.docs) {
    if (!passesFilters(doc, q)) continue;
    if (groupIsFilter && !groupIds.has(doc.memory.category)) continue;

    let score = 0;
    if (keywordMode) {
      score = bm25(doc, expanded, index);
      if (score <= 0) continue;
      if (groupIds.has(doc.memory.category)) score += 1.5;
    } else if (!hasFilters && q.intent !== "important") {
      continue;
    }

    // Small nudge so defining memories win ties.
    score += doc.memory.importance * 0.08;
    scored.push({ doc, score });
  }

  scored.sort((a, b) => b.score - a.score);

  // "Most important…" means significant or defining memories, when there are any.
  if (q.intent === "important") {
    const major = scored.filter((s) => s.doc.memory.importance >= 4);
    if (major.length > 0) return major;
  }

  // Drop the long tail of weak keyword matches.
  if (keywordMode && scored.length > 0) {
    const cutoff = scored[0].score * 0.3;
    return scored.filter((s) => s.score >= cutoff);
  }
  return scored;
}

// ── Summary writing ──────────────────────────────────────────────────────────

const HIGHLIGHTS_PER_ANSWER = 3;

function bestSentence(content: string, queryTerms: string[]): string {
  const sentences = content.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (sentences.length === 0) return "";
  const wanted = new Set(queryTerms);
  let best = sentences[0];
  let bestScore = 0;
  for (const s of sentences) {
    const score = terms(s).filter((t) => wanted.has(t)).length;
    if (score > bestScore) {
      best = s;
      bestScore = score;
    }
  }
  best = best.charAt(0).toUpperCase() + best.slice(1);
  return best.length > 190 ? `${best.slice(0, 187).replace(/\s+\S*$/, "")}…` : best;
}

function toHighlight(m: Memory, queryTerms: string[]): RecallHighlight {
  return { id: m.id, date: m.date, title: m.title, snippet: bestSentence(m.content, queryTerms), category: m.category };
}

function listPhrase(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

function topCounts(values: string[], limit: number): Array<[string, number]> {
  const counts = countTerms(values);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function describeSubject(q: Query, raw: string): string {
  const parts: string[] = [];
  const topic = words(raw).filter((w) => !STOPWORDS.has(w) && q.terms.includes(stem(w)));
  if (topic.length) parts.push(`about **${topic.join(" ")}**`);
  if (q.people.length) parts.push(`involving **${listPhrase(q.people)}**`);
  if (q.places.length) parts.push(`in **${listPhrase(q.places)}**`);
  if (q.groups.length) parts.push(`in your **${listPhrase(q.groups.map((g) => g.label))}** group${q.groups.length > 1 ? "s" : ""}`);
  if (q.range) parts.push(q.range.label.startsWith("the ") ? `from ${q.range.label}` : `from **${q.range.label}**`);
  if (q.month !== null) parts.push(`from **${MONTHS[q.month][0].toUpperCase()}${MONTHS[q.month].slice(1)}**`);
  return parts.length ? ` ${parts.join(" ")}` : "";
}

function buildSuggestions(memories: Memory[], q: Query, categoryLabel: (id: string) => string): string[] {
  const suggestions: string[] = [];
  const person = topCounts(memories.flatMap((m) => m.people ?? []), 3).find(([p]) => !q.people.includes(p));
  if (person) suggestions.push(`When did I last see ${person[0]}?`);

  const year = topCounts(memories.map((m) => m.date.slice(0, 4)), 1)[0];
  if (year && !q.range) suggestions.push(`What happened in ${year[0]}?`);

  const tag = topCounts(memories.flatMap((m) => m.tags), 6).find(([t]) => !q.terms.includes(stem(t)));
  if (tag) suggestions.push(`Tell me about ${tag[0].replace(/-/g, " ")}`);

  const group = topCounts(memories.map((m) => m.category), 1)[0];
  if (group && q.intent !== "important") suggestions.push(`Most important ${categoryLabel(group[0]).toLowerCase()} memories`);

  return suggestions.slice(0, 3);
}

function writeAnswer(raw: string, q: Query, hits: Memory[], library: MemoryLibrary, today: Date): RecallAnswer {
  const categoryLabel = (id: string) => library.categories.find((c) => c.id === id)?.label ?? "Ungrouped";
  const subject = describeSubject(q, raw);
  const understood = [
    ...q.people,
    ...q.places,
    ...q.groups.map((g) => g.label),
    ...(q.range ? [q.range.label] : []),
    ...(q.month !== null ? [MONTHS[q.month]] : []),
  ];

  if (hits.length === 0) {
    return {
      paragraphs: [
        `I couldn't find any memories${subject}.`,
        "Try different words, a person's name, a place, or a time like “2024” or “last month”.",
      ],
      highlights: [],
      rankedIds: [],
      shown: 0,
      understood,
      suggestions: buildSuggestions(library.memories, q, categoryLabel),
    };
  }

  // Order depends on what was asked.
  let ordered = hits;
  if (q.intent === "latest") ordered = [...hits].sort((a, b) => b.date.localeCompare(a.date));
  else if (q.intent === "earliest") ordered = [...hits].sort((a, b) => a.date.localeCompare(b.date));
  else if (q.intent === "important") ordered = [...hits].sort((a, b) => b.importance - a.importance || b.date.localeCompare(a.date));

  const paragraphs: string[] = [];
  const n = hits.length;
  const byDate = [...hits].sort((a, b) => a.date.localeCompare(b.date));
  const first = byDate[0];
  const last = byDate.at(-1)!;

  // Lead sentence answers the question directly.
  if (q.intent === "latest") {
    const top = ordered[0];
    paragraphs.push(
      `The most recent was **${formatDate(top.date)}** (${timeAgo(top.date, today)}): **${top.title}**.` +
        (n > 1 ? ` That's one of ${plural(n, "memory", "memories")}${subject}.` : ""),
    );
  } else if (q.intent === "earliest") {
    const top = ordered[0];
    paragraphs.push(
      `The earliest was **${formatDate(top.date)}**: **${top.title}**.` +
        (n > 1 ? ` Since then there have been ${plural(n - 1, "more memory", "more memories")}${subject}.` : ""),
    );
  } else if (q.intent === "count") {
    const years = Math.max(1, (Date.parse(last.date) - Date.parse(first.date)) / (365 * 86_400_000));
    const rate = n / years;
    paragraphs.push(
      `I found **${plural(n, "memory", "memories")}**${subject}` +
        (n > 2 && years >= 1 ? `, roughly ${rate >= 1.5 ? `${Math.round(rate)} a year` : "one a year or so"}.` : "."),
    );
  } else if (q.intent === "important") {
    paragraphs.push(`You have **${plural(n, "significant or defining memory", "significant or defining memories")}**${subject}. Here are the biggest.`);
  } else {
    paragraphs.push(`I found **${plural(n, "memory", "memories")}**${subject}.`);
  }

  // Context: span, groups, people, places, themes.
  const context: string[] = [];
  if (n > 1 && first.date.slice(0, 7) !== last.date.slice(0, 7) && q.intent !== "earliest") {
    context.push(`They run from ${formatMonthYear(first.date)} to ${formatMonthYear(last.date)}.`);
  }
  const groups = topCounts(hits.map((m) => m.category), 3);
  if (n > 2 && groups.length > 0 && q.groups.length === 0) {
    const [topGroup, topCount] = groups[0];
    if (topCount === n) context.push(`All of them are in ${categoryLabel(topGroup)}.`);
    else if (topCount / n >= 0.5) context.push(`Most are in ${categoryLabel(topGroup)}, with some in ${listPhrase(groups.slice(1).map(([g]) => categoryLabel(g)))}.`);
    else context.push(`They're spread across ${listPhrase(groups.map(([g]) => categoryLabel(g)))}.`);
  }
  const people = topCounts(hits.flatMap((m) => m.people ?? []).filter((p) => !q.people.includes(p)), 3);
  if (people.length > 0 && n > 1) context.push(`${listPhrase(people.map(([p]) => p))} ${people.length === 1 ? "comes" : "come"} up most.`);
  const places = topCounts(hits.flatMap((m) => (m.location && !q.places.includes(m.location) ? [m.location] : [])), 2);
  if (places.length > 0 && n > 2) context.push(`Places that feature: ${listPhrase(places.map(([p]) => p))}.`);
  // Themes are tags, minus ones that just restate a person or place already mentioned.
  const slug = (s: string) => s.toLowerCase().replace(/^the\s+/, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const named = new Set(
    [...hits.flatMap((m) => [...(m.people ?? []), m.location ?? ""]), ...q.people, ...q.places].filter(Boolean).map(slug),
  );
  const themes = topCounts(hits.flatMap((m) => m.tags), 10)
    .filter(([t, c]) => c > 1 && !q.terms.includes(stem(t)) && !named.has(t))
    .slice(0, 3);
  if (themes.length > 0) context.push(`Recurring themes: ${themes.map(([t]) => `#${t}`).join(", ")}.`);
  if (context.length) paragraphs.push(context.join(" "));

  const highlights = ordered.slice(0, HIGHLIGHTS_PER_ANSWER).map((m) => toHighlight(m, q.terms));

  return {
    paragraphs,
    highlights,
    rankedIds: ordered.map((m) => m.id),
    shown: highlights.length,
    understood,
    suggestions: buildSuggestions(hits, q, categoryLabel),
  };
}

/** Example questions tailored to the user's own library, for the empty chat screen. */
export function starterQuestions(library: MemoryLibrary): string[] {
  const label = (id: string) => library.categories.find((c) => c.id === id)?.label ?? "Ungrouped";
  const none: Query = { terms: [], people: [], places: [], groups: [], range: null, month: null, intent: "general" };
  return [...buildSuggestions(library.memories, none, label), "What happened last month?", "What are my most important memories?"];
}

// ── Entry point ──────────────────────────────────────────────────────────────

const GREETING = /^(hi|hello|hey|hiya|yo|good (morning|afternoon|evening))[\s!.]*$/;
const HELP = /^(help|\?|what can you do\??|how does this work\??)$/;
const MORE = /^(more|show more|tell me more|go on|continue|anything else\??|what else\??)[\s!.?]*$/;

/**
 * Answer a question from the user's memories.
 * `today` is passed in (rather than read here) so callers control the clock.
 */
export function recall(question: string, library: MemoryLibrary, today: Date, previous?: RecallAnswer): RecallAnswer {
  const raw = question.trim();
  const lower = raw.toLowerCase();
  const index = buildIndex(library.memories);
  const categoryLabel = (id: string) => library.categories.find((c) => c.id === id)?.label ?? "Ungrouped";
  const emptyQuery: Query = { terms: [], people: [], places: [], groups: [], range: null, month: null, intent: "general" };

  if (GREETING.test(lower) || HELP.test(lower)) {
    return {
      paragraphs: [
        `${GREETING.test(lower) ? "Hi! " : ""}I search your **${library.memories.length} memories** and summarise what I find. Everything happens on this device.`,
        "Ask about a person (“When did I last see Elena?”), a place, a topic (“What have I learned about typography?”), a time (“What happened last month?”) or a mix of these.",
      ],
      highlights: [],
      rankedIds: [],
      shown: 0,
      understood: [],
      suggestions: buildSuggestions(library.memories, emptyQuery, categoryLabel),
    };
  }

  if (MORE.test(lower) && previous && previous.rankedIds.length > 0) {
    const byId = new Map(library.memories.map((m) => [m.id, m]));
    const next = previous.rankedIds
      .slice(previous.shown, previous.shown + HIGHLIGHTS_PER_ANSWER)
      .map((id) => byId.get(id))
      .filter((m): m is Memory => !!m);
    if (next.length === 0) {
      return { ...previous, paragraphs: ["That's everything I found for that question."], highlights: [], suggestions: previous.suggestions };
    }
    const remaining = previous.rankedIds.length - previous.shown - next.length;
    return {
      ...previous,
      paragraphs: [`Here are ${next.length} more.${remaining > 0 ? ` (${remaining} still to go.)` : " That's all of them."}`],
      highlights: next.map((m) => toHighlight(m, [])),
      shown: previous.shown + next.length,
    };
  }

  const q = parseQuery(raw, index, library.categories, today);
  const nothingToGoOn =
    q.terms.length === 0 && q.people.length === 0 && q.places.length === 0 && q.groups.length === 0 && !q.range && q.month === null;

  if (nothingToGoOn && q.intent !== "important") {
    return {
      paragraphs: ["I'm not sure what to look for there. Try naming a person, place, topic or time."],
      highlights: [],
      rankedIds: [],
      shown: 0,
      understood: [],
      suggestions: buildSuggestions(library.memories, q, categoryLabel),
    };
  }

  const hits = rank(index, q).map((s) => s.doc.memory);
  return writeAnswer(raw, q, hits, library, today);
}
