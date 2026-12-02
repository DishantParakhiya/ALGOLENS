import { useCallback, useMemo, useRef, useState } from 'react';
import type { AlgorithmMeta } from '../../core/types';
import { usePlayer } from '../../core/hooks/usePlayer';
import { newSeed } from '../../core/random';
import { spectrum } from '../../core/spectrum';
import { aStar, gridBfs } from '../../algorithms/grid/search';
import { backtrackerMaze, cellName, emptyGrid, rc, scatterGrid, snakeMaze, type GridModel, type GridTrace } from '../../algorithms/grid/model';
import { Workbench, type LegendItem } from '../Workbench';
import { Button } from '../../components/ui/primitives';
import { IconShuffle } from '../../components/ui/Icons';
import { KeyValues, Panel } from '../../components/inspector/Inspector';
import { ReticleSvg } from '../../components/Reticle';

const CS = 24; // cell size in SVG units

function failTrace(g: GridModel, note: string): GridTrace {
  const n = g.rows * g.cols;
  return {
    frames: [{ line: 0, note, tone: 'fail', current: null, frontier: 0, explored: 0, scores: null, openTop: null }],
    discoveredAt: new Int32Array(n).fill(-1),
    settledAt: new Int32Array(n).fill(-1),
    parent: new Int32Array(n).fill(-1),
    depth: new Int32Array(n).fill(-1),
    maxDepth: 0,
    path: null,
    pathFrame: 0,
    explored: 0,
  };
}

