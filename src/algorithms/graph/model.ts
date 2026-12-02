import type { BaseFrame } from '../../core/types';
import { mulberry32, randInt, shuffle } from '../../core/random';

export interface GNode {
  id: string; // also the label: A–Z
  x: number;
  y: number;
}
export interface GEdge {
  a: string;
  b: string;
  w: number;
}
export interface Graph {
  nodes: GNode[];
  edges: GEdge[];
}

export type NodeVis = 'idle' | 'frontier' | 'current' | 'done';
export type EdgeVis = 'idle' | 'examining' | 'tree' | 'nontree' | 'relaxed' | 'back';

export interface StructItem {
  label: string;
  sub?: string;
  stale?: boolean;
}

export interface GraphFrame extends BaseFrame {
  nodes: Record<string, NodeVis>;
  edges: Record<string, EdgeVis>;
  /** BFS level / Dijkstra distance shown in the node badge. */
  badge: Record<string, string>;
  parent: Record<string, string | null>;
  focus: string | null;
  structure: StructItem[];
  /** DFS discovery/finish times. */
  times: Record<string, [number | null, number | null]> | null;
  path: string[] | null;
}

export interface GraphResult {
  /** 0..1 spectrum position per reached node (depth, discovery order or distance). */
  shade: Record<string, number>;
  parent: Record<string, string | null>;
  dist: Record<string, number>;
  path: string[] | null;
  reached: number;
}

export const VIEW_W = 1000;
export const VIEW_H = 600;
export const MAX_NODES = 26;

export function edgeKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

/** Neighbours in ascending label order (textbook convention). */
export function adjacency(g: Graph): Map<string, { v: string; w: number }[]> {
  const adj = new Map<string, { v: string; w: number }[]>();
  for (const n of g.nodes) adj.set(n.id, []);
  for (const e of g.edges) {
    if (!adj.has(e.a) || !adj.has(e.b)) continue;
    adj.get(e.a)!.push({ v: e.b, w: e.w });
    adj.get(e.b)!.push({ v: e.a, w: e.w });
  }
  for (const list of adj.values()) list.sort((p, q) => (p.v < q.v ? -1 : p.v > q.v ? 1 : 0));
  return adj;
}

export function nextLabel(g: Graph): string | null {
  const used = new Set(g.nodes.map((n) => n.id));
  for (let i = 0; i < 26; i++) {
    const l = String.fromCharCode(65 + i);
    if (!used.has(l)) return l;
  }
  return null;
}

export function validateGraph(g: Graph, source: string | null, needsWeights: boolean): void {
  if (!source || !g.nodes.some((n) => n.id === source)) throw new RangeError('Choose an origin node first.');
  if (g.nodes.length > MAX_NODES) throw new RangeError(`Use at most ${MAX_NODES} nodes.`);
  const seen = new Set<string>();
  for (const e of g.edges) {
    if (e.a === e.b) throw new RangeError(`Remove the self-loop on ${e.a}.`);
    const k = edgeKey(e.a, e.b);
    if (seen.has(k)) throw new RangeError(`Edge ${e.a}–${e.b} appears twice.`);
    seen.add(k);
    if (needsWeights && (!Number.isInteger(e.w) || e.w < 0)) {
      throw new RangeError(`Dijkstra needs non-negative weights. Edge ${e.a}–${e.b} has weight ${e.w}.`);
    }
  }
}

