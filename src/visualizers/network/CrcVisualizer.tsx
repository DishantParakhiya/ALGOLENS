import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AlgorithmMeta } from '../../core/types';
import { usePlayer } from '../../core/hooks/usePlayer';
import { mulberry32, newSeed } from '../../core/random';
import { CRC_PRESETS, crcTrace, mod2Remainder, validateCrc } from '../../algorithms/network/crc';
import { Workbench, type LegendItem } from '../Workbench';
import { Button, Field } from '../../components/ui/primitives';
import { IconBolt, IconRestore, IconShuffle } from '../../components/ui/Icons';
import { KeyValues, Panel } from '../../components/inspector/Inspector';
import { Bits, flipAt } from './Bits';

function polyOf(bits: string): string {
  const sup = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const r = bits.length - 1;
  const terms: string[] = [];
  Array.from(bits).forEach((b, i) => {
    if (b !== '1') return;
    const p = r - i;
    terms.push(p === 0 ? '1' : p === 1 ? 'x' : 'x' + String(p).split('').map((d) => sup[Number(d)]).join(''));
  });
  return terms.join(' + ');
}

function randomData(seed: number, len: number): string {
  const rng = mulberry32(seed);
  let s = '1';
  for (let i = 1; i < len; i++) s += rng() < 0.5 ? '0' : '1';
  return s;
}

