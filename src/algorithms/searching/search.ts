import type { BaseFrame, Tone, Trace } from '../../core/types';

export interface SearchPointer {
  label: string;
  index: number;
}

export interface SearchFrame extends BaseFrame {
  /** Index currently compared with the target. */
  probe: number | null;
  /** Cells ruled out (cannot contain the target any more). */
  eliminated: boolean[];
  /** Cells already compared. */
  checked: number[];
  found: number | null;
  pointers: SearchPointer[];
  /** Jump search: block currently being scanned. */
  block: [number, number] | null;
  comparisons: number;
}

export type SearchTrace = Trace<SearchFrame, number>;

export function validateSearchInput(values: number[], target: number, needsSorted: boolean): void {
  if (values.length < 2 || values.length > 32) throw new RangeError('Add between 2 and 32 values.');
  for (const v of values) if (!Number.isInteger(v) || v < 0 || v > 99) throw new RangeError('Use whole numbers from 0 to 99.');
  if (!Number.isInteger(target) || target < 0 || target > 99) throw new RangeError('The target must be a whole number from 0 to 99.');
  if (needsSorted) {
    for (let i = 1; i < values.length; i++) {
      if (values[i - 1] > values[i]) throw new RangeError('This search needs the array sorted in ascending order.');
    }
  }
}

class SearchRecorder {
  frames: SearchFrame[] = [];
  eliminated: boolean[];
  checked: number[] = [];
  comparisons = 0;
  constructor(public values: number[]) {
    this.eliminated = values.map(() => false);
  }
  eliminate(from: number, to: number): void {
    for (let i = Math.max(0, from); i <= Math.min(this.values.length - 1, to); i++) this.eliminated[i] = true;
  }
  snap(line: number, note: string, tone: Tone, o: { probe?: number | null; found?: number | null; pointers?: SearchPointer[]; block?: [number, number] | null } = {}) {
    this.frames.push({
      line,
      note,
      tone,
      probe: o.probe ?? null,
      eliminated: this.eliminated.slice(),
      checked: this.checked.slice(),
      found: o.found ?? null,
      pointers: o.pointers ?? [],
      block: o.block ?? null,
      comparisons: this.comparisons,
    });
  }
}

/* ------------------------------------------------------------------ linear */

export const LINEAR_PSEUDO = [
  'procedure linearSearch(A, n, x)',
  '  for i ← 0 to n − 1',
  '    if A[i] = x',
  '      return i',
  '  return −1        // x is not in A',
];

export function linearSearch(values: number[], target: number): SearchTrace {
  validateSearchInput(values, target, false);
  const r = new SearchRecorder(values);
  const n = values.length;
  r.snap(1, `Look for ${target} by checking every cell from left to right. The array does not need to be sorted.`, 'info');
  for (let i = 0; i < n; i++) {
    r.comparisons++;
    r.checked.push(i);
    const hit = values[i] === target;
    r.snap(3, `A[${i}] = ${values[i]}${hit ? ` equals ${target}.` : ` ≠ ${target}, move on.`}`, 'compare', {
      probe: i,
      pointers: [{ label: 'i', index: i }],
    });
    if (hit) {
      r.snap(4, `Found ${target} at index ${i} after ${r.comparisons} comparison${r.comparisons === 1 ? '' : 's'}.`, 'success', {
        probe: i,
        found: i,
        pointers: [{ label: 'i', index: i }],
      });
      return { frames: r.frames, result: i };
    }
    r.eliminate(i, i);
  }
  r.snap(5, `Checked all ${n} cells: ${target} is not in the array. Return −1.`, 'fail');
  return { frames: r.frames, result: -1 };
}

/* ------------------------------------------------------------------ binary */

export const BINARY_PSEUDO = [
  'procedure binarySearch(A, n, x)     // A sorted ascending',
  '  lo ← 0; hi ← n − 1',
  '  while lo ≤ hi',
  '    mid ← lo + ⌊(hi − lo) / 2⌋',
  '    if A[mid] = x: return mid',
  '    else if A[mid] < x: lo ← mid + 1',
  '    else: hi ← mid − 1',
  '  return −1',
];

