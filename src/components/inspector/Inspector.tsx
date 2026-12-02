import { useEffect, useRef, type ReactNode } from 'react';
import type { BaseFrame } from '../../core/types';

export function Panel({ title, hint, children, className = '' }: { title: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`panel ${className}`}>
      <header className="panel-head">
        <h3>{title}</h3>
        {hint ? <span className="panel-hint">{hint}</span> : null}
      </header>
      <div className="panel-body">{children}</div>
    </section>
  );
}

/** Pseudocode with the current line highlighted. `{>}`-style tokens are replaced per sort order. */
export function Pseudocode({ lines, active, tokens }: { lines: string[]; active: number; tokens?: Record<string, string> }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('.on');
    const box = ref.current;
    if (!el || !box) return;
    const top = el.offsetTop - box.offsetTop;
    if (top < box.scrollTop || top + el.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTo({ top: Math.max(0, top - box.clientHeight / 3) });
    }
  }, [active]);
  return (
    <ol ref={ref} className="pseudo" aria-label="Pseudocode">
      {lines.map((raw, i) => {
        let text = raw;
        if (tokens) for (const [k, v] of Object.entries(tokens)) text = text.split(k).join(v);
        const comment = text.indexOf('//');
        const code = (comment >= 0 ? text.slice(0, comment) : text).trimEnd();
        const note = comment >= 0 ? text.slice(comment).trim() : '';
        const indent = code.length - code.trimStart().length;
        const on = i + 1 === active;
        return (
          <li key={i} className={on ? 'on' : ''} aria-current={on ? 'step' : undefined}>
            <span className="ln">{i + 1}</span>
            <code style={{ ['--ind' as string]: indent }}>
              {highlight(code.trimStart())}
              {note ? <span className="cm">{note}</span> : null}
            </code>
          </li>
        );
      })}
    </ol>
  );
}

const KEYWORDS = /\b(procedure|for|to|downto|while|if|else|return|and|or|not|each|in|continue|break)\b/g;
function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of code.matchAll(KEYWORDS)) {
    if (m.index! > last) out.push(code.slice(last, m.index));
    out.push(
      <span key={m.index} className="kw">
        {m[0]}
      </span>,
    );
    last = m.index! + m[0].length;
  }
  out.push(code.slice(last));
  return out;
}

export function KeyValues({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="kv">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Notes of every frame up to the current one; click to jump. */
export function StepLog({ frames, index, onSeek }: { frames: readonly BaseFrame[]; index: number; onSeek: (i: number) => void }) {
  const ref = useRef<HTMLOListElement>(null);
  const from = Math.max(0, index - 80);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [index]);
  const items = [];
  for (let i = from; i <= index; i++) {
    const f = frames[i];
    items.push(
      <li key={i} className={i === index ? 'on' : ''}>
        <button type="button" onClick={() => onSeek(i)} title={`Jump to step ${i + 1}`}>
          <span className={`dot dot-${f.tone}`} aria-hidden="true" />
          <span className="n">{i + 1}</span>
          <span className="t">{f.note}</span>
        </button>
      </li>,
    );
  }
  return (
    <ol ref={ref} className="steplog" aria-label="Step log">
      {from > 0 ? <li className="more">{from} earlier steps</li> : null}
      {items}
    </ol>
  );
}

export function StructureList({ items, empty, kind }: { items: { label: string; sub?: string; stale?: boolean }[]; empty: string; kind: 'queue' | 'stack' | 'heap' }) {
  if (!items.length) return <p className="muted small">{empty}</p>;
  return (
    <ol className={`struct struct-${kind}`}>
      {items.map((it, i) => (
        <li key={i} className={`${i === 0 ? 'first' : ''} ${it.stale ? 'stale' : ''}`}>
          <b>{it.label}</b>
          {it.sub ? <span>{it.sub}</span> : null}
        </li>
      ))}
    </ol>
  );
}