export function CrcVisualizer({ meta }: { meta: AlgorithmMeta }) {
  const [data, setData] = useState('1001');
  const [gen, setGen] = useState('1011');
  const [flips, setFlips] = useState<Set<number>>(new Set());
  const [dataDraft, setDataDraft] = useState<string | null>(null);
  const [genDraft, setGenDraft] = useState<string | null>(null);
  const [dataErr, setDataErr] = useState<string | null>(null);
  const [genErr, setGenErr] = useState<string | null>(null);
  const r = gen.length - 1;

  const codeword = useMemo(() => data + mod2Remainder(data + '0'.repeat(r), gen), [data, gen, r]);
  const received = useMemo(() => Array.from(flips).reduce((s, i) => flipAt(s, i), codeword), [codeword, flips]);
  const trace = useMemo(() => crcTrace(data, gen, received), [data, gen, received]);
  const player = usePlayer(trace.frames, meta.baseDelay);
  const frame = trace.frames[player.index];
  const receiverStart = trace.frames.findIndex((f) => f.phase === 'receiver');

  const setInputs = useCallback((d: string, g: string) => {
    setData(d);
    setGen(g);
    setFlips(new Set());
  }, []);
  const shuffle = useCallback(() => setInputs(randomData(newSeed(), Math.max(4, data.length)), gen), [setInputs, data.length, gen]);

  const toggleFlip = (i: number) => {
    player.seekOnNextTrace(receiverStart);
    setFlips((f) => {
      const next = new Set(f);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  const commitData = (text: string) => {
    const t = text.replace(/\s+/g, '');
    try {
      validateCrc(t, gen);
      setDataErr(null);
      setDataDraft(null);
      setInputs(t, gen);
    } catch (e) {
      setDataErr((e as Error).message);
    }
  };
  const commitGen = (text: string) => {
    const t = text.replace(/\s+/g, '');
    try {
      validateCrc(data, t);
      setGenErr(null);
      setGenDraft(null);
      setInputs(data, t);
    } catch (e) {
      setGenErr((e as Error).message);
    }
  };

  // Keep the newest division row in view.
  const boardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = boardRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [player.index]);

  const preset = CRC_PRESETS.find((p) => p.bits === gen);
  const L = frame.initial.length;
  const steps = frame.phase === 'sender' ? data.length : received.length - r;
  const isSender = frame.phase === 'sender';

  const legend: LegendItem[] = [
    { kind: 'swatch', color: 'var(--compare)', label: 'Current position' },
    { kind: 'swatch', color: 'var(--write)', label: 'XOR result / flipped bit' },
    { kind: 'spectrum', label: 'CRC (remainder)' },
    { kind: 'swatch', color: 'var(--success)', label: 'Accepted' },
  ];

  const at = (c: number, row: number) => ({ gridColumn: `${c + 2}`, gridRow: `${row}` });
  const lbl = (row: number) => ({ gridColumn: '1', gridRow: `${row}` });
  const regRow = 3 + frame.rows.length * 2;

  return (
    <Workbench
      meta={meta}
      frames={trace.frames}
      player={player}
      onShuffle={shuffle}
      legend={legend}
      stageClass="stage-net"
      stageLabel={`CRC of ${data} with generator ${gen}. ${frame.note}`}
      toolbar={
        <>
          <div className="tb-row">
            <Field label="Data bits" error={dataErr} className="field-inline grow">
              {(fid, desc) => (
                <input
                  id={fid}
                  aria-describedby={desc}
                  className="input mono"
                  value={dataDraft ?? data}
                  spellCheck={false}
                  onChange={(e) => setDataDraft(e.target.value)}
                  onBlur={(e) => commitData(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && commitData((e.target as HTMLInputElement).value)}
                />
              )}
            </Field>
            <label className="select-field">
              <span>Generator</span>
              <select
                className="input"
                value={preset?.id ?? 'custom'}
                onChange={(e) => {
                  const p = CRC_PRESETS.find((x) => x.id === e.target.value);
                  if (p) {
                    setGenErr(null);
                    setGenDraft(null);
                    setInputs(data, p.bits);
                  } else setGenDraft(gen);
                }}
              >
                {CRC_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}: {p.poly}
                  </option>
                ))}
                <option value="custom">Custom…</option>
              </select>
            </label>
            <Field label="Generator bits" error={genErr} className="field-inline">
              {(fid, desc) => (
                <input
                  id={fid}
                  aria-describedby={desc}
                  className="input mono"
                  value={genDraft ?? gen}
                  spellCheck={false}
                  onChange={(e) => setGenDraft(e.target.value)}
                  onBlur={(e) => commitGen(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && commitGen((e.target as HTMLInputElement).value)}
                />
              )}
            </Field>
          </div>
          <div className="tb-row tb-sub">
            <Button onClick={shuffle} title="Random data (R)">
              <IconShuffle /> Random data
            </Button>
            <Button onClick={() => setInputs('1101011111', '10011')} title="Tanenbaum, Computer Networks §3.2.2">
              Textbook example
            </Button>
            <span className="tb-sep" />
            <Button onClick={() => toggleFlip(Math.floor(Math.random() * received.length))}>
              <IconBolt /> Flip a random bit
            </Button>
            <Button variant="ghost" onClick={() => { player.seekOnNextTrace(receiverStart); setFlips(new Set()); }} disabled={!flips.size}>
              <IconRestore /> Restore received data
            </Button>
          </div>
        </>
      }
      stage={
        <div className="crc-wrap">
          <div className="crc-channel">
            <div className="ch-row">
              <span className="ch-name">Generator</span>
              <Bits bits={gen} className="gen" />
              <span className="ch-meta">
                {polyOf(gen)}, degree r = {r}
              </span>
            </div>
            <div className="ch-row">
              <span className="ch-name">Sent</span>
              <span className="codeword">
                <Bits bits={data} />
                <Bits bits={frame.codeword ? codeword.slice(data.length) : '·'.repeat(r)} className={frame.codeword ? 'crc-part' : 'pending'} />
              </span>
              <span className="ch-meta">{frame.codeword ? 'data | CRC' : 'CRC not computed yet'}</span>
            </div>
            <div className="ch-row">
              <span className="ch-name">Received</span>
              <Bits bits={received} onFlip={toggleFlip} flipped={flips} label="Received codeword" />
              <span className="ch-meta">{flips.size ? `${flips.size} bit${flips.size === 1 ? '' : 's'} flipped` : 'click a bit to corrupt it'}</span>
            </div>
          </div>

          <div className="phase-tabs" aria-hidden="true">
            <span className={isSender ? 'on' : ''}>Sender: data ÷ G</span>
            <span className={!isSender ? 'on' : ''}>Receiver: received ÷ G</span>
          </div>

          <div className="crc-board" ref={boardRef} style={{ ['--cols' as string]: L }}>
            <div className="div-grid">
              <span className="lbl" style={lbl(1)}>quotient</span>
              {Array.from(frame.quotient).map((q, i) => (
                <span key={'q' + i} className={`dc q ${i === frame.pos ? 'now' : ''}`} style={at(i + r, 1)}>
                  {q}
                </span>
              ))}
              <span className="lbl brk" style={lbl(2)}>{isSender ? 'dividend' : 'received'}</span>
              {Array.from(frame.initial).map((b, i) => (
                <span key={'d' + i} className={`dc top ${isSender && i >= data.length ? 'pad' : ''} ${i === frame.pos ? 'now' : ''}`} style={at(i, 2)}>
                  {b}
                </span>
              ))}
              {frame.rows.map((row, ri) => {
                const last = ri === frame.rows.length - 1 && frame.pos === row.at;
                return [
                  <span key={'gl' + ri} className="lbl op" style={lbl(3 + ri * 2)}>⊕ G</span>,
                  ...Array.from(gen).map((b, k) => (
                    <span key={`g${ri}-${k}`} className={`dc gen ${last ? 'live' : ''}`} style={at(row.at + k, 3 + ri * 2)}>
                      {b}
                    </span>
                  )),
                  <span key={'rl' + ri} className="lbl" style={lbl(4 + ri * 2)} />,
                  ...Array.from(row.out).map((b, k) => (
                    <span key={`o${ri}-${k}`} className={`dc out ${k === 0 ? 'lead' : ''} ${last ? 'live' : ''}`} style={at(row.at + k, 4 + ri * 2)}>
                      {b}
                    </span>
                  )),
                ];
              })}
              <span className="lbl brk" style={lbl(regRow)}>register</span>
              {Array.from(frame.bits).map((b, i) => {
                const isRem = frame.remainder !== null && i >= L - r;
                return (
                  <span key={'w' + i} className={`dc reg ${frame.pos !== null && i < frame.pos ? 'used' : ''} ${i === frame.pos ? 'now' : ''} ${isRem ? 'rem' : ''} ${i < steps ? '' : 'tail'}`} style={at(i, regRow)}>
                    {b}
                  </span>
                );
              })}
            </div>
          </div>
          {frame.verdict ? (
            <div className={`verdict ${frame.verdict}`}>
              {frame.verdict === 'accept' ? 'Accepted: remainder is zero' : 'Rejected: non-zero remainder, error detected'}
              <span>remainder {frame.remainder}</span>
            </div>
          ) : null}
        </div>
      }
      inspector={
        <Panel title="Values">
          <KeyValues
            rows={[
              ['Data bits m', data.length],
              ['Generator', <code key="g">{gen}</code>],
              ['Degree r', r],
              ['Phase', frame.phase === 'sender' ? 'Sender' : frame.phase === 'receiver' ? 'Receiver' : 'Verdict'],
              ['Quotient so far', <code key="q">{frame.quotient || '—'}</code>],
              ['CRC', frame.codeword ? <code key="c">{codeword.slice(data.length)}</code> : '…'],
              ['Bits flipped', flips.size],
            ]}
          />
        </Panel>
      }
    />
  );
}
