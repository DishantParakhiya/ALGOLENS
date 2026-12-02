import { SortRecorder, validateSortInput, type SortOrder, type SortTrace } from './recorder';

/** CLRS HEAPSORT: BUILD-MAX-HEAP then repeated extraction (0-based; min-heap for descending). */
export const HEAP_PSEUDO = [
  'procedure heapSort(A, n)',
  '  for i ← ⌊n / 2⌋ − 1 downto 0      // build a {max}-heap',
  '    siftDown(A, i, n)',
  '  for end ← n − 1 downto 1',
  '    swap A[0] and A[end]             // root goes to its final slot',
  '    siftDown(A, 0, end)',
  'procedure siftDown(A, i, size)',
  '  top ← i; l ← 2i + 1; r ← 2i + 2',
  '  if l < size and A[l] {>} A[top]: top ← l',
  '  if r < size and A[r] {>} A[top]: top ← r',
  '  if top ≠ i',
  '    swap A[i] and A[top]',
  '    siftDown(A, top, size)',
];
const L = { build: 2, buildCall: 3, extract: 4, swapRoot: 5, sift: 6, init: 8, cmpL: 9, cmpR: 10, check: 11, swap: 12, recurse: 13 };

export function heapSort(values: number[], order: SortOrder = 'asc'): SortTrace {
  validateSortInput(values, 1, 99);
  const r = new SortRecorder(values, order);
  const n = r.n;
  const kind = order === 'asc' ? 'max' : 'min';
  const bigger = order === 'asc' ? 'larger' : 'smaller';
  r.heapSize = n;
  r.snap(1, `Heap sort: arrange the array as a ${kind}-heap (each parent ${order === 'asc' ? '≥' : '≤'} its children), then move the root to the end, one value at a time.`, 'info');

  const siftDown = (start: number, size: number): void => {
    let i = start;
    for (;;) {
      let top = i;
      const l = 2 * i + 1;
      const rr = 2 * i + 2;
      r.snap(L.init, `siftDown at A[${i}] = ${r.at(i)}: look at its children${l < size ? '' : ' — it has none'}.`, 'info', {
        pointers: [{ label: 'i', index: i }, ...(l < size ? [{ label: 'l', index: l }] : []), ...(rr < size ? [{ label: 'r', index: rr }] : [])],
        range: [0, size - 1],
        focus: r.id(i),
      });
      if (l < size) {
        const win = r.before(r.at(top), r.at(l));
        r.snap(L.cmpL, `Left child A[${l}] = ${r.at(l)} vs A[${top}] = ${r.at(top)}: ${win ? 'left child is ' + bigger + '.' : 'no change.'}`, 'compare', {
          marks: { [r.id(l)]: 'compare', [r.id(top)]: 'compare' },
          pointers: [{ label: 'i', index: i }, { label: 'l', index: l }],
          range: [0, size - 1],
          focus: r.id(l),
        });
        if (win) top = l;
      }
      if (rr < size) {
        const win = r.before(r.at(top), r.at(rr));
        r.snap(L.cmpR, `Right child A[${rr}] = ${r.at(rr)} vs A[${top}] = ${r.at(top)}: ${win ? 'right child is ' + bigger + '.' : 'no change.'}`, 'compare', {
          marks: { [r.id(rr)]: 'compare', [r.id(top)]: 'compare' },
          pointers: [{ label: 'i', index: i }, { label: 'r', index: rr }],
          range: [0, size - 1],
          focus: r.id(rr),
        });
        if (win) top = rr;
      }
      if (top === i) {
        r.snap(L.check, `A[${i}] = ${r.at(i)} is ${order === 'asc' ? '≥' : '≤'} its children: the heap property holds here.`, 'info', {
          pointers: [{ label: 'i', index: i }],
          range: [0, size - 1],
          focus: r.id(i),
        });
        return;
      }
      const a = r.id(i);
      const b = r.id(top);
      r.swapSlots(i, top);
      r.snap(L.swap, `Swap A[${i}] and A[${top}]: ${r.value(b)} moves up, ${r.value(a)} moves down.`, 'write', {
        marks: { [a]: 'write', [b]: 'write' },
        pointers: [{ label: 'i', index: i }, { label: 'top', index: top }],
        range: [0, size - 1],
        focus: a,
      });
      i = top; // tail-recursive call siftDown(A, top, size)
    }
  };

  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    r.calls = [`build heap: i = ${i}`];
    r.snap(L.buildCall, `Build phase: sift down the subtree rooted at A[${i}].`, 'info', {
      pointers: [{ label: 'i', index: i }],
      focus: r.id(i),
    });
    siftDown(i, n);
  }
  r.calls = [];
  r.snap(L.extract, `The array is now a ${kind}-heap: A[0] = ${r.at(0)} is the ${order === 'asc' ? 'largest' : 'smallest'} value.`, 'info', {
    focus: r.id(0),
  });

  for (let end = n - 1; end >= 1; end--) {
    r.calls = [`extract: end = ${end}`];
    const root = r.id(0);
    const last = r.id(end);
    r.swapSlots(0, end);
    r.heapSize = end;
    r.markSorted(root);
    r.snap(L.swapRoot, `Swap root ${r.value(root)} with A[${end}] = ${r.value(last)}. ${r.value(root)} is final; the heap shrinks to ${end}.`, 'write', {
      marks: { [root]: 'write', [last]: 'write' },
      pointers: [{ label: 'end', index: end }],
      focus: root,
    });
    siftDown(0, end);
  }
  r.calls = [];
  r.heapSize = 0;
  r.markAllSorted();
  r.snap(0, `Sorted with ${r.stats.comparisons} comparisons and ${r.stats.swaps} swaps.`, 'success');
  return r.finish();
}
