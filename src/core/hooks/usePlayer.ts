import { useCallback, useEffect, useRef, useState } from 'react';
import { readPref, writePref } from '../storage';

export const SPEEDS = [0.25, 0.5, 1, 2, 4, 8] as const;
export type Speed = (typeof SPEEDS)[number];

const isSpeed = (v: unknown): v is Speed => typeof v === 'number' && (SPEEDS as readonly number[]).includes(v);

export interface Player {
  index: number;
  count: number;
  playing: boolean;
  speed: Speed;
  atStart: boolean;
  atEnd: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  step: (delta: number) => void;
  seek: (index: number) => void;
  toStart: () => void;
  toEnd: () => void;
  setSpeed: (s: Speed) => void;
  /** Ask the player to land on `index` the next time the frames array changes. */
  seekOnNextTrace: (index: number) => void;
}

/**
 * Playback state machine over a precomputed list of frames.
 * When `frames` changes identity (new input), playback pauses and returns to frame 0
 * (or to a requested index — see seekOnNextTrace).
 */
export function usePlayer(frames: readonly unknown[], baseDelay: number): Player {
  const count = Math.max(1, frames.length);
  const [tracked, setTracked] = useState(frames);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeedState] = useState<Speed>(() => readPref<Speed>('speed', isSpeed, 1));
  const pendingSeek = useRef<number | null>(null);

  // Derived-state reset when a new trace arrives (React "adjust state during render" pattern).
  // The ref is only read here (render must stay pure under StrictMode); it is cleared after commit.
  if (tracked !== frames) {
    setTracked(frames);
    setIndex(Math.max(0, Math.min(pendingSeek.current ?? 0, count - 1)));
    setPlaying(false);
  }
  useEffect(() => {
    pendingSeek.current = null;
  }, [frames]);

  const safeIndex = Math.min(index, count - 1);
  const delay = baseDelay / speed;

  useEffect(() => {
    if (!playing) return;
    if (safeIndex >= count - 1) {
      setPlaying(false);
      return;
    }
    // Very fast speeds advance several frames per tick instead of firing sub-16 ms timers.
    const stride = delay < 16 ? Math.ceil(16 / delay) : 1;
    const t = window.setTimeout(() => {
      setIndex((i) => Math.min(i + stride, count - 1));
    }, Math.max(16, delay));
    return () => window.clearTimeout(t);
  }, [playing, safeIndex, delay, count]);

  const play = useCallback(() => {
    setIndex((i) => (i >= count - 1 ? 0 : i));
    setPlaying(count > 1);
  }, [count]);
  const pause = useCallback(() => setPlaying(false), []);
  const toggle = useCallback(() => {
    if (playing) setPlaying(false);
    else {
      setIndex((i) => (i >= count - 1 ? 0 : i));
      setPlaying(count > 1);
    }
  }, [playing, count]);
  const step = useCallback(
    (delta: number) => {
      setPlaying(false);
      setIndex((i) => Math.max(0, Math.min(count - 1, Math.min(i, count - 1) + delta)));
    },
    [count],
  );
  const seek = useCallback(
    (i: number) => {
      setPlaying(false);
      setIndex(Math.max(0, Math.min(count - 1, Math.round(i))));
    },
    [count],
  );
  const toStart = useCallback(() => seek(0), [seek]);
  const toEnd = useCallback(() => seek(count - 1), [seek, count]);
  const setSpeed = useCallback((s: Speed) => {
    setSpeedState(s);
    writePref('speed', s);
  }, []);
  const seekOnNextTrace = useCallback((i: number) => {
    pendingSeek.current = i;
  }, []);

  return {
    index: safeIndex,
    count,
    playing,
    speed,
    atStart: safeIndex === 0,
    atEnd: safeIndex >= count - 1,
    play,
    pause,
    toggle,
    step,
    seek,
    toStart,
    toEnd,
    setSpeed,
    seekOnNextTrace,
  };
}
