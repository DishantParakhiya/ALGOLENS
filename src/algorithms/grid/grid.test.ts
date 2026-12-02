import { describe, expect, it } from 'vitest';
import { aStar, gridBfs } from './search';
import { backtrackerMaze, emptyGrid, neighbours, reachable, scatterGrid, snakeMaze, type GridModel } from './model';

function refDistance(g: GridModel): number {
  const d = new Int32Array(g.walls.length).fill(-1);
  d[g.start] = 0;
  const q = [g.start];
  while (q.length) {
    const u = q.shift()!;
    if (u === g.end) return d[u];
    for (const v of neighbours(g, u)) if (!g.walls[v] && d[v] === -1) {
      d[v] = d[u] + 1;
      q.push(v);
    }
  }
  return -1;
}

function validPath(g: GridModel, path: number[]) {
  expect(path[0]).toBe(g.start);
  expect(path[path.length - 1]).toBe(g.end);
  for (let i = 1; i < path.length; i++) {
    expect(g.walls[path[i]]).toBe(false);
    expect(neighbours(g, path[i - 1])).toContain(path[i]);
  }
}

describe('grid search', () => {
  const grids: GridModel[] = [];
  for (let s = 1; s <= 150; s++) grids.push(backtrackerMaze(s), scatterGrid(s, 0.2 + (s % 5) * 0.06));
  grids.push(snakeMaze(), emptyGrid());

  it('BFS finds a shortest path on every maze', () => {
    for (const g of grids) {
      const t = gridBfs(g);
      const ref = refDistance(g);
      if (ref === -1) expect(t.path).toBeNull();
      else {
        validPath(g, t.path!);
        expect(t.path!.length - 1).toBe(ref);
      }
    }
  });

  it('A* (Manhattan, consistent) is optimal and never expands more cells than BFS', () => {
    for (const g of grids) {
      const a = aStar(g);
      const b = gridBfs(g);
      const ref = refDistance(g);
      if (ref === -1) expect(a.path).toBeNull();
      else {
        validPath(g, a.path!);
        expect(a.path!.length - 1).toBe(ref);
        expect(a.explored).toBeLessThanOrEqual(b.explored);
      }
    }
  });

  it('maze generators always connect start and end', () => {
    for (let s = 1; s <= 200; s++) {
      expect(reachable(backtrackerMaze(s))).toBe(true);
      expect(reachable(scatterGrid(s, 0.45))).toBe(true);
    }
  });

  it('reports a sealed goal as unreachable', () => {
    const g = emptyGrid();
    for (const v of neighbours(g, g.end)) g.walls[v] = true;
    expect(gridBfs(g).path).toBeNull();
    expect(aStar(g).path).toBeNull();
  });

  it('every frame index stamp is consistent: discovered no later than settled', () => {
    const g = backtrackerMaze(7);
    for (const t of [gridBfs(g), aStar(g)]) {
      for (let i = 0; i < g.walls.length; i++) {
        if (t.settledAt[i] !== -1) expect(t.discoveredAt[i]).toBeLessThanOrEqual(t.settledAt[i]);
      }
    }
  });
});
