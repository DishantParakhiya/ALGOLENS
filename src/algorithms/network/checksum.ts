import type { BaseFrame, Trace } from '../../core/types';

/**
 * One's-complement checksum (the Internet checksum of RFC 1071 when words are 16 bits).
 * Sender: sum all words with end-around carry, then complement. Receiver: sum words + checksum;
 * an all-ones total (complement = 0) means no error was detected.
 */
export const CHECKSUM_PSEUDO = [
  'procedure sendChecksum(D₁ … Dₙ)',
  '  sum ← 0',
  '  for i ← 1 to n',
  '    sum ← sum + Dᵢ                 // column by column, right to left',
  '    if a carry leaves the top bit',
  '      add it back at bit 0         // end-around carry',
  '  checksum ← NOT sum               // flip every bit',
  '  transmit D₁ … Dₙ and checksum',
  'procedure receive(D′₁ … D′ₙ, checksum′)',
  '  total ← D′₁ + … + D′ₙ + checksum′  // same one’s-complement sum',
  '  if NOT total = 0: accept          // total is all 1s',
  '  else: reject — error detected',
];
const L = { init: 2, loop: 3, add: 4, carry: 5, wrap: 6, complement: 7, send: 8, recv: 9, total: 10, accept: 11, reject: 12 };

export type Detail = 'bit' | 'word';

export interface AddView {
  title: string;
  a: string;
  b: string;
  /** Carry into each column (index 0 = leftmost); '' = not computed yet. */
  carries: string[];
  /** Result bit per column; '' = not computed yet. */
  result: string[];
  col: number | null;
  carryOut: '' | '0' | '1';
  wrap: null | 'pending' | 'applied';
  /** Value after the end-around carry was added. */
  wrapped: string | null;
}

export interface ChecksumFrame extends BaseFrame {
  phase: 'sender' | 'receiver' | 'done';
  /** Highlighted entry: sender → data word index; receiver → index in [...received, checksum]. */
  wordIndex: number | null;
  sum: string;
  add: AddView | null;
  checksum: string | null;
  total: string | null;
  verdict: 'accept' | 'reject' | null;
}

export interface ChecksumResult {
  sum: string;
  checksum: string;
  total: string;
  accepted: boolean;
}

export const toBits = (v: number, w: number) => v.toString(2).padStart(w, '0').slice(-w);
export const fromBits = (s: string) => parseInt(s, 2);
export const flip = (s: string) => s.replace(/[01]/g, (b) => (b === '0' ? '1' : '0'));
export const toHex = (s: string) => '0x' + fromBits(s).toString(16).toUpperCase().padStart(Math.ceil(s.length / 4), '0');

/** Plain one's-complement addition (no trace) — used for tests and for the receiver preview. */
export function onesAdd(a: string, b: string): string {
  const w = a.length;
  const mod = 2 ** w;
  let s = fromBits(a) + fromBits(b);
  if (s >= mod) s = (s % mod) + 1;
  return toBits(s, w);
}

export function checksumOf(words: string[]): string {
  const w = words[0].length;
  let sum = '0'.repeat(w);
  for (const d of words) sum = onesAdd(sum, d);
  return flip(sum);
}

export function validateWords(words: string[], label = 'Data'): void {
  if (words.length < 1 || words.length > 8) throw new RangeError(`${label}: use between 1 and 8 words.`);
  const w = words[0].length;
  if (w < 4 || w > 16) throw new RangeError(`${label}: each word must be 4–16 bits long.`);
  for (const d of words) {
    if (!/^[01]+$/.test(d)) throw new RangeError(`${label}: words may contain only 0 and 1.`);
    if (d.length !== w) throw new RangeError(`${label}: all words must have the same number of bits (${w}).`);
  }
}

