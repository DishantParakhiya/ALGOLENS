import { buildPath, cellName, GridModel, GridTrace, GridFrame, neighbours, newTraceArrays, rc, validateGrid } from './model';

/* ------------------------------------------------------------------- BFS */

export const GRID_BFS_PSEUDO = [
  'procedure gridBFS(start, goal)',
  '  Q ← [start]; seen ← {start}',
  '  while Q is not empty',
  '    u ← dequeue(Q)',
  '    if u = goal: return path to u',
  '    for each neighbour v of u (N, E, S, W)',
  '      if v is open and v ∉ seen',
  '        seen ← seen ∪ {v}; parent[v] ← u',
  '        enqueue(Q, v)',
  '  return "no path"',
];

export function gridBfs(g: GridModel): GridTrace {
  validateGrid(g);
  const n = g.rows * g.cols;
  const t = newTraceArrays(n);
  const frames: GridFrame[] = [];
  const push = (f: Omit<GridFrame, 'scores' | 'openTop'>) => frames.push({ ...f, scores: null, openTop: null });

  push({ line: 2, note: `Start at ${cellName(g, g.start)}. BFS expands in rings: every cell at distance d before any at d + 1.`, tone: 'info', current: null, frontier: 1, explored: 0 });
  t.discoveredAt[g.start] = 0;
  t.depth[g.start] = 0;
  const Q = [g.start];
  let head = 0;
  let explored = 0;
  let found = false;

  while (head < Q.length) {
    const u = Q[head++];
    const fi = frames.length;
    t.settledAt[u] = fi;
    explored++;
    if (u === g.end) {
      push({ line: 5, note: `Dequeue ${cellName(g, u)} — it is the goal, at distance ${t.depth[u]}.`, tone: 'success', current: u, frontier: Q.length - head, explored });
      found = true;
      break;
    }
    const added: string[] = [];
    let blocked = 0;
    for (const v of neighbours(g, u)) {
      if (g.walls[v]) {
        blocked++;
        continue;
      }
      if (t.discoveredAt[v] !== -1) continue;
      t.discoveredAt[v] = fi;
      t.parent[v] = u;
      t.depth[v] = t.depth[u] + 1;
      Q.push(v);
      added.push(cellName(g, v));
    }
    const note = added.length
      ? `Expand ${cellName(g, u)} (distance ${t.depth[u]}): enqueue ${added.join(', ')}.`
      : blocked
        ? `Expand ${cellName(g, u)}: every open neighbour is already seen${blocked ? `; ${blocked} wall${blocked === 1 ? '' : 's'}` : ''}.`
        : `Expand ${cellName(g, u)}: nothing new to add.`;
    push({ line: added.length ? 9 : 7, note, tone: added.length ? 'write' : 'compare', current: u, frontier: Q.length - head, explored });
  }

  return finishTrace(g, t, frames, found, explored, 'BFS');
}

/* -------------------------------------------------------------------- A* */

export const ASTAR_PSEUDO = [
  'procedure aStar(start, goal)',
  '  g[start] ← 0; open ← {start} ordered by f = g + h',
  '  while open is not empty',
  '    u ← cell in open with lowest f (ties: lowest h)',
  '    if u = goal: return path to u',
  '    move u from open to closed',
  '    for each neighbour v of u (N, E, S, W)',
  '      if v is a wall or v ∈ closed: skip',
  '      if g[u] + 1 < g[v]',
  '        g[v] ← g[u] + 1; parent[v] ← u',
  '        f[v] ← g[v] + h(v)     // h = Manhattan distance to goal',
  '        add v to open (or update it)',
  '  return "no path"',
];

interface OpenEntry {
  f: number;
  h: number;
  seq: number;
  cell: number;
}

function lessEntry(a: OpenEntry, b: OpenEntry) {
  if (a.f !== b.f) return a.f < b.f;
  if (a.h !== b.h) return a.h < b.h;
  return a.seq < b.seq;
}

class OpenHeap {
  a: OpenEntry[] = [];
  push(e: OpenEntry) {
    const a = this.a;
    a.push(e);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!lessEntry(a[i], a[p])) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }
  pop(): OpenEntry | undefined {
    const a = this.a;
    if (!a.length) return undefined;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && lessEntry(a[l], a[m])) m = l;
        if (r < a.length && lessEntry(a[r], a[m])) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
}

