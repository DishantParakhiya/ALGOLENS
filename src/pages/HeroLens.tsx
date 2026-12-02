import { useEffect, useRef } from 'react';
import { mulberry32 } from '../core/random';
import type { Theme } from '../core/hooks/useTheme';
import { useReducedMotion } from '../components/ui/primitives';

const N = 41; // grid cells per side (odd, so the origin is the centre)

function hexToRgb(h: string): [number, number, number] {
  const s = h.trim().replace('#', '');
  const v = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function readPalette() {
  const cs = getComputedStyle(document.documentElement);
  const stops = [0, 1, 2, 3, 4].map((i) => hexToRgb(cs.getPropertyValue(`--sp-${i}`) || '#888888'));
  return {
    stops,
    wall: cs.getPropertyValue('--line-strong').trim() || '#b9c3d0',
    surface: cs.getPropertyValue('--surface').trim() || '#ffffff',
    compare: cs.getPropertyValue('--compare').trim() || '#f2a900',
    ink: cs.getPropertyValue('--ink').trim() || '#101b2d',
  };
}

function ramp(stops: [number, number, number][], t: number): string {
  const x = Math.min(1, Math.max(0, t)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const f = x - i;
  const c = stops[i].map((a, k) => Math.round(a + (stops[i + 1][k] - a) * f));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** BFS from the centre of a random field, distances precomputed; the wave is revealed over time. */
function buildField(seed: number) {
  const rng = mulberry32(seed);
  const walls = new Uint8Array(N * N);
  const c = (N - 1) / 2;
  for (let i = 0; i < N * N; i++) {
    const r = Math.floor(i / N);
    const k = i % N;
    const inside = Math.hypot(r - c, k - c) <= c + 0.2;
    walls[i] = !inside ? 2 : rng() < 0.27 ? 1 : 0;
  }
  const start = c * N + c;
  walls[start] = 0;
  const dist = new Int16Array(N * N).fill(-1);
  dist[start] = 0;
  const q = [start];
  let max = 0;
  for (let h = 0; h < q.length; h++) {
    const u = q[h];
    const r = Math.floor(u / N);
    const k = u % N;
    for (const [dr, dk] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) {
      const nr = r + dr;
      const nk = k + dk;
      if (nr < 0 || nk < 0 || nr >= N || nk >= N) continue;
      const v = nr * N + nk;
      if (walls[v] || dist[v] !== -1) continue;
      dist[v] = dist[u] + 1;
      if (dist[v] > max) max = dist[v];
      q.push(v);
    }
  }
  return { walls, dist, max };
}

export function HeroLens({ theme }: { theme: Theme }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ringRef = useRef<SVGGElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pal = readPalette();
    let raf = 0;
    let seed = 20261130;
    let field = buildField(seed);
    let t0 = performance.now();
    const STEP = 70; // ms per BFS level
    const HOLD = 1600;

    const size = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.width * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return rect.width;
    };
    let W = size();

    const draw = (level: number, fade: number) => {
      const cell = W / N;
      ctx.clearRect(0, 0, W, W);
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, W / 2, W / 2 - 1, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(0, 0, W, W);
      ctx.globalAlpha = fade;
      for (let i = 0; i < N * N; i++) {
        const w = field.walls[i];
        if (w === 2) continue;
        const x = (i % N) * cell;
        const y = Math.floor(i / N) * cell;
        const g = 0.9;
        if (w === 1) {
          ctx.fillStyle = pal.wall;
          ctx.globalAlpha = fade * 0.55;
          ctx.fillRect(x + g, y + g, cell - 2 * g, cell - 2 * g);
          ctx.globalAlpha = fade;
          continue;
        }
        const d = field.dist[i];
        if (d === -1 || d > level) continue;
        if (level - d < 1.2 && level < field.max + 1) {
          ctx.fillStyle = pal.compare; // the live wavefront
        } else {
          ctx.fillStyle = ramp(pal.stops, d / field.max);
        }
        ctx.fillRect(x + g, y + g, cell - 2 * g, cell - 2 * g);
      }
      ctx.globalAlpha = 1;
      // origin marker
      const cx = W / 2;
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2;
      const h = cell * 1.6;
      const a = cell * 0.7;
      ctx.beginPath();
      ctx.moveTo(cx - h, cx - h + a); ctx.lineTo(cx - h, cx - h); ctx.lineTo(cx - h + a, cx - h);
      ctx.moveTo(cx + h - a, cx - h); ctx.lineTo(cx + h, cx - h); ctx.lineTo(cx + h, cx - h + a);
      ctx.moveTo(cx + h, cx + h - a); ctx.lineTo(cx + h, cx + h); ctx.lineTo(cx + h - a, cx + h);
      ctx.moveTo(cx - h + a, cx + h); ctx.lineTo(cx - h, cx + h); ctx.lineTo(cx - h, cx + h - a);
      ctx.stroke();
      ctx.restore();
    };

    if (reduced) {
      draw(field.max + 2, 1);
      return;
    }

    const loop = (now: number) => {
      const el = now - t0;
      const level = el / STEP;
      const total = (field.max + 2) * STEP;
      let fade = 1;
      if (el > total + HOLD) {
        fade = Math.max(0, 1 - (el - total - HOLD) / 500);
        if (fade === 0) {
          seed += 1;
          field = buildField(seed);
          t0 = now;
        }
      }
      draw(level, fade);
      if (ringRef.current) ringRef.current.style.transform = `rotate(${Math.min(1, el / total) * 90}deg)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onResize = () => {
      W = size();
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [theme, reduced]);

  const ticks = Array.from({ length: 72 }, (_, i) => i);
  return (
    <figure className="hero-lens">
      <div className="lens">
        <svg className="lens-rim" viewBox="0 0 400 400" aria-hidden="true">
          <circle cx="200" cy="200" r="197" className="rim-outer" />
          <g ref={ringRef} className="rim-ticks">
            {ticks.map((i) => {
              const a = (i / ticks.length) * Math.PI * 2;
              const long = i % 6 === 0;
              const r1 = 197;
              const r2 = long ? 184 : 190;
              return <line key={i} x1={200 + Math.cos(a) * r1} y1={200 + Math.sin(a) * r1} x2={200 + Math.cos(a) * r2} y2={200 + Math.sin(a) * r2} className={long ? 'long' : ''} />;
            })}
          </g>
        </svg>
        <canvas ref={canvasRef} className="lens-canvas" aria-hidden="true" />
      </div>
      <figcaption>Breadth-first search spreading from the centre of a random field. Each colour is one distance ring.</figcaption>
    </figure>
  );
}
