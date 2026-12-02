# AlgoLens — API

> Step 5. **There are no HTTP endpoints in the MVP.** AlgoLens is a static app; no feature needs a server.
> Flagged per workflow rules: *no REST endpoint maps to a PRD feature, because no PRD feature requires one.*
>
> What other parts of the code rely on is (1) the **route table** of the UI and (2) the **algorithm module
> contract**. Both are documented here and treated with the same rigour as a REST API.

## 1. Route table (hash routes)

| Route | Screen | PRD feature |
|---|---|---|
| `#/` | Home: hero + catalog | F1 |
| `#/{family}/{algorithmId}` | Algorithm workbench | F2–F9 |
| anything else | Not found, with links back to the catalog | F1 |

`family ∈ sorting | searching | graphs | pathfinding | error-detection`. If the `family` segment does not match the
algorithm's real family, the app redirects to the canonical route.

### Algorithm ids
| Family | Ids |
|---|---|
| sorting | `bubble-sort`, `selection-sort`, `insertion-sort`, `merge-sort`, `quick-sort`, `heap-sort`, `counting-sort` |
| searching | `linear-search`, `binary-search`, `jump-search` |
| graphs | `bfs`, `dfs`, `dijkstra` |
| pathfinding | `grid-bfs`, `a-star` |
| error-detection | `checksum`, `crc` |

## 2. Algorithm module contract

Every generator is a **pure function**: same input → same trace, no DOM access, no randomness (random inputs are
created *before* the call with a seeded PRNG).

```ts
type Tone = 'neutral' | 'compare' | 'write' | 'settle' | 'success' | 'fail' | 'info';

interface BaseFrame {
  line: number;   // 1-based index into meta.pseudocode (0 = no line)
  note: string;   // one sentence, present tense, shown as the caption
  tone: Tone;     // drives the caption dot and the run timeline colour
}

interface Trace<F extends BaseFrame, R> {
  frames: F[];    // frames[0] is the initial state, frames[n-1] the final state
  result: R;
}
```

| Module | Signature | Result |
|---|---|---|
| `sorting/*` | `(values: number[], order: 'asc' \| 'desc') => Trace<SortFrame, number[]>` | sorted values |
| `searching/*` | `(values: number[], target: number) => Trace<SearchFrame, number>` | index or `-1` |
| `graph/bfs` | `(graph: Graph, source: string \| null, target: string \| null) => Trace<GraphFrame, GraphResult>` | `dist`, `parent`, `path`, `shade` |
| `graph/dfs` | same | `dist` = discovery time, `parent`, `path`; timestamps on frames |
| `graph/dijkstra` | same (weights used) | `dist`, `parent`, `path` |
| `grid/search` → `gridBfs`, `aStar` | `(grid: GridModel) => GridTrace` | `path`, `explored`, per-cell timestamps |
| `network/checksum` | `(sent: string[], received: string[], receivedChecksum: string, detail: 'bit' \| 'word') => Trace<ChecksumFrame, ChecksumResult>` | `sum`, `checksum`, `total`, `accepted` |
| `network/crc` | `(data: string, generator: string, received: string) => Trace<CrcFrame, CrcResult>` | `remainder`, `codeword`, `receiverRemainder`, `accepted` |

### Errors (standard format)
Generators throw a `RangeError` whose message is a complete, user-facing sentence that says what to change, e.g.
`"Dijkstra needs non-negative weights. Edge B–D has weight −2."`. Visualizers show it in an error toast and keep the
previous valid trace.

| Condition | Message pattern |
|---|---|
| Empty or too-long input | "Add between {min} and {max} values." |
| Value out of range | "Use whole numbers from {min} to {max}." |
| Unsorted input to binary/jump search | "Binary search needs a sorted array." (UI sorts first, so this is a guard) |
| Negative weight | "Dijkstra needs non-negative weights. Edge {a}–{b} has weight {w}." |
| Unequal word widths | "All words must have the same number of bits ({n})." |
| Invalid generator | "The generator must start with 1 and be 2–17 bits long." |

## 3. Pagination, filtering, sorting, rate limits, versioning
- **Filtering**: the catalog and quick-open filter `registry` by name, family and summary on the client.
- **Pagination / rate limits**: not applicable.
- **Versioning**: the module contract is versioned with the app (`package.json` version). A breaking change to a
  frame type must update this file, DATABASE.md §2 and the affected visualizer in the same change.