export function checksumTrace(sent: string[], received: string[], receivedChecksum: string, detail: Detail = 'bit'): Trace<ChecksumFrame, ChecksumResult> {
  validateWords(sent);
  validateWords([...received, receivedChecksum], 'Received');
  const w = sent[0].length;
  if (received.length !== sent.length || receivedChecksum.length !== w) throw new RangeError('Received data must match the sent words in count and width.');

  const frames: ChecksumFrame[] = [];
  let phase: ChecksumFrame['phase'] = 'sender';
  let checksum: string | null = null;
  let total: string | null = null;

  const snap = (line: number, note: string, tone: ChecksumFrame['tone'], sum: string, wordIndex: number | null, add: AddView | null, verdict: ChecksumFrame['verdict'] = null) => {
    frames.push({
      line,
      note,
      tone,
      phase,
      wordIndex,
      sum,
      add: add ? { ...add, carries: add.carries.slice(), result: add.result.slice() } : null,
      checksum,
      total,
      verdict,
    });
  };

  /** One's-complement addition with a frame per column (or one per word). */
  const addTraced = (sum: string, d: string, title: string, wordIndex: number, line: number): string => {
    const view: AddView = {
      title,
      a: sum,
      b: d,
      carries: new Array(w).fill(''),
      result: new Array(w).fill(''),
      col: null,
      carryOut: '',
      wrap: null,
      wrapped: null,
    };
    let carry = 0;
    view.carries[w - 1] = '0';
    snap(line, `${title}: add ${d} to the running sum ${sum}, starting at the rightmost column.`, 'info', sum, wordIndex, view);
    for (let c = w - 1; c >= 0; c--) {
      const x = Number(sum[c]);
      const y = Number(d[c]);
      const t = x + y + carry;
      view.result[c] = String(t % 2);
      view.col = c;
      const nextCarry = t >> 1;
      if (c > 0) view.carries[c - 1] = String(nextCarry);
      else view.carryOut = String(nextCarry) as '0' | '1';
      if (detail === 'bit') {
        snap(line, `Bit ${w - 1 - c}: ${x} + ${y} + carry ${carry} = ${t} → write ${t % 2}, carry ${nextCarry}.`, 'compare', sum, wordIndex, view);
      }
      carry = nextCarry;
    }
    view.col = null;
    let raw = view.result.join('');
    if (detail === 'word') {
      snap(line, `${sum} + ${d} = ${carry ? '1 ' : ''}${raw}${carry ? ' (with a carry out of the top bit)' : ''}.`, 'compare', sum, wordIndex, view);
    }
    if (carry) {
      view.wrap = 'pending';
      snap(L.carry, `A carry of 1 leaves the top bit. In one’s-complement arithmetic it wraps around to bit 0.`, 'write', sum, wordIndex, view);
      raw = toBits(fromBits(raw) + 1, w); // cannot overflow again: raw ≤ 2^w − 2 when a carry occurred
      view.wrap = 'applied';
      view.wrapped = raw;
      snap(L.wrap, `End-around carry: ${view.result.join('')} + 1 = ${raw}.`, 'write', raw, wordIndex, view);
    } else {
      snap(line, `No carry out of the top bit. Sum = ${raw}.`, 'info', raw, wordIndex, view);
    }
    return raw;
  };

  // ---- sender
  let sum = '0'.repeat(w);
  snap(1, `Sender: ${sent.length} data word${sent.length === 1 ? '' : 's'} of ${w} bits. Their checksum lets the receiver spot corrupted bits.`, 'info', sum, null, null);
  snap(L.init, `Start the running sum at ${sum}.`, 'info', sum, null, null);
  sent.forEach((d, i) => {
    sum = addTraced(sum, d, `sum + D${sub(i + 1)}`, i, L.add);
  });
  checksum = flip(sum);
  snap(L.complement, `Complement the sum ${sum}: every 0 becomes 1 and every 1 becomes 0. Checksum = ${checksum} (${toHex(checksum)}).`, 'settle', sum, null, null);
  snap(L.send, `Transmit the data words followed by the checksum.`, 'info', sum, null, null);

  // ---- receiver
  phase = 'receiver';
  const all = [...received, receivedChecksum];
  let acc = '0'.repeat(w);
  total = acc;
  snap(L.recv, `Receiver: add every received word and the received checksum with the same one’s-complement sum.`, 'info', acc, null, null);
  all.forEach((d, i) => {
    const title = i < received.length ? `total + D′${sub(i + 1)}` : `total + checksum′`;
    acc = addTraced(acc, d, title, i, L.total);
    total = acc;
  });
  const ok = /^1+$/.test(acc);
  phase = 'done';
  if (ok) {
    snap(L.accept, `Total = ${acc}: all 1s, so its complement is 0. No error detected — accept the data.`, 'success', acc, null, null, 'accept');
  } else {
    snap(L.reject, `Total = ${acc} is not all 1s (complement ${flip(acc)} ≠ 0). Error detected — discard the data.`, 'fail', acc, null, null, 'reject');
  }
  return { frames, result: { sum, checksum, total: acc, accepted: ok } };
}

function sub(n: number): string {
  const digits = '₀₁₂₃₄₅₆₇₈₉';
  return String(n)
    .split('')
    .map((d) => digits[Number(d)])
    .join('');
}

/** ASCII text → words of `width` bits (8 or 16). Odd byte counts are zero-padded (RFC 1071). */
export function textToWords(text: string, width: 8 | 16): string[] {
  const bytes = Array.from(text)
    .map((ch) => ch.charCodeAt(0))
    .filter((c) => c < 256);
  if (width === 8) return bytes.map((b) => toBits(b, 8));
  if (bytes.length % 2) bytes.push(0);
  const out: string[] = [];
  for (let i = 0; i < bytes.length; i += 2) out.push(toBits((bytes[i] << 8) | bytes[i + 1], 16));
  return out;
}
