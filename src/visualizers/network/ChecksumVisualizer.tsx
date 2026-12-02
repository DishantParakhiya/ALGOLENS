import { useCallback, useMemo, useState } from 'react';
import type { AlgorithmMeta } from '../../core/types';
import { usePlayer } from '../../core/hooks/usePlayer';
import { mulberry32, newSeed, randInt } from '../../core/random';
import { checksumOf, checksumTrace, textToWords, toBits, toHex, type Detail } from '../../algorithms/network/checksum';
import { Workbench, type LegendItem } from '../Workbench';
import { Button, Field, IconButton, Segmented } from '../../components/ui/primitives';
import { IconBolt, IconMinus, IconPlus, IconRestore, IconShuffle } from '../../components/ui/Icons';
import { KeyValues, Panel } from '../../components/inspector/Inspector';
import { Bits, flipAt } from './Bits';

type Width = '4' | '8' | '16';
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n: number) => String(n).split('').map((d) => SUB[Number(d)]).join('');

function randomWords(seed: number, count: number, w: number): string[] {
  const rng = mulberry32(seed);
  return Array.from({ length: count }, () => toBits(randInt(rng, 0, 2 ** w - 1), w));
}

export function ChecksumVisualizer({ meta }: { meta: AlgorithmMeta }) {
  const [sent, setSent] = useState<string[]>(() => ['10110011', '01011100', '11101010', '00111101']);
  const [flips, setFlips] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<Detail>('bit');
  const [text, setText] = useState('');
  const [textErr, setTextErr] = useState<string | null>(null);
  const w = sent[0].length;
  const n = sent.length;

  const checksum = useMemo(() => checksumOf(sent), [sent]);
  const received = useMemo(() => sent.map((d, wi) => Array.from(d).reduce((s, _, bi) => (flips.has(`${wi}:${bi}`) ? flipAt(s, bi) : s), d)), [sent, flips]);
  const receivedCs = useMemo(() => Array.from(checksum).reduce((s, _, bi) => (flips.has(`${n}:${bi}`) ? flipAt(s, bi) : s), checksum), [checksum, flips, n]);

  const trace = useMemo(() => checksumTrace(sent, received, receivedCs, detail), [sent, received, receivedCs, detail]);
  const player = usePlayer(trace.frames, meta.baseDelay);
  const frame = trace.frames[player.index];
  const receiverStart = trace.frames.findIndex((f) => f.phase === 'receiver');

  const setData = useCallback((words: string[]) => {
    setSent(words);
    setFlips(new Set());
  }, []);
  const shuffle = useCallback(() => setData(randomWords(newSeed(), n, w)), [setData, n, w]);

  const toggleFlip = (wi: number, bi: number) => {
    player.seekOnNextTrace(receiverStart);
    setFlips((f) => {
      const next = new Set(f);
      const key = `${wi}:${bi}`;
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };
  const flipRandom = () => {
    const wi = Math.floor(Math.random() * (n + 1));
    const bi = Math.floor(Math.random() * w);
    toggleFlip(wi, bi);
  };
  const restore = () => {
    player.seekOnNextTrace(receiverStart);
    setFlips(new Set());
  };

  const setWidth = (v: Width) => setData(randomWords(newSeed(), n, Number(v)));
  const setCount = (c: number) => {
    const cnt = Math.max(1, Math.min(8, c));
    if (cnt > n) setData([...sent, ...randomWords(newSeed(), cnt - n, w)]);
    else setData(sent.slice(0, cnt));
  };
  const fromText = () => {
    const width = w >= 16 ? 16 : 8;
    const words = textToWords(text, width);
    if (!text.trim() || !words.length) return setTextErr('Type some ASCII text first.');
    if (words.length > 8) return setTextErr(`That makes ${words.length} words; the limit is 8. Use shorter text${width === 8 ? ' or 16-bit words' : ''}.`);
    setTextErr(null);
    setData(words);
  };

  const flipSet = (wi: number) => {
    const s = new Set<number>();
    flips.forEach((k) => {
      const [a, b] = k.split(':').map(Number);
      if (a === wi) s.add(b);
    });
    return s;
  };

  const add = frame.add;
  const legend: LegendItem[] = [
    { kind: 'reticle', label: 'Current column' },
    { kind: 'swatch', color: 'var(--compare)', label: 'Adding' },
    { kind: 'swatch', color: 'var(--write)', label: 'Carry / flipped bit' },
    { kind: 'swatch', color: 'var(--success)', label: 'Accepted' },
  ];

  return (
    <Workbench
      meta={meta}
      frames={trace.frames}
      player={player}
      onShuffle={shuffle}
      legend={legend}
      stageClass="stage-net"
      stageLabel={`Checksum of ${n} ${w}-bit words. ${frame.note}`}
      toolbar={
        <>
          <div className="tb-row">
            <Segmented label="Word size" value={String(w) as Width} options={[{ value: '4', label: '4-bit' }, { value: '8', label: '8-bit' }, { value: '16', label: '16-bit' }]} onChange={setWidth} />
            <div className="stepper" role="group" aria-label="Number of words">
              <span>Words</span>
              <IconButton label="Fewer words" onClick={() => setCount(n - 1)} disabled={n <= 1}>
                <IconMinus />
              </IconButton>
              <b>{n}</b>
              <IconButton label="More words" onClick={() => setCount(n + 1)} disabled={n >= 8}>
                <IconPlus />
              </IconButton>
            </div>
            <Segmented label="Detail" value={detail} options={[{ value: 'bit', label: 'Bit by bit' }, { value: 'word', label: 'Word by word' }]} onChange={setDetail} />
            <div className="tb-actions">
              <Button onClick={shuffle} title="Random data (R)">
                <IconShuffle /> Random data
              </Button>
              <Button onClick={() => setData([0x0001, 0xf203, 0xf4f5, 0xf6f7].map((x) => toBits(x, 16)))} title="Words 0001 F203 F4F5 F6F7 from RFC 1071 §3">
                RFC 1071 example
              </Button>
            </div>
          </div>
          <form className="tb-row tb-sub" onSubmit={(e) => { e.preventDefault(); fromText(); }}>
            <Field label="From text" error={textErr} className="field-inline grow">
              {(fid, desc) => <input id={fid} aria-describedby={desc} className="input" placeholder="e.g. Hi!" value={text} maxLength={16} onChange={(e) => setText(e.target.value)} />}
            </Field>
            <Button type="submit">Use text</Button>
            <span className="tb-sep" />
            <Button onClick={flipRandom}>
              <IconBolt /> Flip a random bit
            </Button>
            <Button variant="ghost" onClick={restore} disabled={!flips.size}>
              <IconRestore /> Restore received data
            </Button>
          </form>
        </>
      }
      stage={
        <div className="cs-wrap" style={{ ['--w' as string]: w }}>
          <section className="cs-col cs-sender">
            <h4>Sender</h4>
            <p className="cs-sub">Click a bit to change the data.</p>
            <ul className="word-list">
              {sent.map((d, i) => (
                <li key={i} className={frame.phase === 'sender' && frame.wordIndex === i ? 'on' : ''}>
                  <span className="wl-name">D{sub(i + 1)}</span>
                  <Bits bits={d} onFlip={(bi) => setData(sent.map((x, j) => (j === i ? flipAt(x, bi) : x)))} label={`Data word ${i + 1}`} />
                  <span className="wl-hex">{toHex(d)}</span>
                </li>
              ))}
              <li className={`cs-row ${frame.checksum ? 'shown' : 'pending'}`}>
                <span className="wl-name">Checksum</span>
                <Bits bits={frame.checksum ?? '·'.repeat(w)} className="cs-bits" />
                <span className="wl-hex">{frame.checksum ? toHex(frame.checksum) : ''}</span>
              </li>
            </ul>
          </section>

          <section className="cs-board" aria-label="Addition board">
            <h4>{add ? add.title : frame.phase === 'receiver' || frame.phase === 'done' ? 'Receiver total' : 'Running sum'}</h4>
            {add ? (
              <div className="adder" style={{ ['--cols' as string]: w + 1 }}>
                <span className="lbl">carry</span>
                <span className={`ac carry-out ${add.carryOut === '1' ? 'hot' : ''}`}>{add.carryOut === '1' ? '1' : ''}</span>
                {add.carries.map((c, i) => (
                  <span key={'c' + i} className={`ac carry ${c === '1' ? 'one' : ''} ${add.col === i ? 'col' : ''}`}>
                    {c}
                  </span>
                ))}
                <span className="lbl">{add.title.split(' + ')[0]}</span>
                <span className="ac" />
                {Array.from(add.a).map((b, i) => (
                  <span key={'a' + i} className={`ac bitc b${b} ${add.col === i ? 'col' : ''}`}>{b}</span>
                ))}
                <span className="lbl">+ {add.title.split(' + ')[1]}</span>
                <span className="ac op">+</span>
                {Array.from(add.b).map((b, i) => (
                  <span key={'b' + i} className={`ac bitc b${b} ${add.col === i ? 'col' : ''}`}>{b}</span>
                ))}
                <span className="rule" />
                <span className="lbl">result</span>
                <span className={`ac carry-out ${add.carryOut === '1' ? 'hot' : ''}`}>{add.carryOut === '1' ? '1' : ''}</span>
                {add.result.map((b, i) => (
                  <span key={'r' + i} className={`ac bitc res ${b ? 'b' + b : 'empty'} ${add.col === i ? 'col now' : ''}`}>{b || '·'}</span>
                ))}
              </div>
            ) : (
              <div className="sum-only">
                <Bits bits={frame.sum} />
                <span className="wl-hex">{toHex(frame.sum)}</span>
              </div>
            )}
            {add && add.wrap ? (
              <div className={`wrap-note ${add.wrap}`}>
                <svg viewBox="0 0 120 28" aria-hidden="true">
                  <path d="M6 22 C 6 4, 114 4, 114 18" />
                  <path d="M108 13 L114 20 L119 12" />
                </svg>
                <span>
                  End-around carry: {add.result.join('')} + 1 = <b>{add.wrapped ?? '…'}</b>
                </span>
              </div>
            ) : null}
            {frame.verdict ? (
              <div className={`verdict ${frame.verdict}`}>
                {frame.verdict === 'accept' ? 'Accepted: no error detected' : 'Rejected: error detected'}
                <span>total {frame.total} → complement {Array.from(frame.total ?? '').map((b) => (b === '0' ? '1' : '0')).join('')}</span>
              </div>
            ) : null}
          </section>

          <section className="cs-col cs-received">
            <h4>Received</h4>
            <p className="cs-sub">Click a bit to corrupt it in transit.</p>
            <ul className="word-list">
              {received.map((d, i) => (
                <li key={i} className={frame.phase === 'receiver' && frame.wordIndex === i ? 'on' : ''}>
                  <span className="wl-name">D′{sub(i + 1)}</span>
                  <Bits bits={d} onFlip={(bi) => toggleFlip(i, bi)} flipped={flipSet(i)} label={`Received word ${i + 1}`} />
                </li>
              ))}
              <li className={frame.phase === 'receiver' && frame.wordIndex === n ? 'on' : ''}>
                <span className="wl-name">Checksum′</span>
                <Bits bits={receivedCs} onFlip={(bi) => toggleFlip(n, bi)} flipped={flipSet(n)} label="Received checksum" />
              </li>
            </ul>
            <p className="cs-sub">{flips.size ? `${flips.size} bit${flips.size === 1 ? '' : 's'} flipped in transit.` : 'Channel is clean: received = sent.'}</p>
          </section>
        </div>
      }
      inspector={
        <Panel title="Values">
          <KeyValues
            rows={[
              ['Word width w', `${w} bits`],
              ['Words n', n],
              ['Phase', frame.phase === 'sender' ? 'Sender' : frame.phase === 'receiver' ? 'Receiver' : 'Verdict'],
              ['Running sum', <code key="s">{frame.sum}</code>],
              ['Checksum', frame.checksum ? <code key="c">{frame.checksum} ({toHex(frame.checksum)})</code> : '…'],
              ['Bits flipped', flips.size],
            ]}
          />
        </Panel>
      }
    />
  );
}