export function GridVisualizer({ meta }: { meta: AlgorithmMeta }) {
  const [grid, setGrid] = useState<GridModel>(() => backtrackerMaze(7));
  const [arrows, setArrows] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const paint = useRef<{ mode: 'wall' | 'open' | 'start' | 'end'; last: number } | null>(null);

  const trace = useMemo(() => {
    try {
      return meta.id === 'a-star' ? aStar(grid) : gridBfs(grid);
    } catch (e) {
      return failTrace(grid, (e as Error).message);
    }
  }, [grid, meta.id]);
  const player = usePlayer(trace.frames, meta.baseDelay);
  const k = player.index;
  const frame = trace.frames[k];

  const load = useCallback((g: GridModel) => setGrid(g), []);
  const shuffle = useCallback(() => load(backtrackerMaze(newSeed())), [load]);

  const cellAt = (e: { clientX: number; clientY: number }) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    const c = Math.floor(p.x / CS);
    const r = Math.floor(p.y / CS);
    if (r < 0 || r >= grid.rows || c < 0 || c >= grid.cols) return -1;
    return r * grid.cols + c;
  };

  const apply = (i: number) => {
    const p = paint.current;
    if (!p || i < 0 || i === p.last) return;
    p.last = i;
    setGrid((g) => {
      if (p.mode === 'start' || p.mode === 'end') {
        if (g.walls[i] || i === (p.mode === 'start' ? g.end : g.start)) return g;
        return { ...g, [p.mode]: i };
      }
      if (i === g.start || i === g.end) return g;
      const want = p.mode === 'wall';
      if (g.walls[i] === want) return g;
      const walls = g.walls.slice();
      walls[i] = want;
      return { ...g, walls };
    });
  };

  const onDown = (e: React.PointerEvent) => {
    const i = cellAt(e);
    if (i < 0) return;
    const mode = i === grid.start ? 'start' : i === grid.end ? 'end' : grid.walls[i] ? 'open' : 'wall';
    paint.current = { mode, last: -1 };
    svgRef.current?.setPointerCapture(e.pointerId);
    apply(i);
  };
  const onMove = (e: React.PointerEvent) => paint.current && apply(cellAt(e));
  const onUp = () => (paint.current = null);

  const { rows, cols } = grid;
  const showPath = k >= trace.pathFrame && trace.path;
  const pathSet = useMemo(() => new Set(showPath ? trace.path! : []), [showPath, trace.path]);

  // Derive every cell's state for frame k from the per-cell timestamps.
  const cells = [];
  for (let i = 0; i < rows * cols; i++) {
    const [r, c] = rc(grid, i);
    const x = c * CS;
    const y = r * CS;
    if (grid.walls[i]) {
      cells.push(<rect key={i} className="gc wall" x={x + 0.5} y={y + 0.5} width={CS - 1} height={CS - 1} rx={3} />);
      continue;
    }
    const s = trace.settledAt[i];
    const d = trace.discoveredAt[i];
    let cls = 'gc';
    let fill: string | undefined;
    if (frame.current === i) cls += ' current';
    else if (s !== -1 && s <= k) {
      cls += ' done';
      fill = spectrum(trace.maxDepth ? trace.depth[i] / trace.maxDepth : 0);
    } else if (d !== -1 && d <= k) {
      cls += ' frontier';
      fill = spectrum(trace.maxDepth ? trace.depth[i] / trace.maxDepth : 0);
    }
    if (pathSet.has(i)) cls += ' on-path';
    cells.push(<rect key={i} className={cls} x={x + 1} y={y + 1} width={CS - 2} height={CS - 2} rx={4} style={fill ? { ['--c' as string]: fill } : undefined} />);
  }

  const arrowEls = [];
  if (arrows) {
    for (let i = 0; i < rows * cols; i++) {
      const p = trace.parent[i];
      if (p === -1 || trace.discoveredAt[i] === -1 || trace.discoveredAt[i] > k) continue;
      const [r, c] = rc(grid, i);
      const delta = p - i;
      const rot = delta === -cols ? 0 : delta === 1 ? 90 : delta === cols ? 180 : 270;
      arrowEls.push(<path key={'a' + i} className="garrow" d="M0,-6 L4.5,3 L-4.5,3 Z" transform={`translate(${c * CS + CS / 2},${r * CS + CS / 2}) rotate(${rot})`} />);
    }
  }

  const center = (i: number) => {
    const [r, c] = rc(grid, i);
    return { x: c * CS + CS / 2, y: r * CS + CS / 2 };
  };
  const st = center(grid.start);
  const en = center(grid.end);
  const cur = frame.current !== null ? center(frame.current) : null;
  const pathPts = showPath ? trace.path!.map((i) => { const p = center(i); return `${p.x},${p.y}`; }).join(' ') : '';
  const isA = meta.id === 'a-star';

  const legend: LegendItem[] = [
    { kind: 'reticle', label: 'Expanding' },
    { kind: 'ring', color: 'var(--sp-1)', label: isA ? 'In the open set' : 'In the queue' },
    { kind: 'spectrum', label: 'Expanded, by distance from start' },
    { kind: 'swatch', color: 'var(--wall)', label: 'Wall' },
    { kind: 'line', color: 'var(--path)', label: 'Shortest route' },
  ];

  return (
    <Workbench
      meta={meta}
      frames={trace.frames}
      player={player}
      onShuffle={shuffle}
      legend={legend}
      stageClass="stage-grid"
      stageLabel={`${meta.name} on a ${rows} by ${cols} maze from ${cellName(grid, grid.start)} to ${cellName(grid, grid.end)}. ${frame.note}`}
      toolbar={
        <>
          <div className="tb-row">
            <div className="tb-actions">
              <Button onClick={shuffle} title="New maze (R)">
                <IconShuffle /> New maze
              </Button>
              <Button onClick={() => load(scatterGrid(newSeed()))}>Scattered walls</Button>
              <Button onClick={() => load(snakeMaze())}>Snake corridor</Button>
              <Button variant="ghost" onClick={() => load(emptyGrid())}>Empty field</Button>
            </div>
            <label className="check">
              <input type="checkbox" checked={arrows} onChange={(e) => setArrows(e.target.checked)} />
              Show parent arrows
            </label>
          </div>
          <p className="tb-hint">Drag across the grid to draw or erase walls. Drag S or E to move the start or the end.</p>
        </>
      }
      stage={
        <div className="grid-wrap">
          <svg
            ref={svgRef}
            className="grid-svg"
            viewBox={`0 0 ${cols * CS} ${rows * CS}`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onContextMenu={(e) => e.preventDefault()}
          >
            {cells}
            {arrowEls}
            {showPath ? <polyline className="gpath-halo" points={pathPts} /> : null}
            {showPath ? <polyline className="gpath" points={pathPts} /> : null}
            <g className="gmark start" transform={`translate(${st.x},${st.y})`}>
              <circle r={10} />
              <text dy="0.35em">S</text>
            </g>
            <g className="gmark end" transform={`translate(${en.x},${en.y})`}>
              <circle r={10} />
              <text dy="0.35em">E</text>
            </g>
            {cur ? <ReticleSvg cx={cur.x} cy={cur.y} size={CS + 10} /> : null}
          </svg>
        </div>
      }
      inspector={
        <>
          <Panel title="Search">
            <KeyValues
              rows={[
                ['Cells expanded', <b key="e">{frame.explored}</b>],
                [isA ? 'Open set size' : 'Queue length', frame.frontier],
                ['Route length', showPath ? `${trace.path!.length - 1} steps` : player.atEnd && !trace.path ? 'no route' : '…'],
                ['Grid', `${rows} × ${cols}`],
              ]}
            />
          </Panel>
          {isA ? (
            <Panel title="Open set" hint="lowest f first">
              {frame.scores ? (
                <p className="scores">
                  Current: <b>g {frame.scores.g}</b> + <b>h {frame.scores.h}</b> = <b>f {frame.scores.f}</b>
                </p>
              ) : null}
              {frame.openTop && frame.openTop.length ? (
                <table className="dist-table">
                  <thead>
                    <tr>
                      <th scope="col">Cell</th>
                      <th scope="col">g</th>
                      <th scope="col">h</th>
                      <th scope="col">f</th>
                    </tr>
                  </thead>
                  <tbody>
                    {frame.openTop.map((o, i) => (
                      <tr key={o.cell} className={i === 0 ? 'on' : ''}>
                        <th scope="row">{cellName(grid, o.cell)}</th>
                        <td>{o.g}</td>
                        <td>{o.h}</td>
                        <td>{o.f}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="muted small">The open set is empty.</p>
              )}
            </Panel>
          ) : null}
        </>
      }
    />
  );
}
