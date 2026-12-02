# AlgoLens — Product Requirements Document

> Step 1 of the Vibe Coding workflow. Source of truth for *what* we build and *why*.
> Later documents (DESIGN, ARCHITECTURE, DATABASE, API) must not contradict this file.

## 1. Problem

Students learn algorithms from static textbook figures and from code that runs too fast to watch. The separate
visualizers that preceded AlgoLens (BFS "Signal Relay", BFS "Grid Trace", DFS Tracer, a counting-sort page and two
Python console programs for Checksum and Dijkstra) each solved one algorithm, each with its own look, controls and
rules. Some also drifted from textbook definitions:

- The counting sort rebuilt the output from frequencies, so it was not the stable CLRS version that radix sort depends on.
- The Dijkstra program printed distances but no paths, and ran only in a terminal.
- The checksum program ran only in a terminal, so the one's-complement wrap-around could not be seen.

People need **one place** where any classic algorithm can be stepped forwards and backwards, with the pseudocode
line, the data structures and a plain-language explanation visible at every step, and where the input can be changed
to test their own understanding.

## 2. Personas

| Persona | Context | What they need |
|---|---|---|
| **Riya, 2nd-year B.Tech CSE student** | Preparing for a Data Structures / Computer Networks exam. Knows the code, does not *see* why it works. | Step-by-step playback with pseudocode highlighting; textbook-accurate behaviour; complexity facts she can quote. |
| **Arjun, job seeker doing interview prep** | Revising sorting, searching and graph traversal before coding rounds. Short on time. | Fast access to any algorithm (search / ⌘K), comparison of behaviour on worst-case inputs, edge cases. |
| **Prof. Mehta, lab instructor** | Projects the screen in a lab of 60 students. | Large, legible visuals; manual stepping; custom inputs that match the textbook example on the board; light theme for projectors. |

## 3. Goals and non-goals

### Goals
1. Merge all existing visualizers into one app with one design language and one set of playback controls.
2. Add new algorithms: Selection, Bubble, Insertion, Merge, Quick and Heap sort; Linear, Binary and Jump search;
   A* pathfinding; CRC error detection.
3. Every algorithm follows a published reference (CLRS 4th ed., RFC 1071, standard CRC definitions) and is covered by
   automated correctness tests.
4. Every run can be played, paused, stepped forwards **and backwards**, and scrubbed.
5. The first impression is memorable: a distinctive, polished interface that works in light and dark mode, on desktop
   and phone.

### Non-goals (MVP)
- User accounts, cloud saves, multiplayer or classroom management.
- Writing or running arbitrary user code.
- Directed graphs, negative edge weights, 8-directional grid movement.
- Translations (English only).

## 4. Features

