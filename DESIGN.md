# AlgoLens — Design System

> Step 2. Every screen and component must use only the tokens below. No colour, font, radius or shadow outside
> this file. Tokens live in `src/styles/tokens.css`.

## 1. Brand feel

AlgoLens is an **optical instrument for algorithms**. It should feel precise and calm, like a well-made lab
tool, not a game or a neon dashboard. The interface chrome stays quiet (ink on cool paper) so the colour inside the
stage carries the meaning.

### Principles
1. **Focus is certainty.** Untouched data is muted. The element the algorithm is working on gets the *focus reticle*
   (four corner brackets, the brand mark). Once a value is final it turns from grey to a colour on the spectrum.
2. **Warm means acting, cool means known.** Amber = comparing or examining. Rose = writing, swapping or relaxing.
   The cool spectrum (indigo → lime) = settled knowledge, ordered by value or depth.
3. **Every pixel answers a question.** Labels, pointers and lines exist only if they say something about the run.
   No decorative gradients, glass, or badges for their own sake.

## 2. Colour

### Core palette
| Role | Token | Light | Dark |
|---|---|---|---|
| Primary (ink actions) | `--primary` / `--on-primary` | `#101B2D` / `#FFFFFF` | `#E9EEF6` / `#0B1120` |
| Secondary (links, focus ring) | `--secondary` | `#2F5BEA` | `#8AA8FF` |
| Background | `--bg` | `#ECEFF3` | `#0B1120` |
| Surface | `--surface` | `#FFFFFF` | `#121A2C` |
| Surface, inset | `--surface-2` | `#F5F7FA` | `#172135` |
| Surface, track / pressed | `--surface-3` | `#E3E8EE` | `#202C44` |
| Text | `--ink` | `#101B2D` | `#E9EEF6` |
| Text, secondary | `--ink-2` | `#47536A` | `#A8B3C6` |
| Text, tertiary (≥ 4.5:1 on surface) | `--ink-3` | `#5F6B82` | `#8C99B0` |
| Hairline | `--line` | `#D3DAE3` | `#24304A` |
| Hairline, strong | `--line-strong` | `#B9C3D0` | `#34425F` |
| Success | `--success` | `#0E9F6E` | `#34D399` |
| Warning / compare | `--warning` | `#E09A00` | `#F5B021` |
| Error / write | `--error` | `#D9435E` | `#F2637C` |
| Error text | `--error-text` | `#B42343` | `#F7899C` |

### Stage state colours
| State | Token | Light | Dark |
|---|---|---|---|
| Idle element | `--idle` | `#C2CCD9` | `#33415E` |
| Idle label | `--idle-ink` | `#5F6B82` | `#8C99B0` |
| Compare (amber) | `--compare` | `#F2A900` | `#F5B021` |
| Write (rose) | `--write` | `#E5486D` | `#F2637C` |
| Wall (grid) | `--wall` | `#8B95A7` | `#5A6A8C` |
| Path / answer | `--path` | `#101B2D` | `#FFFFFF` |

### Spectrum (settled values, depth rings)
Five stops, interpolated in JS (`src/core/spectrum.ts`) for any `t ∈ [0, 1]`. Contains no amber and no rose, so it
never collides with the action colours.

| Stop | Light | Dark |
|---|---|---|
| 0.00 | `#5148D9` | `#7C74F0` |
| 0.25 | `#2F80ED` | `#4C9AF5` |
| 0.50 | `#11A6A6` | `#2CC2C0` |
| 0.75 | `#2FB36A` | `#4CCB84` |
| 1.00 | `#9CC42A` | `#B7DB45` |

## 3. Typography

| Role | Family | Notes |
|---|---|---|
| Display + UI | **Archivo** (variable: `wdth` 62–125, `wght` 100–900) | A technical grotesque with a true width axis: headlines run condensed (86–90 %) like engraved instrument scales, body text stays at normal width. |
| Code + data | **IBM Plex Mono** 400 / 500 / 600 | Pseudocode, array values, bits, counters. Never for decorative labels. |

Scale (major third, 1.25):

