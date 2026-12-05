# Project Cortex

A local-first personal AI memory system. Store, organise, connect and retrieve memories, experiences, information and ideas.

> **Status:** frontend prototype. The **Brain** view is fully interactive with sample data.
> Memories, Chat and Insights are placeholders. No AI, no database and no network calls yet.

## Getting started

Requires Node.js 20.9 or newer.

```bash
npm install        # install dependencies (first time only)
npm run dev        # start the dev server → http://localhost:3000
```

Other scripts:

```bash
npm run build      # production build
npm start          # serve the production build
npm run typecheck  # TypeScript check without building
```

## Using the Brain

| Action | How |
| --- | --- |
| Pan | Drag the background (or two-finger drag on a trackpad) |
| Zoom | Scroll / pinch, or the + / − buttons |
| Fit everything | The ⤢ button |
| Inspect a memory | Click a node. Its connections light up and a detail panel opens |
| Jump to a related memory | Click it in the panel's *Connected memories* list |
| Search | Type in the search box (`/` or `Ctrl+K` to focus, ↑↓ + Enter to jump) |
| Search by tag or person | Click a tag or person chip in the detail panel |
| Filter by group | Click groups to toggle; **Alt/Shift+click** to show only one |
| Add a memory | The **+** button beside search |
| Edit / delete a memory | Pencil / bin icons in the detail panel header |
| Add, edit or delete groups | The ⚙ icon on the group card (the *Groups* chip on mobile) |
| Start over | *Reset sample data* in the groups dialog |
| Deselect | `Esc` or click empty space |
| Deep link | `/brain?memory=m-001` |

Labels appear progressively as you zoom in, and nodes can be dragged.

## Project structure

```
src/
├─ app/                      Next.js App Router
│  ├─ layout.tsx             Root layout + app shell
│  ├─ globals.css            Tailwind v4 theme tokens, React Flow theme, node styles
│  ├─ brain/                 Brain page (interactive graph)
│  ├─ memories/ chat/ insights/   Placeholder sections
│  └─ page.tsx               Redirects / → /brain
├─ components/
│  ├─ layout/                AppShell, Sidebar (desktop rail / mobile tab bar), Logo, nav config
│  ├─ brain/                 BrainView (state + orchestration), BrainCanvas (React Flow),
│  │                         MemoryNode, NodeDetailPanel, SearchBar, CategoryFilter,
│  │                         ZoomControls, BrainHighlightContext
│  ├─ editor/                Modal primitives, MemoryEditor, GroupManager
│  └─ ui/                    Shared presentational components
├─ lib/                      Framework-agnostic logic
│  ├─ types.ts               Domain model (Memory, Connection, Category, MemoryLibrary)
│  ├─ store.ts               Local-first memory store (localStorage) + edit actions
│  ├─ categories.ts          Default groups and colour palette
│  ├─ connections.ts         Heuristic relatedness → connections
│  ├─ layout.ts              Deterministic clustered graph layout
│  ├─ flow.ts                Domain graph → React Flow nodes/edges
│  ├─ search.ts              Ranked search
│  └─ random.ts, format.ts   Utilities
└─ data/                     Sample data (hand-written anchors + seeded generator)
   └─ index.ts               getSampleLibrary(): seeds the store on first run
```

### Design notes

- **One data seam.** UI code reads the library through `useLibrary()` and changes it only via
  `memoryActions` in `lib/store.ts`. It's stored in `localStorage` (`cortex.library.v1`) and seeded from
  the sample data on first run. Adding SQLite means swapping the store's load/save, with no component changes.
- **Edits don't reshuffle the map.** Existing nodes keep their position; new memories appear beside their
  most strongly connected neighbour.
- **Deterministic.** Sample data and layout use a seeded PRNG, so a fresh library looks identical on every load.
- **Highlighting via context.** Selection, search matches and filters are resolved per node by
  `resolveNodeState()`, so node data never has to be rewritten when focus changes.
- **Connections are heuristic for now** (shared tags, people, time and category). They are designed to be
  replaced by embedding similarity once the AI layer exists.
