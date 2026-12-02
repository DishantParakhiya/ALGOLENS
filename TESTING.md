# AlgoLens — Testing

> Step 14. Correctness of the algorithms is the critical path: a beautiful visualizer that teaches the wrong thing
> is worse than none. So the algorithms are tested hardest, against independent reference implementations and
> published check values.

## 1. Tools
| Level | Tool | Where |
|---|---|---|
| Unit / property | **Vitest** | `src/algorithms/**/*.test.ts` (`npm test`) |
| Static | TypeScript strict | `npm run typecheck` |
| End-to-end smoke | **Playwright** (optional, not a project dependency) | `scripts/smoke.mjs` |
| Manual QA | Checklist below | Browser, light + dark, 375 px + 1440 px |

## 2. Priorities
1. Algorithm output equals the reference (every family).
2. Trace integrity: every frame is a valid state (e.g. each sort item appears exactly once), the last frame is the result.
3. Textbook properties: stability, comparison counts, heap property, parenthesis theorem, optimality.
4. Validation messages for bad input.
5. UI flows (smoke + manual).

## 3. Test-case table
| Feature | Case | Expected | Test |
|---|---|---|---|
| Sorting (all 7) | 400 random arrays × asc/desc (lots of duplicates) | equals `Array.sort` result | `sorting.test.ts` |
| Sorting (all 7) | Every frame | each item id exactly once across main/aux/floating | `sorting.test.ts` |
| Bubble, Insertion, Merge, Counting | Equal keys | original order kept (stable), asc and desc | `sorting.test.ts` |
| Bubble | Sorted input | n − 1 comparisons, early exit | `sorting.test.ts` |
| Selection | Reversed input | ≤ n − 1 swaps, n(n−1)/2 comparisons | `sorting.test.ts` |
| Insertion | Sorted input | n − 1 comparisons | `sorting.test.ts` |
| Quick (Lomuto) | Sorted input | n(n−1)/2 comparisons (worst case) | `sorting.test.ts` |
| Merge | Random | ≤ n⌈log₂n⌉ − 2^⌈log₂n⌉ + 1 comparisons | `sorting.test.ts` |
| Heap | After build phase | max-heap property holds | `sorting.test.ts` |
| Counting | Any | 0 comparisons; negative keys rejected | `sorting.test.ts` |
| Sorting | `[7]`, `[1, 2.5]` | clear `RangeError` | `sorting.test.ts` |
| Linear | 300 random arrays | result = `indexOf`; comparisons = index + 1 or n | `search.test.ts` |
| Binary | 120 arrays × targets 0–99 | correct index or −1; ≤ ⌊log₂n⌋ + 1 probes; unsorted rejected; overflow-safe mid | `search.test.ts` |
| Jump | 120 arrays × targets 0–99 | correct; ≤ n/m + m + 1 comparisons | `search.test.ts` |
| BFS | 300 random (often disconnected) graphs | distances = reference BFS; path length = d[target]; unreachable → fail | `graph.test.ts` |
| DFS | 300 graphs | reaches exactly the reachable set; timestamps 1..2k; intervals nested or disjoint | `graph.test.ts` |
| DFS | Sample network | order A B D G E C F H I | `graph.test.ts` |
| Dijkstra | 300 graphs, weights 0–20 | distances = Bellman-Ford; sample network hand-worked values; negative weight rejected | `graph.test.ts` |
| Grid BFS / A* | 302 mazes (backtracker, scatter, snake, empty) | shortest path; A* expansions ≤ BFS; sealed goal → no path; discovered ≤ settled | `grid.test.ts` |
| Checksum | RFC 1071 §3 words | sum 0xDDF2, checksum 0x220D | `network.test.ts` |
| Checksum | 500 word sets | equals 32-bit accumulator with folded carries | `network.test.ts` |
| Checksum | Every single-bit flip | rejected; swapped words accepted (known limitation) | `network.test.ts` |
| CRC | Forouzan 1001 / 1011 | remainder 110, codeword 1001110 | `network.test.ts` |
| CRC | Tanenbaum 1101011111 / 10011 | remainder 0010 | `network.test.ts` |
| CRC | "123456789" | CRC-8/SMBUS 0xF4, CRC-16/XMODEM 0x31C3 | `network.test.ts` |
| CRC | Every single-bit flip | rejected | `network.test.ts` |

## 4. Test data and mocking
- Random inputs come from `mulberry32(seed)`, so every failure is reproducible from its seed.
- No mocks are needed: generators are pure functions.

## 5. Commands and coverage
```bash
npm test             # run once (CI)
npm run test:watch   # while developing
npm run typecheck
```
Coverage target: every exported generator has at least one reference-comparison test (met: 17/17). For line
coverage, `npm i -D @vitest/coverage-v8` and `npx vitest run --coverage` (needs owner approval to add the dependency,
per AGENTS.md); target ≥ 90 % of `src/algorithms`.

### Optional E2E smoke
```bash
npm i -D playwright && npx playwright install chromium   # one-time, optional
npm run dev                                               # in another terminal
node scripts/smoke.mjs http://localhost:5173/
```
It loads all 17 algorithms, scrubs, plays, shuffles, edits inputs, flips bits, uses quick open, and fails on any
console error.

## 6. Manual QA checklist (last run: release 1.0.0)
- [x] Every algorithm plays start → end with no console errors (17/17).
- [x] No horizontal page scroll at 390 px on any route.
- [x] Light and dark themes readable; reticle visible in both.
- [x] Keyboard-only: Tab reaches toolbar, stage controls, timeline, inspector; Space/←/→/Home/End/R work; ⌘K and ? work.
- [x] `prefers-reduced-motion`: hero shows a still frame, bars jump without animation.
- [x] Custom input with a bad value shows a fix-it message and keeps the previous run.
- [x] Graph editor: add, move, connect, unlink, weight, delete, origin, target.
- [x] Grid editor: draw, erase, drag S and E, all four presets.
- [x] Checksum / CRC: flipping a received bit jumps to the receiver and rejects; restore accepts.
- [ ] Lighthouse accessibility ≥ 95 (run in Chrome DevTools on the production build before launch).
