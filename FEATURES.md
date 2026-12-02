# AlgoLens — Feature Specs

> Step 10. One section per MVP feature from PRD.md. The workflow normally pauses for owner confirmation between
> features; for this release the owner asked for the complete app in one pass, so all features were built in order
> F1 → F10 and each acceptance checklist was verified before moving on. "Tables / endpoints" map to the in-memory model
> (DATABASE.md §2) and module contract (API.md §2) because there is no backend.

---

## F1 — App shell
**What**: home page, catalog, sidebar, quick open, theme.
**Story**: As an interview candidate, I want to open any algorithm in two keystrokes, so that revision is fast.
**Screens / components**: `App.tsx`, `Shell.tsx` (TopBar, Sidebar, QuickOpen, ShortcutsDialog), `Home.tsx`, `HeroLens.tsx`, `Glyph.tsx`.
**Data**: `core/registry.ts` (FAMILIES, ALGORITHMS); prefs `algolens.v1.theme`.
**Build order**: tokens → router → top bar → sidebar → home → quick open → shortcuts.
**States**: unknown route → not-found page with a link to the catalog; quick open with no match → “No algorithm matches … Try a family like sorting”.
**Acceptance**
- [x] `#/` shows the hero lens and 17 catalog rows in 5 families.
- [x] Ctrl/⌘ + K opens quick open; typing “dij” + Enter opens Dijkstra.
- [x] `?` opens the shortcuts dialog; Esc closes it and focus returns.
- [x] Theme toggle switches and persists; system preference is the default.
- [x] `#/sorting/dijkstra` redirects to `#/graphs/dijkstra`.
- [x] Sidebar becomes a drawer under 1280 px.

## F2 — Playback engine
**Story**: As a student, I want to step backwards after missing a swap, so that I can see exactly what changed.
**Components**: `usePlayer`, `PlayerBar` (transport + timeline), `Workbench`.
**Edge cases**: 1-frame traces (play disabled), new input mid-play (pauses, returns to step 1), very fast speeds (several frames per tick instead of sub-16 ms timers), seek after error injection (`seekOnNextTrace`).
**Acceptance**
- [x] Play/pause, ±1, ±10 (Shift), Home/End all work by mouse and keyboard.
- [x] Timeline click/drag seeks; arrow keys work when it has focus (role="slider").
- [x] Speed 0.25×–8× persists between visits.
- [x] Shortcuts are ignored while typing in a field.

## F3 — Inspector
**Story**: As a student, I want the pseudocode line to light up as the algorithm runs.
**Components**: `Pseudocode` (order-aware tokens, hanging indents, comments on their own line), `KeyValues`, `StructureList`, `StepLog`.
**Acceptance**
- [x] Highlighted line always matches the caption (line constants live next to the pseudocode).
- [x] Step log shows the last 80 steps; clicking one jumps there.
- [x] Queue / call stack / priority queue / distance table update every step.

## F4 — Sorting (7)
**Story**: As a student, I want to type the exact array from my textbook, so that I can check my hand-worked answer.
**Components**: `SortingVisualizer` (bars keyed by item id so moves animate; buffer/output lane; lifted key; count array; heap tree).
**Module**: `algorithms/sorting/*` → `SortTrace`.
**Validation**: 2–48 whole numbers 1–99 (heap ≤ 31 values; counting sort 0–30, ≤ 32 values). Errors say what to type.
**Acceptance**
- [x] All 7 produce the correct order for 400 random arrays, ascending and descending (tests).
- [x] Stable sorts keep equal keys in order; subscripts make this visible.
- [x] Quick sort on sorted input shows n(n−1)/2 comparisons.
- [x] Counting sort shows C, prefix sums and stable right-to-left placement into B; zero comparisons.
- [x] Heap sort shows the heap as a tree and verifies the heap property after build.

## F5 — Searching (3)
**Components**: `SearchVisualizer` (cells, lo/hi bracket, block band, “cells still possible” meter).
**Validation**: 2–32 values 0–99; target 0–99; binary/jump keep the array sorted and say so.
**Acceptance**
- [x] Linear returns the first index (= `indexOf`); binary ≤ ⌊log₂n⌋+1 probes; jump O(√n).
- [x] “Pick a missing target” demonstrates the −1 path.
- [x] Ruled-out cells go out of focus.

## F6 — Graphs (3)
**Components**: `GraphVisualizer` (SVG editor + run), shared `GraphRecorder`.
**Edge cases**: no origin (error frame asks for one), unreachable target (fail frame), empty canvas (empty state), 26-node limit (toast), target = origin (toast), deleting the origin/target.
**Acceptance**
- [x] BFS distances = reference BFS on 300 graphs; DFS timestamps satisfy the parenthesis theorem; Dijkstra = Bellman-Ford on 300 graphs.
- [x] Add / move / connect / delete / weight / origin / target tools all work; moving nodes never resets a run.
- [x] Back edges (DFS) and outdated heap entries (Dijkstra) are shown.

## F7 — Grid pathfinding (2)
**Components**: `GridVisualizer` (timestamp-derived cell states, smart brush, draggable S/E, parent arrows).
**Acceptance**
- [x] BFS and A* paths are shortest on 300+ mazes; A* never expands more cells than BFS.
- [x] Sealed goal → “Nothing left to explore” fail frame.
- [x] Maze generator always connects S and E.

## F8 — Error detection (2)
**Components**: `ChecksumVisualizer` (column adder with carries and end-around carry), `CrcVisualizer` (long division with quotient, XOR rows and register).
**Validation**: equal-width 4–16-bit words, 1–8 words; CRC data 1–32 bits, generator 2–17 bits starting with 1.
**Acceptance**
- [x] RFC 1071 example gives checksum 0x220D; flipping any single bit is detected; swapped words are not (documented limitation).
- [x] CRC matches Forouzan (1001/1011 → 110), Tanenbaum (→ 0010), CRC-8/SMBUS 0xF4 and CRC-16/XMODEM 0x31C3.
- [x] Clicking a received bit jumps playback to the receiver phase.

## F9 — Learn panel
**Acceptance**
- [x] Every algorithm has a two-paragraph explanation, a complexity table, properties, tips and a reference.
- [x] Previous / next links walk the catalog in order.

## F10 — Correctness tests
See TESTING.md. **Acceptance**: [x] `npm test` → 73 passed.
