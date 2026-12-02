import { useCallback, useMemo, useState } from 'react';
import type { AlgorithmMeta } from '../../core/types';
import { usePlayer } from '../../core/hooks/usePlayer';
import { mulberry32, newSeed, randInt, shuffle } from '../../core/random';
import { binarySearch, jumpSearch, linearSearch, type SearchTrace } from '../../algorithms/searching/search';
import { Workbench, type LegendItem } from '../Workbench';
import { Button, Field, Slider } from '../../components/ui/primitives';
import { IconEdit, IconShuffle } from '../../components/ui/Icons';
import { KeyValues, Panel } from '../../components/inspector/Inspector';
import { Reticle } from '../../components/Reticle';
import { groupPointers } from '../pointers';

const SEARCHERS: Record<string, (v: number[], x: number) => SearchTrace> = {
  'linear-search': linearSearch,
  'binary-search': binarySearch,
  'jump-search': jumpSearch,
};

function makeArray(n: number, seed: number, sorted: boolean): number[] {
  const rng = mulberry32(seed);
  const vals = shuffle(rng, Array.from({ length: 99 }, (_, i) => i + 1)).slice(0, n);
  return sorted ? vals.sort((a, b) => a - b) : vals;
}

function pickTarget(values: number[], seed: number, present: boolean): number {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  if (present) return values[randInt(rng, 0, values.length - 1)];
  const missing = Array.from({ length: 100 }, (_, i) => i).filter((v) => !values.includes(v));
  return missing[randInt(rng, 0, missing.length - 1)];
}

