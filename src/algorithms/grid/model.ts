import type { BaseFrame } from '../../core/types';
import { mulberry32, shuffle, type Rng } from '../../core/random';

export const GRID_ROWS = 17;
export const GRID_COLS = 33;

export interface GridModel {
  rows: number;
  cols: number;
  walls: boolean[];
  start: number;
  end: number;
}

export interface GridFrame extends BaseFrame {
  /** Cell being expanded in this frame (null on intro/outro frames). */
  current: number | null;
  frontier: number;
  explored: number;
  /** A* only: f, g, h of the current cell. */
  scores: { g: number; h: number; f: number } | null;
  /** A* only: best few entries of the open set. */
  openTop: { cell: number; f: number; g: number; h: number }[] | null;
}

export interface GridTrace {
  frames: GridFrame[];
  /** Frame index at which each cell was discovered (entered the queue/open set); -1 = never. */
  discoveredAt: Int32Array;
  /** Frame index at which each cell was expanded; -1 = never. */
  settledAt: Int32Array;
  /** Parent cell index; -1 = none. */
  parent: Int32Array;
  /** Distance from start (BFS depth or A* g). */
  depth: Int32Array;
  maxDepth: number;
  path: number[] | null;
  /** First frame on which the path is shown. */
  pathFrame: number;
  explored: number;
}

export const DIRS: { name: 'N' | 'E' | 'S' | 'W'; dr: number; dc: number }[] = [
  { name: 'N', dr: -1, dc: 0 },
  { name: 'E', dr: 0, dc: 1 },
  { name: 'S', dr: 1, dc: 0 },
  { name: 'W', dr: 0, dc: -1 },
];

export function rc(g: { cols: number }, i: number): [number, number] {
  return [Math.floor(i / g.cols), i % g.cols];
}

export function cellName(g: { cols: number }, i: number): string {
  const [r, c] = rc(g, i);
  return `(${r}, ${c})`;
}

export function neighbours(g: GridModel, i: number): number[] {
  const [r, c] = rc(g, i);
  const out: number[] = [];
  for (const d of DIRS) {
    const nr = r + d.dr;
    const nc = c + d.dc;
    if (nr < 0 || nr >= g.rows || nc < 0 || nc >= g.cols) continue;
    out.push(nr * g.cols + nc);
  }
  return out;
}

export function validateGrid(g: GridModel): void {
  const n = g.rows * g.cols;
  if (g.walls.length !== n) throw new RangeError('The grid is malformed. Reset the field.');
  if (g.start < 0 || g.start >= n || g.end < 0 || g.end >= n) throw new RangeError('Place both a start and an end cell.');
  if (g.start === g.end) throw new RangeError('Start and end must be different cells.');
  if (g.walls[g.start] || g.walls[g.end]) throw new RangeError('Start and end cannot be walls.');
}

export function newTraceArrays(n: number) {
  return {
    discoveredAt: new Int32Array(n).fill(-1),
    settledAt: new Int32Array(n).fill(-1),
    parent: new Int32Array(n).fill(-1),
    depth: new Int32Array(n).fill(-1),
  };
}

export function buildPath(parent: Int32Array, end: number): number[] {
  const path: number[] = [];
  let cur = end;
  const guard = new Set<number>();
  while (cur !== -1 && !guard.has(cur)) {
    guard.add(cur);
    path.unshift(cur);
    cur = parent[cur];
  }
  return path;
}

/* ---------------------------------------------------------------- mazes */

export function emptyGrid(rows = GRID_ROWS, cols = GRID_COLS): GridModel {
  const mid = Math.floor(rows / 2);
  return { rows, cols, walls: new Array(rows * cols).fill(false), start: mid * cols + 2, end: mid * cols + cols - 3 };
}

/** Perfect maze by randomized depth-first backtracking on odd coordinates, plus a few loops. */
export function backtrackerMaze(seed: number, rows = GRID_ROWS, cols = GRID_COLS): GridModel {
  const rng = mulberry32(seed);
  const walls = new Array(rows * cols).fill(true);
  const at = (r: number, c: number) => r * cols + c;
  const start: [number, number] = [1, 1];
  walls[at(1, 1)] = false;
  const stack: [number, number][] = [start];
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const options = shuffle(rng, [
      [-2, 0],
      [2, 0],
      [0, -2],
      [0, 2],
    ]).filter(([dr, dc]) => {
      const nr = r + dr;
      const nc = c + dc;
      return nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1 && walls[at(nr, nc)];
    });
    if (!options.length) {
      stack.pop();
      continue;
    }
    const [dr, dc] = options[0];
    walls[at(r + dr / 2, c + dc / 2)] = false;
    walls[at(r + dr, c + dc)] = false;
    stack.push([r + dr, c + dc]);
  }
  // Knock out a few extra walls so there are multiple routes (BFS vs A* becomes interesting).
  openLoops(rng, walls, rows, cols, Math.floor((rows * cols) / 40));
  return { rows, cols, walls, start: at(1, 1), end: at(rows - 2, cols - 2) };
}

function openLoops(rng: Rng, walls: boolean[], rows: number, cols: number, count: number) {
  let done = 0;
  for (let t = 0; t < count * 20 && done < count; t++) {
    const r = 1 + Math.floor(rng() * (rows - 2));
    const c = 1 + Math.floor(rng() * (cols - 2));
    const i = r * cols + c;
    if (!walls[i]) continue;
    const horiz = !walls[i - 1] && !walls[i + 1] && walls[i - cols] && walls[i + cols];
    const vert = !walls[i - cols] && !walls[i + cols] && walls[i - 1] && walls[i + 1];
    if (horiz || vert) {
      walls[i] = false;
      done++;
    }
  }
}

/** The "snake" corridor from the original Grid Trace visualizer. */
export function snakeMaze(rows = GRID_ROWS, cols = GRID_COLS): GridModel {
  const g = emptyGrid(rows, cols);
  let k = 0;
  for (let r = 2; r <= rows - 3; r += 2, k++) {
    if (k % 2 === 0) for (let c = 0; c <= cols - 3; c++) g.walls[r * cols + c] = true;
    else for (let c = 2; c <= cols - 1; c++) g.walls[r * cols + c] = true;
  }
  g.start = 0;
  g.end = rows * cols - 1;
  return g;
}

/** Random scatter of walls; carves an L-shaped corridor if the end would be unreachable. */
export function scatterGrid(seed: number, density = 0.28, rows = GRID_ROWS, cols = GRID_COLS): GridModel {
  const rng = mulberry32(seed);
  const g = emptyGrid(rows, cols);
  g.start = Math.floor(rows / 2) * cols + 1;
  g.end = Math.floor(rows / 2) * cols + cols - 2;
  for (let i = 0; i < g.walls.length; i++) if (i !== g.start && i !== g.end) g.walls[i] = rng() < density;
  if (!reachable(g)) {
    const [sr, sc] = rc(g, g.start);
    const [er, ec] = rc(g, g.end);
    for (let c = Math.min(sc, ec); c <= Math.max(sc, ec); c++) g.walls[sr * cols + c] = false;
    for (let r = Math.min(sr, er); r <= Math.max(sr, er); r++) g.walls[r * cols + ec] = false;
  }
  return g;
}

export function reachable(g: GridModel): boolean {
  const seen = new Uint8Array(g.walls.length);
  const q = [g.start];
  seen[g.start] = 1;
  while (q.length) {
    const u = q.shift()!;
    if (u === g.end) return true;
    for (const v of neighbours(g, u)) {
      if (!seen[v] && !g.walls[v]) {
        seen[v] = 1;
        q.push(v);
      }
    }
  }
  return false;
}
