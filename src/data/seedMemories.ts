import type { Memory } from "@/lib/types";

/**
 * Hand-written anchor memories. These form a coherent narrative and are the
 * highest-importance nodes in the graph. Generated memories fill in around them.
 */
export const SEED_MEMORIES: Memory[] = [
  // ── Work ────────────────────────────────────────────────────────────────
  {
    id: "m-001",
    title: "Accepted the Lead Designer role at Northlight",
    content:
      "Signed the offer this morning. Nervous about leading a team of six for the first time, but the conversation with James convinced me they genuinely want design to shape the product, not decorate it. Start date is 3 March.",
    category: "work",
    tags: ["career", "northlight", "leadership", "milestone"],
    date: "2024-02-12",
    importance: 5,
    source: "journal",
    people: ["James"],
    location: "Manchester",
  },
  {
    id: "m-002",
    title: "First 1:1 with James — expectations",
    content:
      "James wants three things in the first 90 days: a clear design system, faster handoff with engineering, and one shipped feature that users actually notice. He said 'opinionated but kind' is the culture he wants.",
    category: "work",
    tags: ["northlight", "leadership", "design-system", "1:1"],
    date: "2024-03-05",
    importance: 4,
    source: "note",
    people: ["James"],
  },
  {
    id: "m-003",
    title: "Design system v1 shipped",
    content:
      "Forty-two components, tokens synced to code, and engineering adoption at roughly 80% after two weeks. Priya's token pipeline made this possible. Next: documentation that people will actually read.",
    category: "work",
    tags: ["design-system", "northlight", "milestone", "shipping"],
    date: "2024-06-21",
    importance: 5,
    source: "note",
    people: ["Priya"],
  },
  {
    id: "m-004",
    title: "Hard conversation about missed deadline",
    content:
      "Had to tell the team we would miss the onboarding launch. Owned it instead of deflecting. Surprisingly, trust went up. Lesson: say the bad news early and plainly.",
    category: "work",
    tags: ["leadership", "northlight", "lessons"],
    date: "2024-09-10",
    importance: 4,
    source: "journal",
    people: ["James", "Priya"],
  },
  {
    id: "m-005",
    title: "Spoke at Design Systems London",
    content:
      "Twenty-minute talk on 'Tokens as a shared language'. Shaky first two minutes, then found the rhythm. Three people asked for the slides and one asked about hiring.",
    category: "work",
    tags: ["public-speaking", "design-system", "conference", "milestone"],
    date: "2025-04-17",
    importance: 5,
    source: "journal",
    location: "London",
  },
  {
    id: "m-006",
    title: "Promoted to Head of Design",
    content:
      "James announced it at the all-hands. Felt more emotional than expected. Called Mum on the walk home. Now responsible for research too, which means hiring at least two people this year.",
    category: "work",
    tags: ["career", "northlight", "milestone", "leadership"],
    date: "2026-01-22",
    importance: 5,
    source: "journal",
    people: ["James", "Mum"],
  },

  // ── People ──────────────────────────────────────────────────────────────
  {
    id: "m-010",
    title: "Met Sarah at Elena's birthday",
    content:
      "Ended up talking with Sarah in the kitchen for two hours about architecture, bad sci-fi and why everyone pretends to like natural wine. Swapped numbers on the way out.",
    category: "people",
    tags: ["sarah", "relationship", "elena", "milestone"],
    date: "2022-05-14",
    importance: 5,
    source: "journal",
    people: ["Sarah", "Elena"],
    location: "Manchester",
  },
  {
    id: "m-011",
    title: "Moved in with Sarah",
    content:
      "Two-bed flat in Ancoats. Rented a van, Tom helped carry the sofa up four flights. First dinner was takeaway on the floor surrounded by boxes. Perfect.",
    category: "people",
    tags: ["sarah", "home", "milestone", "relationship"],
    date: "2023-08-26",
    importance: 5,
    source: "photo",
    people: ["Sarah", "Tom"],
    location: "Ancoats, Manchester",
  },
  {
    id: "m-012",
    title: "Grandma Rose's 90th",
    content:
      "Whole family in one room for the first time in years. Grandma told the story about meeting Grandad at the dance hall in 1954 — I recorded it this time so it isn't lost.",
    category: "people",
    tags: ["family", "grandma-rose", "celebration", "stories"],
    date: "2023-11-04",
    importance: 5,
    source: "voice",
    people: ["Grandma Rose", "Mum", "Dad", "Tom"],
    location: "Harrogate",
  },
  {
    id: "m-013",
    title: "Leo was born",
    content:
      "Tom texted a photo at 4:12am. 3.4kg, full head of dark hair. I'm an uncle. Drove over to the hospital after work and held him for the first time.",
    category: "people",
    tags: ["family", "leo", "tom", "milestone"],
    date: "2024-07-19",
    importance: 5,
    source: "photo",
    people: ["Tom", "Leo"],
    location: "Leeds",
  },
  {
    id: "m-014",
    title: "Long talk with Dad about retirement",
    content:
      "Dad admitted he's scared of having no structure. We talked about him volunteering at the canal trust. He seemed lighter by the end. I should call him more.",
    category: "people",
    tags: ["family", "dad", "conversations"],
    date: "2025-02-09",
    importance: 4,
    source: "journal",
    people: ["Dad"],
  },
  {
    id: "m-015",
    title: "Engaged to Sarah",
    content:
      "Asked at the top of Mam Tor at sunrise. She said yes before I'd finished the sentence. Wind was ridiculous, ring nearly went over the edge.",
    category: "people",
    tags: ["sarah", "relationship", "milestone", "peak-district"],
    date: "2025-09-13",
    importance: 5,
    source: "journal",
    people: ["Sarah"],
    location: "Mam Tor, Peak District",
  },

  // ── Learning ───────────────────────────────────────────────────────────
  {
    id: "m-020",
    title: "Finished 'Thinking in Systems'",
    content:
      "Donella Meadows' idea of leverage points reframed how I think about the design system — the most powerful lever is the goal of the system, not the parameters.",
    category: "learning",
    tags: ["books", "systems-thinking", "design-system"],
    date: "2024-04-02",
    importance: 4,
    source: "note",
  },
  {
    id: "m-021",
    title: "Started learning Japanese",
    content:
      "Committed to 20 minutes a day before the Japan trip. Hiragana is fine; katakana keeps tripping me up. Using spaced repetition cards.",
    category: "learning",
    tags: ["japanese", "languages", "habits", "japan"],
    date: "2024-10-01",
    importance: 3,
    source: "note",
  },
  {
    id: "m-022",
    title: "Course: Intro to machine learning",
    content:
      "Finished the eight-week course. The intuition for embeddings — meaning as position in space — clicked during week five. Directly sparked the idea for Cortex.",
    category: "learning",
    tags: ["machine-learning", "embeddings", "courses", "cortex"],
    date: "2025-06-30",
    importance: 5,
    source: "note",
  },
  {
    id: "m-023",
    title: "Read 'The Extended Mind'",
    content:
      "Annie Murphy Paul argues we think with our bodies, spaces and relationships, not just our brains. Strong argument for building external memory tools.",
    category: "learning",
    tags: ["books", "cognition", "memory", "cortex"],
    date: "2025-08-11",
    importance: 4,
    source: "note",
  },

  // ── Ideas ──────────────────────────────────────────────────────────────
  {
    id: "m-030",
    title: "Idea: a personal memory graph",
    content:
      "What if every note, photo and conversation became a node, and the connections were discovered rather than filed? A second brain that you navigate spatially, not through folders.",
    category: "ideas",
    tags: ["cortex", "memory", "graphs", "product-ideas"],
    date: "2025-07-03",
    importance: 5,
    source: "voice",
  },
  {
    id: "m-031",
    title: "Idea: memories should fade, not delete",
    content:
      "Human memory decays gracefully. Cortex could lower the visual weight of unvisited memories over time rather than archiving them — resurfacing when something related happens.",
    category: "ideas",
    tags: ["cortex", "memory", "product-ideas", "design"],
    date: "2025-08-19",
    importance: 4,
    source: "note",
  },
  {
    id: "m-032",
    title: "Idea: local-first by default",
    content:
      "Personal memories are the most private data there is. Everything should live on-device first; sync is an optional extra, never a requirement.",
    category: "ideas",
    tags: ["cortex", "privacy", "local-first", "product-ideas"],
    date: "2025-09-02",
    importance: 4,
    source: "note",
  },

  // ── Health ─────────────────────────────────────────────────────────────
  {
    id: "m-040",
    title: "Ran my first half marathon",
    content:
      "Manchester Half, 1:54:31. Marcus paced me for the first ten miles then let me go. Legs gone at mile 12 but the crowd on Chester Road carried me home.",
    category: "health",
    tags: ["running", "marcus", "milestone", "race"],
    date: "2023-10-15",
    importance: 5,
    source: "photo",
    people: ["Marcus"],
    location: "Manchester",
  },
  {
    id: "m-041",
    title: "Burnout warning signs",
    content:
      "Third week sleeping under six hours. Snapping at Sarah over nothing. Booked a GP appointment and blocked Friday afternoons for no meetings. Need to take this seriously.",
    category: "health",
    tags: ["burnout", "sleep", "mental-health", "lessons"],
    date: "2024-11-18",
    importance: 4,
    source: "journal",
    people: ["Sarah"],
  },
  {
    id: "m-042",
    title: "100 days of morning walks",
    content:
      "Hit 100 consecutive days of a 30-minute walk before screens. Sleep score up, mood noticeably steadier. Keeping it.",
    category: "health",
    tags: ["habits", "walking", "sleep", "milestone"],
    date: "2025-03-01",
    importance: 3,
    source: "note",
  },

  // ── Travel ─────────────────────────────────────────────────────────────
  {
    id: "m-050",
    title: "Two weeks in Japan",
    content:
      "Tokyo, Kanazawa, Kyoto, Naoshima. The quiet of Naoshima's art museums at opening time will stay with me. Managed to order dinner entirely in Japanese once.",
    category: "travel",
    tags: ["japan", "japanese", "art", "trip"],
    date: "2025-04-28",
    importance: 5,
    source: "photo",
    people: ["Sarah"],
    location: "Japan",
  },
  {
    id: "m-051",
    title: "Chichu Art Museum, Naoshima",
    content:
      "Monet's water lilies lit only by daylight. No phones allowed — which is probably why I remember it so clearly. Architecture by Tadao Ando that disappears into the hill.",
    category: "travel",
    tags: ["japan", "art", "architecture", "naoshima"],
    date: "2025-05-06",
    importance: 4,
    source: "journal",
    people: ["Sarah"],
    location: "Naoshima, Japan",
  },
  {
    id: "m-052",
    title: "Lisbon weekend with Elena",
    content:
      "Elena's divorce had just gone through so we went for a reset weekend. Pastéis de nata, the 28 tram, and a very long honest talk at the Miradouro da Senhora do Monte.",
    category: "travel",
    tags: ["lisbon", "elena", "friendship", "trip"],
    date: "2023-04-22",
    importance: 4,
    source: "photo",
    people: ["Elena"],
    location: "Lisbon, Portugal",
  },
  {
    id: "m-053",
    title: "Skye in the rain",
    content:
      "Four days of horizontal rain and it was still one of the best trips. The Quiraing finally cleared for twenty minutes on the last morning.",
    category: "travel",
    tags: ["scotland", "hiking", "trip"],
    date: "2022-09-03",
    importance: 3,
    source: "photo",
    people: ["Sarah"],
    location: "Isle of Skye",
  },

  // ── Projects ───────────────────────────────────────────────────────────
  {
    id: "m-060",
    title: "Started building Project Cortex",
    content:
      "First commit. Next.js, React Flow for the graph, SQLite for local storage later. Goal for the first week: a brain view that feels alive.",
    category: "projects",
    tags: ["cortex", "coding", "side-project", "milestone"],
    date: "2026-12-05",
    importance: 5,
    source: "note",
  },
  {
    id: "m-061",
    title: "Restored Grandad's bike",
    content:
      "1968 Raleigh, stripped back and rebuilt over three months of Sundays. Grandma Rose cried when I rode it up her drive.",
    category: "projects",
    tags: ["grandma-rose", "restoration", "family", "making"],
    date: "2024-05-12",
    importance: 4,
    source: "photo",
    people: ["Grandma Rose"],
    location: "Harrogate",
  },
  {
    id: "m-062",
    title: "Built the allotment raised beds",
    content:
      "Six raised beds from reclaimed scaffold boards. Dad supervised (critically). First crop of garlic went in the same afternoon.",
    category: "projects",
    tags: ["allotment", "dad", "making", "gardening"],
    date: "2025-03-29",
    importance: 3,
    source: "photo",
    people: ["Dad"],
  },

  // ── Reflections ────────────────────────────────────────────────────────
  {
    id: "m-070",
    title: "What I want my thirties to be about",
    content:
      "Depth over breadth. Fewer, closer friendships. Making things with my hands. Being the kind of manager I needed when I was starting out.",
    category: "reflections",
    tags: ["values", "life-goals", "leadership"],
    date: "2023-01-01",
    importance: 5,
    source: "journal",
  },
  {
    id: "m-071",
    title: "On remembering",
    content:
      "Listening back to Grandma's recording, I realised how much I've already forgotten about my own life. Most of my memories exist only because someone took a photo.",
    category: "reflections",
    tags: ["memory", "grandma-rose", "cortex", "family"],
    date: "2025-07-01",
    importance: 5,
    source: "journal",
    people: ["Grandma Rose"],
  },
  {
    id: "m-072",
    title: "Year in review — 2025",
    content:
      "Engaged, Japan, the talk in London, the ML course, Cortex started taking shape. Also: learned that rest isn't a reward, it's a requirement.",
    category: "reflections",
    tags: ["year-review", "values", "lessons"],
    date: "2025-12-31",
    importance: 5,
    source: "journal",
    people: ["Sarah"],
  },
];

