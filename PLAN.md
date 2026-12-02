# AlgoLens — Build Plan

> Step 8. Vertical slices; the app runs after every phase. Tick boxes as work lands.

## Phase 1 — Foundation
- [x] **1.1 Scaffold** Vite + React + TS, scripts, tsconfig strict. *Files*: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`. *Verify*: `npm run dev` serves a page; `npm run typecheck` passes.
- [x] **1.2 Design tokens** light/dark + base typography. *Files*: `src/styles/tokens.css`, `base.css`. *Verify*: toggling `data-theme` swaps every colour; fonts load.
- [x] **1.3 Core types, registry, seeded random, storage, spectrum.** *Files*: `src/core/*`. *Verify*: unit test for PRNG determinism.
- [x] **1.4 Shell**: top bar, sidebar, hash router, theme toggle, error boundary, not-found. *Files*: `App.tsx`, `components/layout/*`, `core/hooks/*`, `pages/NotFound.tsx`. *Verify*: navigating `#/sorting/merge-sort` and back works; refresh keeps route.
- [x] **1.5 Playback engine + Workbench**: `usePlayer`, PlayerBar, Timeline, Pseudocode, StepLog, caption. *Verify*: a stub 20-frame trace plays, pauses, steps both ways, scrubs; shortcuts work.

**Definition of done**: shell renders on desktop and 375 px, both themes, no console errors, typecheck clean.

## Phase 2 — Auth
Not applicable: AlgoLens has no accounts (PRD §3 non-goals). See AUTH_SECURITY.md for client-side security tasks,
which are folded into Phase 5.

## Phase 3 — Core features
- [x] **3.1 Sorting engine + Bubble, Selection, Insertion** (bars, lanes, pointers, marks). *Files*: `algorithms/sorting/*`, `visualizers/sorting/*`. *Verify*: tests sort 500 random arrays correctly; UI animates swaps.
- [x] **3.2 Merge sort (buffer lane), Quick sort (Lomuto), Heap sort (+ heap tree view).** *Verify*: tests; reversed input shows Lomuto worst case.
- [x] **3.3 Counting sort (stable, count + output lanes).** *Verify*: stability test with duplicate keys.
- [x] **3.4 Searching: Linear, Binary, Jump.** *Verify*: tests against `indexOf` / reference; eliminated ranges dim.
- [x] **3.5 Graph editor + BFS.** *Verify*: distances equal reference BFS on 300 random graphs.
- [x] **3.6 DFS (CLRS timestamps, call stack, back edges).** *Verify*: parenthesis theorem holds for timestamps.
- [x] **3.7 Dijkstra (binary heap, weights editor).** *Verify*: distances equal Bellman-Ford on 300 random graphs.
- [x] **3.8 Grid editor + maze generator + Grid BFS.** *Verify*: path length equals reference BFS.
- [x] **3.9 A\*.** *Verify*: A* path length equals BFS path length (optimality) on 300 random mazes; explores ≤ BFS cells.
- [x] **3.10 Internet checksum.** *Verify*: RFC 1071 example → `0x220D`; flipped bit detected.
- [x] **3.11 CRC.** *Verify*: CRC-8/SMBUS("123456789") = `0xF4`, CRC-16/XMODEM = `0x31C3`; Forouzan `1001`/`1011` → `110`.

**Definition of done**: 17 algorithms reachable from the catalog, each plays to the end without console errors, tests pass.

## Phase 4 — Integrations
Not applicable in the MVP (no third-party services). See INTEGRATIONS.md for the V2 candidates.

## Phase 5 — Polish
- [x] **5.1 Home**: hero lens (BFS wavefront canvas), catalog index with mini glyphs. *Verify*: first paint < 1 s locally; reduced motion shows a still frame.
- [x] **5.2 Quick open (⌘K) + shortcuts dialog.** *Verify*: focus trap, Esc, focus restore.
- [x] **5.3 Learn panel content** for all 17 algorithms. *Verify*: complexity values cross-checked with CLRS.
- [x] **5.4 Responsive + accessibility pass** (375, 768, 1024, 1440; keyboard-only run-through; contrast check). Lighthouse run still pending (TESTING.md §6).
- [x] **5.5 Security pass** per AUTH_SECURITY.md checklist (host headers + `npm audit` remain release-time items).

**Definition of done**: Playwright screenshots reviewed in both themes at 375 px and 1440 px; no horizontal scroll.

## Phase 6 — Launch
- [x] **6.1 Production build** (`npm run build`) and single-file build (`npm run build:single`).
- [x] **6.2 Docs complete**: SETUP, FEATURES, TESTING, DEBUGGING up to date; README screenshots captured.
- [ ] **6.3 Deploy** the static build (Netlify / Vercel / GitHub Pages) — owner's choice. A live preview was published as a Claude artifact from `dist-single/`.

**Definition of done**: `npm test` green, build artefacts open with no console errors, docs match the code.

## Dependencies
```
1.1 → 1.2 → 1.4 → 1.5 → (3.1 → 3.2 → 3.3) and (3.4) and (3.5 → 3.6 → 3.7) and (3.8 → 3.9) and (3.10 → 3.11)
3.x → 5.1, 5.3 ; 1.4 → 5.2 ; all → 5.4 → 6.x
```