export function SearchVisualizer({ meta }: { meta: AlgorithmMeta }) {
  const needsSorted = meta.id !== 'linear-search';
  const [size, setSize] = useState(16);
  const [seed, setSeed] = useState(1130);
  const [custom, setCustom] = useState<number[] | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [targetDraft, setTargetDraft] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [targetError, setTargetError] = useState<string | null>(null);

  const values = useMemo(() => {
    const v = custom ?? makeArray(size, seed, needsSorted);
    return needsSorted ? v.slice().sort((a, b) => a - b) : v;
  }, [custom, size, seed, needsSorted]);
  const x = target ?? pickTarget(values, seed, true);
  const trace = useMemo(() => SEARCHERS[meta.id](values, x), [meta.id, values, x]);
  const player = usePlayer(trace.frames, meta.baseDelay);
  const frame = trace.frames[player.index];
  const n = values.length;

  const reshuffle = useCallback(() => {
    setCustom(null);
    setTarget(null);
    setTargetDraft(null);
    setSeed(newSeed());
  }, []);

  const applyValues = () => {
    const parts = draft.split(/[\s,;]+/).filter(Boolean);
    if (parts.length < 2 || parts.length > 32) return setError('Enter between 2 and 32 values, separated by commas or spaces.');
    const nums = parts.map(Number);
    const bad = parts.find((_, i) => !Number.isInteger(nums[i]) || nums[i] < 0 || nums[i] > 99);
    if (bad !== undefined) return setError(`“${bad}” is not allowed. Use whole numbers from 0 to 99.`);
    setError(null);
    setCustom(nums);
    setEditing(false);
  };

  const commitTarget = (text: string) => {
    const v = Number(text);
    if (text.trim() === '' || !Number.isInteger(v) || v < 0 || v > 99) {
      setTargetError('Use a whole number from 0 to 99.');
      return;
    }
    setTargetError(null);
    setTarget(v);
    setTargetDraft(null);
  };

  // Remaining candidates for the inspector.
  const remaining = frame.eliminated.filter((e) => !e).length;
  const lo = frame.pointers.find((p) => p.label === 'lo')?.index;
  const hi = frame.pointers.find((p) => p.label === 'hi')?.index;
  const maxProbes = meta.id === 'binary-search' ? Math.floor(Math.log2(n)) + 1 : meta.id === 'jump-search' ? Math.ceil(n / Math.floor(Math.sqrt(n))) + Math.floor(Math.sqrt(n)) : n;

  const legend: LegendItem[] = [
    { kind: 'reticle', label: 'Probe' },
    { kind: 'swatch', color: 'var(--compare)', label: 'Compared now' },
    { kind: 'swatch', color: 'var(--success)', label: 'Found' },
    { kind: 'swatch', color: 'var(--idle)', label: 'Ruled out (out of focus)' },
    ...(meta.id === 'jump-search' ? [{ kind: 'swatch' as const, color: 'var(--surface-3)', label: 'Current block' }] : []),
  ];

  const cellStyle = (i: number) => ({ left: `calc(${i} * 100% / ${n})`, width: `calc(100% / ${n})` });
  const focus = frame.found ?? frame.probe;

  return (
    <Workbench
      meta={meta}
      frames={trace.frames}
      player={player}
      onShuffle={reshuffle}
      legend={legend}
      stageClass="stage-search"
      stageLabel={`${meta.name} for ${x}. Array: ${values.join(', ')}. ${frame.note}`}
      toolbar={
        <>
          <div className="tb-row">
            <Slider label="Size" value={n} min={4} max={32} onChange={(v) => { setCustom(null); setSize(v); }} />
            <Field label="Target" error={targetError} className="field-inline">
              {(fid, desc) => (
                <input
                  id={fid}
                  aria-describedby={desc}
                  className="input mono narrow"
                  inputMode="numeric"
                  value={targetDraft ?? String(x)}
                  onChange={(e) => setTargetDraft(e.target.value)}
                  onBlur={(e) => commitTarget(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && commitTarget((e.target as HTMLInputElement).value)}
                />
              )}
            </Field>
            <div className="tb-actions">
              <Button onClick={() => { setTarget(pickTarget(values, newSeed(), true)); setTargetDraft(null); setTargetError(null); }}>Pick a present target</Button>
              <Button onClick={() => { setTarget(pickTarget(values, newSeed(), false)); setTargetDraft(null); setTargetError(null); }}>Pick a missing target</Button>
              <Button onClick={reshuffle} title="New random array (R)">
                <IconShuffle /> New array
              </Button>
              <Button onClick={() => { setDraft(values.join(', ')); setError(null); setEditing((e) => !e); }} aria-expanded={editing}>
                <IconEdit /> Edit values
              </Button>
            </div>
          </div>
          {editing ? (
            <form className="tb-edit" onSubmit={(e) => { e.preventDefault(); applyValues(); }}>
              <Field label="Values" error={error} hint={`Whole numbers 0–99, 2–32 of them.${needsSorted ? ' They will be sorted ascending, which this search requires.' : ''}`}>
                {(fid, desc) => <input id={fid} aria-describedby={desc} className="input mono" value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus spellCheck={false} />}
              </Field>
              <Button variant="primary" type="submit">Use these values</Button>
              <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
            </form>
          ) : null}
          {needsSorted ? <p className="tb-note">The array is kept sorted ascending — {meta.short.toLowerCase()} search relies on it.</p> : null}
        </>
      }
      stage={
        <div className="search-wrap" style={{ ['--n' as string]: n, ['--move' as string]: `${Math.min(260, meta.baseDelay / player.speed)}ms` }}>
          <div className="search-target">
            Looking for <b>{x}</b>
          </div>
          <div className="cells">
            {frame.block ? <div className="block-band" style={{ left: `calc(${frame.block[0]} * 100% / ${n})`, width: `calc(${frame.block[1] - frame.block[0] + 1} * 100% / ${n})` }} /> : null}
            {lo !== undefined && hi !== undefined && lo <= hi ? (
              <div className="range-line search" style={{ left: `calc(${lo} * 100% / ${n})`, width: `calc(${hi - lo + 1} * 100% / ${n})` }} aria-hidden="true" />
            ) : null}
            {values.map((v, i) => {
              const state = frame.found === i ? 'found' : frame.probe === i ? 'probe' : frame.eliminated[i] ? 'out' : 'idle';
              return (
                <div key={i} className={`cell ${state}`} style={cellStyle(i)}>
                  <div className="box">{v}</div>
                  <span className="idx">{i}</span>
                </div>
              );
            })}
            {focus !== null ? <Reticle style={{ ...cellStyle(focus), top: 0, height: 'var(--cell-h)' }} /> : null}
            {groupPointers(frame.pointers).map((ptr) => (
              <div key={ptr.label} className="ptr main" style={{ left: `calc((${ptr.index} + 0.5) * 100% / ${n})` }}>
                <span>{ptr.label}</span>
              </div>
            ))}
          </div>
          <div className="space-meter" aria-label={`${remaining} of ${n} cells still possible`}>
            <div className="space-fill" style={{ width: `${(remaining / n) * 100}%` }} />
            <span>
              {remaining} of {n} cells still possible
            </span>
          </div>
        </div>
      }
      inspector={
        <Panel title="Variables">
          <KeyValues
            rows={[
              ['Target x', <b key="x">{x}</b>],
              ['n', n],
              ...(lo !== undefined ? ([['lo', lo]] as [string, number][]) : []),
              ...(hi !== undefined ? ([['hi', hi]] as [string, number][]) : []),
              ...(meta.id === 'jump-search' ? ([['Block size m', Math.floor(Math.sqrt(n))]] as [string, number][]) : []),
              ['Comparisons', <b key="c">{frame.comparisons}</b>],
              ['Worst case for n', `${maxProbes} comparisons`],
              ['Result', frame.found !== null ? `index ${frame.found}` : player.atEnd ? '−1 (not found)' : '…'],
            ]}
          />
        </Panel>
      }
    />
  );
}