| Token | Size / line-height | Weight | Use |
|---|---|---|---|
| `--fs-hero` | `clamp(44px, 6.2vw, 84px)` / 0.96 | 720, `wdth` 88, tracking −0.03em | Home headline |
| `--fs-h1` | 39px / 1.05 (31px on mobile) | 650, tracking −0.02em | Algorithm title |
| `--fs-h2` | 25px / 1.2 | 600 | Page sections |
| `--fs-h3` | 20px / 1.3 | 600 | Panel titles |
| `--fs-body` | 16px / 1.55 | 400 | Prose (max 68ch) |
| `--fs-ui` | 14px / 1.4 | 500 | Buttons, inputs, nav |
| `--fs-small` | 13px / 1.45 | 400 | Captions, hints |
| `--fs-micro` | 12px / 1.3 | 500 | Pointer labels, legends |
| `--fs-code` | 13px / 1.7 | 400 | Pseudocode |

Rules: sentence case everywhere; no all-caps labels; no single-word colour/italic accents in headlines; numbers that
change during playback use tabular figures.

## 4. Space, radius, elevation, breakpoints

- **Spacing** (4 pt grid): `4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96` → `--s1 … --s11`.
- **Radius** follows hierarchy (larger container, larger radius): `--r-xs 4px` (data cells), `--r-sm 8px` (buttons,
  inputs), `--r-md 12px` (panels), `--r-lg 18px` (stage, dialogs), `--r-pill 999px` (chips, toggles).
- **Elevation**: hairline borders first. Shadows only for things that float:
  - `--shadow-pop`: `0 1px 2px rgb(16 27 45 / .06), 0 12px 28px -10px rgb(16 27 45 / .22)` (menus, tooltips)
  - `--shadow-modal`: `0 30px 80px -20px rgb(16 27 45 / .45)` (dialogs)
- **Breakpoints**: `sm 480`, `md 720`, `lg 1024`, `xl 1280`.
- **Motion**: `--dur-1 120ms` (hover), `--dur-2 220ms` (state change), `--dur-3 420ms` (bars moving),
  easing `cubic-bezier(.2,.7,.2,1)`. Under `prefers-reduced-motion: reduce` transitions drop to 0 ms and the hero
  shows a still frame.

## 5. Components

All interactive components share: **hover** (surface shifts one step or border → `--line-strong`), **focus-visible**
(2 px `--secondary` ring, 2 px offset), **active** (pressed surface `--surface-3`), **disabled** (40 % opacity,
`not-allowed`, no hover change).

| Component | Spec |
|---|---|
| **Primary button** | `--primary` fill, `--on-primary` text, 40 px high, `--r-sm`, 14 px/600. Hover: 8 % lighter (light) / darker (dark). Loading: label stays, `aria-busy`, 0.6 opacity. |
| **Secondary button** | `--surface` fill, 1 px `--line-strong`, ink text. Hover: `--surface-2`. |
| **Ghost button** | No border; ink-2 text; hover `--surface-2`. |
| **Icon button** | 36 × 36 (44 × 44 under `md` for transport), icon 18 px, required `aria-label` + `title` tooltip incl. shortcut. |
| **Segmented control** | `--surface-3` track, `--r-pill`; selected segment `--surface` + hairline + ink text. Arrow keys move selection. |
| **Text / number input** | 36 px, `--surface`, 1 px `--line-strong`, `--r-sm`, 14 px. Visible label above. Error: border `--error`, message in `--error-text` below with the fix ("Use whole numbers 1–99"). |
| **Range slider** | 4 px `--surface-3` track, ink filled part, 16 px ink thumb with 3 px surface ring; value shown beside it. |
| **Panel** | `--surface`, 1 px `--line`, `--r-md`. Title row 20 px/600, optional right-side hint in `--ink-3`. Not used as a decorative card grid. |
| **Stage** | `--surface`, 1 px `--line`, `--r-lg`, dotted lens grid background at 4 % ink. |
| **Navbar (top bar)** | 60 px, `--bg` with bottom hairline, sticky. Left: mark + wordmark + breadcrumb. Right: quick-open button (shows ⌘K), theme toggle. |
| **Sidebar** | 248 px, family headings 13 px/600 ink-2, items 14 px; current item ink with 2 px left bar in ink. Drawer under `lg`. |
| **Table** (distances, complexity) | 13 px mono values, header row ink-3, row hairlines, current row `--surface-2` and ink. |
| **Modal** (quick open, shortcuts) | `--surface`, `--r-lg`, `--shadow-modal`, scrim `rgb(11 17 32 / .45)`. Focus trapped; Esc closes; focus returns to opener. |
| **Toast / notice** | Bottom-center, `--primary` fill, 14 px, 3.2 s, `role="status"`. Error variant has a 3 px `--error` left edge. |
| **Pointer label** | 12 px mono, ink, small caret pointing at the element (`i`, `j`, `lo`, `mid`, `pivot`). |
| **Focus reticle** | Four 2 px corner brackets, ink (light) / white (dark), 6 px from the element; slides between targets in `--dur-2`. |
| **Run timeline** | 28 px strip above the scrubber. Each frame is a 1 px+ column coloured by its tone (compare, write, settle, success). Click or drag to seek. |

