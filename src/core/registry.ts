import type { AlgorithmMeta, Family, FamilyId } from './types';
import { BUBBLE_PSEUDO } from '../algorithms/sorting/bubble';
import { SELECTION_PSEUDO } from '../algorithms/sorting/selection';
import { INSERTION_PSEUDO } from '../algorithms/sorting/insertion';
import { MERGE_PSEUDO } from '../algorithms/sorting/merge';
import { QUICK_PSEUDO } from '../algorithms/sorting/quick';
import { HEAP_PSEUDO } from '../algorithms/sorting/heap';
import { COUNTING_PSEUDO } from '../algorithms/sorting/counting';
import { BINARY_PSEUDO, JUMP_PSEUDO, LINEAR_PSEUDO } from '../algorithms/searching/search';
import { BFS_PSEUDO } from '../algorithms/graph/bfs';
import { DFS_PSEUDO } from '../algorithms/graph/dfs';
import { DIJKSTRA_PSEUDO } from '../algorithms/graph/dijkstra';
import { ASTAR_PSEUDO, GRID_BFS_PSEUDO } from '../algorithms/grid/search';
import { CHECKSUM_PSEUDO } from '../algorithms/network/checksum';
import { CRC_PSEUDO } from '../algorithms/network/crc';

export const FAMILIES: Family[] = [
  { id: 'sorting', name: 'Sorting', blurb: 'Seven ways to put values in order, from simple swaps to counting without comparing.' },
  { id: 'searching', name: 'Searching', blurb: 'Find a value in an array, and see what sorted data buys you.' },
  { id: 'graphs', name: 'Graphs', blurb: 'Traverse networks and find shortest routes on a graph you can draw.' },
  { id: 'pathfinding', name: 'Pathfinding', blurb: 'Route through a maze cell by cell, blind or guided by a heuristic.' },
  { id: 'error-detection', name: 'Error detection', blurb: 'How a receiver notices that bits were damaged in transit.' },
];

const CLRS = 'Cormen, Leiserson, Rivest & Stein, Introduction to Algorithms, 4th ed. (CLRS)';

