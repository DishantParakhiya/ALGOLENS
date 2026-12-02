# AlgoLens — Debugging

> Step 15. Don't guess and don't rewrite large parts. Stay inside the bug's scope and check the fix against
> ARCHITECTURE.md, DATABASE.md and API.md.

## Process
1. **Explain** the error in plain words: what the user sees vs. what should happen.
2. **Rank the top 3 root causes**, most likely first.
3. **Confirm** the top cause before changing code (DevTools, a failing test, a one-line probe).
4. **Smallest fix**: show only the changed lines.
5. **Why it broke + prevention**: a test, a lint rule, a doc line.

Useful probes: `npm test -- -t "<name>"`, React DevTools (current `frames[index]`), the Step log (click a step to
reproduce a frame), and the seeded PRNG (`mulberry32(seed)`) to replay any random input.

---

## Bug log (found and fixed during the 1.0 build)

### 1. Checksum addition board collapsed into a sliver
- **Explain**: the column-by-column adder rendered as a narrow, overlapping strip.
- **Causes**: (1) a CSS class collision; (2) the grid column template not receiving `--cols`; (3) the three-column stage layout squeezing the middle column.
- **Confirm**: DevTools showed the adder's `.cell` spans as `position: absolute` — the rule came from the search visualizer's `.cell`. Cause 3 also applied.
- **Fix**: renamed adder cells to `.ac`; moved the board to its own full-width row (`grid-template-areas: 'board board' 'sender received'`).
- **Prevention**: family-specific class names (`.ac`, `.dc`, `.gc`, `.bar-item`). Never style generic names like `.cell` globally.

### 2. Workbench wider than a phone screen
- **Explain**: at 390 px the stage and toolbar were cut off on the right.
- **Causes**: (1) a grid track `1fr` (= `minmax(auto, 1fr)`) growing to its content's min-content; (2) wide segmented controls; (3) fixed-width SVG.
- **Confirm**: probing element rects showed `.wb-toolbar` at 434 px. `body { overflow-x: hidden }` had hidden it from a simple `scrollWidth` check.
- **Fix**: `grid-template-columns: minmax(0, 1fr)` on `.workbench`, `.wb-main`, `.wb-toolbar`, `.hero`, `.cat-family`; `min-width: 0` on `.seg` and `.tb-row`.
- **Prevention**: the smoke check now measures every element's right edge, not only page scroll width.

### 3. A* route looked like a wall
- **Explain**: in light mode, the drawn route and the walls were both near-black navy.
- **Fix**: `--wall` light value changed to `#8B95A7` (DESIGN.md updated); the route gets a surface-coloured halo.
- **Prevention**: every stage state colour must be distinguishable from every other in both themes; checked during the screenshot review.

### 4. Pointer labels overlapped
- **Explain**: `i` and `j` (or `lo` and `mid`) on the same slot stacked their carets over each other's text.
- **Fix**: `groupPointers()` merges them into one label, `i/j`.

### 5. Flipping a received bit didn't jump to the receiver (dev only)
- **Explain**: playback restarted at step 1 instead of the receiver phase.
- **Causes**: (1) a ref mutated during render, which StrictMode renders twice; (2) the seek index computed from the old trace; (3) effects firing in the wrong order.
- **Confirm**: worked in a production build, failed in dev → StrictMode double render consumed the ref.
- **Fix** (`usePlayer.ts`): read `pendingSeek.current` in render, clear it in `useEffect(() => { pendingSeek.current = null }, [frames])`.
- **Prevention**: render functions never write to refs.

### 6. Quick open dropped the first keystrokes
- **Explain**: typing immediately after ⌘K lost characters.
- **Fix**: `autoFocus` on the search input instead of focusing in a `setTimeout`.