export function aStar(g: GridModel): GridTrace {
  validateGrid(g);
  const n = g.rows * g.cols;
  const t = newTraceArrays(n);
  const frames: GridFrame[] = [];
  const [er, ec] = rc(g, g.end);
  const h = (i: number) => {
    const [r, c] = rc(g, i);
    return Math.abs(r - er) + Math.abs(c - ec);
  };
  const gScore = new Int32Array(n).fill(0x3fffffff);
  const closed = new Uint8Array(n);
  const open = new OpenHeap();
  let openCount = 0;
  const inOpen = new Uint8Array(n);
  let seq = 0;

  const openTop = () =>
    open.a
      .filter((e) => !closed[e.cell] && e.f === gScore[e.cell] + h(e.cell))
      .sort((a, b) => (lessEntry(a, b) ? -1 : 1))
      .slice(0, 5)
      .map((e) => ({ cell: e.cell, f: e.f, g: gScore[e.cell], h: e.h }));

  gScore[g.start] = 0;
  t.depth[g.start] = 0;
  t.discoveredAt[g.start] = 0;
  open.push({ f: h(g.start), h: h(g.start), seq: seq++, cell: g.start });
  inOpen[g.start] = 1;
  openCount = 1;
  frames.push({
    line: 2,
    note: `Start at ${cellName(g, g.start)}: g = 0, h = ${h(g.start)} (Manhattan distance to the goal), so f = ${h(g.start)}.`,
    tone: 'info',
    current: null,
    frontier: 1,
    explored: 0,
    scores: { g: 0, h: h(g.start), f: h(g.start) },
    openTop: openTop(),
  });

  let explored = 0;
  let found = false;
  for (;;) {
    const e = open.pop();
    if (!e) break;
    const u = e.cell;
    if (closed[u] || e.f !== gScore[u] + h(u)) continue; // outdated entry (lazy update)
    inOpen[u] = 0;
    openCount--;
    const fi = frames.length;
    closed[u] = 1;
    t.settledAt[u] = fi;
    explored++;
    const sc = { g: gScore[u], h: h(u), f: gScore[u] + h(u) };
    if (u === g.end) {
      frames.push({ line: 5, note: `Pop ${cellName(g, u)} with f = ${sc.f}: it is the goal. Path length ${sc.g}.`, tone: 'success', current: u, frontier: openCount, explored, scores: sc, openTop: openTop() });
      found = true;
      break;
    }
    const improved: string[] = [];
    for (const v of neighbours(g, u)) {
      if (g.walls[v] || closed[v]) continue;
      const cand = gScore[u] + 1;
      if (cand < gScore[v]) {
        gScore[v] = cand;
        t.parent[v] = u;
        t.depth[v] = cand;
        if (t.discoveredAt[v] === -1) t.discoveredAt[v] = fi;
        if (!inOpen[v]) {
          inOpen[v] = 1;
          openCount++;
        }
        open.push({ f: cand + h(v), h: h(v), seq: seq++, cell: v });
        improved.push(`${cellName(g, v)} f=${cand + h(v)}`);
      }
    }
    frames.push({
      line: improved.length ? 12 : 8,
      note: improved.length
        ? `Expand ${cellName(g, u)} (g ${sc.g} + h ${sc.h} = f ${sc.f}). Open: ${improved.join(', ')}.`
        : `Expand ${cellName(g, u)} (f ${sc.f}): no neighbour improves.`,
      tone: improved.length ? 'write' : 'compare',
      current: u,
      frontier: openCount,
      explored,
      scores: sc,
      openTop: openTop(),
    });
  }
  return finishTrace(g, t, frames, found, explored, 'A*');
}

/* --------------------------------------------------------------- shared */

function finishTrace(
  g: GridModel,
  t: ReturnType<typeof newTraceArrays>,
  frames: GridFrame[],
  found: boolean,
  explored: number,
  name: string,
): GridTrace {
  let maxDepth = 0;
  for (let i = 0; i < t.depth.length; i++) if (t.settledAt[i] !== -1 && t.depth[i] > maxDepth) maxDepth = t.depth[i];
  let path: number[] | null = null;
  if (found) {
    path = buildPath(t.parent, g.end);
    frames.push({
      line: 5,
      note: `${name} found a shortest route of ${path.length - 1} steps, expanding ${explored} cell${explored === 1 ? '' : 's'}.`,
      tone: 'success',
      current: null,
      frontier: frames[frames.length - 1].frontier,
      explored,
      scores: null,
      openTop: null,
    });
  } else {
    frames.push({
      line: name === 'BFS' ? 10 : 13,
      note: `Nothing left to explore: the goal is sealed off by walls. ${explored} cells were reachable.`,
      tone: 'fail',
      current: null,
      frontier: 0,
      explored,
      scores: null,
      openTop: null,
    });
  }
  return { frames, ...t, maxDepth, path, pathFrame: frames.length - 1, explored };
}
