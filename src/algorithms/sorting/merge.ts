import { SortRecorder, validateSortInput, type Pointer, type SortOrder, type SortTrace } from './recorder';

/** CLRS top-down MERGE-SORT (0-based, inclusive bounds). `≤` in merge keeps it stable. */
export const MERGE_PSEUDO = [
  'procedure mergeSort(A, lo, hi)',
  '  if lo ≥ hi: return',
  '  mid ← ⌊(lo + hi) / 2⌋',
  '  mergeSort(A, lo, mid)',
  '  mergeSort(A, mid + 1, hi)',
  '  merge(A, lo, mid, hi)',
  'procedure merge(A, lo, mid, hi)',
  '  L ← A[lo..mid]; R ← A[mid+1..hi]',
  '  i ← 0; j ← 0; k ← lo',
  '  while i < |L| and j < |R|',
  '    if L[i] {≤} R[j]: A[k] ← L[i]; i ← i + 1',
  '    else: A[k] ← R[j]; j ← j + 1',
  '    k ← k + 1',
  '  copy the rest of L, then of R, into A[k..]',
];
const L = { call: 1, base: 2, mid: 3, left: 4, right: 5, merge: 6, copy: 8, init: 9, loop: 10, takeL: 11, takeR: 12, rest: 14 };

export function mergeSort(values: number[], order: SortOrder = 'asc'): SortTrace {
  validateSortInput(values, 1, 99);
  const r = new SortRecorder(values, order);
  const n = r.n;
  r.aux = new Array(n).fill(null);
  r.snap(1, `Merge sort: split the array in half until pieces have one value, then merge pieces back in order.`, 'info', { range: [0, n - 1] });

  const sortRange = (lo: number, hi: number): void => {
    r.calls.push(`mergeSort(${lo}, ${hi})`);
    if (lo >= hi) {
      r.snap(L.base, `A[${lo}] = ${r.at(lo)} is a single value — already sorted.`, 'info', {
        range: [lo, lo],
        pointers: [{ label: 'lo=hi', index: lo }],
        focus: r.id(lo),
      });
      r.calls.pop();
      return;
    }
    const mid = Math.floor((lo + hi) / 2);
    r.snap(L.mid, `Split A[${lo}..${hi}] at mid = ${mid} into A[${lo}..${mid}] and A[${mid + 1}..${hi}].`, 'info', {
      range: [lo, hi],
      pointers: [{ label: 'lo', index: lo }, { label: 'mid', index: mid }, { label: 'hi', index: hi }],
    });
    sortRange(lo, mid);
    sortRange(mid + 1, hi);
    merge(lo, mid, hi);
    r.calls.pop();
  };

  const merge = (lo: number, mid: number, hi: number): void => {
    const top = lo === 0 && hi === n - 1;
    // Move the whole range into the buffer lane, keeping each value's column.
    for (let s = lo; s <= hi; s++) {
      r.aux![s] = r.main[s];
      r.main[s] = null;
    }
    r.calls.push(`merge(${lo}, ${mid}, ${hi})`);
    r.snap(L.copy, `Merge: copy A[${lo}..${mid}] into L and A[${mid + 1}..${hi}] into R (the buffer row).`, 'info', {
      range: [lo, hi],
      pointers: [{ label: 'L', index: lo, lane: 'aux' }, { label: 'R', index: mid + 1, lane: 'aux' }],
    });
    let i = lo;
    let j = mid + 1;
    let k = lo;
    const ptrs = (): Pointer[] => {
      const p: Pointer[] = [{ label: 'k', index: k }];
      if (i <= mid) p.push({ label: 'i', index: i, lane: 'aux' });
      if (j <= hi) p.push({ label: 'j', index: j, lane: 'aux' });
      return p;
    };
    while (i <= mid && j <= hi) {
      const li = r.aux![i]!;
      const rj = r.aux![j]!;
      const takeLeft = r.notAfter(r.value(li), r.value(rj));
      r.snap(
        L.loop,
        `Compare L = ${r.value(li)} with R = ${r.value(rj)}: take ${takeLeft ? r.value(li) + ' from L' : r.value(rj) + ' from R'}${r.value(li) === r.value(rj) ? ' (ties take L, which keeps the sort stable)' : ''}.`,
        'compare',
        { marks: { [li]: 'compare', [rj]: 'compare' }, range: [lo, hi], pointers: ptrs(), focus: takeLeft ? li : rj },
      );
      const chosen = takeLeft ? li : rj;
      r.main[k] = chosen;
      if (takeLeft) r.aux![i++] = null;
      else r.aux![j++] = null;
      r.stats.writes++;
      if (top) r.markSorted(chosen);
      r.snap(takeLeft ? L.takeL : L.takeR, `A[${k}] ← ${r.value(chosen)}.`, 'write', {
        marks: { [chosen]: 'write' },
        range: [lo, hi],
        pointers: ptrs(),
        focus: chosen,
      });
      k++;
    }
    while (i <= mid || j <= hi) {
      const from = i <= mid ? i++ : j++;
      const id = r.aux![from]!;
      r.aux![from] = null;
      r.main[k] = id;
      r.stats.writes++;
      if (top) r.markSorted(id);
      r.snap(L.rest, `One side is empty: copy the leftover ${r.value(id)} into A[${k}].`, 'write', {
        marks: { [id]: 'write' },
        range: [lo, hi],
        pointers: [{ label: 'k', index: k }],
        focus: id,
      });
      k++;
    }
    r.calls.pop();
    r.snap(L.merge, `A[${lo}..${hi}] is merged: ${r.main.slice(lo, hi + 1).map((id) => r.value(id)).join(', ')}.`, top ? 'settle' : 'info', {
      range: [lo, hi],
    });
  };

  sortRange(0, n - 1);
  r.aux = null;
  r.markAllSorted();
  r.snap(0, `Sorted with ${r.stats.comparisons} comparisons and ${r.stats.writes} writes.`, 'success');
  return r.finish('Buffer (L | R)');
}
