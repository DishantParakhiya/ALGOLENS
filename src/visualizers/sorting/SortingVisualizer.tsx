import { useCallback, useMemo, useState, type CSSProperties } from 'react';
import type { AlgorithmMeta } from '../../core/types';
import { usePlayer } from '../../core/hooks/usePlayer';
import { mulberry32, newSeed, randInt, shuffle } from '../../core/random';
import { spectrum } from '../../core/spectrum';
import { bubbleSort } from '../../algorithms/sorting/bubble';
import { selectionSort } from '../../algorithms/sorting/selection';
import { insertionSort } from '../../algorithms/sorting/insertion';
import { mergeSort } from '../../algorithms/sorting/merge';
import { quickSort } from '../../algorithms/sorting/quick';
import { heapSort } from '../../algorithms/sorting/heap';
import { COUNTING_MAX, COUNTING_PSEUDO_DESC, countingSort } from '../../algorithms/sorting/counting';
import type { Mark, SortFrame, SortOrder, SortTrace } from '../../algorithms/sorting/recorder';
import { Workbench, type LegendItem } from '../Workbench';
import { Button, Field, Segmented, Slider } from '../../components/ui/primitives';
import { IconEdit, IconShuffle } from '../../components/ui/Icons';
import { KeyValues, Panel } from '../../components/inspector/Inspector';
import { Reticle } from '../../components/Reticle';
import { groupPointers } from '../pointers';

type Sorter = (v: number[], o: SortOrder) => SortTrace;
const SORTERS: Record<string, Sorter> = {
  'bubble-sort': bubbleSort,
  'selection-sort': selectionSort,
  'insertion-sort': insertionSort,
  'merge-sort': mergeSort,
  'quick-sort': quickSort,
  'heap-sort': heapSort,
  'counting-sort': countingSort,
};

type Preset = 'random' | 'nearly' | 'reversed' | 'few';
const PRESETS: { value: Preset; label: string }[] = [
  { value: 'random', label: 'Random' },
  { value: 'nearly', label: 'Nearly sorted' },
  { value: 'reversed', label: 'Reversed' },
  { value: 'few', label: 'Few unique' },
];

function makeValues(preset: Preset, n: number, seed: number, counting: boolean): number[] {
  const rng = mulberry32(seed);
  const lo = counting ? 0 : 4;
  const hi = counting ? 9 : 99;
  const distinct = () => shuffle(rng, Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, n);
  const pool = (): number[] => (counting ? Array.from({ length: n }, () => randInt(rng, lo, hi)) : distinct());
  switch (preset) {
    case 'random':
      return pool();
    case 'nearly': {
      const a = pool().sort((x, y) => x - y);
      for (let k = 0; k < Math.max(1, Math.floor(n / 8)); k++) {
        const i = randInt(rng, 0, n - 2);
        [a[i], a[i + 1]] = [a[i + 1], a[i]];
      }
      return a;
    }
    case 'reversed':
      return pool().sort((x, y) => y - x);
    case 'few': {
      const levels = counting ? [1, 4, 7] : shuffle(rng, [18, 42, 66, 90]).slice(0, 3 + (seed % 2));
      return Array.from({ length: n }, () => levels[randInt(rng, 0, levels.length - 1)]);
    }
  }
}

function parseValues(text: string, min: number, max: number, maxN: number): number[] | string {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  if (parts.length < 2 || parts.length > maxN) return `Enter between 2 and ${maxN} values, separated by commas or spaces.`;
  const out: number[] = [];
  for (const p of parts) {
    const v = Number(p);
    if (!Number.isInteger(v) || v < min || v > max) return `“${p}” is not allowed. Use whole numbers from ${min} to ${max}.`;
    out.push(v);
  }
  return out;
}

const MARK_COLOR: Record<Mark, string> = {
  compare: 'var(--compare)',
  write: 'var(--write)',
  pivot: 'var(--primary)',
  min: 'var(--primary)',
  key: 'var(--compare)',
};

const MARK_WORD: Record<Mark, string> = { compare: 'comparing', write: 'written', pivot: 'pivot', min: 'current minimum', key: 'key' };

