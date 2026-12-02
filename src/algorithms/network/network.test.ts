import { describe, expect, it } from 'vitest';
import { checksumOf, checksumTrace, flip, onesAdd, textToWords, toBits } from './checksum';
import { asciiBits, crcTrace, mod2Remainder } from './crc';

const hex16 = (h: number) => toBits(h, 16);

describe('Internet checksum (RFC 1071)', () => {
  it('reproduces the RFC 1071 §3 example: sum 0xDDF2, checksum 0x220D', () => {
    const words = [0x0001, 0xf203, 0xf4f5, 0xf6f7].map(hex16);
    const t = checksumTrace(words, words, checksumOf(words));
    expect(parseInt(t.result.sum, 2)).toBe(0xddf2);
    expect(parseInt(t.result.checksum, 2)).toBe(0x220d);
    expect(t.result.accepted).toBe(true);
  });

  it('matches a reference 32-bit accumulator with folded carries', () => {
    for (let seed = 1; seed < 500; seed++) {
      const words = Array.from({ length: (seed % 7) + 1 }, (_, i) => hex16((seed * 7919 + i * 104729) & 0xffff));
      let acc = 0;
      for (const w of words) acc += parseInt(w, 2);
      while (acc >> 16) acc = (acc & 0xffff) + (acc >> 16);
      expect(parseInt(checksumOf(words), 2)).toBe(~acc & 0xffff);
    }
  });

  it('accepts unmodified data and detects every single-bit error', () => {
    const words = ['10110011', '01011100', '11110000'];
    const cs = checksumOf(words);
    expect(checksumTrace(words, words, cs).result.accepted).toBe(true);
    for (let w = 0; w < words.length; w++) {
      for (let b = 0; b < 8; b++) {
        const bad = words.slice();
        bad[w] = bad[w].slice(0, b) + (bad[w][b] === '0' ? '1' : '0') + bad[w].slice(b + 1);
        expect(checksumTrace(words, bad, cs).result.accepted).toBe(false);
      }
    }
  });

  it('cannot detect two words swapped (a known limitation)', () => {
    const words = ['1010', '0110', '1100'];
    const cs = checksumOf(words);
    expect(checksumTrace(words, ['0110', '1010', '1100'], cs).result.accepted).toBe(true);
  });

  it('records end-around carry frames', () => {
    const t = checksumTrace(['1111', '0001'], ['1111', '0001'], checksumOf(['1111', '0001']));
    expect(t.frames.some((f) => f.add?.wrap === 'applied')).toBe(true);
    expect(onesAdd('1111', '0001')).toBe('0001');
  });

  it('word and bit detail levels agree', () => {
    const w = ['1001', '0111'];
    const a = checksumTrace(w, w, checksumOf(w), 'bit');
    const b = checksumTrace(w, w, checksumOf(w), 'word');
    expect(a.result).toEqual(b.result);
    expect(b.frames.length).toBeLessThan(a.frames.length);
  });

  it('packs text into 16-bit words and zero-pads odd lengths', () => {
    expect(textToWords('AB', 16)).toEqual([toBits(0x4142, 16)]);
    expect(textToWords('ABC', 16)).toEqual([toBits(0x4142, 16), toBits(0x4300, 16)]);
    expect(flip('1010')).toBe('0101');
  });
});

describe('CRC (mod-2 division)', () => {
  it('Forouzan example: dataword 1001, generator 1011 → remainder 110, codeword 1001110', () => {
    const t = crcTrace('1001', '1011', '1001110');
    expect(t.result.remainder).toBe('110');
    expect(t.result.codeword).toBe('1001110');
    expect(t.result.accepted).toBe(true);
  });

  it('Tanenbaum example: 1101011111 with x⁴ + x + 1 → remainder 0010', () => {
    expect(crcTrace('1101011111', '10011', '11010111110010').result.remainder).toBe('0010');
  });

  it('matches the official check values for "123456789"', () => {
    // CRC-8/SMBUS (poly 0x07, init 0, no reflection): check = 0xF4
    expect(parseInt(mod2Remainder(asciiBits('123456789') + '0'.repeat(8), '100000111'), 2)).toBe(0xf4);
    // CRC-16/XMODEM (poly 0x1021, init 0, no reflection): check = 0x31C3
    expect(parseInt(mod2Remainder(asciiBits('123456789') + '0'.repeat(16), '10001000000100001'), 2)).toBe(0x31c3);
  });

  it('detects every single-bit error (generator has more than one term)', () => {
    const data = '110100111011';
    const gen = '10011';
    const ok = crcTrace(data, gen, data + mod2Remainder(data + '0000', gen));
    const code = ok.result.codeword;
    for (let i = 0; i < code.length; i++) {
      const bad = code.slice(0, i) + (code[i] === '0' ? '1' : '0') + code.slice(i + 1);
      expect(crcTrace(data, gen, bad).result.accepted).toBe(false);
    }
  });

  it('validates the generator', () => {
    expect(() => crcTrace('1010', '0101', '1010101')).toThrow(/start with 1/);
  });
});
