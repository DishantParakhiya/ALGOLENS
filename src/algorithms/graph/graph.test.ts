import { describe, expect, it } from 'vitest';
import { mulberry32, randInt } from '../../core/random';
import { bfs } from './bfs';
import { dfs, dfsTimes } from './dfs';
import { dijkstra } from './dijkstra';
import { adjacency, randomGraph, sampleGraph, type Graph } from './model';

/** Random (possibly disconnected) graph for property tests. */
function looseGraph(seed: number): Graph {
  const rng = mulberry32(seed);
  const n = randInt(rng, 2, 14);
  const nodes = Array.from({ length: n }, (_, i) => ({ id: String.fromCharCode(65 + i), x: 0, y: 0 }));
  const edges: Graph['edges'] = [];
  const seen = new Set<string>();
  const m = randInt(rng, 0, n * 2);
  for (let t = 0; t < m; t++) {
    const a = randInt(rng, 0, n - 1);
    const b = randInt(rng, 0, n - 1);
    if (a === b) continue;
    const k = Math.min(a, b) + ',' + Math.max(a, b);
    if (seen.has(k)) continue;
    seen.add(k);
    edges.push({ a: nodes[a].id, b: nodes[b].id, w: randInt(rng, 0, 20) });
  }
  return { nodes, edges };
}

function refBfs(g: Graph, s: string) {
  const adj = adjacency(g);
  const d: Record<string, number> = {};
  for (const n of g.nodes) d[n.id] = Infinity;
  d[s] = 0;
  const q = [s];
  while (q.length) {
    const u = q.shift()!;
    for (const { v } of adj.get(u)!) if (d[v] === Infinity) {
      d[v] = d[u] + 1;
      q.push(v);
    }
  }
  return d;
}

function bellmanFord(g: Graph, s: string) {
  const d: Record<string, number> = {};
  for (const n of g.nodes) d[n.id] = Infinity;
  d[s] = 0;
  for (let i = 0; i < g.nodes.length; i++) {
    for (const e of g.edges) {
      if (d[e.a] + e.w < d[e.b]) d[e.b] = d[e.a] + e.w;
      if (d[e.b] + e.w < d[e.a]) d[e.a] = d[e.b] + e.w;
    }
  }
  return d;
}

describe('BFS', () => {
  it('computes the same hop distances as a reference BFS on 300 graphs', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const g = looseGraph(seed);
      const t = bfs(g, 'A', null);
      expect(t.result.dist).toEqual(refBfs(g, 'A'));
    }
  });
  it('returns a shortest path whose length equals d[target]', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const g = randomGraph(seed);
      const target = g.nodes[g.nodes.length - 1].id;
      const t = bfs(g, 'A', target);
      expect(t.result.path![0]).toBe('A');
      expect(t.result.path!.length - 1).toBe(t.result.dist[target]);
    }
  });
  it('reports an unreachable target', () => {
    const g: Graph = { nodes: [{ id: 'A', x: 0, y: 0 }, { id: 'B', x: 0, y: 0 }], edges: [] };
    const t = bfs(g, 'A', 'B');
    expect(t.result.path).toBeNull();
    expect(t.frames[t.frames.length - 1].tone).toBe('fail');
  });
});

describe('DFS', () => {
  it('visits exactly the reachable set and its timestamps satisfy the parenthesis theorem', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const g = looseGraph(seed);
      const t = dfs(g, 'A', null);
      const ref = refBfs(g, 'A');
      const times = dfsTimes(t)!;
      const reached = Object.keys(ref).filter((k) => ref[k] !== Infinity);
      expect(t.result.reached).toBe(reached.length);
      const all: number[] = [];
      for (const u of reached) {
        const [d, f] = times[u];
        expect(d).not.toBeNull();
        expect(f).not.toBeNull();
        expect(d!).toBeLessThan(f!);
        all.push(d!, f!);
      }
      // Timestamps are exactly 1..2k.
      expect(all.sort((a, b) => a - b)).toEqual(Array.from({ length: 2 * reached.length }, (_, i) => i + 1));
      // Intervals are either nested or disjoint.
      for (const u of reached) for (const v of reached) {
        if (u === v) continue;
        const [du, fu] = times[u];
        const [dv, fv] = times[v];
        const disjoint = fu! < dv! || fv! < du!;
        const nested = (du! < dv! && fv! < fu!) || (dv! < du! && fu! < fv!);
        expect(disjoint || nested).toBe(true);
      }
    }
  });
  it('visits neighbours in ascending label order on the sample network', () => {
    const t = dfs(sampleGraph(), 'A', null);
    const times = dfsTimes(t)!;
    const order = Object.entries(times).sort((a, b) => a[1][0]! - b[1][0]!).map(([k]) => k);
    expect(order).toEqual(['A', 'B', 'D', 'G', 'E', 'C', 'F', 'H', 'I']);
  });
});

describe('Dijkstra', () => {
  it('matches Bellman-Ford on 300 random weighted graphs (weights 0–20)', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const g = looseGraph(seed);
      const t = dijkstra(g, 'A', null);
      expect(t.result.dist).toEqual(bellmanFord(g, 'A'));
    }
  });
  it('produces a path whose weight equals the distance', () => {
    const g = sampleGraph();
    const t = dijkstra(g, 'A', 'I');
    const path = t.result.path!;
    let total = 0;
    for (let i = 1; i < path.length; i++) {
      total += g.edges.find((e) => (e.a === path[i - 1] && e.b === path[i]) || (e.b === path[i - 1] && e.a === path[i]))!.w;
    }
    expect(total).toBe(t.result.dist.I);
    // Hand-worked: d = {A0, C2, B4, E5, H7, F8, D9, G9, I11}.
    expect(t.result.dist).toEqual({ A: 0, B: 4, C: 2, D: 9, E: 5, F: 8, G: 9, H: 7, I: 11 });
  });
  it('rejects negative weights', () => {
    const g = sampleGraph();
    g.edges[0].w = -2;
    expect(() => dijkstra(g, 'A', null)).toThrow(/non-negative/);
  });
});
