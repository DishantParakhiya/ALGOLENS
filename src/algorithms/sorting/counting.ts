import { SortRecorder, validateSortInput, type SortOrder, type SortTrace } from './recorder';

/** CLRS COUNTING-SORT (stable). Keys are integers 0..k. */
export const COUNTING_PSEUDO = [
  'procedure countingSort(A, n, k)',
  '  C ← array of k + 1 zeros',
  '  for j ← 0 to n − 1',
  '    C[A[j]] ← C[A[j]] + 1',
  '  for v ← 1 to k',
  '    C[v] ← C[v] + C[v − 1]     // C[v] = count of keys ≤ v',
  '  for j ← n − 1 downto 0        // right to left keeps it stable',
  '    C[A[j]] ← C[A[j]] − 1',
  '    B[C[A[j]]] ← A[j]',
  '  return B',
];
/** Descending variant: prefix sums run from the top, so C[v] = count of keys ≥ v. */
export const COUNTING_PSEUDO_DESC = [
  'procedure countingSort(A, n, k)',
  '  C ← array of k + 1 zeros',
  '  for j ← 0 to n − 1',
  '    C[A[j]] ← C[A[j]] + 1',
  '  for v ← k − 1 downto 0',
  '    C[v] ← C[v] + C[v + 1]     // C[v] = count of keys ≥ v',
  '  for j ← n − 1 downto 0        // right to left keeps it stable',
  '    C[A[j]] ← C[A[j]] − 1',
  '    B[C[A[j]]] ← A[j]',
  '  return B',
];
const L = { init: 2, count: 3, inc: 4, prefixLoop: 5, prefix: 6, place: 7, dec: 8, write: 9, ret: 10 };

export const COUNTING_MAX = 30;

export function countingSort(values: number[], order: SortOrder = 'asc'): SortTrace {
  validateSortInput(values, 0, COUNTING_MAX);
  const r = new SortRecorder(values, order);
  const n = r.n;
  const k = Math.max(...values);
  r.counts = new Array(k + 1).fill(0);
  r.aux = new Array(n).fill(null);
  r.snap(1, `Counting sort never compares keys. It counts how often each key 0–${k} appears, then uses the counts to place every value directly.`, 'info');
  r.snap(L.init, `C has k + 1 = ${k + 1} counters, one per possible key, all zero.`, 'info');

  for (let j = 0; j < n; j++) {
    const id = r.id(j);
    const v = r.value(id);
    r.counts[v]++;
    r.snap(L.inc, `A[${j}] = ${v}, so C[${v}] becomes ${r.counts[v]}.`, 'write', {
      marks: { [id]: 'compare' },
      pointers: [{ label: 'j', index: j }],
      countFocus: v,
      focus: id,
    });
  }

  if (order === 'asc') {
    for (let v = 1; v <= k; v++) {
      r.counts[v] += r.counts[v - 1];
      r.snap(L.prefix, `C[${v}] += C[${v - 1}] → ${r.counts[v]}: ${r.counts[v]} key${r.counts[v] === 1 ? '' : 's'} are ≤ ${v}.`, 'info', {
        countFocus: v,
      });
    }
  } else {
    for (let v = k - 1; v >= 0; v--) {
      r.counts[v] += r.counts[v + 1];
      r.snap(L.prefix, `C[${v}] += C[${v + 1}] → ${r.counts[v]}: ${r.counts[v]} key${r.counts[v] === 1 ? '' : 's'} are ≥ ${v}.`, 'info', {
        countFocus: v,
      });
    }
  }

  for (let j = n - 1; j >= 0; j--) {
    const id = r.id(j);
    const v = r.value(id);
    r.counts[v]--;
    const pos = r.counts[v];
    r.snap(L.dec, `A[${j}] = ${v}: decrement C[${v}] to ${pos} — that is its slot in B.`, 'compare', {
      marks: { [id]: 'compare' },
      pointers: [{ label: 'j', index: j }],
      countFocus: v,
      focus: id,
    });
    r.main[j] = null;
    r.aux[pos] = id;
    r.stats.writes++;
    r.markSorted(id);
    r.snap(L.write, `B[${pos}] ← ${v}.`, 'write', {
      marks: { [id]: 'write' },
      pointers: [{ label: `B[${pos}]`, index: pos, lane: 'aux' }],
      countFocus: v,
      focus: id,
    });
  }
  r.snap(L.ret, `B holds the sorted output. Equal keys kept their original left-to-right order: the sort is stable.`, 'success');
  return r.finish('Output B', 'aux');
}
