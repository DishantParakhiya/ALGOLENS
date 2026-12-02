import { describe, expect, it } from 'vitest';
import { mulberry32, randInt } from '../../core/random';
import { binarySearch, jumpSearch, linearSearch } from './search';

function sortedArray(seed: number) {
  const rng = mulberry32(seed);
  const n = randInt(rng, 2, 32);
  return Array.from({ length: n }, () => randInt(rng, 0, 99)).sort((a, b) => a - b);
}

describe('linear search', () => {
  it('returns the first index, like Array.prototype.indexOf', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rng = mulberry32(seed);
      const v = Array.from({ length: randInt(rng, 2, 32) }, () => randInt(rng, 0, 20));
      const x = randInt(rng, 0, 25);
      const t = linearSearch(v, x);
      expect(t.result).toBe(v.indexOf(x));
      const comps = t.frames[t.frames.length - 1].comparisons;
      expect(comps).toBe(t.result === -1 ? v.length : t.result + 1);
    }
  });
});

describe('binary search', () => {
  it('finds a matching index or −1, for every target 0–99', () => {
    for (let seed = 1; seed <= 120; seed++) {
      const v = sortedArray(seed);
      for (let x = 0; x <= 99; x++) {
        const t = binarySearch(v, x);
        if (v.includes(x)) expect(v[t.result]).toBe(x);
        else expect(t.result).toBe(-1);
        // Worst case ⌊log₂ n⌋ + 1 probes.
        expect(t.frames[t.frames.length - 1].comparisons).toBeLessThanOrEqual(Math.floor(Math.log2(v.length)) + 1);
      }
    }
  });
  it('refuses unsorted input', () => {
    expect(() => binarySearch([3, 1, 2], 1)).toThrow(/sorted/);
  });
  it('uses the overflow-safe midpoint lo + ⌊(hi − lo)/2⌋', () => {
    const t = binarySearch([1, 2, 3, 4, 5, 6, 7, 8], 8);
    const mids = t.frames.filter((f) => f.line === 4).map((f) => f.probe);
    expect(mids).toEqual([3, 5, 6, 7]);
  });
});

describe('jump search', () => {
  it('agrees with membership and stays within O(√n) comparisons', () => {
    for (let seed = 1; seed <= 120; seed++) {
      const v = sortedArray(seed);
      const m = Math.floor(Math.sqrt(v.length));
      for (let x = 0; x <= 99; x++) {
        const t = jumpSearch(v, x);
        if (v.includes(x)) expect(v[t.result]).toBe(x);
        else expect(t.result).toBe(-1);
        expect(t.frames[t.frames.length - 1].comparisons).toBeLessThanOrEqual(Math.ceil(v.length / m) + m + 1);
      }
    }
  });
});
