import type { Trace } from '../../core/types';
import { adjacency, edgeKey, GraphRecorder, validateGraph, type Graph, type GraphFrame, type GraphResult } from './model';

/**
 * Dijkstra with a binary min-heap and lazy deletion: decrease-key is done by inserting a new
 * entry; outdated entries are skipped when extracted. Requires non-negative weights.
 */
export const DIJKSTRA_PSEUDO = [
  'procedure Dijkstra(G, w, s)',
  '  for each vertex v: d[v] ← ∞; π[v] ← nil',
  '  d[s] ← 0; Q ← min-heap {(0, s)}',
  '  while Q is not empty',
  '    (k, u) ← extractMin(Q)',
  '    if u is settled: continue       // outdated entry',
  '    settle u                         // d[u] is now final',
  '    for each v in Adj[u]',
  '      if d[u] + w(u, v) < d[v]',
  '        d[v] ← d[u] + w(u, v); π[v] ← u',
  '        insert(Q, (d[v], v))         // decrease-key',
];
const L = { init: 2, start: 3, loop: 4, extract: 5, stale: 6, settle: 7, each: 8, test: 9, relax: 10, insert: 11 };

interface Entry {
  k: number;
  v: string;
  seq: number;
}

/** Binary min-heap ordered by (key, label, insertion order) for deterministic ties. */
class MinHeap {
  a: Entry[] = [];
  private less(x: Entry, y: Entry) {
    if (x.k !== y.k) return x.k < y.k;
    if (x.v !== y.v) return x.v < y.v;
    return x.seq < y.seq;
  }
  push(e: Entry) {
    const a = this.a;
    a.push(e);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(a[i], a[p])) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }
  pop(): Entry | undefined {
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
        if (l < a.length && this.less(a[l], a[m])) m = l;
        if (r < a.length && this.less(a[r], a[m])) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
  get size() {
    return this.a.length;
  }
}

export function dijkstra(g: Graph, source: string | null, target: string | null): Trace<GraphFrame, GraphResult> {
  validateGraph(g, source, true);
  const s = source!;
  const adj = adjacency(g);
  const r = new GraphRecorder(g);
  const d: Record<string, number> = {};
  const settled = new Set<string>();
  for (const n of g.nodes) {
    d[n.id] = Infinity;
    r.badge[n.id] = '∞';
  }
  const Q = new MinHeap();
  let seq = 0;
  const pq = () =>
    Q.a
      .slice()
      .sort((x, y) => x.k - y.k || (x.v < y.v ? -1 : x.v > y.v ? 1 : x.seq - y.seq))
      .map((e) => ({ label: e.v, sub: String(e.k), stale: settled.has(e.v) || e.k > d[e.v] }));

  r.snap(L.init, `Every distance starts at ∞. Edge weights are the numbers on the links.`, 'info', null, []);
  d[s] = 0;
  r.badge[s] = '0';
  r.nodes[s] = 'frontier';
  Q.push({ k: 0, v: s, seq: seq++ });
  r.snap(L.start, `d[${s}] = 0. Put (0, ${s}) in the priority queue.`, 'write', s, pq());

  while (Q.size) {
    const { k, v: u } = Q.pop()!;
    if (settled.has(u)) {
      r.snap(L.stale, `Extract (${k}, ${u}), but ${u} is already settled with d = ${d[u]}. Discard this outdated entry.`, 'info', u, pq());
      continue;
    }
    settled.add(u);
    r.nodes[u] = 'current';
    r.snap(L.settle, `Extract (${k}, ${u}): the smallest tentative distance. d[${u}] = ${d[u]} is now final.`, 'settle', u, pq());
    for (const { v, w } of adj.get(u)!) {
      const key = edgeKey(u, v);
      if (settled.has(v)) {
        r.snap(L.each, `${v} is already settled — its distance cannot improve.`, 'compare', u, pq(), { examining: [u, v] });
        continue;
      }
      const cand = d[u] + w;
      const better = cand < d[v];
      r.snap(
        L.test,
        `Edge ${u}–${v} (w = ${w}): d[${u}] + ${w} = ${cand} ${better ? '<' : '≥'} d[${v}] = ${d[v] === Infinity ? '∞' : d[v]}${better ? '.' : '. No improvement.'}`,
        'compare',
        u,
        pq(),
        { examining: [u, v] },
      );
      if (better) {
        const oldParent = r.parent[v];
        if (oldParent !== null) r.edges[edgeKey(oldParent, v)] = 'nontree';
        d[v] = cand;
        r.parent[v] = u;
        r.badge[v] = String(cand);
        r.nodes[v] = 'frontier';
        r.edges[key] = 'relaxed';
        Q.push({ k: cand, v, seq: seq++ });
        r.snap(L.insert, `Relax: d[${v}] ← ${cand}, π[${v}] ← ${u}. Insert (${cand}, ${v}) into the queue.`, 'write', v, pq());
        r.edges[key] = 'tree';
      }
    }
    r.nodes[u] = 'done';
  }

  const reached = settled.size;
  const finite = Object.values(d).filter(Number.isFinite);
  const maxD = Math.max(0, ...finite);
  const shade: Record<string, number> = {};
  for (const [id, dv] of Object.entries(d)) if (Number.isFinite(dv)) shade[id] = maxD ? dv / maxD : 0;

  let path: string[] | null = null;
  if (target && target !== s) {
    if (Number.isFinite(d[target])) {
      path = r.pathTo(target);
      r.snap(0, `Shortest path ${s} → ${target}: ${path.join(' → ')}, total weight ${d[target]}.`, 'success', target, [], { path });
    } else {
      r.snap(0, `${target} is unreachable from ${s}: its distance stays ∞.`, 'fail', null, []);
    }
  } else {
    r.snap(0, `Queue empty. All ${reached} reachable vertices have final shortest distances.`, 'success', null, []);
  }
  return { frames: r.frames, result: { shade, parent: { ...r.parent }, dist: d, path, reached } };
}
