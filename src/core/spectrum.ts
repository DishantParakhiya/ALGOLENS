/**
 * The AlgoLens spectrum: settled values and depth rings move from indigo to lime.
 * Returns a CSS colour that references theme tokens, so it re-colours automatically
 * when the theme changes. Stops are --sp-0 … --sp-4 (see tokens.css / DESIGN.md §2).
 */
export function spectrum(t: number): string {
  const x = Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0)) * 4;
  const i = Math.min(3, Math.floor(x));
  const f = x - i;
  const pctA = Math.round((1 - f) * 100);
  if (pctA >= 100) return `var(--sp-${i})`;
  if (pctA <= 0) return `var(--sp-${i + 1})`;
  return `color-mix(in oklab, var(--sp-${i}) ${pctA}%, var(--sp-${i + 1}))`;
}

/** Spectrum position for a depth level, spreading levels across the ramp. */
export function depthColor(level: number, maxLevel: number): string {
  if (maxLevel <= 0) return spectrum(0);
  return spectrum(level / maxLevel);
}
