/** Shared contracts — see API.md §2. */

export type Tone = 'neutral' | 'compare' | 'write' | 'settle' | 'success' | 'fail' | 'info';

export interface BaseFrame {
  /** 1-based index into the algorithm's pseudocode; 0 = no line highlighted. */
  line: number;
  /** One present-tense sentence shown as the caption. */
  note: string;
  tone: Tone;
}

export interface Trace<F extends BaseFrame, R> {
  frames: F[];
  result: R;
}

export type FamilyId = 'sorting' | 'searching' | 'graphs' | 'pathfinding' | 'error-detection';

export type VisualizerKind = 'sorting' | 'searching' | 'graph' | 'grid' | 'checksum' | 'crc';

export interface Complexity {
  best: string;
  average: string;
  worst: string;
  space: string;
}

export interface AlgorithmMeta {
  id: string;
  name: string;
  short: string; // short name for tight spaces
  family: FamilyId;
  visualizer: VisualizerKind;
  summary: string;
  complexity: Complexity;
  properties: string[];
  pseudocode: string[];
  about: string[];
  tips: string[];
  reference: string;
  /** Milliseconds per frame at 1× speed. */
  baseDelay: number;
}

export interface Family {
  id: FamilyId;
  name: string;
  blurb: string;
}
