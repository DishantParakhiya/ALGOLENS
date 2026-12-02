/** A row of bit cells. When `onFlip` is given each bit is a button that flips it. */
export function Bits({
  bits,
  onFlip,
  flipped,
  active,
  className = '',
  label,
}: {
  bits: string;
  onFlip?: (i: number) => void;
  flipped?: Set<number>;
  active?: number | null;
  className?: string;
  label?: string;
}) {
  return (
    <span className={`bits ${className}`} role={onFlip ? 'group' : undefined} aria-label={label}>
      {Array.from(bits).map((b, i) => {
        const cls = `bit b${b} ${flipped?.has(i) ? 'flipped' : ''} ${active === i ? 'active' : ''}`;
        return onFlip ? (
          <button key={i} type="button" className={cls} onClick={() => onFlip(i)} aria-label={`Bit ${i + 1} is ${b}${flipped?.has(i) ? ', flipped in transit' : ''}. Flip it.`}>
            {b}
          </button>
        ) : (
          <span key={i} className={cls}>
            {b}
          </span>
        );
      })}
    </span>
  );
}

export function flipAt(s: string, i: number): string {
  return s.slice(0, i) + (s[i] === '0' ? '1' : '0') + s.slice(i + 1);
}
