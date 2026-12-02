import type { BaseFrame, Trace } from '../../core/types';

/**
 * Cyclic redundancy check by modulo-2 (XOR) long division.
 * With a zero initial register and no bit reflection this is the textbook CRC
 * (e.g. CRC-8/SMBUS for x⁸+x²+x+1 and CRC-16/XMODEM for x¹⁶+x¹²+x⁵+1).
 */
export const CRC_PSEUDO = [
  'procedure crcSend(data, G)          // G has r + 1 bits',
  '  B ← data followed by r zeros',
  '  for i ← 0 to |data| − 1',
  '    if B[i] = 1',
  '      B[i … i + r] ← B[i … i + r] XOR G',
  '  remainder ← last r bits of B',
  '  transmit data followed by remainder',
  'procedure crcReceive(R, G)',
  '  divide R by G the same way (no zeros appended)',
  '  if remainder = 0…0: accept',
  '  else: reject — error detected',
];
const L = { append: 2, loop: 3, test: 4, xor: 5, rem: 6, send: 7, recv: 8, divide: 9, accept: 10, reject: 11 };

export interface CrcPreset {
  id: string;
  name: string;
  poly: string;
  bits: string;
}

export const CRC_PRESETS: CrcPreset[] = [
  { id: 'crc3', name: 'CRC-3', poly: 'x³ + x + 1', bits: '1011' },
  { id: 'crc4', name: 'CRC-4-ITU', poly: 'x⁴ + x + 1', bits: '10011' },
  { id: 'crc8', name: 'CRC-8', poly: 'x⁸ + x² + x + 1', bits: '100000111' },
  { id: 'crc16', name: 'CRC-16-CCITT', poly: 'x¹⁶ + x¹² + x⁵ + 1', bits: '10001000000100001' },
];

export interface CrcRow {
  /** Offset of the generator under the dividend. */
  at: number;
  /** Bits above the generator before the XOR. */
  window: string;
  /** Bits after the XOR. */
  out: string;
}

export interface CrcFrame extends BaseFrame {
  phase: 'sender' | 'receiver' | 'done';
  /** Working register after the XOR steps so far. */
  bits: string;
  /** Dividend at the start of this phase. */
  initial: string;
  /** Quotient bits computed so far. */
  quotient: string;
  pos: number | null;
  rows: CrcRow[];
  remainder: string | null;
  codeword: string | null;
  verdict: 'accept' | 'reject' | null;
}

export interface CrcResult {
  remainder: string;
  codeword: string;
  receiverRemainder: string;
  accepted: boolean;
}

export function validateCrc(data: string, gen: string): void {
  if (!/^[01]{1,32}$/.test(data)) throw new RangeError('Data must be 1–32 bits of 0 and 1.');
  if (!/^1[01]{1,16}$/.test(gen)) throw new RangeError('The generator must start with 1 and be 2–17 bits long.');
}

const xorBits = (a: string, b: string) => Array.from(a, (c, i) => (c === b[i] ? '0' : '1')).join('');

/** Remainder of bits ÷ gen (mod-2). Plain version for tests. */
export function mod2Remainder(bits: string, gen: string): string {
  const r = gen.length - 1;
  const b = bits.split('');
  for (let i = 0; i + r < b.length; i++) {
    if (b[i] === '1') for (let k = 0; k <= r; k++) b[i + k] = b[i + k] === gen[k] ? '0' : '1';
  }
  return b.slice(b.length - r).join('');
}

export function crcTrace(data: string, gen: string, received: string): Trace<CrcFrame, CrcResult> {
  validateCrc(data, gen);
  const r = gen.length - 1;
  if (!/^[01]+$/.test(received) || received.length !== data.length + r) {
    throw new RangeError(`The received codeword must be ${data.length + r} bits.`);
  }
  const frames: CrcFrame[] = [];
  let phase: CrcFrame['phase'] = 'sender';
  let codeword: string | null = null;

  const divide = (start: string, steps: number, label: string) => {
    let bits = start;
    let quotient = '';
    const rows: CrcRow[] = [];
    const snap = (line: number, note: string, tone: CrcFrame['tone'], pos: number | null, remainder: string | null = null, verdict: CrcFrame['verdict'] = null) =>
      frames.push({ line, note, tone, phase, bits, initial: start, quotient, pos, rows: rows.map((x) => ({ ...x })), remainder, codeword, verdict });
    for (let i = 0; i < steps; i++) {
      const lead = bits[i];
      if (lead === '1') {
        const window = bits.slice(i, i + r + 1);
        const out = xorBits(window, gen);
        quotient += '1';
        bits = bits.slice(0, i) + out + bits.slice(i + r + 1);
        rows.push({ at: i, window, out });
        snap(L.xor, `${label} bit ${i} is 1: write 1 in the quotient and XOR ${window} with ${gen} → ${out}.`, 'write', i);
      } else {
        quotient += '0';
        snap(L.test, `${label} bit ${i} is 0: write 0 in the quotient and move one position right (XOR with zeros changes nothing).`, 'compare', i);
      }
    }
    const remainder = bits.slice(bits.length - r);
    return { bits, remainder, snap };
  };

  // ---- sender
  const dividend = data + '0'.repeat(r);
  frames.push({ line: 1, note: `Sender: data ${data} (${data.length} bits), generator ${gen} of degree r = ${r}.`, tone: 'info', phase, bits: data, initial: data, quotient: '', pos: null, rows: [], remainder: null, codeword: null, verdict: null });
  frames.push({ line: L.append, note: `Append r = ${r} zero${r === 1 ? '' : 's'}: the dividend is ${dividend}.`, tone: 'info', phase, bits: dividend, initial: dividend, quotient: '', pos: null, rows: [], remainder: null, codeword: null, verdict: null });
  const s = divide(dividend, data.length, 'Dividend');
  codeword = data + s.remainder;
  s.snap(L.rem, `The last ${r} bits are the remainder: CRC = ${s.remainder}.`, 'settle', null, s.remainder);
  s.snap(L.send, `Transmit the codeword ${data}|${s.remainder} — it is now exactly divisible by ${gen}.`, 'info', null, s.remainder);

  // ---- receiver
  phase = 'receiver';
  frames.push({ line: L.recv, note: `Receiver: divide the received ${received.length} bits by the same generator ${gen}.`, tone: 'info', phase, bits: received, initial: received, quotient: '', pos: null, rows: [], remainder: null, codeword, verdict: null });
  const rcv = divide(received, data.length, 'Received');
  const ok = /^0+$/.test(rcv.remainder);
  phase = 'done';
  if (ok) rcv.snap(L.accept, `Remainder ${rcv.remainder} is all zeros. No error detected — accept the data.`, 'success', null, rcv.remainder, 'accept');
  else rcv.snap(L.reject, `Remainder ${rcv.remainder} is not zero. Error detected — discard the frame.`, 'fail', null, rcv.remainder, 'reject');

  return { frames, result: { remainder: s.remainder, codeword, receiverRemainder: rcv.remainder, accepted: ok } };
}

/** Bytes of an ASCII string as a bit string (MSB first). */
export function asciiBits(text: string): string {
  return Array.from(text, (c) => c.charCodeAt(0).toString(2).padStart(8, '0')).join('');
}
