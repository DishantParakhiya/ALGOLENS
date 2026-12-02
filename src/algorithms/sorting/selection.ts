import { SortRecorder, validateSortInput, type SortOrder, type SortTrace } from './recorder';

export const SELECTION_PSEUDO = [
  'procedure selectionSort(A, n)',
  '  for i ← 0 to n − 2',
  '    min ← i',
  '    for j ← i + 1 to n − 1',
  '      if A[j] {<} A[min]',
  '        min ← j',
  '    if min ≠ i',
  '      swap A[i] and A[min]',
];
const L = { outer: 2, init: 3, inner: 4, cmp: 5, upd: 6, check: 7, swap: 8 };

export function selectionSort(values: number[], order: SortOrder = 'asc'): SortTrace {
  validateSortInput(values, 1, 99);
  const r = new SortRecorder(values, order);
  const n = r.n;
  const best = order === 'asc' ? 'smallest' : 'largest';
  r.snap(1, `Selection sort: repeatedly select the ${best} remaining value and put it next in line.`, 'info');

  for (let i = 0; i <= n - 2; i++) {
    let min = i;
    r.snap(L.init, `Slot ${i}: assume A[${i}] = ${r.at(i)} is the ${best} of the unsorted part.`, 'info', {
      marks: { [r.id(i)]: 'min' },
      range: [i, n - 1],
      pointers: [{ label: 'i', index: i }, { label: 'min', index: min }],
      focus: r.id(min),
    });
    for (let j = i + 1; j <= n - 1; j++) {
      const better = r.before(r.at(j), r.at(min));
      r.snap(
        L.cmp,
        `Compare A[${j}] = ${r.at(j)} with current ${best} ${r.at(min)}${better ? ': new ' + best + ' found.' : '.'}`,
        'compare',
        {
          marks: { [r.id(min)]: 'min', [r.id(j)]: 'compare' },
          range: [i, n - 1],
          pointers: [{ label: 'i', index: i }, { label: 'j', index: j }, { label: 'min', index: min }],
          focus: r.id(j),
        },
      );
      if (better) {
        min = j;
        r.snap(L.upd, `min ← ${j}. The ${best} so far is ${r.at(min)}.`, 'info', {
          marks: { [r.id(min)]: 'min' },
          range: [i, n - 1],
          pointers: [{ label: 'i', index: i }, { label: 'j', index: j }, { label: 'min', index: min }],
          focus: r.id(min),
        });
      }
    }
    if (min !== i) {
      const a = r.id(i);
      const b = r.id(min);
      r.swapSlots(i, min);
      r.markSorted(b);
      r.snap(L.swap, `Swap A[${i}] and A[${min}]: ${r.value(b)} is now final at slot ${i}.`, 'write', {
        marks: { [a]: 'write', [b]: 'write' },
        range: [i, n - 1],
        pointers: [{ label: 'i', index: i }, { label: 'min', index: min }],
        focus: b,
      });
    } else {
      r.markSorted(r.id(i));
      r.snap(L.check, `min = i, so ${r.at(i)} is already in place. No swap needed.`, 'settle', {
        pointers: [{ label: 'i', index: i }],
        focus: r.id(i),
      });
    }
  }
  r.markAllSorted();
  r.snap(0, `Sorted with ${r.stats.comparisons} comparisons and only ${r.stats.swaps} swaps.`, 'success');
  return r.finish();
}
