import type { BaseFrame, Tone, Trace } from '../../core/types';

export type SortOrder = 'asc' | 'desc';
export type Mark = 'compare' | 'write' | 'pivot' | 'key' | 'min';

export interface SortItem {
  id: number;
  value: number;
  /** 1-based occurrence among equal values (0 if the value is unique) — used to show stability. */
  occurrence: number;
}

export interface Pointer {
  label: string;
  index: number;
  lane?: 'main' | 'aux';
}

export interface SortStats {
  comparisons: number;
  swaps: number;
  writes: number;
}

export interface SortFrame extends BaseFrame {
  /** Item id in each slot of the array; null = empty slot (value lifted out). */
  main: (number | null)[];
  /** Secondary lane: merge buffer or counting-sort output B. */
  aux: (number | null)[] | null;
  /** Insertion sort's key, lifted above slot `at`. */
  floating: { id: number; at: number } | null;
  /** Marks keyed by item id, so they travel with the item. */
  marks: Record<number, Mark>;
  /** Items known to be in their final position. */
  sorted: number[];
  /** Active sub-array [lo, hi] in the main lane. */
  range: [number, number] | null;
  pointers: Pointer[];
  /** Counting sort's C array. */
  counts: number[] | null;
  countFocus: number | null;
  /** Heap sort: number of items still inside the heap. */
  heapSize: number | null;
  /** Item the focus reticle sits on. */
  focus: number | null;
  /** Recursive calls in progress, outermost first. */
  calls: string[];
  stats: SortStats;
}

export interface SortTrace extends Trace<SortFrame, number[]> {
  items: SortItem[];
  auxLabel: string | null;
}

export interface SnapOptions {
  marks?: Record<number, Mark>;
  range?: [number, number] | null;
  pointers?: Pointer[];
  focus?: number | null;
  countFocus?: number | null;
}

/**
 * Mutable recorder shared by all sorting generators. Algorithms mutate `main`/`aux`
 * exactly as the pseudocode does, and call `snap` to record a frame.
 */
export class SortRecorder {
  readonly items: SortItem[];
  readonly order: SortOrder;
  main: (number | null)[];
  aux: (number | null)[] | null = null;
  floating: { id: number; at: number } | null = null;
  counts: number[] | null = null;
  heapSize: number | null = null;
  calls: string[] = [];
  readonly sortedSet = new Set<number>();
  readonly stats: SortStats = { comparisons: 0, swaps: 0, writes: 0 };
  readonly frames: SortFrame[] = [];

  constructor(values: number[], order: SortOrder) {
    const seen = new Map<number, number>();
    const totals = new Map<number, number>();
    for (const v of values) totals.set(v, (totals.get(v) ?? 0) + 1);
    this.items = values.map((value, id) => {
      const n = (seen.get(value) ?? 0) + 1;
      seen.set(value, n);
      return { id, value, occurrence: (totals.get(value) ?? 0) > 1 ? n : 0 };
    });
    this.main = this.items.map((it) => it.id);
    this.order = order;
  }

  get n(): number {
    return this.items.length;
  }

  value(id: number | null): number {
    if (id === null) throw new Error('Read from an empty slot');
    return this.items[id].value;
  }

  at(slot: number): number {
    return this.value(this.main[slot]);
  }

  id(slot: number): number {
    const id = this.main[slot];
    if (id === null) throw new Error('Empty slot ' + slot);
    return id;
  }

  /** True when a must come strictly before b in the requested order. Counts one key comparison. */
  before(a: number, b: number): boolean {
    this.stats.comparisons++;
    return this.order === 'asc' ? a < b : a > b;
  }

  /** "≤" in the requested order (a may stay ahead of b). Counts one key comparison. */
  notAfter(a: number, b: number): boolean {
    this.stats.comparisons++;
    return this.order === 'asc' ? a <= b : a >= b;
  }

  swapSlots(i: number, j: number): void {
    const t = this.main[i];
    this.main[i] = this.main[j];
    this.main[j] = t;
    this.stats.swaps++;
    this.stats.writes += 2;
  }

  markSorted(...ids: (number | null)[]): void {
    for (const id of ids) if (id !== null) this.sortedSet.add(id);
  }

  markAllSorted(): void {
    for (const it of this.items) this.sortedSet.add(it.id);
  }

  snap(line: number, note: string, tone: Tone, o: SnapOptions = {}): void {
    this.frames.push({
      line,
      note,
      tone,
      main: this.main.slice(),
      aux: this.aux ? this.aux.slice() : null,
      floating: this.floating ? { ...this.floating } : null,
      marks: o.marks ?? {},
      sorted: Array.from(this.sortedSet),
      range: o.range ?? null,
      pointers: o.pointers ?? [],
      counts: this.counts ? this.counts.slice() : null,
      countFocus: o.countFocus ?? null,
      heapSize: this.heapSize,
      focus: o.focus ?? null,
      calls: this.calls.slice(),
      stats: { ...this.stats },
    });
  }

  finish(auxLabel: string | null = null, resultLane: 'main' | 'aux' = 'main'): SortTrace {
    const lane = resultLane === 'main' ? this.main : this.aux ?? [];
    return {
      frames: this.frames,
      items: this.items,
      result: lane.map((id) => this.value(id)),
      auxLabel,
    };
  }

  /** "in order" phrase for captions. */
  get orderWord(): string {
    return this.order === 'asc' ? 'ascending' : 'descending';
  }
}

export function validateSortInput(values: number[], min: number, max: number): void {
  if (values.length < 2 || values.length > 48) throw new RangeError('Add between 2 and 48 values.');
  for (const v of values) {
    if (!Number.isInteger(v) || v < min || v > max) throw new RangeError(`Use whole numbers from ${min} to ${max}.`);
  }
}
