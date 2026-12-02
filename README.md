# AlgoLens

**Put any algorithm under the lens.** Step forwards and backwards through 17 classic algorithms, with the
pseudocode, the data structures and a plain-language caption in sync at every step.

![AlgoLens home](docs/screenshots/home.png)
![Merge sort: the final merge, with the buffer row and settled values coloured by value](docs/screenshots/merge-sort.png)
![Dijkstra on the sample network with the shortest path to I](docs/screenshots/dijkstra.png)
![A* on a generated maze](docs/screenshots/a-star.png)

## Features

| Family | Algorithms |
|---|---|
| Sorting | Bubble · Selection · Insertion · Merge · Quick (Lomuto) · Heap · Counting (stable) |
| Searching | Linear · Binary · Jump |
| Graphs | Breadth-first search · Depth-first search (CLRS timestamps) · Dijkstra (binary heap) |
| Pathfinding | Grid BFS · A* (Manhattan heuristic) |
| Error detection | Internet checksum (RFC 1071) · CRC (mod-2 division) |

- Play, pause, step ±1 or ±10, jump to start/end, scrub a colour-coded run timeline, change speed (0.25×–8×).
- Pseudocode with the current line highlighted, live variables, queue / call stack / priority queue / distance tables.
- Edit every input: custom arrays and presets, a graph editor (nodes, edges, weights, origin, target), a maze editor
  with generator, checksum words and CRC bits with one-click error injection.
- Light and dark themes, keyboard shortcuts, quick open (⌘K / Ctrl+K), works on phones.
- Every algorithm is unit-tested against reference implementations and official check values.

## Tech stack
React 18 · TypeScript 5 · Vite 5 · plain CSS (design tokens) · Vitest. No backend.

## Quick start
```bash
# 1. Node.js 18+ is required (20 LTS or 22 LTS recommended)
cd algolens
npm install
npm run dev          # open the printed URL, usually http://localhost:5173
```

## Environment variables
| Name | Required | Purpose |
|---|---|---|
| — | — | AlgoLens needs no environment variables. |

## Folder overview
| Path | What lives there |
|---|---|
| `src/algorithms/` | Pure trace generators + their tests, one folder per family |
| `src/visualizers/` | One React visualizer per family, plus the shared `Workbench` |
| `src/components/` | Layout, player, inspector and UI primitives |
| `src/core/` | Types, algorithm registry, seeded random, storage, hooks |
| `src/pages/` | Home (hero lens, catalog glyphs) and the algorithm page |
| `src/styles/` | Design tokens and per-area CSS |
| `scripts/` | Optional end-to-end smoke test |
| `docs/screenshots/` | README images |
| `*.md` (root) | Product, design and engineering documents (see AGENTS.md for priority) |

## Scripts
| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server with hot reload |
| `npm run build` | Type-check and build static files into `dist/` |
| `npm run build:single` | Build one self-contained `dist-single/index.html` (works offline, from `file://`) |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run typecheck` | Run the TypeScript compiler without emitting (the project's lint step; no ESLint config ships) |
| `node scripts/smoke.mjs <url>` | Optional Playwright smoke test of all 17 algorithms (setup in TESTING.md §5) |

## Contributing
1. Read `AGENTS.md` and the source-of-truth documents it lists.
2. Add an algorithm with a generator in `src/algorithms/<family>/`, an entry in `src/core/registry.ts`, and a test.
3. Run `npm run typecheck && npm test` before opening a pull request.

## License
MIT — see `LICENSE`.