## 6. Screen layouts

### Home
```
┌ top bar ─────────────────────────────────────────────────────────────┐
│ ◎ AlgoLens                                  [ Search  ⌘K ]   ◐       │
├──────────────────────────────────────────────────────────────────────┤
│  Put any algorithm                         ╭───────────────╮         │
│  under the lens.                           │  live BFS     │  lens   │
│                                            │  wavefront    │  rim    │
│  Step through 17 classic algorithms…       │  rings        │  ticks  │
│  [Start with merge sort] [Browse all]      ╰───────────────╯         │
├──────────────────────────────────────────────────────────────────────┤
│ Sorting                       Seven ways to put values in order.     │
│  Bubble sort    ▁▃▂▅  Swap neighbours until no swaps…   O(n²)  Stable│
│  …index rows, reticle on hover…                                      │
│ Searching / Graphs / Pathfinding / Error detection                   │
└──────────────────────────────────────────────────────────────────────┘
```
Left-aligned text; hero headline spans ~7 columns, lens ~5. On `md` and below the lens sits above the headline.

### Algorithm page (≥ 1280)
```
┌ top bar: ◎ AlgoLens › Sorting › Merge sort              [⌘K] ◐ ┐
├ sidebar ┬ title, one-liner, complexity chips ──┬ inspector ─────┤
│ Sorting │ ┌ input toolbar ──────────────────┐  │ Pseudocode     │
│  Bubble │ ├ stage ──────────────────────────┤  │ Variables      │
│  …      │ │                                 │  │ Data structure │
│ Search… │ ├ caption (current step) ─────────┤  │ Step log       │
│         │ ├ timeline + transport + speed ───┤  │                │
│         │ └─────────────────────────────────┘  │                │
│         │ How it works · complexity · tips      │                │
└─────────┴───────────────────────────────────────┴────────────────┘
```
- **1024–1279**: sidebar becomes a drawer; stage + inspector stay side by side.
- **720–1023**: inspector moves under the player.
- **< 720**: single column, 16 px gutters, transport buttons 44 px, toolbar wraps, stage min-height 300 px.

### Quick open (modal)
Search field on top, results grouped by family, ↑/↓ to move, Enter to open, Esc to close.

### Keyboard shortcuts (modal)
Two-column list of keys and actions.

## 7. Accessibility
- Text contrast ≥ 4.5:1 (body) and ≥ 3:1 (large text, UI boundaries) in both themes.
- Colour is never the only signal: pointer labels, the reticle, legends with text, and the caption describe each step.
- Full keyboard use: Space play/pause, ←/→ step, Shift+←/→ ten steps, Home/End, R new input, ⌘K/Ctrl+K quick open,
  ? shortcuts. Shortcuts are ignored while typing in a field.
- The caption is an `aria-live="polite"` region while paused; it is silenced during autoplay to avoid noise.
- Each stage has `role="img"` and an `aria-label` describing the current state; tables and lists in the inspector
  give the same information as text.
- Touch targets ≥ 36 px (≥ 44 px for transport controls on phones).
- `prefers-reduced-motion`: no transitions, no hero animation, no pulsing.
