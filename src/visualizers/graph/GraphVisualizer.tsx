import { useCallback, useMemo, useRef, useState } from 'react';
import type { AlgorithmMeta, Trace } from '../../core/types';
import { usePlayer } from '../../core/hooks/usePlayer';
import { newSeed } from '../../core/random';
import { spectrum } from '../../core/spectrum';
import { bfs } from '../../algorithms/graph/bfs';
import { dfs } from '../../algorithms/graph/dfs';
import { dijkstra } from '../../algorithms/graph/dijkstra';
import { edgeKey, MAX_NODES, nextLabel, randomGraph, sampleGraph, VIEW_H, VIEW_W, type Graph, type GraphFrame, type GraphResult } from '../../algorithms/graph/model';
import { Workbench, type LegendItem } from '../Workbench';
import { Button, IconButton, Segmented, useToast } from '../../components/ui/primitives';
import { IconMinus, IconPlus, IconShuffle } from '../../components/ui/Icons';
import { KeyValues, Panel, StructureList } from '../../components/inspector/Inspector';
import { ReticleSvg } from '../../components/Reticle';

type Runner = (g: Graph, s: string | null, t: string | null) => Trace<GraphFrame, GraphResult>;
const RUNNERS: Record<string, Runner> = { bfs, dfs, dijkstra };

type Tool = 'move' | 'add' | 'connect' | 'weight' | 'delete' | 'origin' | 'target';
const TOOL_HINT: Record<Tool, string> = {
  move: 'Drag nodes to rearrange the network. The run is not affected.',
  add: 'Click an empty spot to place a node (up to 26, labelled A–Z).',
  connect: 'Click two nodes to link them. Click a linked pair again to unlink.',
  weight: 'Click a link to select it, then set its weight in the toolbar.',
  delete: 'Click a node or a link to remove it.',
  origin: 'Click a node to start the search there.',
  target: 'Click a node to make it the target; click it again to clear.',
};

const R = 24;

function errorTrace(note: string): Trace<GraphFrame, GraphResult> {
  return {
    frames: [{ line: 0, note, tone: 'fail', nodes: {}, edges: {}, badge: {}, parent: {}, focus: null, structure: [], times: null, path: null }],
    result: { shade: {}, parent: {}, dist: {}, path: null, reached: 0 },
  };
}