export function SortingVisualizer({ meta }: { meta: AlgorithmMeta }) {
  const id = meta.id;
  const counting = id === 'counting-sort';
  const heap = id === 'heap-sort';
  const maxN = heap ? 31 : counting ? 32 : 48;
  const [preset, setPreset] = useState<Preset>('random');
  const [size, setSize] = useState(counting ? 12 : heap ? 15 : 14);
  const [seed, setSeed] = useState(20261130);
  const [order, setOrder] = useState<SortOrder>('asc');
  const [custom, setCustom] = useState<number[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  const values = useMemo(() => custom ?? makeValues(preset, size, seed, counting), [custom, preset, size, seed, counting]);
  const trace = useMemo(() => SORTERS[id](values, order), [id, values, order]);
  const player = usePlayer(trace.frames, meta.baseDelay);
  const frame = trace.frames[player.index];

  const reshuffle = useCallback(() => {
    setCustom(null);
    setSeed(newSeed());
  }, []);

  const applyDraft = () => {
    const parsed = parseValues(draft, counting ? 0 : 1, counting ? COUNTING_MAX : 99, maxN);
    if (typeof parsed === 'string') {
      setError(parsed);
      return;
    }
    setError(null);
    setCustom(parsed);
    setEditing(false);
  };

  const n = values.length;
  const minV = Math.min(...values);
  const maxV = Math.max(...values);
  const lowFirst = order === 'asc';

  const tokens = {
    '{>}': lowFirst ? '>' : '<',
    '{<}': lowFirst ? '<' : '>',
    '{≤}': lowFirst ? '≤' : '≥',
    '{max}': lowFirst ? 'max' : 'min',
  };

  const legend: LegendItem[] = [
    { kind: 'reticle', label: 'Focus' },
    { kind: 'swatch', color: 'var(--compare)', label: id === 'insertion-sort' ? 'Comparing / key' : 'Comparing' },
    { kind: 'swatch', color: 'var(--write)', label: counting ? 'Placed' : id === 'insertion-sort' || id === 'merge-sort' ? 'Written' : 'Swapped' },
    ...(id === 'quick-sort' ? [{ kind: 'swatch' as const, color: 'var(--primary)', label: 'Pivot' }] : []),
    ...(id === 'selection-sort' ? [{ kind: 'swatch' as const, color: 'var(--primary)', label: 'Current minimum' }] : []),
    { kind: 'swatch', color: 'var(--idle)', label: 'Not yet final' },
    { kind: 'spectrum', label: 'Final position (coloured by value)' },
  ];

  const statRows: [string, React.ReactNode][] = [
    ['Values (n)', n],
    ['Comparisons', <b key="c">{frame.stats.comparisons}</b>],
    counting || id === 'insertion-sort' || id === 'merge-sort' ? ['Writes', <b key="w">{frame.stats.writes}</b>] : ['Swaps', <b key="s">{frame.stats.swaps}</b>],
    ['Final', `${frame.sorted.length} of ${n}`],
  ];
  if (counting) statRows.splice(1, 0, ['Key range k', `0–${maxV}`]);
  if (heap && frame.heapSize !== null) statRows.push(['Heap size', frame.heapSize]);

  const stageLabel = `${meta.name}, step ${player.index + 1}: ${frame.main.map((x) => (x === null ? 'gap' : trace.items[x].value)).join(', ')}`;

  return (
    <Workbench
      meta={meta}
      frames={trace.frames}
      player={player}
      onShuffle={reshuffle}
      tokens={tokens}
      pseudocode={counting && !lowFirst ? COUNTING_PSEUDO_DESC : undefined}
      legend={legend}
      stageLabel={stageLabel}
      stageClass="stage-sort"
      toolbar={
        <>
          <div className="tb-row">
            <Segmented
              label="Input"
              value={custom ? ('custom' as Preset) : preset}
              options={PRESETS}
              onChange={(p) => {
                setCustom(null);
                setPreset(p);
              }}
            />
            <Slider label="Size" value={custom ? n : size} min={4} max={maxN} onChange={(v) => { setCustom(null); setSize(v); }} />
            <Segmented label="Order" value={order} options={[{ value: 'asc', label: 'Ascending' }, { value: 'desc', label: 'Descending' }]} onChange={setOrder} />
            <div className="tb-actions">
              <Button onClick={reshuffle} title="New random values (R)">
                <IconShuffle /> Shuffle
              </Button>
              <Button
                onClick={() => {
                  setDraft(values.join(', '));
                  setError(null);
                  setEditing((e) => !e);
                }}
                aria-expanded={editing}
              >
                <IconEdit /> Edit values
              </Button>
            </div>
          </div>
          {editing ? (
            <form
              className="tb-edit"
              onSubmit={(e) => {
                e.preventDefault();
                applyDraft();
              }}
            >
              <Field label="Values" error={error} hint={`${counting ? `Whole numbers 0–${COUNTING_MAX}` : 'Whole numbers 1–99'}, 2–${maxN} of them, separated by commas or spaces.`}>
                {(fid, desc) => <input id={fid} aria-describedby={desc} className="input mono" value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus spellCheck={false} />}
              </Field>
              <Button variant="primary" type="submit">
                Use these values
              </Button>
              <Button variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </form>
          ) : null}
        </>
      }
      stage={<SortStage trace={trace} frame={frame} minV={minV} maxV={maxV} heap={heap} counting={counting} delay={meta.baseDelay / player.speed} />}
      inspector={
        <>
          <Panel title="Variables">
            <KeyValues rows={statRows} />
          </Panel>
          {frame.calls.length ? (
            <Panel title={heap ? 'Phase' : 'Call stack'} hint={heap ? undefined : 'innermost last'}>
              <ol className="calls">
                {frame.calls.map((c, i) => (
                  <li key={i} className={i === frame.calls.length - 1 ? 'top' : ''} style={{ paddingLeft: `${i * 10}px` }}>
                    <code>{c}</code>
                  </li>
                ))}
              </ol>
            </Panel>
          ) : null}
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ stage */

interface Placed {
  lane: 'main' | 'aux' | 'float';
  slot: number;
}

function SortStage({ trace, frame, minV, maxV, heap, counting, delay }: { trace: SortTrace; frame: SortFrame; minV: number; maxV: number; heap: boolean; counting: boolean; delay: number }) {
  const n = frame.main.length;
  const hasAux = frame.aux !== null;
  const sorted = useMemo(() => new Set(frame.sorted), [frame.sorted]);
  const place = new Map<number, Placed>();
  frame.main.forEach((id, slot) => id !== null && place.set(id, { lane: 'main', slot }));
  frame.aux?.forEach((id, slot) => id !== null && place.set(id, { lane: 'aux', slot }));
  if (frame.floating) place.set(frame.floating.id, { lane: 'float', slot: frame.floating.at });

  const scale = Math.max(1, maxV);
  const rank = (v: number) => (maxV === minV ? 0.5 : (v - minV) / (maxV - minV));
  const showLabels = n <= 32;
  const moveDur = `${Math.round(Math.min(420, Math.max(40, delay * 0.85)))}ms`;
  const kCells = frame.counts?.length ?? 0;

  const colorOf = (id: number): string => {
    const m = frame.marks[id];
    if (m) return MARK_COLOR[m];
    if (sorted.has(id)) return spectrum(rank(trace.items[id].value));
    return 'var(--idle)';
  };

  const geometry = (id: number): CSSProperties => {
    const p = place.get(id)!;
    const h = Math.max(0.035, trace.items[id].value / scale);
    const laneH = p.lane === 'aux' ? 'var(--aux-h)' : 'var(--main-h)';
    const base = p.lane === 'aux' ? 'var(--aux-base)' : 'var(--main-base)';
    const lift = p.lane === 'float' ? ' - var(--lift)' : '';
    return {
      left: `calc(${p.slot} * 100% / ${n})`,
      width: `calc(100% / ${n})`,
      top: `calc(${base} - ${h} * ${laneH}${lift})`,
      height: `calc(${h} * ${laneH})`,
    };
  };

  const focusStyle: CSSProperties | null = frame.focus !== null && place.has(frame.focus) ? geometry(frame.focus) : null;
  const inRange = (id: number) => {
    const p = place.get(id)!;
    if (!frame.range || p.lane !== 'main') return true;
    return p.slot >= frame.range[0] && p.slot <= frame.range[1];
  };

  const lanesStyle = {
    '--n': n,
    '--move': moveDur,
    '--has-aux': hasAux ? 1 : 0,
    '--has-count': counting ? 1 : 0,
  } as CSSProperties;

  return (
    <div className="sort-wrap">
      {heap ? <HeapTree trace={trace} frame={frame} colorOf={colorOf} /> : null}
      <div className={`sort-lanes ${hasAux ? 'with-aux' : ''} ${counting ? 'with-count' : ''}`} style={lanesStyle}>
        <div className="lane-floor main" />
        {hasAux ? <div className="lane-floor aux" /> : null}
        {hasAux ? <div className="lane-label aux">{trace.auxLabel}</div> : null}

        {frame.range ? (
          <div className="range-line" style={{ left: `calc(${frame.range[0]} * 100% / ${n})`, width: `calc(${frame.range[1] - frame.range[0] + 1} * 100% / ${n})` }} aria-hidden="true" />
        ) : null}

        {trace.items.map((it) => {
          if (!place.has(it.id)) return null;
          const p = place.get(it.id)!;
          const mark = frame.marks[it.id];
          return (
            <div
              key={it.id}
              className={`bar-item ${p.lane} ${inRange(it.id) ? '' : 'dim'} ${sorted.has(it.id) ? 'final' : ''} ${mark ? 'mark-' + mark : ''}`}
              style={{ ...geometry(it.id), ['--c' as string]: colorOf(it.id) }}
              title={`${it.value}${mark ? ' — ' + MARK_WORD[mark] : ''}`}
            >
              <div className="bar" />
              {showLabels ? (
                <span className="bar-val">
                  {it.value}
                  {it.occurrence ? <sub>{it.occurrence}</sub> : null}
                </span>
              ) : null}
            </div>
          );
        })}

        {groupPointers(frame.pointers).map((ptr) => (
          <div key={`${ptr.lane ?? 'main'}-${ptr.label}`} className={`ptr ${ptr.lane === 'aux' ? 'aux' : 'main'}`} style={{ left: `calc((${ptr.index} + 0.5) * 100% / ${n})` }}>
            <span>{ptr.label}</span>
          </div>
        ))}

        {focusStyle ? <Reticle style={focusStyle} /> : null}

        {frame.counts ? (
          <div className="count-row" style={{ ['--k' as string]: kCells }} aria-label="Count array C">
            <span className="count-label">C</span>
            {frame.counts.map((c, v) => (
              <div key={v} className={`count-cell ${frame.countFocus === v ? (frame.tone === 'write' ? 'hot-write' : 'hot') : ''} ${c === 0 ? 'zero' : ''}`}>
                <b>{c}</b>
                <span>{v}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Heap sort: the array drawn as a complete binary tree. */
function HeapTree({ trace, frame, colorOf }: { trace: SortTrace; frame: SortFrame; colorOf: (id: number) => string }) {
  const n = frame.main.length;
  const levels = Math.floor(Math.log2(n)) + 1;
  const W = 640;
  const rowH = 44;
  const H = levels * rowH + 8;
  const size = frame.heapSize ?? n;
  const pos = (i: number) => {
    const L = Math.floor(Math.log2(i + 1));
    const first = 2 ** L - 1;
    const k = i - first;
    return { x: ((k + 0.5) / 2 ** L) * W, y: 22 + L * rowH };
  };
  const r = levels >= 5 ? 12 : 15;
  return (
    <svg className="heap-tree" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {frame.main.map((_, i) => {
        if (i === 0) return null;
        const p = Math.floor((i - 1) / 2);
        const a = pos(p);
        const b = pos(i);
        return <line key={'e' + i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={i < size ? 'in' : 'out'} />;
      })}
      {frame.main.map((id, i) => {
        const { x, y } = pos(i);
        if (id === null) return null;
        const v = trace.items[id].value;
        return (
          <g key={'n' + i} transform={`translate(${x},${y})`} className={`${i < size ? 'in' : 'out'} ${colorOf(id) === 'var(--idle)' ? 'idle' : ''}`}>
            <circle r={r} style={{ fill: colorOf(id) }} />
            <text dy="0.35em">{v}</text>
          </g>
        );
      })}
    </svg>
  );
}
