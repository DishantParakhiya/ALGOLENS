import type { Trace } from '../../core/types';
import { adjacency, edgeKey, GraphRecorder, validateGraph, type Graph, type GraphFrame, type GraphResult } from './model';

/** CLRS DFS-VISIT from a single source with discovery/finish timestamps. */
export const DFS_PSEUDO = [
  'procedure DFS(G, s)',
  '  for each vertex u: color[u] ← white; π[u] ← nil',
  '  time ← 0',
  '  DFS-Visit(s)',
  'procedure DFS-Visit(u)',
  '  time ← time + 1; d[u] ← time; color[u] ← gray',
  '  for each v in Adj[u]',
  '    if color[v] = white',
  '      π[v] ← u',
  '      DFS-Visit(v)',
  '  color[u] ← black',
  '  time ← time + 1; f[u] ← time',
];
const L = { init: 2, time: 3, call: 4, visit: 6, each: 7, test: 8, parent: 9, recurse: 10, black: 11, finish: 12 };

export function dfs(g: Graph, source: string | null, target: string | null): Trace<GraphFrame, GraphResult> {
  validateGraph(g, source, false);
  const s = source!;
  const adj = adjacency(g);
  const r = new GraphRecorder(g);
  r.times = {};
  for (const n of g.nodes) r.times[n.id] = [null, null];
  let time = 0;
  let order = 0;
  const discoveryOrder: Record<string, number> = {};
  const stack: string[] = []; // call stack, bottom → top
  const st = () => stack.slice().reverse().map((u) => ({ label: `DFS-Visit(${u})`, sub: `d=${r.times![u][0]}` }));
  let stopped = false;

  r.snap(L.init, `All vertices start white (undiscovered). Explore as deep as possible before backing up.`, 'info', null, []);

  const visit = (u: string): void => {
    stack.push(u);
    time++;
    r.times![u][0] = time;
    discoveryOrder[u] = order++;
    r.nodes[u] = 'current';
    r.badge[u] = `${time}/`;
    r.snap(L.visit, `Discover ${u} at time ${time}; it turns gray and is pushed on the call stack.`, 'write', u, st());
    if (target && u === target && u !== s) {
      stopped = true;
      return;
    }
    for (const { v } of adj.get(u)!) {
      if (stopped) return;
      const k = edgeKey(u, v);
      if (r.nodes[v] === 'idle') {
        r.snap(L.test, `Edge ${u}–${v}: ${v} is white, so go deeper.`, 'compare', u, st(), { examining: [u, v] });
        r.parent[v] = u;
        r.edges[k] = 'tree';
        r.nodes[u] = 'frontier';
        r.snap(L.recurse, `π[${v}] = ${u}. Call DFS-Visit(${v}); ${u} waits on the stack.`, 'info', v, st());
        visit(v);
        if (stopped) return;
        r.nodes[u] = 'current';
        r.snap(L.each, `Back in ${u} after finishing ${v}. Continue with ${u}’s next neighbour.`, 'info', u, st());
      } else if (r.nodes[v] !== 'done' && r.parent[u] !== v) {
        if (r.edges[k] === 'idle') r.edges[k] = 'back';
        r.snap(L.test, `Edge ${u}–${v}: ${v} is gray (an ancestor on the stack). This is a back edge — it closes a cycle.`, 'compare', u, st(), { examining: [u, v] });
      } else {
        r.snap(L.test, `Edge ${u}–${v}: ${v} is ${r.parent[u] === v ? 'the parent we came from' : 'already black'} — skip.`, 'compare', u, st(), { examining: [u, v] });
      }
    }
    if (stopped) return;
    r.nodes[u] = 'done';
    r.snap(L.black, `All of ${u}’s neighbours are explored. ${u} turns black.`, 'settle', u, st());
    time++;
    r.times![u][1] = time;
    r.badge[u] = `${r.times![u][0]}/${time}`;
    stack.pop();
    r.snap(L.finish, `f[${u}] = ${time}. Pop DFS-Visit(${u}) from the call stack.`, 'settle', stack[stack.length - 1] ?? u, st());
  };

  r.snap(L.time, `time ← 0. Start at ${s}.`, 'info', s, []);
  visit(s);

  const reachedIds = Object.keys(discoveryOrder);
  const shade: Record<string, number> = {};
  const denom = Math.max(1, reachedIds.length - 1);
  for (const id of reachedIds) shade[id] = discoveryOrder[id] / denom;

  let path: string[] | null = null;
  if (target && target !== s) {
    if (stopped) {
      path = r.pathTo(target);
      r.snap(0, `Reached ${target} via ${path.join(' → ')}. DFS finds a path, but not necessarily the shortest one.`, 'success', target, st(), { path });
    } else {
      r.snap(0, `DFS from ${s} finished without reaching ${target}: no path exists.`, 'fail', null, []);
    }
  } else {
    r.snap(0, `DFS complete. Each badge shows discovery/finish time; nested intervals mirror the call structure.`, 'success', null, []);
  }
  const dist: Record<string, number> = {};
  for (const n of g.nodes) dist[n.id] = r.times[n.id][0] ?? Infinity;
  return { frames: r.frames, result: { shade, parent: { ...r.parent }, dist, path, reached: reachedIds.length } };
}

/** Exposed for tests: discovery/finish times of the final frame. */
export function dfsTimes(t: Trace<GraphFrame, GraphResult>) {
  return t.frames[t.frames.length - 1].times;
}