export function binarySearch(values: number[], target: number): SearchTrace {
  validateSearchInput(values, target, true);
  const r = new SearchRecorder(values);
  const n = values.length;
  let lo = 0;
  let hi = n - 1;
  r.snap(2, `Search the sorted array for ${target}. The whole array A[0..${hi}] is still possible.`, 'info', {
    pointers: [{ label: 'lo', index: lo }, { label: 'hi', index: hi }],
  });
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    r.snap(4, `mid = ${lo} + ⌊(${hi} − ${lo}) / 2⌋ = ${mid}.`, 'info', {
      probe: mid,
      pointers: [{ label: 'lo', index: lo }, { label: 'mid', index: mid }, { label: 'hi', index: hi }],
    });
    r.comparisons++;
    r.checked.push(mid);
    const v = values[mid];
    if (v === target) {
      r.snap(5, `A[${mid}] = ${v} equals ${target}. Found after ${r.comparisons} probe${r.comparisons === 1 ? '' : 's'}.`, 'success', {
        probe: mid,
        found: mid,
        pointers: [{ label: 'mid', index: mid }],
      });
      return { frames: r.frames, result: mid };
    }
    if (v < target) {
      r.eliminate(lo, mid);
      lo = mid + 1;
      r.snap(6, `A[${mid}] = ${v} < ${target}, so ${target} can only be to the right. Discard A[..${mid}]; lo ← ${lo}.`, 'compare', {
        probe: mid,
        pointers: [{ label: 'lo', index: lo }, { label: 'hi', index: hi }],
      });
    } else {
      r.eliminate(mid, hi);
      hi = mid - 1;
      r.snap(7, `A[${mid}] = ${v} > ${target}, so ${target} can only be to the left. Discard A[${mid}..]; hi ← ${hi}.`, 'compare', {
        probe: mid,
        pointers: [{ label: 'lo', index: lo }, { label: 'hi', index: hi }],
      });
    }
  }
  r.snap(8, `lo (${lo}) > hi (${hi}): no cells left. ${target} is not in the array — ${r.comparisons} probes.`, 'fail');
  return { frames: r.frames, result: -1 };
}

/* -------------------------------------------------------------------- jump */

export const JUMP_PSEUDO = [
  'procedure jumpSearch(A, n, x)       // A sorted ascending',
  '  m ← ⌊√n⌋; prev ← 0; next ← m',
  '  while next < n and A[next − 1] < x',
  '    prev ← next; next ← next + m     // jump one block',
  '  for i ← prev to min(next, n) − 1   // linear scan of the block',
  '    if A[i] = x: return i',
  '    if A[i] > x: return −1',
  '  return −1',
];

export function jumpSearch(values: number[], target: number): SearchTrace {
  validateSearchInput(values, target, true);
  const r = new SearchRecorder(values);
  const n = values.length;
  const m = Math.max(1, Math.floor(Math.sqrt(n)));
  let prev = 0;
  let next = m;
  r.snap(2, `Block size m = ⌊√${n}⌋ = ${m}. Jump ahead ${m} cells at a time, checking the last cell of each block.`, 'info', {
    block: [0, Math.min(next, n) - 1],
  });
  while (next < n) {
    const end = next - 1;
    r.comparisons++;
    r.checked.push(end);
    const less = values[end] < target;
    r.snap(3, `Block A[${prev}..${end}] ends with ${values[end]}${less ? ` < ${target}: the target is further right.` : ` ≥ ${target}: the target, if present, is in this block.`}`, 'compare', {
      probe: end,
      block: [prev, end],
      pointers: [{ label: 'prev', index: prev }, { label: 'next−1', index: end }],
    });
    if (!less) break;
    r.eliminate(prev, end);
    prev = next;
    next = next + m;
    r.snap(4, `Jump: prev ← ${prev}, next ← ${next}.`, 'info', {
      block: [prev, Math.min(next, n) - 1],
      pointers: [{ label: 'prev', index: prev }],
    });
  }
  const stop = Math.min(next, n) - 1;
  for (let i = prev; i <= stop; i++) {
    r.comparisons++;
    r.checked.push(i);
    const v = values[i];
    if (v === target) {
      r.snap(6, `Scan: A[${i}] = ${v} equals ${target}. Found after ${r.comparisons} comparisons.`, 'success', {
        probe: i,
        found: i,
        block: [prev, stop],
        pointers: [{ label: 'i', index: i }],
      });
      return { frames: r.frames, result: i };
    }
    if (v > target) {
      r.snap(7, `Scan: A[${i}] = ${v} > ${target}. Because the array is sorted, ${target} cannot appear later. Return −1.`, 'fail', {
        probe: i,
        block: [prev, stop],
        pointers: [{ label: 'i', index: i }],
      });
      return { frames: r.frames, result: -1 };
    }
    r.eliminate(i, i);
    r.snap(5, `Scan: A[${i}] = ${v} < ${target}, keep scanning the block.`, 'compare', {
      probe: i,
      block: [prev, stop],
      pointers: [{ label: 'i', index: i }],
    });
  }
  r.snap(8, `Reached the end of the last block: ${target} is not in the array.`, 'fail');
  return { frames: r.frames, result: -1 };
}