/** Explicit, hand-authored links between anchor memories. */
export const SEED_LINKS: Array<[string, string, number]> = [
  ["m-001", "m-002", 0.9],
  ["m-002", "m-003", 0.8],
  ["m-003", "m-005", 0.8],
  ["m-004", "m-041", 0.6],
  ["m-001", "m-006", 0.9],
  ["m-006", "m-014", 0.3],
  ["m-010", "m-011", 0.95],
  ["m-011", "m-015", 0.9],
  ["m-010", "m-052", 0.5],
  ["m-012", "m-061", 0.8],
  ["m-012", "m-071", 0.9],
  ["m-013", "m-011", 0.3],
  ["m-014", "m-062", 0.7],
  ["m-020", "m-003", 0.6],
  ["m-021", "m-050", 0.85],
  ["m-022", "m-030", 0.95],
  ["m-023", "m-030", 0.8],
  ["m-030", "m-031", 0.8],
  ["m-030", "m-032", 0.8],
  ["m-030", "m-060", 0.95],
  ["m-071", "m-030", 0.85],
  ["m-040", "m-042", 0.5],
  ["m-041", "m-042", 0.7],
  ["m-050", "m-051", 0.95],
  ["m-050", "m-015", 0.4],
  ["m-053", "m-010", 0.4],
  ["m-070", "m-072", 0.8],
  ["m-070", "m-001", 0.5],
  ["m-072", "m-015", 0.7],
  ["m-072", "m-005", 0.6],
  ["m-072", "m-022", 0.6],
];
