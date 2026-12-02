import { SortRecorder, validateSortInput, type SortOrder, type SortTrace } from './recorder';

/** CLRS INSERTION-SORT, 0-based. */
export const INSERTION_PSEUDO = [
  'procedure insertionSort(A, n)',
  '  for i ← 1 to n − 1',
  '    key ← A[i]',
  '    j ← i − 1',
  '    while j ≥ 0 and A[j] {>} key',
  '      A[j + 1] ← A[j]',
  '      j ← j − 1',
  '    A[j + 1] ← key',
];
const L = { outer: 2, key: 3, j: 4, cmp: 5, shift: 6, dec: 7, insert: 8 };

export function insertionSort(values: number[], order: SortOrder = 'asc'): SortTrace {
  validateSortInput(values, 1, 99);
  const r = new SortRecorder(values, order);
  const n = r.n;
  r.snap(1, `Insertion sort: grow a sorted prefix, inserting each new value where it belongs.`, 'info', { range: [0, 0] });

  for (let i = 1; i <= n - 1; i++) {
    const key = r.id(i);
    const keyVal = r.value(key);
    // Lift the key out: its slot becomes a hole that travels left as larger values shift right.
    r.main[i] = null;
    r.floating = { id: key, at: i };
    r.snap(L.key, `Lift key = A[${i}] = ${keyVal}. Slots 0–${i - 1} are sorted relative to each other.`, 'info', {
      marks: { [key]: 'key' },
      range: [0, i],
      pointers: [{ label: 'i', index: i }],
      focus: key,
    });
    let j = i - 1;
    for (;;) {
      if (j < 0) {
        r.snap(L.cmp, `j = −1: reached the front of the array.`, 'info', {
          marks: { [key]: 'key' },
          range: [0, i],
          pointers: [{ label: 'i', index: i }],
          focus: key,
        });
        break;
      }
      const other = r.id(j);
      const larger = r.before(keyVal, r.value(other));
      r.snap(
        L.cmp,
        `Compare A[${j}] = ${r.value(other)} with key ${keyVal}: ${larger ? 'it must move right.' : 'key belongs after it.'}`,
        'compare',
        {
          marks: { [key]: 'key', [other]: 'compare' },
          range: [0, i],
          pointers: [{ label: 'i', index: i }, { label: 'j', index: j }],
          focus: other,
        },
      );
      if (!larger) break;
      r.main[j + 1] = other;
      r.main[j] = null;
      r.stats.writes++;
      r.floating = { id: key, at: j };
      r.snap(L.shift, `Shift ${r.value(other)} one slot right into A[${j + 1}].`, 'write', {
        marks: { [key]: 'key', [other]: 'write' },
        range: [0, i],
        pointers: [{ label: 'i', index: i }, { label: 'j', index: j }],
        focus: key,
      });
      j--;
    }
    r.main[j + 1] = key;
    r.floating = null;
    r.stats.writes++;
    r.snap(L.insert, `Drop key ${keyVal} into A[${j + 1}]. Slots 0–${i} are now in order.`, 'write', {
      marks: { [key]: 'write' },
      range: [0, i],
      pointers: [{ label: 'j+1', index: j + 1 }],
      focus: key,
    });
  }
  r.markAllSorted();
  r.snap(0, `Sorted with ${r.stats.comparisons} comparisons and ${r.stats.writes} writes.`, 'success');
  return r.finish();
}