### MVP (this release)
| # | Feature | Notes |
|---|---|---|
| F1 | **App shell** | Home page, algorithm catalog grouped by family, sidebar navigation, ⌘K/Ctrl+K quick open, light/dark theme. |
| F2 | **Playback engine** | Precomputed step trace; play/pause, step ±1, jump to start/end, scrubber, speed control, run timeline, keyboard shortcuts. |
| F3 | **Inspector** | Pseudocode with live line highlight, plain-language caption per step, variables/counters, family-specific data structure (queue, stack, priority queue, distance table), clickable step log. |
| F4 | **Sorting (7)** | Bubble, Selection, Insertion, Merge, Quick (Lomuto), Heap, Counting (stable). Input presets, custom values, size, ascending/descending. |
| F5 | **Searching (3)** | Linear, Binary, Jump. Custom array and target; sorted precondition enforced for binary and jump. |
| F6 | **Graphs (3)** | BFS, DFS (CLRS timestamps and call stack), Dijkstra (binary heap). Graph editor: add/move/delete nodes, connect, weights, origin, target, presets. |
| F7 | **Grid pathfinding (2)** | BFS and A* (Manhattan) on an editable maze. Wall drawing, maze generator, start/end placement, explored-cell statistics. |
| F8 | **Error detection (2)** | Internet checksum (one's complement, RFC 1071) and CRC (mod-2 division). Sender → channel → receiver, with bit-flip error injection. |
| F9 | **Learn panel** | Per-algorithm explanation, complexity table, properties (stable, in-place), "try this" suggestions. |
| F10 | **Correctness tests** | Vitest suite comparing every algorithm against reference implementations and official check values. |

### V2
- Sorting race: the same array sorted by several algorithms side by side.
- More algorithms: Shell sort, Radix sort, Prim / Kruskal MST, Topological sort, Bellman-Ford, Hamming code.
- Shareable links that encode the input (array, graph, maze) in the URL.
- Directed graphs and weighted grid terrain.

### Later
- Embeddable widget for course websites.
- Quiz mode ("predict the next step").
- Export a run as GIF / video.

## 5. User stories

- As a **student**, I want to step backwards after missing a swap, so that I can see exactly what changed.
- As a **student**, I want the pseudocode line to light up as the algorithm runs, so that I can connect the code to the behaviour.
- As a **student**, I want each step explained in a sentence, so that I don't have to guess what the colours mean.
- As a **student**, I want to type the exact array from my textbook, so that I can check my hand-worked answer.
- As an **interview candidate**, I want to load a reversed or nearly-sorted array, so that I can see best and worst cases.
- As an **interview candidate**, I want to open any algorithm in two keystrokes, so that revision is fast.
- As a **lab instructor**, I want to draw a graph or maze live in class, so that I can answer "what if" questions.
- As a **lab instructor**, I want a light theme and large visuals, so that the projector shows everything clearly.
- As a **networks student**, I want to flip a bit in transit, so that I can see the receiver detect (or miss) the error.
- As a **networks student**, I want to see the end-around carry in a one's-complement sum, so that I understand why the checksum wraps.

## 6. User flows

**Flow A — explore from home**
Home → read hero → pick an algorithm from the catalog → algorithm page opens at step 0 (ready) → press Play →
pause on an interesting step → step back/forward → read caption and pseudocode → change input → run again.

**Flow B — quick open**
Any page → press ⌘K / Ctrl+K → type "dij" → Enter → Dijkstra page.

**Flow C — custom graph**
Graph page → choose "Add node" → click canvas several times → "Connect" → click node pairs → "Set origin" → click a
node → (Dijkstra) "Edit weight" → click an edge → type weight → Play → read distance table and path.

**Flow D — error injection**
Checksum page → enter or generate data words → play the sender → in "Received", click a bit to flip it → playback
jumps to the receiver → receiver reports "error detected".

## 7. Success metrics

| Metric | Target |
|---|---|
| Algorithms with passing reference tests | 17 / 17 |
| Time from home page to a running visualization | ≤ 2 clicks |
| Lighthouse accessibility score | ≥ 95 |
| Initial load (production build, gzip) | ≤ 150 KB JS |
| Console errors while playing every algorithm to the end | 0 |
| Layout at 375 px wide | no horizontal page scroll |

## 8. Risks, assumptions and open questions

### Risks
- **Large traces** (grid flood-fill, bubble sort on 48 items) could slow rendering → store compact frames; grid
  uses per-cell timestamps instead of full snapshots.
- **Touch editing** of graphs and grids on phones is fiddly → large hit areas; viewing works fully even if editing
  is less comfortable.
- **Scope**: 17 algorithms is a lot for one release → shared engines per family (bars, cells, graph, grid, bit board).

### Assumptions (made instead of blocking on questions)
1. Tech stack is left to us → a static single-page app (no backend) is the simplest and best fit.
2. Undirected graphs, matching the previous BFS/DFS visualizers.
3. Neighbours are explored in ascending label order, the convention used in textbook traces.
4. Quick sort uses the CLRS Lomuto partition (last element as pivot), so the classic worst case is visible on sorted input.
5. Checksum word size is configurable (4–16 bits); 16 bits is the RFC 1071 Internet checksum.

### Open questions (for the product owner)
1. Should AlgoLens later be embedded in a college LMS (affects V2 "embeddable widget")?
2. Is Hindi / Gujarati UI copy wanted in a later release?
3. Should custom inputs be shareable by link in V2, or saved per browser only?