export function GraphVisualizer({ meta }: { meta: AlgorithmMeta }) {
  const weighted = meta.id === 'dijkstra';
  const toast = useToast();
  const [graph, setGraph] = useState<Graph>(sampleGraph);
  const [start, setStart] = useState<string | null>('A');
  const [target, setTarget] = useState<string | null>(meta.id === 'bfs' ? 'I' : meta.id === 'dfs' ? null : 'I');
  const [tool, setTool] = useState<Tool>('move');
  const [pending, setPending] = useState<string | null>(null);
  const [selEdge, setSelEdge] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null);

  // Positions never change the run, so the trace depends on topology, weights and endpoints only.
  const topo = `${graph.nodes.map((n) => n.id).join('')}|${graph.edges.map((e) => `${e.a}${e.b}${e.w}`).join(',')}|${start}|${target}`;
  const trace = useMemo(() => {
    try {
      return RUNNERS[meta.id](graph, start, target);
    } catch (e) {
      return errorTrace((e as Error).message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topo, meta.id]);
  const player = usePlayer(trace.frames, meta.baseDelay);
  const frame = trace.frames[player.index];

  const toSvg = (e: { clientX: number; clientY: number }) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    return { x: Math.max(R + 6, Math.min(VIEW_W - R - 6, p.x)), y: Math.max(R + 6, Math.min(VIEW_H - R - 6, p.y)) };
  };

  const loadPreset = useCallback((g: Graph) => {
    setGraph(g);
    setStart(g.nodes[0]?.id ?? null);
    setTarget(meta.id === 'dfs' || !g.nodes.length ? null : g.nodes[g.nodes.length - 1].id);
    setPending(null);
    setSelEdge(null);
  }, [meta.id]);
  const shuffle = useCallback(() => loadPreset(randomGraph(newSeed())), [loadPreset]);

  const toggleEdge = (a: string, b: string) => {
    const k = edgeKey(a, b);
    setGraph((g) => {
      if (g.edges.some((e) => edgeKey(e.a, e.b) === k)) return { ...g, edges: g.edges.filter((e) => edgeKey(e.a, e.b) !== k) };
      const na = g.nodes.find((n) => n.id === a)!;
      const nb = g.nodes.find((n) => n.id === b)!;
      const w = Math.max(1, Math.min(99, Math.round(Math.hypot(na.x - nb.x, na.y - nb.y) / 90)));
      return { ...g, edges: [...g.edges, { a, b, w }] };
    });
  };

  const deleteNode = (id: string) => {
    setGraph((g) => ({ nodes: g.nodes.filter((n) => n.id !== id), edges: g.edges.filter((e) => e.a !== id && e.b !== id) }));
    if (start === id) setStart(null);
    if (target === id) setTarget(null);
  };

  const onNodeDown = (e: React.PointerEvent, id: string) => {
    e.stopPropagation();
    if (tool === 'move') {
      const p = toSvg(e);
      const n = graph.nodes.find((x) => x.id === id)!;
      drag.current = { id, dx: p.x - n.x, dy: p.y - n.y };
      svgRef.current?.setPointerCapture(e.pointerId);
      return;
    }
    if (tool === 'connect') {
      if (!pending) setPending(id);
      else if (pending === id) setPending(null);
      else {
        toggleEdge(pending, id);
        setPending(null);
      }
    } else if (tool === 'delete') deleteNode(id);
    else if (tool === 'origin') {
      setStart(id);
      if (target === id) setTarget(null);
    } else if (tool === 'target') {
      if (id === start) toast('The target must differ from the origin.', 'error');
      else setTarget((t) => (t === id ? null : id));
    }
  };

  const onEdgeDown = (e: React.PointerEvent, k: string) => {
    e.stopPropagation();
    if (tool === 'delete') setGraph((g) => ({ ...g, edges: g.edges.filter((x) => edgeKey(x.a, x.b) !== k) }));
    else if (tool === 'weight') setSelEdge(k);
  };

  const onBackgroundDown = (e: React.PointerEvent) => {
    if (tool === 'add') {
      if (graph.nodes.length >= MAX_NODES) {
        toast(`A graph can have at most ${MAX_NODES} nodes.`, 'error');
        return;
      }
      const id = nextLabel(graph)!;
      const p = toSvg(e);
      setGraph((g) => ({ ...g, nodes: [...g.nodes, { id, x: Math.round(p.x), y: Math.round(p.y) }] }));
      if (!start) setStart(id);
    } else {
      setPending(null);
      setSelEdge(null);
    }
  };

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toSvg(e);
    setGraph((g) => ({ ...g, nodes: g.nodes.map((n) => (n.id === d.id ? { ...n, x: Math.round(p.x - d.dx), y: Math.round(p.y - d.dy) } : n)) }));
  };

  const selected = selEdge ? graph.edges.find((e) => edgeKey(e.a, e.b) === selEdge) : undefined;
  const setWeight = (w: number) => {
    if (!selEdge) return;
    const v = Math.max(0, Math.min(99, Math.round(w)));
    setGraph((g) => ({ ...g, edges: g.edges.map((e) => (edgeKey(e.a, e.b) === selEdge ? { ...e, w: v } : e)) }));
  };

  const pathEdges = useMemo(() => {
    const s = new Set<string>();
    const p = frame.path;
    if (p) for (let i = 1; i < p.length; i++) s.add(edgeKey(p[i - 1], p[i]));
    return s;
  }, [frame.path]);
  const onPath = new Set(frame.path ?? []);
  const shade = trace.result.shade;
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const focusNode = frame.focus ? byId.get(frame.focus) : undefined;

  const tools: { value: Tool; label: string }[] = [
    { value: 'move', label: 'Move' },
    { value: 'add', label: 'Add node' },
    { value: 'connect', label: 'Connect' },
    ...(weighted ? [{ value: 'weight' as Tool, label: 'Edit weight' }] : []),
    { value: 'delete', label: 'Delete' },
    { value: 'origin', label: 'Set origin' },
    { value: 'target', label: 'Set target' },
  ];

  const structTitle = meta.id === 'bfs' ? 'Queue' : meta.id === 'dfs' ? 'Call stack' : 'Priority queue';
  const structHint = meta.id === 'bfs' ? 'front first' : meta.id === 'dfs' ? 'top first' : 'smallest first';
  const structKind = meta.id === 'bfs' ? 'queue' : meta.id === 'dfs' ? 'stack' : 'heap';

  const legend: LegendItem[] = [
    { kind: 'reticle', label: 'Focus' },
    { kind: 'ring', color: 'var(--sp-1)', label: meta.id === 'dfs' ? 'On the call stack (gray)' : meta.id === 'bfs' ? 'Queued (gray)' : 'Tentative distance' },
    { kind: 'swatch', color: 'var(--compare)', label: 'Processing' },
    { kind: 'spectrum', label: meta.id === 'dfs' ? 'Finished, by discovery order' : 'Finished, by distance' },
    ...(meta.id === 'dfs' ? [{ kind: 'line' as const, color: 'var(--write)', dashed: true, label: 'Back edge' }] : []),
    ...(weighted ? [{ kind: 'line' as const, color: 'var(--write)', label: 'Relaxed edge' }] : []),
    { kind: 'line', color: 'var(--path)', label: 'Path to target' },
  ];

  const tableRows = [...graph.nodes].sort((a, b) => (a.id < b.id ? -1 : 1));

  return (
    <Workbench
      meta={meta}
      frames={trace.frames}
      player={player}
      onShuffle={shuffle}
      legend={legend}
      stageClass="stage-graph"
      stageLabel={`${meta.name} on a graph with ${graph.nodes.length} nodes and ${graph.edges.length} links, origin ${start ?? 'none'}${target ? ', target ' + target : ''}. ${frame.note}`}
      toolbar={
        <>
          <div className="tb-row">
            <Segmented label="Tool" value={tool} options={tools} onChange={(t) => { setTool(t); setPending(null); if (t !== 'weight') setSelEdge(null); }} size="sm" />
            <div className="tb-actions">
              <Button onClick={() => loadPreset(sampleGraph())}>Sample network</Button>
              <Button onClick={shuffle} title="Random connected graph (R)">
                <IconShuffle /> Random graph
              </Button>
              <Button variant="ghost" onClick={() => loadPreset({ nodes: [], edges: [] })}>Clear</Button>
            </div>
          </div>
          <div className="tb-row tb-sub">
            <p className="tb-hint">{TOOL_HINT[tool]}</p>
            {tool === 'weight' && selected ? (
              <div className="weight-edit" role="group" aria-label={`Weight of link ${selected.a}–${selected.b}`}>
                <span>
                  Weight of {selected.a}–{selected.b}
                </span>
                <IconButton label="Decrease weight" onClick={() => setWeight(selected.w - 1)} disabled={selected.w <= 0}>
                  <IconMinus />
                </IconButton>
                <input className="input mono narrow" inputMode="numeric" aria-label="Weight" value={selected.w} onChange={(e) => e.target.value !== '' && !Number.isNaN(Number(e.target.value)) && setWeight(Number(e.target.value))} />
                <IconButton label="Increase weight" onClick={() => setWeight(selected.w + 1)} disabled={selected.w >= 99}>
                  <IconPlus />
                </IconButton>
              </div>
            ) : null}
          </div>
        </>
      }
      stage={
        <div className={`graph-wrap tool-${tool}`}>
          <svg
            ref={svgRef}
            className="graph-svg"
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            onPointerDown={onBackgroundDown}
            onPointerMove={onMove}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
          >
            {graph.edges.map((e) => {
              const a = byId.get(e.a);
              const b = byId.get(e.b);
              if (!a || !b) return null;
              const k = edgeKey(e.a, e.b);
              const st = pathEdges.has(k) ? 'path' : frame.edges[k] ?? 'idle';
              const child = frame.parent[e.b] === e.a ? e.b : frame.parent[e.a] === e.b ? e.a : null;
              const color = st === 'tree' && child && shade[child] !== undefined ? spectrum(shade[child]) : undefined;
              const mx = (a.x + b.x) / 2;
              const my = (a.y + b.y) / 2;
              return (
                <g key={k} className={`edge e-${st} ${selEdge === k ? 'selected' : ''}`}>
                  <line className="edge-hit" x1={a.x} y1={a.y} x2={b.x} y2={b.y} onPointerDown={(ev) => onEdgeDown(ev, k)} />
                  <line className="edge-line" x1={a.x} y1={a.y} x2={b.x} y2={b.y} style={color ? { stroke: color } : undefined} />
                  {weighted ? (
                    <g className="weight" transform={`translate(${mx},${my})`} onPointerDown={(ev) => onEdgeDown(ev, k)}>
                      <rect x={-15} y={-12} width={30} height={24} rx={12} />
                      <text dy="0.35em">{e.w}</text>
                    </g>
                  ) : null}
                </g>
              );
            })}
            {graph.nodes.map((n) => {
              const vis = frame.nodes[n.id] ?? 'idle';
              const sh = shade[n.id];
              const fill = vis === 'done' && sh !== undefined ? spectrum(sh) : vis === 'current' ? 'var(--compare)' : undefined;
              const ring = vis === 'frontier' && sh !== undefined ? spectrum(sh) : undefined;
              const darkText = vis === 'current' || (vis === 'done' && sh !== undefined && sh >= 0.3);
              const lightText = vis === 'done' && sh !== undefined && sh < 0.3;
              const badge = frame.badge[n.id];
              return (
                <g
                  key={n.id}
                  className={`node v-${vis} ${n.id === start ? 'origin' : ''} ${n.id === target ? 'target' : ''} ${onPath.has(n.id) ? 'on-path' : ''} ${pending === n.id ? 'pending' : ''} ${darkText ? 'dark-text' : ''} ${lightText ? 'light-text' : ''}`}
                  transform={`translate(${n.x},${n.y})`}
                  onPointerDown={(ev) => onNodeDown(ev, n.id)}
                >
                  {n.id === start ? <circle className="origin-ring" r={R + 7} /> : null}
                  {n.id === target ? <circle className="target-ring" r={R + 7} /> : null}
                  <circle className="node-body" r={R} style={{ fill, stroke: ring }} />
                  <text className="node-label" dy="0.35em">
                    {n.id}
                  </text>
                  {badge !== undefined ? (
                    <g className="badge" transform={`translate(0, ${R + 18})`}>
                      <rect x={-(badge.length * 4.6 + 14)} y={-10} width={badge.length * 9.2 + 28} height={20} rx={10} />
                      <text dy="0.35em">{meta.id === 'dfs' ? badge : `d ${badge}`}</text>
                    </g>
                  ) : null}
                </g>
              );
            })}
            {focusNode ? <ReticleSvg cx={focusNode.x} cy={focusNode.y} size={(R + 13) * 2} /> : null}
          </svg>
          {graph.nodes.length === 0 ? (
            <div className="stage-empty">
              <p>The canvas is empty.</p>
              <p>Choose <b>Add node</b> and click to place nodes, or load the sample network.</p>
            </div>
          ) : null}
        </div>
      }
      inspector={
        <>
          <Panel title={structTitle} hint={structHint}>
            <StructureList items={frame.structure} kind={structKind} empty={meta.id === 'dfs' ? 'The call stack is empty.' : 'The queue is empty.'} />
          </Panel>
          <Panel title={meta.id === 'dfs' ? 'Timestamps' : 'Distances'} hint={meta.id === 'dfs' ? 'd / f and parent π' : 'd and parent π'}>
            <table className="dist-table">
              <thead>
                <tr>
                  <th scope="col">Node</th>
                  <th scope="col">{meta.id === 'dfs' ? 'd / f' : 'd'}</th>
                  <th scope="col">π</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((n) => {
                  const b = frame.badge[n.id];
                  return (
                    <tr key={n.id} className={`${frame.focus === n.id ? 'on' : ''} ${frame.nodes[n.id] === 'idle' || !frame.nodes[n.id] ? 'muted' : ''}`}>
                      <th scope="row">{n.id}</th>
                      <td>{b ?? (meta.id === 'dfs' ? '—' : '∞')}</td>
                      <td>{frame.parent[n.id] ?? '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Panel>
          <Panel title="Graph">
            <KeyValues
              rows={[
                ['Vertices V', graph.nodes.length],
                ['Edges E', graph.edges.length],
                ['Origin', start ?? '—'],
                ['Target', target ?? 'none'],
              ]}
            />
          </Panel>
        </>
      }
    />
  );
}