/** Snapshot helper shared by graph generators. */
export class GraphRecorder {
  frames: GraphFrame[] = [];
  nodes: Record<string, NodeVis> = {};
  edges: Record<string, EdgeVis> = {};
  badge: Record<string, string> = {};
  parent: Record<string, string | null> = {};
  times: Record<string, [number | null, number | null]> | null = null;
  constructor(g: Graph) {
    for (const n of g.nodes) {
      this.nodes[n.id] = 'idle';
      this.parent[n.id] = null;
    }
    for (const e of g.edges) this.edges[edgeKey(e.a, e.b)] = 'idle';
  }
  snap(line: number, note: string, tone: GraphFrame['tone'], focus: string | null, structure: StructItem[], extra: { examining?: [string, string]; path?: string[] | null } = {}) {
    const edges = { ...this.edges };
    if (extra.examining) {
      const k = edgeKey(extra.examining[0], extra.examining[1]);
      if (edges[k] === 'idle' || edges[k] === 'nontree') edges[k] = 'examining';
    }
    this.frames.push({
      line,
      note,
      tone,
      nodes: { ...this.nodes },
      edges,
      badge: { ...this.badge },
      parent: { ...this.parent },
      focus,
      structure: structure.map((s) => ({ ...s })),
      times: this.times ? Object.fromEntries(Object.entries(this.times).map(([k, v]) => [k, [v[0], v[1]]])) : null,
      path: extra.path ?? null,
    });
  }
  /** Highlight the tree path source → target in a final frame. */
  pathTo(target: string): string[] {
    const path: string[] = [];
    let cur: string | null = target;
    const guard = new Set<string>();
    while (cur !== null && !guard.has(cur)) {
      guard.add(cur);
      path.unshift(cur);
      cur = this.parent[cur];
    }
    return path;
  }
}

/* --------------------------------------------------------------- presets */

/** The 9-node network from the original "Signal Relay" BFS visualizer. */
export function sampleGraph(): Graph {
  const pos: Record<string, [number, number]> = {
    A: [120, 300], B: [290, 150], C: [290, 450], D: [470, 80], E: [470, 300],
    F: [470, 520], G: [650, 190], H: [650, 410], I: [830, 300],
  };
  const links: [string, string, number][] = [
    ['A', 'B', 4], ['A', 'C', 2], ['A', 'E', 7], ['B', 'D', 5], ['B', 'E', 1], ['C', 'E', 3],
    ['C', 'F', 6], ['E', 'G', 4], ['E', 'H', 2], ['D', 'G', 3], ['F', 'H', 1], ['G', 'I', 2], ['H', 'I', 6],
  ];
  return {
    nodes: Object.entries(pos).map(([id, [x, y]]) => ({ id, x, y })),
    edges: links.map(([a, b, w]) => ({ a, b, w })),
  };
}

/** Random connected graph: a random spanning tree plus extra edges, laid out on a jittered grid. */
export function randomGraph(seed: number): Graph {
  const rng = mulberry32(seed);
  const n = randInt(rng, 9, 12);
  const cols = 4;
  const rows = Math.ceil(n / cols);
  const cells = shuffle(rng, Array.from({ length: cols * rows }, (_, i) => i)).slice(0, n);
  const nodes: GNode[] = cells
    .sort((a, b) => a - b)
    .map((cell, i) => {
      const c = cell % cols;
      const r = Math.floor(cell / cols);
      return {
        id: String.fromCharCode(65 + i),
        x: Math.round(130 + c * (740 / (cols - 1)) + (rng() - 0.5) * 90),
        y: Math.round(95 + r * (410 / Math.max(1, rows - 1)) + (rng() - 0.5) * 70),
      };
    });
  const edges: GEdge[] = [];
  const has = new Set<string>();
  const add = (a: string, b: string) => {
    const k = edgeKey(a, b);
    if (a === b || has.has(k)) return;
    has.add(k);
    edges.push({ a, b, w: randInt(rng, 1, 9) });
  };
  const dist = (a: GNode, b: GNode) => Math.hypot(a.x - b.x, a.y - b.y);
  // Spanning tree: connect each node to its nearest already-placed node (keeps edges short and readable).
  const order = shuffle(rng, nodes);
  for (let i = 1; i < order.length; i++) {
    let best = order[0];
    for (let j = 0; j < i; j++) if (dist(order[i], order[j]) < dist(order[i], best)) best = order[j];
    add(order[i].id, best.id);
  }
  // Extra edges between near neighbours create cycles.
  const extra = Math.floor(n * 0.5);
  for (let t = 0; t < extra * 4 && edges.length < n - 1 + extra; t++) {
    const a = nodes[randInt(rng, 0, n - 1)];
    const near = nodes.filter((b) => b.id !== a.id).sort((p, q) => dist(a, p) - dist(a, q)).slice(0, 3);
    add(a.id, near[randInt(rng, 0, near.length - 1)].id);
  }
  return { nodes, edges };
}
