import { useEffect, type ReactNode } from 'react';
import type { AlgorithmMeta, BaseFrame } from '../core/types';
import type { Player } from '../core/hooks/usePlayer';
import { PlayerBar } from '../components/player/PlayerBar';
import { Panel, Pseudocode, StepLog } from '../components/inspector/Inspector';

export type LegendItem =
  | { kind: 'swatch'; color: string; label: string }
  | { kind: 'spectrum'; label: string }
  | { kind: 'reticle'; label: string }
  | { kind: 'ring'; color: string; label: string; dashed?: boolean }
  | { kind: 'line'; color: string; label: string; dashed?: boolean };

export interface WorkbenchProps {
  meta: AlgorithmMeta;
  frames: readonly BaseFrame[];
  player: Player;
  toolbar: ReactNode;
  stage: ReactNode;
  stageLabel: string;
  stageClass?: string;
  inspector?: ReactNode;
  legend: LegendItem[];
  tokens?: Record<string, string>;
  pseudocode?: string[];
  onShuffle?: () => void;
}

function isTyping(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  if (t.isContentEditable) return true;
  const tag = t.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  const role = t.getAttribute('role');
  return role === 'slider' || role === 'radio';
}

/** Global playback shortcuts while a workbench is on screen. */
function useShortcuts(player: Player, onShuffle?: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (document.querySelector('.scrim')) return;
      const big = e.shiftKey ? 10 : 1;
      switch (e.key) {
        case ' ':
        case 'k':
          e.preventDefault();
          player.toggle();
          break;
        case 'ArrowRight':
        case 'l':
          e.preventDefault();
          player.step(big);
          break;
        case 'ArrowLeft':
        case 'j':
          e.preventDefault();
          player.step(-big);
          break;
        case 'Home':
          e.preventDefault();
          player.toStart();
          break;
        case 'End':
          e.preventDefault();
          player.toEnd();
          break;
        case 'r':
        case 'R':
          if (onShuffle) {
            e.preventDefault();
            onShuffle();
          }
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player, onShuffle]);
}

function Legend({ items }: { items: LegendItem[] }) {
  return (
    <ul className="legend" aria-label="Legend">
      {items.map((it) => (
        <li key={it.label}>
          {it.kind === 'swatch' && <i className="sw" style={{ background: it.color }} />}
          {it.kind === 'spectrum' && <i className="sw sw-spectrum" />}
          {it.kind === 'reticle' && <i className="sw-reticle" />}
          {it.kind === 'ring' && <i className={`sw-ring ${it.dashed ? 'dashed' : ''}`} style={{ borderColor: it.color }} />}
          {it.kind === 'line' && <i className={`sw-line ${it.dashed ? 'dashed' : ''}`} style={{ borderColor: it.color }} />}
          {it.label}
        </li>
      ))}
    </ul>
  );
}

export function Workbench(p: WorkbenchProps) {
  const { player, frames } = p;
  const frame = frames[player.index] ?? frames[0];
  useShortcuts(player, p.onShuffle);
  return (
    <div className="workbench">
      <div className="wb-main">
        <div className="wb-toolbar">{p.toolbar}</div>
        <div className={`stage ${p.stageClass ?? ''}`} role="img" aria-label={p.stageLabel}>
          {p.stage}
        </div>
        <div className={`caption tone-${frame.tone}`} aria-live={player.playing ? 'off' : 'polite'}>
          <span className="dot" aria-hidden="true" />
          <p>{frame.note}</p>
        </div>
        <PlayerBar player={player} frames={frames} />
        <Legend items={p.legend} />
      </div>
      <aside className="wb-inspector" aria-label="Inspector">
        <Panel title="Pseudocode" hint={frame.line ? `line ${frame.line}` : undefined} className="panel-code">
          <Pseudocode lines={p.pseudocode ?? p.meta.pseudocode} active={frame.line} tokens={p.tokens} />
        </Panel>
        {p.inspector}
        <Panel title="Step log" hint="click a step to jump" className="panel-log">
          <StepLog frames={frames} index={player.index} onSeek={player.seek} />
        </Panel>
      </aside>
    </div>
  );
}
