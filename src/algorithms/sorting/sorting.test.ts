import { describe, expect, it } from 'vitest';
import { mulberry32, randInt } from '../../core/random';
import { bubbleSort } from './bubble';
import { selectionSort } from './selection';
import { insertionSort } from './insertion';
import { mergeSort } from './merge';
import { quickSort } from './quick';
import { heapSort } from './heap';
import { countingSort } from './counting';
import type { SortOrder, SortTrace } from './recorder';

type Sorter = (v: number[], o?: SortOrder) => SortTrace;
const SORTERS: [string, Sorter, boolean, number][] = [
  // name, fn, stable, max value
  ['bubble', bubbleSort, true, 99],
  ['selection', selectionSort, false, 99],
  ['insertion', insertionSort, true, 99],
  ['merge', mergeSort, true, 99],
  ['quick', quickSort, false, 99],
  ['heap', heapSort, false, 99],
  ['counting', countingSort, true, 30],
];

function randomArray(seed: number, max: number): number[] {
  const rng = mulberry32(seed);
  const n = randInt(rng, 2, 48);
  const lo = max === 30 ? 0 : 1;
  // Small value range on purpose: lots of duplicates exercise stability.
  const hi = seed % 3 === 0 ? Math.min(max, lo + 5) : max;
  return Array.from({ length: n }, () => randInt(rng, lo, hi));
}

const ref = (v: number[], o: SortOrder) => v.slice().sort((a, b) => (o === 'asc' ? a - b : b - a));

/** Item ids of the result lane (main, or aux for counting sort) on the last frame. */
function finalIds(t: SortTrace): number[] {
  const last = t.frames[t.frames.length - 1];
  const lane = last.main.every((x) => x === null) && last.aux ? last.aux : last.main;
  return lane.map((x) => x as number);
}

describe.each(SORTERS)('%s sort', (_name, sort, stable, max) => {
  it('sorts 400 random arrays in both orders', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const v = randomArray(seed, max);
      for (const o of ['asc', 'desc'] as SortOrder[]) {
        const t = sort(v, o);
        expect(t.result).toEqual(ref(v, o));
        expect(finalIds(t).map((id) => t.items[id].value)).toEqual(ref(v, o));
      }
    }
  });

  it('keeps every item exactly once in every frame', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const v = randomArray(seed, max);
      const t = sort(v, 'asc');
      for (const f of t.frames) {
        const ids = [...f.main, ...(f.aux ?? []), ...(f.floating ? [f.floating.id] : [])].filter((x) => x !== null);
        expect(ids.slice().sort((a, b) => a! - b!)).toEqual(v.map((_, i) => i));
      }
    }
  });

  it('marks every item as sorted on the final frame and ends with a success tone', () => {
    const t = sort([5, 3, 8, 1, 9, 2], 'asc');
    const last = t.frames[t.frames.length - 1];
    expect(last.sorted.length).toBe(6);
    expect(last.tone).toBe('success');
  });

  it(stable ? 'is stable' : 'is allowed to be unstable', () => {
    if (!stable) return;
    for (let seed = 3; seed <= 300; seed += 3) {
      const v = randomArray(seed, max);
      for (const o of ['asc', 'desc'] as SortOrder[]) {
        const t = sort(v, o);
        const ids = finalIds(t);
        for (let i = 1; i < ids.length; i++) {
          if (t.items[ids[i]].value === t.items[ids[i - 1]].value) expect(ids[i]).toBeGreaterThan(ids[i - 1]);
        }
      }
    }
  });

  it('rejects invalid input with a helpful message', () => {
    expect(() => sort([7])).toThrow(/between 2 and 48/);
    expect(() => sort([1, 2.5])).toThrow(/whole numbers/);
  });
});

describe('textbook behaviour', () => {
  it('bubble sort stops after one pass on sorted input (best case n − 1 comparisons)', () => {
    const t = bubbleSort([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(t.frames[t.frames.length - 1].stats.comparisons).toBe(7);
  });
  it('selection sort makes at most n − 1 swaps', () => {
    const t = selectionSort([9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(t.frames[t.frames.length - 1].stats.swaps).toBeLessThanOrEqual(8);
    expect(t.frames[t.frames.length - 1].stats.comparisons).toBe(36); // n(n−1)/2
  });
  it('insertion sort does n − 1 comparisons on sorted input', () => {
    const t = insertionSort([1, 2, 3, 4, 5, 6]);
    expect(t.frames[t.frames.length - 1].stats.comparisons).toBe(5);
  });
  it('quick sort (Lomuto, last pivot) hits the n(n−1)/2 worst case on sorted input', () => {
    const n = 12;
    const t = quickSort(Array.from({ length: n }, (_, i) => i + 1));
    expect(t.frames[t.frames.length - 1].stats.comparisons).toBe((n * (n - 1)) / 2);
  });
  it('merge sort uses at most n⌈log₂n⌉ − 2^⌈log₂n⌉ + 1 comparisons', () => {
    for (let seed = 1; seed < 60; seed++) {
      const v = randomArray(seed, 99);
      const n = v.length;
      const k = Math.ceil(Math.log2(n));
      const t = mergeSort(v);
      expect(t.frames[t.frames.length - 1].stats.comparisons).toBeLessThanOrEqual(n * k - 2 ** k + 1);
    }
  });
  it('counting sort makes zero key comparisons', () => {
    const t = countingSort([4, 1, 3, 4, 0, 2, 1]);
    expect(t.frames[t.frames.length - 1].stats.comparisons).toBe(0);
    expect(t.result).toEqual([0, 1, 1, 2, 3, 4, 4]);
  });
  it('counting sort rejects negative keys (non-negative integers only)', () => {
    expect(() => countingSort([3, -1])).toThrow();
  });
  it('heap sort first builds a valid max-heap', () => {
    const t = heapSort([3, 9, 2, 7, 5, 8, 1, 6]);
    const built = t.frames.find((f) => f.note.startsWith('The array is now a max-heap'))!;
    const vals = built.main.map((id) => t.items[id!].value);
    for (let i = 0; i < vals.length; i++) {
      for (const c of [2 * i + 1, 2 * i + 2]) if (c < vals.length) expect(vals[i]).toBeGreaterThanOrEqual(vals[c]);
    }
  });
});
