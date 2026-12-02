import type { CSSProperties } from 'react';

/** HTML focus reticle: four corner brackets that glide to the element being examined. */
export function Reticle({ style, visible = true }: { style: CSSProperties; visible?: boolean }) {
  return (
    <div className={`reticle ${visible ? '' : 'hidden'}`} style={style} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}

/** SVG focus reticle around a box centred at (cx, cy). */
export function ReticleSvg({ cx, cy, size, visible = true }: { cx: number; cy: number; size: number; visible?: boolean }) {
  const h = size / 2;
  const a = Math.max(6, size * 0.28);
  const d = [
    `M${-h},${-h + a}V${-h}H${-h + a}`,
    `M${h - a},${-h}H${h}V${-h + a}`,
    `M${h},${h - a}V${h}H${h - a}`,
    `M${-h + a},${h}H${-h}V${h - a}`,
  ].join('');
  return (
    <g className={`reticle-svg ${visible ? '' : 'hidden'}`} style={{ transform: `translate(${cx}px, ${cy}px)` }} aria-hidden="true">
      <path d={d} />
    </g>
  );
}
