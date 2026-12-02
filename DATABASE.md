# AlgoLens — Data Model

> Step 4. **AlgoLens has no server database in the MVP.** Nothing a user does needs to outlive their browser except
> two display preferences. This file documents that persisted data plus the in-memory domain model, so later work
> (e.g. V2 share links or accounts) starts from an agreed schema.

## 1. Persisted data (browser `localStorage`)

| Key | Type | Default | Constraints | Written when |
|---|---|---|---|---|
| `algolens.v1.theme` | `"light" \| "dark" \| "system"` | `"system"` | One of the three strings; anything else is ignored and the default is used | Theme toggle |
| `algolens.v1.speed` | number | `1` | One of `0.25, 0.5, 1, 2, 4, 8` | Speed control |

- Access goes only through `src/core/storage.ts`, which wraps every read/write in `try/catch` and validates values.
- **Access rules**: per browser profile, readable only by the AlgoLens origin (same-origin policy). No personal data is
  stored.
- **Versioning / migrations**: keys carry a schema version (`v1`). A future `v2` reads `v1` once, converts, writes
  `v2`, and deletes `v1`. Migration order: theme → speed.
- **Timestamps / soft delete**: not applicable to two preference keys.

## 2. In-memory domain model

These are TypeScript types, not tables, but they are the contract every module shares. Names follow the code
(camelCase); if they are ever persisted server-side they map to snake_case columns with `created_at` / `updated_at`.

```mermaid
erDiagram
    FAMILY ||--o{ ALGORITHM_META : groups
    ALGORITHM_META ||--|| VISUALIZER : "rendered by"
    ALGORITHM_META ||--o{ TRACE : "generates (per input)"
    TRACE ||--|{ FRAME : contains
    INPUT ||--|| TRACE : "determines"

    FAMILY {
        string id PK "sorting | searching | graphs | pathfinding | error-detection"
        string name
        string blurb
    }
    ALGORITHM_META {
        string id PK "kebab-case, unique"
        string family FK
        string name
        string summary
        json complexity "best, average, worst, space"
        string[] properties
        string[] pseudocode
        string visualizer "sorting | searching | graph | grid | checksum | crc"
    }
    INPUT {
        json value "array | graph | grid | bit words"
        int seed "for reproducible random inputs"
    }
    TRACE {
        int frameCount
        json result "sorted array | found index | distances | path | checksum"
    }
    FRAME {
        int line "1-based pseudocode line"
        string note "caption sentence"
        string tone "neutral | compare | write | settle | success | fail | info"
        json state "family-specific snapshot"
    }
```

### Family-specific frame state
| Family | Snapshot fields |
|---|---|
| Sorting | `main` (item ids per slot), `aux` (buffer/output lane), `floating` (lifted key), `marks`, `sorted`, `range`, `pointers`, `counts`, `stats` |
| Searching | `lo`, `hi`, `mid`/`probe`, `eliminated`, `found`, `pointers`, `comparisons` |
| Graph | `nodeState`, `edgeState`, `dist`, `parent`, structure contents (queue / call stack / heap), timestamps |
| Grid | per-trace arrays `discoveredAt`, `settledAt`, `parentDir`, `g`; per-frame `current`, `frontierSize`, `explored` |
| Checksum / CRC | phase (sender / receiver), operand rows, carry bits, active column, remainder rows, verdict |

## 3. Constraints (validated before a trace is generated)
| Input | Rule |
|---|---|
| Sorting array | 2–48 integers 1–99 (heap sort ≤ 31 values; counting sort 0–30, ≤ 32 values) |
| Search array | 2–32 integers, 0–99; binary/jump search sort it ascending first |
| Graph | ≤ 26 nodes (labels A–Z), undirected, no self-loops or duplicate edges, weights 1–99 |
| Grid | 17 × 33 cells; start ≠ end; start/end never walls |
| Checksum | 1–8 words, all the same width, width 4–16 bits, only `0`/`1` |
| CRC | data 1–32 bits; generator 2–17 bits, must start with `1` |

## 4. Indexes
Not applicable (no database). Lookups are by id through `Map` objects in `core/registry.ts`.

## 5. Seed data
Presets ship in code and act as seed data:
- Sorting: random, nearly sorted, reversed, few unique.
- Searching: random sorted array with a present target.
- Graph: "Sample network" (9 nodes, 13 edges, from the original Signal Relay visualizer) and a seeded random graph.
- Grid: recursive-backtracker maze, snake corridor, random scatter, empty.
- Checksum: the RFC 1071 example words `0001 F203 F4F5 F6F7`.
- CRC: dataword `1001`, generator `1011` (CRC-3).
