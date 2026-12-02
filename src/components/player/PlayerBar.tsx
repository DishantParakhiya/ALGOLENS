import { useMemo, useRef } from 'react';
import type { BaseFrame, Tone } from '../../core/types';
import { SPEEDS, type Player, type Speed } from '../../core/hooks/usePlayer';
import { IconButton } from '../ui/primitives';
import { IconPause, IconPlay, IconStepBack, IconStepFwd, IconToEnd, IconToStart } from '../ui/Icons';

const RANK: Record<Tone, number> = { neutral: 0, info: 1, compare: 2, settle: 3, write: 4, fail: 5, success: 5 };
const BUCKETS = 240;

/** The run timeline: one column per frame (bucketed), coloured by tone. Doubles as the scrubber. */
function Timeline({ frames, player }: { frames: readonly BaseFrame[]; player: Player }) {
  const ref = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const count = frames.length;
  const buckets = useMemo(() => {
    const n = Math.min(BUCKETS, count);
    const out: Tone[] = [];
    for (let b = 0; b < n; b++) {
      const from = Math.floor((b * count) / n);
      const to = Math.max(from + 1, Math.floor(((b + 1) * count) / n));
      let best: Tone = 'neutral';
      for (let i = from; i < to; i++) if (RANK[frames[i].tone] > RANK[best]) best = frames[i].tone;
      out.push(best);
    }
    return out;
  }, [frames, count]);

  const seekFromEvent = (clientX: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    player.seek(t * (count - 1));
  };
  const onKey = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
    if (e.key in map) {
      e.preventDefault();
      e.stopPropagation();
      player.step(map[e.key]);
    } else if (e.key === 'Home') {
      e.preventDefault();
      e.stopPropagation();
      player.toStart();
    } else if (e.key === 'End') {
      e.preventDefault();
      e.stopPropagation();
      player.toEnd();
    }
  };

  const n = buckets.length;
  const progress = count > 1 ? player.index / (count - 1) : 1;
  return (
    <div className="tl-wrap">
    <svg
      ref={ref}
      className="timeline"
      viewBox={`0 0 ${n} 10`}
      preserveAspectRatio="none"
      role="slider"
      tabIndex={0}
      aria-label="Run timeline"
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={player.index + 1}
      aria-valuetext={`Step ${player.index + 1} of ${count}`}
      onKeyDown={onKey}
      onPointerDown={(e) => {
        dragging.current = true;
        (e.currentTarget as Element).setPointerCapture(e.pointerId);
        seekFromEvent(e.clientX);
      }}
      onPointerMove={(e) => dragging.current && seekFromEvent(e.clientX)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    >
      {buckets.map((tone, i) => (
        <rect key={i} x={i + 0.12} y={tone === 'neutral' || tone === 'info' ? 6 : 2} width={0.76} height={tone === 'neutral' || tone === 'info' ? 4 : 8} className={`tl tl-${tone} ${i / Math.max(1, n - 1) <= progress + 1e-9 ? 'played' : ''}`} />
      ))}
    </svg>
    <span className="tl-playhead" style={{ left: `${progress * 100}%` }} aria-hidden="true" />
    </div>
  );
}

export function PlayerBar({ player, frames }: { player: Player; frames: readonly BaseFrame[] }) {
  const progress = player.count > 1 ? (player.index / (player.count - 1)) * 100 : 100;
  return (
    <div className="player">
      <div className="transport" role="group" aria-label="Playback">
        <IconButton label="Go to start" shortcut="Home" onClick={player.toStart} disabled={player.atStart}>
          <IconToStart />
        </IconButton>
        <IconButton label="Step back" shortcut="←" onClick={() => player.step(-1)} disabled={player.atStart}>
          <IconStepBack />
        </IconButton>
        <IconButton label={player.playing ? 'Pause' : player.atEnd ? 'Replay' : 'Play'} shortcut="Space" className="play" onClick={player.toggle} aria-pressed={player.playing}>
          {player.playing ? <IconPause /> : <IconPlay />}
        </IconButton>
        <IconButton label="Step forward" shortcut="→" onClick={() => player.step(1)} disabled={player.atEnd}>
          <IconStepFwd />
        </IconButton>
        <IconButton label="Go to end" shortcut="End" onClick={player.toEnd} disabled={player.atEnd}>
          <IconToEnd />
        </IconButton>
      </div>
      <div className="scrub" style={{ ['--progress' as string]: `${progress}%` }}>
        <Timeline frames={frames} player={player} />
        <div className="scrub-meta">
          <span className="step-count">
            Step <b>{player.index + 1}</b> of {player.count}
          </span>
          <label className="speed">
            <span>Speed</span>
            <select value={player.speed} onChange={(e) => player.setSpeed(Number(e.target.value) as Speed)}>
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}
