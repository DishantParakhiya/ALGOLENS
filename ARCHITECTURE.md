# AlgoLens — Architecture

> Step 3. Simple, popular tools; no backend because nothing needs a server.

## 1. Stack

| Layer | Choice | Why |
|---|---|---|
| Language | **TypeScript 5** | Frame and trace types catch algorithm/visual mismatches at compile time. |
| UI | **React 18** | Familiar component model; each visualizer is a component over pure data. |
| Build / dev server | **Vite 5** | Instant dev server, tiny config, static output. |
| Single-file build | **vite-plugin-singlefile** | Produces one self-contained `index.html` for offline use and easy sharing. |
| Styling | **Plain CSS with custom properties** | Tokens from DESIGN.md map 1:1 to CSS variables; no runtime cost, no class soup. |
| Tests | **Vitest** | Same config as Vite, fast, Jest-compatible API. |
| Backend | **None** | Every algorithm runs in the browser. |
| Database | **None** (browser `localStorage` for two preferences) | See DATABASE.md. |
| Hosting | **Any static host** (Netlify, Vercel, GitHub Pages) or open `dist/index.html` directly | Output is static files. |

No routing, state-management, animation or UI-kit libraries: a 30-line hash router and React state cover everything.

## 2. Folder tree

```
algolens/
├── *.md                      # the 15 workflow documents
├── index.html                # Vite entry (fonts, theme bootstrap)
├── package.json
├── tsconfig.json
├── vite.config.ts            # dev/build + vitest config
├── LICENSE, .gitignore
├── public/favicon.svg        # same mark is inlined in index.html for the single-file build
├── docs/screenshots/         # README images
├── scripts/smoke.mjs         # optional Playwright smoke test (TESTING.md §5)
└── src/
    ├── main.tsx              # React root
    ├── App.tsx               # shell: top bar, router outlet, modals
    ├── core/                 # framework-free helpers (no React imports except hooks/)
    │   ├── types.ts          # BaseFrame, Tone, AlgorithmMeta
    │   ├── registry.ts       # the catalog: metadata for all 17 algorithms
    │   ├── random.ts         # seeded PRNG (mulberry32) for reproducible inputs
    │   ├── spectrum.ts       # spectrum colour interpolation
    │   ├── storage.ts        # safe localStorage wrapper
    │   └── hooks/
    │       ├── usePlayer.ts  # playback state machine
    │       ├── useHashRoute.ts
    │       └── useTheme.ts
    ├── algorithms/           # PURE trace generators — no DOM, fully unit-tested
    │   ├── sorting/          # bubble, selection, insertion, merge, quick, heap, counting + shared frame type
    │   ├── searching/        # linear, binary, jump
    │   ├── graph/            # model, presets, bfs, dfs, dijkstra
    │   ├── grid/             # model, maze generators, bfs, astar
    │   └── network/          # checksum, crc, bit helpers
    ├── components/           # reusable UI
    │   ├── layout/Shell.tsx  # TopBar, Sidebar, QuickOpen, ShortcutsDialog
    │   ├── player/PlayerBar.tsx        # transport + run timeline (scrubber)
    │   ├── inspector/Inspector.tsx     # Panel, Pseudocode, KeyValues, StepLog, StructureList
    │   ├── ui/primitives.tsx           # Button, IconButton, Segmented, Field, Slider, Toast, Modal
    │   ├── ui/Icons.tsx                # inline SVG icons + logo mark
    │   └── Reticle.tsx                 # focus reticle (HTML + SVG)
    ├── visualizers/          # one component per family, composes algorithms + components
    │   ├── Workbench.tsx     # shared toolbar/stage/caption/player/legend/inspector layout + shortcuts
    │   ├── pointers.ts       # merges pointer labels that share a slot
    │   ├── sorting/  searching/  graph/  grid/  network/
    ├── pages/
    │   ├── Home.tsx, HeroLens.tsx, Glyph.tsx
    │   └── AlgorithmPage.tsx # header, error boundary, visualizer, learn panel
    └── styles/
        ├── tokens.css        # DESIGN.md tokens, light + dark
        ├── base.css          # reset, typography, controls, modal, toast, reticle
        ├── shell.css  home.css  workbench.css  visualizers.css
```

## 3. Data flow

```
 user input (array, graph, maze, bits)
        │  validated in the visualizer component
        ▼
 algorithms/<family>/<algo>.ts  ── pure function ──▶  Trace { frames: Frame[], result }
        │                                               (computed once per input, memoised)
        ▼
 usePlayer(frames.length)  ── index, playing, speed ──▶  frames[index]
        │
        ▼
 Stage (SVG/HTML)  +  Caption  +  Inspector (pseudocode line, variables, data structures, log)
```

The whole run is computed **before** playback starts. Playback is only "which frame is on screen", which makes
step-back, scrubbing and seeking O(1) and keeps rendering code free of algorithm logic.

Frames are snapshots for small structures (arrays ≤ 48, graphs ≤ 26 nodes). The grid stores per-cell timestamps
(`discoveredAt`, `settledAt`) once, and each frame only stores the cell being expanded; the view derives cell state by
comparing timestamps to the current index.

## 4. State management

- **Local component state** (`useState`/`useMemo`) for inputs; `useMemo` regenerates the trace when the
  algorithm-relevant input changes (for graphs: topology + weights + origin + target, not node positions, so dragging
  a node never resets a run).
- **`usePlayer`** owns `index`, `playing`, `speed`. Changing the trace resets `index` to 0 and pauses.
- **App-level state**: theme and quick-open visibility in `App.tsx`; route from `useHashRoute`.
- **Persistence**: theme and speed via `core/storage.ts` (see DATABASE.md).

## 5. Error handling

- Input validation happens before trace generation. Invalid input never reaches an algorithm; the field shows an
  inline error with the fix and the last valid trace stays on screen.
- Algorithms assert their preconditions (non-negative weights, sorted input, equal word lengths) and throw
  `RangeError`; visualizers catch and display the message as an error toast.
- `localStorage` access is wrapped in `try/catch` (private mode, blocked storage).
- An error boundary around each visualizer shows a recoverable "<name> stopped unexpectedly — Reload" panel instead
  of a blank page; the shell and navigation keep working. The not-found route handles bad URLs.

## 6. Conventions

- **Files**: React components `PascalCase.tsx`; everything else `camelCase.ts`; CSS `kebab-case.css`.
- **Algorithm ids** (URLs): kebab-case — `merge-sort`, `binary-search`, `a-star`.
- **Routes**: hash-based — `#/` home, `#/<family>/<algorithm-id>`. Works on any static host and from `file://`.
- **Pseudocode lines** are 1-based; each generator declares its line numbers as named constants next to the
  pseudocode so they cannot drift apart.
- Functions small and pure where possible; comments explain *why* (invariants, textbook references), not *what*.
- No `any`; strict TypeScript.
- **Environment variables**: none required. `BASE_URL` (Vite built-in) can be set via `--base` when hosting under a
  sub-path.

## 7. Scalability notes

- Adding an algorithm = one generator in `algorithms/<family>/`, one entry in `core/registry.ts`, one test. If the
  family exists, no UI work is needed.
- Adding a family = new frame type + one visualizer component.
- Trace sizes are bounded by input limits (array ≤ 48, grid 17 × 33, graph ≤ 26 nodes, ≤ 32 data bits), keeping
  memory under a few MB. Production bundle: ~95 KB gzipped JS, ~11 KB gzipped CSS.
- If V2 adds share links, inputs serialise into the hash query; still no backend.
