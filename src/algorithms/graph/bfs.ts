import type { Trace } from '../../core/types';
import { adjacency, edgeKey, GraphRecorder, validateGraph, type Graph, type GraphFrame, type GraphResult } from './model';

/** CLRS BFS on an undirected graph; neighbours in ascending label order. */
export const BFS_PSEUDO = [
  'procedure BFS(G, s)',
  '  for each vertex u: color[u] ← white; d[u] ← ∞; π[u] ← nil',
  '  color[s] ← gray; d[s] ← 0; Q ← [s]',
  '  while Q is not empty',
  '    u ← dequeue(Q)',
  '    for each v in Adj[u]',
  '      if color[v] = white',
  '        color[v] ← gray; d[v] ← d[u] + 1; π[v] ← u',
  '        enqueue(Q, v)',
  '    color[u] ← black',
];
const L = { init: 2, start: 3, loop: 4, deq: 5, each: 6, test: 7, disc: 8, enq: 9, done: 10 };

export function bfs(g: Graph, source: string | null, target: string | null): Trace<GraphFrame, GraphResult> {
  validateGraph(g, source, false);
  const s = source!;
  const adj = adjacency(g);
  const r = new GraphRecorder(g);
  const d: Record<string, number> = {};
  for (const n of g.nodes) d[n.id] = Infinity;
  const Q: string[] = [];
  const q = () => Q.map((id) => ({ label: id, sub: `d=${d[id]}` }));

  r.snap(L.init, `Every vertex starts white (unseen) with distance ∞.`, 'info', null, []);
  d[s] = 0;
  r.nodes[s] = 'frontier';
  r.badge[s] = '0';
  Q.push(s);
  r.snap(L.start, `Origin ${s} is discovered at distance 0 and enters the queue.`, 'write', s, q());

  while (Q.length) {
    const u = Q.shift()!;
    r.nodes[u] = 'current';
    r.snap(L.deq, `Dequeue ${u} (distance ${d[u]}). Look at its neighbours${adj.get(u)!.length ? ': ' + adj.get(u)!.map((x) => x.v).join(', ') : ' — it has none'}.`, 'info', u, q());
    for (const { v } of adj.get(u)!) {
      if (r.nodes[v] === 'idle') {
        r.snap(L.test, `${v} is white: not seen before.`, 'compare', u, q(), { examining: [u, v] });
        d[v] = d[u] + 1;
        r.parent[v] = u;
        r.nodes[v] = 'frontier';
        r.badge[v] = String(d[v]);
        r.edges[edgeKey(u, v)] = 'tree';
        Q.push(v);
        r.snap(L.enq, `Discover ${v}: d[${v}] = ${d[v]}, π[${v}] = ${u}. Enqueue it.`, 'write', u, q());
      } else {
        const k = edgeKey(u, v);
        r.snap(L.test, `${v} is already ${r.nodes[v] === 'done' ? 'black (finished)' : 'gray (in the queue)'} — skip it.`, 'compare', u, q(), { examining: [u, v] });
        if (r.edges[k] === 'idle') r.edges[k] = 'nontree';
      }
    }
    r.nodes[u] = 'done';
    r.snap(L.done, `${u} is finished (black).`, 'settle', u, q());
  }

  const reached = Object.values(d).filter(Number.isFinite).length;
  const maxD = Math.max(0, ...Object.values(d).filter(Number.isFinite));
  const shade: Record<string, number> = {};
  for (const [id, dv] of Object.entries(d)) if (Number.isFinite(dv)) shade[id] = maxD ? dv / maxD : 0;

  let path: string[] | null = null;
  if (target && target !== s) {
    if (Number.isFinite(d[target])) {
      path = r.pathTo(target);
      r.snap(0, `Shortest path ${s} → ${target}: ${path.join(' → ')} (${d[target]} edge${d[target] === 1 ? '' : 's'}). Follow π back from ${target}.`, 'success', target, [], { path });
    } else {
      r.snap(0, `Queue empty. ${target} was never discovered: there is no path from ${s}.`, 'fail', null, []);
    }
  } else {
    r.snap(0, `Queue empty. Reached ${reached} of ${g.nodes.length} vertices; the blue-to-green colours are the distance rings.`, 'success', null, []);
  }
  return { frames: r.frames, result: { shade, parent: { ...r.parent }, dist: d, path, reached } };
}
