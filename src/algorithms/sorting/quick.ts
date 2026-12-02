import { SortRecorder, validateSortInput, type Pointer, type SortOrder, type SortTrace } from './recorder';

/** CLRS QUICKSORT with Lomuto PARTITION (pivot = last element). */
export const QUICK_PSEUDO = [
  'procedure quickSort(A, lo, hi)',
  '  if lo < hi',
  '    p ← partition(A, lo, hi)',
  '    quickSort(A, lo, p − 1)',
  '    quickSort(A, p + 1, hi)',
  'procedure partition(A, lo, hi)',
  '  pivot ← A[hi]',
  '  i ← lo − 1',
  '  for j ← lo to hi − 1',
  '    if A[j] {≤} pivot',
  '      i ← i + 1',
  '      swap A[i] and A[j]',
  '  swap A[i + 1] and A[hi]',
  '  return i + 1',
];
const L = { call: 1, test: 2, part: 3, pivot: 7, i: 8, loop: 9, cmp: 10, inc: 11, swap: 12, place: 13, ret: 14 };

export function quickSort(values: number[], order: SortOrder = 'asc'): SortTrace {
  validateSortInput(values, 1, 99);
  const r = new SortRecorder(values, order);
  const n = r.n;
  r.snap(1, `Quick sort: pick a pivot, move smaller values before it and larger ones after, then recurse on both sides.`, 'info', {
    range: [0, n - 1],
  });

  const partition = (lo: number, hi: number): number => {
    r.calls.push(`partition(${lo}, ${hi})`);
    const pivotId = r.id(hi);
    const pivot = r.value(pivotId);
    let i = lo - 1;
    const ptrs = (j: number | null): Pointer[] => {
      const p: Pointer[] = [{ label: 'pivot', index: hi }];
      if (i >= lo) p.push({ label: 'i', index: i });
      if (j !== null) p.push({ label: 'j', index: j });
      return p;
    };
    r.snap(L.pivot, `Pivot = A[${hi}] = ${pivot}. i = ${i} marks the end of the "${order === 'asc' ? '≤' : '≥'} pivot" region (empty so far).`, 'info', {
      marks: { [pivotId]: 'pivot' },
      range: [lo, hi],
      pointers: ptrs(null),
      focus: pivotId,
    });
    for (let j = lo; j <= hi - 1; j++) {
      const jid = r.id(j);
      const goesLeft = r.notAfter(r.value(jid), pivot);
      r.snap(L.cmp, `Compare A[${j}] = ${r.value(jid)} with pivot ${pivot}: ${goesLeft ? 'it belongs on the pivot’s left.' : 'it stays on the right.'}`, 'compare', {
        marks: { [pivotId]: 'pivot', [jid]: 'compare' },
        range: [lo, hi],
        pointers: ptrs(j),
        focus: jid,
      });
      if (goesLeft) {
        i++;
        if (i !== j) {
          const iid = r.id(i);
          r.swapSlots(i, j);
          r.snap(L.swap, `i ← ${i}. Swap A[${i}] = ${r.value(iid)} and A[${j}] = ${r.value(jid)}.`, 'write', {
            marks: { [pivotId]: 'pivot', [iid]: 'write', [jid]: 'write' },
            range: [lo, hi],
            pointers: ptrs(j),
            focus: jid,
          });
        } else {
          r.snap(L.inc, `i ← ${i}. A[${i}] is already in the left region (i = j), so the swap changes nothing.`, 'info', {
            marks: { [pivotId]: 'pivot', [jid]: 'compare' },
            range: [lo, hi],
            pointers: ptrs(j),
            focus: jid,
          });
        }
      }
    }
    const p = i + 1;
    if (p !== hi) {
      const other = r.id(p);
      r.swapSlots(p, hi);
      r.markSorted(pivotId);
      r.snap(L.place, `Swap the pivot into A[${p}]. ${pivot} is now in its final place.`, 'write', {
        marks: { [pivotId]: 'write', [other]: 'write' },
        range: [lo, hi],
        pointers: [{ label: 'p', index: p }],
        focus: pivotId,
      });
    } else {
      r.markSorted(pivotId);
      r.snap(L.place, `The pivot is already at A[${p}] — it is in its final place.`, 'settle', {
        range: [lo, hi],
        pointers: [{ label: 'p', index: p }],
        focus: pivotId,
      });
    }
    r.calls.pop();
    return p;
  };

  const sortRange = (lo: number, hi: number): void => {
    r.calls.push(`quickSort(${lo}, ${hi})`);
    if (lo < hi) {
      r.snap(L.test, `Sort A[${lo}..${hi}].`, 'info', { range: [lo, hi], pointers: [{ label: 'lo', index: lo }, { label: 'hi', index: hi }] });
      const p = partition(lo, hi);
      sortRange(lo, p - 1);
      sortRange(p + 1, hi);
    } else if (lo === hi) {
      r.markSorted(r.id(lo));
      r.snap(L.test, `A[${lo}] = ${r.at(lo)} is a one-value range: it is in its final place.`, 'settle', {
        range: [lo, lo],
        focus: r.id(lo),
      });
    }
    r.calls.pop();
  };

  sortRange(0, n - 1);
  r.markAllSorted();
  r.snap(0, `Sorted with ${r.stats.comparisons} comparisons and ${r.stats.swaps} swaps.`, 'success');
  return r.finish();
}
