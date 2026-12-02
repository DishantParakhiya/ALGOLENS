import { SortRecorder, validateSortInput, type SortOrder, type SortTrace } from './recorder';

/** Optimised bubble sort: shrinking boundary + early exit when a pass makes no swaps. */
export const BUBBLE_PSEUDO = [
  'procedure bubbleSort(A, n)',
  '  for pass ← 0 to n − 2',
  '    swapped ← false',
  '    for j ← 0 to n − pass − 2',
  '      if A[j] {>} A[j + 1]',
  '        swap A[j] and A[j + 1]',
  '        swapped ← true',
  '    if not swapped',
  '      break            // already sorted',
];
const L = { pass: 2, flag: 3, inner: 4, cmp: 5, swap: 6, setFlag: 7, check: 8, brk: 9 };

export function bubbleSort(values: number[], order: SortOrder = 'asc'): SortTrace {
  validateSortInput(values, 1, 99);
  const r = new SortRecorder(values, order);
  const n = r.n;
  r.snap(1, `Bubble sort ${n} values into ${r.orderWord} order. Each pass carries the largest remaining value to the end.`, 'info');

  for (let pass = 0; pass <= n - 2; pass++) {
    let swapped = false;
    const last = n - pass - 1;
    r.snap(L.flag, `Pass ${pass + 1}: compare neighbours from slot 0 up to slot ${last}.`, 'info', {
      range: [0, last],
      pointers: [{ label: 'pass', index: last }],
    });
    for (let j = 0; j <= n - pass - 2; j++) {
      const a = r.id(j);
      const b = r.id(j + 1);
      const outOfOrder = r.before(r.value(b), r.value(a));
      r.snap(
        L.cmp,
        `Compare A[${j}] = ${r.value(a)} with A[${j + 1}] = ${r.value(b)}: ${outOfOrder ? 'out of order.' : 'already in order, leave them.'}`,
        'compare',
        { marks: { [a]: 'compare', [b]: 'compare' }, range: [0, last], pointers: [{ label: 'j', index: j }, { label: 'j+1', index: j + 1 }], focus: a },
      );
      if (outOfOrder) {
        r.swapSlots(j, j + 1);
        swapped = true;
        r.snap(L.swap, `Swap them: ${r.value(b)} moves left, ${r.value(a)} moves right.`, 'write', {
          marks: { [a]: 'write', [b]: 'write' },
          range: [0, last],
          pointers: [{ label: 'j', index: j }, { label: 'j+1', index: j + 1 }],
          focus: a,
        });
      }
    }
    r.markSorted(r.main[last]);
    r.snap(L.check, `End of pass ${pass + 1}: ${r.at(last)} is now in its final place at slot ${last}.`, 'settle', {
      pointers: [{ label: 'pass', index: last }],
    });
    if (!swapped) {
      r.markAllSorted();
      r.snap(L.brk, `No swaps in this pass, so the array is already sorted. Stop early.`, 'success');
      return r.finish();
    }
  }
  r.markAllSorted();
  r.snap(0, `Sorted in ${r.stats.comparisons} comparisons and ${r.stats.swaps} swaps.`, 'success');
  return r.finish();
}