export const ALGORITHMS: AlgorithmMeta[] = [
  /* ------------------------------------------------------------- sorting */
  {
    id: 'bubble-sort',
    name: 'Bubble sort',
    short: 'Bubble',
    family: 'sorting',
    visualizer: 'sorting',
    summary: 'Swap neighbouring values until a full pass makes no swaps.',
    complexity: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
    properties: ['Stable', 'In-place', 'Adaptive'],
    pseudocode: BUBBLE_PSEUDO,
    about: [
      'Each pass walks the array comparing neighbours and swapping any pair that is out of order. The largest remaining value is carried to the end of the unsorted part, so after pass k the last k slots are final.',
      'This version keeps a swapped flag: if a pass makes no swaps the array is already sorted and the algorithm stops, which gives the O(n) best case on sorted input.',
    ],
    tips: ['Load “Nearly sorted” and watch the early exit.', 'Load “Reversed” for the worst case: every comparison swaps.'],
    reference: `${CLRS}, Problem 2-2; Knuth, TAOCP Vol. 3 §5.2.2`,
    baseDelay: 420,
  },
  {
    id: 'selection-sort',
    name: 'Selection sort',
    short: 'Selection',
    family: 'sorting',
    visualizer: 'sorting',
    summary: 'Find the smallest remaining value and swap it into the next slot.',
    complexity: { best: 'O(n²)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
    properties: ['Unstable', 'In-place', 'At most n − 1 swaps'],
    pseudocode: SELECTION_PSEUDO,
    about: [
      'Selection sort splits the array into a sorted prefix and an unsorted suffix. Each round scans the whole suffix for its minimum and swaps it to the front of the suffix.',
      'It always makes n(n − 1)/2 comparisons, whatever the input, but never more than n − 1 swaps, which matters when writes are expensive. The long-distance swap can jump an equal key over another, so it is not stable.',
    ],
    tips: ['Use “Few unique” values: the small subscripts show equal keys changing order (instability).', 'Compare the swap count with bubble sort on the same array.'],
    reference: `${CLRS}, Exercise 2.2-2; Knuth, TAOCP Vol. 3 §5.2.3`,
    baseDelay: 420,
  },
  {
    id: 'insertion-sort',
    name: 'Insertion sort',
    short: 'Insertion',
    family: 'sorting',
    visualizer: 'sorting',
    summary: 'Lift each value and slide it left into place in the sorted prefix.',
    complexity: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
    properties: ['Stable', 'In-place', 'Adaptive', 'Online'],
    pseudocode: INSERTION_PSEUDO,
    about: [
      'Like sorting a hand of cards: take the next value (the key), shift every larger value in the sorted prefix one slot right, and drop the key into the gap.',
      'On nearly-sorted data each key moves only a little, so the running time is close to linear. That is why practical sorts such as Timsort and introsort switch to insertion sort for short runs.',
    ],
    tips: ['Try “Nearly sorted”: most keys drop straight back in.', 'The lifted bar is the key; the gap travels left as values shift.'],
    reference: `${CLRS}, §2.1`,
    baseDelay: 420,
  },
  {
    id: 'merge-sort',
    name: 'Merge sort',
    short: 'Merge',
    family: 'sorting',
    visualizer: 'sorting',
    summary: 'Split in half, sort each half, then merge the two sorted halves.',
    complexity: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)' },
    properties: ['Stable', 'Not in-place', 'Divide and conquer'],
    pseudocode: MERGE_PSEUDO,
    about: [
      'Merge sort recursively halves the array until each piece holds one value, then merges neighbouring pieces. Merging walks two sorted lists with two fingers, always taking the smaller front value.',
      'The recursion has ⌈log₂ n⌉ levels and each level does linear work, giving O(n log n) in every case. Taking from the left list on ties (≤) keeps equal keys in their original order.',
    ],
    tips: ['Watch the buffer row: a range drops down, then rises back in order.', 'The call stack in the inspector shows the recursion depth.'],
    reference: `${CLRS}, §2.3`,
    baseDelay: 420,
  },
  {
    id: 'quick-sort',
    name: 'Quick sort',
    short: 'Quick',
    family: 'sorting',
    visualizer: 'sorting',
    summary: 'Partition around a pivot, then sort the two sides recursively.',
    complexity: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n²)', space: 'O(log n) avg' },
    properties: ['Unstable', 'In-place', 'Divide and conquer'],
    pseudocode: QUICK_PSEUDO,
    about: [
      'This is the Lomuto partition from CLRS: the last element is the pivot, index i marks the end of the “belongs left” region, and j scans the rest. When the scan ends the pivot is swapped into slot i + 1, which is its final position.',
      'Balanced splits give O(n log n). Already-sorted input makes every split lopsided, so the last-element pivot degrades to n(n − 1)/2 comparisons. Real libraries avoid this with random or median-of-three pivots.',
    ],
    tips: ['Load “Reversed” or a sorted array to see the O(n²) worst case.', 'Each pivot turns colour the moment it lands: it never moves again.'],
    reference: `${CLRS}, ch. 7`,
    baseDelay: 420,
  },
  {
    id: 'heap-sort',
    name: 'Heap sort',
    short: 'Heap',
    family: 'sorting',
    visualizer: 'sorting',
    summary: 'Build a max-heap, then repeatedly move the root to the end.',
    complexity: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)' },
    properties: ['Unstable', 'In-place'],
    pseudocode: HEAP_PSEUDO,
    about: [
      'The array is read as a complete binary tree: the children of slot i are slots 2i + 1 and 2i + 2. Building the heap sifts every internal node down, bottom-up, in O(n) total.',
      'Then the root (the maximum) is swapped with the last heap slot, the heap shrinks by one, and the new root is sifted down. The tree view above the bars shows the heap shape at every step.',
    ],
    tips: ['Follow a value as it sifts down in the tree view.', 'Sorted values leave the heap and settle on the right.'],
    reference: `${CLRS}, ch. 6`,
    baseDelay: 420,
  },
  {
    id: 'counting-sort',
    name: 'Counting sort',
    short: 'Counting',
    family: 'sorting',
    visualizer: 'sorting',
    summary: 'Count each key, turn counts into positions, place values directly.',
    complexity: { best: 'O(n + k)', average: 'O(n + k)', worst: 'O(n + k)', space: 'O(n + k)' },
    properties: ['Stable', 'Non-comparison', 'Integer keys 0–k'],
    pseudocode: COUNTING_PSEUDO,
    about: [
      'Counting sort never compares two keys. It counts how many times each key appears, turns the counts into running totals (how many keys are ≤ v), and uses those totals as output positions.',
      'Placing values from right to left makes the sort stable, which is exactly what radix sort relies on. The cost is linear when the key range k is not much larger than n.',
    ],
    tips: ['Duplicates carry subscripts: watch them keep their order in B.', 'Keys are limited to 0–30 so the count array stays readable.'],
    reference: `${CLRS}, §8.2`,
    baseDelay: 420,
  },

  /* ----------------------------------------------------------- searching */
  {
    id: 'linear-search',
    name: 'Linear search',
    short: 'Linear',
    family: 'searching',
    visualizer: 'searching',
    summary: 'Check every cell in turn until the target turns up.',
    complexity: { best: 'O(1)', average: 'O(n)', worst: 'O(n)', space: 'O(1)' },
    properties: ['Works on unsorted data', 'Sequential'],
    pseudocode: LINEAR_PSEUDO,
    about: [
      'Also called sequential search: compare the target with A[0], A[1], A[2] … and stop at the first match. If every cell has been checked, the target is absent.',
      'It needs no preparation and works on any order, which makes it the right choice for small or unsorted arrays and for linked lists.',
    ],
    tips: ['Pick a missing target to see the full n comparisons.', 'Shuffle the array: order does not matter here.'],
    reference: 'Knuth, TAOCP Vol. 3 §6.1',
    baseDelay: 800,
  },
  {
    id: 'binary-search',
    name: 'Binary search',
    short: 'Binary',
    family: 'searching',
    visualizer: 'searching',
    summary: 'Halve the sorted search range with every comparison.',
    complexity: { best: 'O(1)', average: 'O(log n)', worst: 'O(log n)', space: 'O(1)' },
    properties: ['Needs sorted data', 'Divide and conquer'],
    pseudocode: BINARY_PSEUDO,
    about: [
      'On a sorted array, one comparison with the middle cell tells you which half can still contain the target. Discard the other half and repeat.',
      'At most ⌊log₂ n⌋ + 1 probes are needed: 5 for 32 values, 20 for a million. The midpoint is computed as lo + ⌊(hi − lo)/2⌋, which avoids integer overflow in fixed-width languages.',
    ],
    tips: ['Discarded cells go out of focus.', 'Search for a missing value and watch lo cross hi.'],
    reference: 'Knuth, TAOCP Vol. 3 §6.2.1',
    baseDelay: 900,
  },
  {
    id: 'jump-search',
    name: 'Jump search',
    short: 'Jump',
    family: 'searching',
    visualizer: 'searching',
    summary: 'Jump ahead in blocks of √n, then scan one block.',
    complexity: { best: 'O(1)', average: 'O(√n)', worst: 'O(√n)', space: 'O(1)' },
    properties: ['Needs sorted data', 'Block search'],
    pseudocode: JUMP_PSEUDO,
    about: [
      'Jump search checks the last cell of each block of size m = ⌊√n⌋. As soon as a block ends with a value ≥ the target, the target can only be inside that block, which is then scanned linearly.',
      'About n/m jumps plus m scans is minimised when m = √n. It sits between linear and binary search, and only ever moves backwards once — useful when stepping back is expensive.',
    ],
    tips: ['The shaded band is the block being scanned.', 'Try 16 or 25 values for perfect-square blocks.'],
    reference: 'Shneiderman, “Jump searching: a fast sequential search technique”, CACM 21(10), 1978',
    baseDelay: 900,
  },

  /* -------------------------------------------------------------- graphs */
  {
    id: 'bfs',
    name: 'Breadth-first search',
    short: 'BFS',
    family: 'graphs',
    visualizer: 'graph',
    summary: 'Explore a graph level by level with a queue.',
    complexity: { best: 'O(V + E)', average: 'O(V + E)', worst: 'O(V + E)', space: 'O(V)' },
    properties: ['Shortest paths in edge count', 'FIFO queue'],
    pseudocode: BFS_PSEUDO,
    about: [
      'BFS colours vertices white (unseen), gray (discovered, waiting in the queue) and black (finished). Because the queue is first-in first-out, every vertex at distance d is processed before any vertex at distance d + 1.',
      'That ordering means d[v] is the fewest edges from the origin, and following π back from a target gives a shortest path. Neighbours are visited in alphabetical order, the usual textbook convention.',
    ],
    tips: ['Set a target to highlight the shortest path.', 'Node colours are distance rings: same colour, same distance.'],
    reference: `${CLRS}, §20.2`,
    baseDelay: 800,
  },
  {
    id: 'dfs',
    name: 'Depth-first search',
    short: 'DFS',
    family: 'graphs',
    visualizer: 'graph',
    summary: 'Go as deep as possible, then back up — with timestamps.',
    complexity: { best: 'O(V + E)', average: 'O(V + E)', worst: 'O(V + E)', space: 'O(V)' },
    properties: ['Recursion / call stack', 'Finds cycles via back edges'],
    pseudocode: DFS_PSEUDO,
    about: [
      'DFS-Visit discovers a vertex, then immediately recurses into its first white neighbour. Only when every neighbour is explored does it finish the vertex and return to the caller.',
      'Each vertex gets a discovery time d and a finish time f. The intervals [d, f] of any two vertices are either nested or disjoint (the parenthesis theorem). In an undirected graph, an edge to a gray ancestor is a back edge and proves a cycle.',
    ],
    tips: ['Watch the call stack grow and unwind in the inspector.', 'Dashed links are back edges: each one closes a cycle.'],
    reference: `${CLRS}, §20.3`,
    baseDelay: 800,
  },
  {
    id: 'dijkstra',
    name: 'Dijkstra’s algorithm',
    short: 'Dijkstra',
    family: 'graphs',
    visualizer: 'graph',
    summary: 'Shortest weighted paths, settling the closest vertex each time.',
    complexity: { best: 'O((V + E) log V)', average: 'O((V + E) log V)', worst: 'O((V + E) log V)', space: 'O(V + E)' },
    properties: ['Non-negative weights', 'Greedy', 'Binary min-heap'],
    pseudocode: DIJKSTRA_PSEUDO,
    about: [
      'Dijkstra keeps a tentative distance for every vertex and repeatedly extracts the vertex with the smallest one. With non-negative weights no later path can be shorter, so that distance is final (the vertex is settled).',
      'Settling u relaxes each edge (u, v): if going through u is shorter, d[v] and π[v] are updated. This implementation inserts a fresh heap entry instead of decreasing a key and skips outdated entries when they surface.',
    ],
    tips: ['Choose “Edit weight” and click a link to change its weight.', 'Struck-through queue entries are outdated and will be skipped.'],
    reference: `${CLRS}, §22.3; Dijkstra, Numerische Mathematik 1 (1959)`,
    baseDelay: 800,
  },

  /* --------------------------------------------------------- pathfinding */
  {
    id: 'grid-bfs',
    name: 'Grid BFS',
    short: 'Grid BFS',
    family: 'pathfinding',
    visualizer: 'grid',
    summary: 'Flood a maze ring by ring until the goal is reached.',
    complexity: { best: 'O(1)', average: 'O(R·C)', worst: 'O(R·C)', space: 'O(R·C)' },
    properties: ['Optimal on unit-cost grids', 'Uninformed'],
    pseudocode: GRID_BFS_PSEUDO,
    about: [
      'Each open cell is a vertex joined to its four neighbours. BFS expands cells in order of distance from the start, so the first time the goal leaves the queue, its route is a shortest one.',
      'BFS has no idea where the goal is, so it floods in every direction — compare how many cells it expands with A* on the same maze.',
    ],
    tips: ['Drag on the grid to draw walls; drag S or E to move them.', 'Colours are distance rings from the start.'],
    reference: `${CLRS}, §20.2 (on a grid graph); Moore, “The shortest path through a maze” (1959)`,
    baseDelay: 70,
  },
  {
    id: 'a-star',
    name: 'A* search',
    short: 'A*',
    family: 'pathfinding',
    visualizer: 'grid',
    summary: 'Expand the cell with the lowest g + h, guided towards the goal.',
    complexity: { best: 'O(1)', average: 'Depends on h', worst: 'O(R·C log(R·C))', space: 'O(R·C)' },
    properties: ['Optimal with an admissible h', 'Informed (heuristic)'],
    pseudocode: ASTAR_PSEUDO,
    about: [
      'A* ranks each open cell by f = g + h: g is the known cost from the start, h is an estimate of the remaining cost. Here h is the Manhattan distance, which never overestimates on a 4-way grid (admissible) and is consistent, so the first time the goal is popped its path is optimal.',
      'With h = 0 A* behaves like Dijkstra (and on a unit grid, like BFS). A better h focuses the search: typically far fewer cells are expanded than with BFS. Ties on f are broken by the smaller h.',
    ],
    tips: ['Run BFS and A* on the same maze and compare “cells expanded”.', 'The inspector lists the open set’s best entries with g, h and f.'],
    reference: 'Hart, Nilsson & Raphael, IEEE Trans. SSC 4(2), 1968',
    baseDelay: 70,
  },

  /* ----------------------------------------------------- error detection */
  {
    id: 'checksum',
    name: 'Internet checksum',
    short: 'Checksum',
    family: 'error-detection',
    visualizer: 'checksum',
    summary: 'Add words with end-around carry, send the complement, re-add at the receiver.',
    complexity: { best: 'O(n·w)', average: 'O(n·w)', worst: 'O(n·w)', space: 'O(w)' },
    properties: ['Detects all single-bit errors', 'Misses reordered words'],
    pseudocode: CHECKSUM_PSEUDO,
    about: [
      'The sender adds all data words in one’s-complement arithmetic: a carry out of the top bit is added back at the bottom (end-around carry). The checksum is the bitwise complement of that sum.',
      'The receiver adds the data words and the checksum. If nothing changed the total is all 1s, whose complement is 0. With 16-bit words this is exactly the Internet checksum used by IPv4, TCP and UDP. Addition is commutative, so swapped words go unnoticed.',
    ],
    tips: ['Click any received bit to corrupt it, then watch the receiver.', 'Use “Word by word” for a faster overview.'],
    reference: 'RFC 1071, Computing the Internet Checksum (1988); Forouzan, Data Communications and Networking, ch. 10',
    baseDelay: 380,
  },
  {
    id: 'crc',
    name: 'Cyclic redundancy check',
    short: 'CRC',
    family: 'error-detection',
    visualizer: 'crc',
    summary: 'Divide by a generator polynomial in mod-2 arithmetic and send the remainder.',
    complexity: { best: 'O(m·r)', average: 'O(m·r)', worst: 'O(m·r)', space: 'O(m + r)' },
    properties: ['Detects all single-bit errors', 'Detects bursts up to r bits'],
    pseudocode: CRC_PSEUDO,
    about: [
      'Treat the bits as a polynomial. Append r zeros (r = degree of the generator) and divide by the generator using XOR instead of subtraction. The r-bit remainder is the CRC, and data + CRC is exactly divisible by the generator.',
      'The receiver divides what arrived by the same generator: a non-zero remainder means the frame was damaged. Any generator with an x⁰ term catches every burst of length ≤ r. This plain division matches standard CRCs that start from a zero register, such as CRC-8/SMBUS and CRC-16/XMODEM.',
    ],
    tips: ['Flip one received bit — the remainder can never be zero.', 'Switch generators to compare remainder lengths.'],
    reference: 'Peterson & Brown, Proc. IRE 49(1), 1961; Tanenbaum, Computer Networks §3.2.2',
    baseDelay: 700,
  },
];

const BY_ID = new Map(ALGORITHMS.map((a) => [a.id, a]));

export function algorithmById(id: string | undefined): AlgorithmMeta | undefined {
  return id ? BY_ID.get(id) : undefined;
}

export function algorithmsIn(family: FamilyId): AlgorithmMeta[] {
  return ALGORITHMS.filter((a) => a.family === family);
}

export function familyById(id: FamilyId): Family {
  return FAMILIES.find((f) => f.id === id)!;
}

export function pathFor(a: AlgorithmMeta): string {
  return `/${a.family}/${a.id}`;
}
