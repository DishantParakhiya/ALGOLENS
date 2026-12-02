import { spectrum } from '../core/spectrum';

/** Small, static illustration of each algorithm for the catalog. 72 × 44 units. */
export function Glyph({ id }: { id: string }) {
  return (
    <svg className="glyph" viewBox="0 0 72 44" aria-hidden="true" focusable="false">
      {body(id)}
    </svg>
  );
}

const IDLE = 'var(--idle)';
const AMBER = 'var(--compare)';
const INK = 'var(--primary)';

function bars(hs: number[], colors: string[], lift: number[] = []) {
  const w = 72 / hs.length;
  return hs.map((h, i) => <rect key={i} x={i * w + 1.5} y={40 - h - (lift[i] ?? 0)} width={w - 3} height={h} rx={1.5} style={{ fill: colors[i] }} />);
}

function cells(n: number, color: (i: number) => string, opacity: (i: number) => number = () => 1) {
  const w = 72 / n;
  return Array.from({ length: n }, (_, i) => <rect key={i} x={i * w + 1} y={13} width={w - 2} height={18} rx={2.5} style={{ fill: color(i), opacity: opacity(i) }} />);
}

function body(id: string) {
  switch (id) {
    case 'bubble-sort':
      return bars([18, 30, 12, 26, 22, 36], [IDLE, IDLE, AMBER, AMBER, IDLE, spectrum(1)]);
    case 'selection-sort':
      return bars([8, 14, 30, 24, 10, 34], [spectrum(0), spectrum(0.15), IDLE, IDLE, INK, IDLE]);
    case 'insertion-sort':
      return bars([10, 20, 32, 16, 28, 24], [IDLE, IDLE, IDLE, AMBER, IDLE, IDLE], [0, 0, 0, 6, 0, 0]);
    case 'merge-sort':
      return [
        ...bars([10, 20, 32, 0, 14, 22, 36], [spectrum(0), spectrum(0.4), spectrum(0.9), 'transparent', spectrum(0.15), spectrum(0.55), spectrum(1)]),
      ];
    case 'quick-sort':
      return bars([10, 14, 8, 30, 34, 26, 20], [IDLE, IDLE, IDLE, IDLE, IDLE, IDLE, INK]);
    case 'heap-sort': {
      const pts = [[36, 8], [20, 22], [52, 22], [12, 36], [28, 36], [44, 36], [60, 36]];
      const edges = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]];
      return [
        ...edges.map(([a, b], i) => <line key={'e' + i} x1={pts[a][0]} y1={pts[a][1]} x2={pts[b][0]} y2={pts[b][1]} className="g-line" />),
        ...pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={5.5} style={{ fill: i === 0 ? AMBER : i > 4 ? spectrum(0.8 + i * 0.03) : IDLE }} />),
      ];
    }
    case 'counting-sort':
      return [
        ...bars([8, 8, 16, 16, 16, 24].map((h) => h * 0.7), [spectrum(0), spectrum(0), spectrum(0.5), spectrum(0.5), spectrum(0.5), spectrum(1)]),
        ...[2, 0, 3, 1].map((c, i) => (
          <g key={'c' + i}>
            <rect x={4 + i * 17} y={2} width={13} height={10} rx={2} className="g-cell" />
            <text x={10.5 + i * 17} y={9.5} className="g-num">{c}</text>
          </g>
        )),
      ];
    case 'linear-search':
      return cells(7, (i) => (i === 3 ? AMBER : IDLE), (i) => (i < 3 ? 0.35 : 1));
    case 'binary-search':
      return cells(7, (i) => (i === 3 ? AMBER : IDLE), (i) => (i === 3 ? 1 : i < 2 || i > 5 ? 0.3 : 0.75));
    case 'jump-search':
      return [
        <rect key="band" x={30} y={9} width={30} height={26} rx={4} className="g-band" />,
        ...cells(7, (i) => (i === 5 ? AMBER : i === 2 ? INK : IDLE), (i) => (i < 3 ? 0.35 : 1)),
      ];
    case 'bfs': {
      const nodes: [number, number, number][] = [[36, 22, 0], [18, 10, 0.5], [54, 10, 0.5], [18, 34, 0.5], [54, 34, 0.5], [4, 22, 1], [68, 22, 1]];
      return [
        ...[[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [3, 5], [2, 6], [4, 6]].map(([a, b], i) => (
          <line key={'e' + i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} className="g-line" />
        )),
        ...nodes.map(([x, y, t], i) => <circle key={i} cx={x} cy={y} r={4.8} style={{ fill: spectrum(t) }} />),
      ];
    }
    case 'dfs': {
      const nodes: [number, number][] = [[6, 8], [22, 18], [36, 30], [52, 36], [66, 24], [44, 8]];
      return [
        ...[[0, 1], [1, 2], [2, 3], [3, 4]].map(([a, b], i) => <line key={'e' + i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} className="g-line strong" />),
        <line key="back" x1={nodes[4][0]} y1={nodes[4][1]} x2={nodes[1][0]} y2={nodes[1][1]} className="g-line back" />,
        <line key="side" x1={nodes[1][0]} y1={nodes[1][1]} x2={nodes[5][0]} y2={nodes[5][1]} className="g-line" />,
        ...nodes.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4.8} style={{ fill: i === 4 ? AMBER : i < 4 ? spectrum(i / 4) : IDLE }} />),
      ];
    }
    case 'dijkstra': {
      const nodes: [number, number][] = [[8, 30], [34, 8], [36, 36], [64, 22]];
      const edges: [number, number, string][] = [[0, 1, '4'], [0, 2, '2'], [1, 3, '3'], [2, 3, '6'], [1, 2, '1']];
      return [
        ...edges.map(([a, b, w], i) => (
          <g key={'e' + i}>
            <line x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} className={`g-line ${i === 0 ? 'rose' : ''}`} />
            <text x={(nodes[a][0] + nodes[b][0]) / 2 + 3} y={(nodes[a][1] + nodes[b][1]) / 2 - 1} className="g-num small">{w}</text>
          </g>
        )),
        ...nodes.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={5} style={{ fill: i === 3 ? IDLE : spectrum(i / 3) }} />),
      ];
    }
    case 'grid-bfs':
    case 'a-star': {
      const out = [];
      const cols = 9;
      const rows = 5;
      const s = 7.6;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const d = Math.abs(r - 2) + Math.abs(c - 1);
          const wall = (c === 4 && r !== 4) || (c === 6 && r === 1);
          let fill = IDLE;
          let op = 0.5;
          if (wall) {
            fill = 'var(--wall)';
            op = 1;
          } else if (id === 'grid-bfs' ? d <= 6 : (r >= 2 && c <= 7 && d <= 9) || d <= 2) {
            fill = spectrum(Math.min(1, d / 9));
            op = 1;
          }
          out.push(<rect key={`${r}-${c}`} x={1 + c * (s + 0.4)} y={3 + r * (s + 0.4)} width={s - 0.6} height={s - 0.6} rx={1.4} style={{ fill, opacity: op }} />);
        }
      }
      return out;
    }
    case 'checksum':
      return [
        <text key="a" x={4} y={14} className="g-bits">1011 0110</text>,
        <text key="b" x={4} y={26} className="g-bits">0110 1101</text>,
        <line key="l" x1={4} y1={30} x2={68} y2={30} className="g-line strong" />,
        <text key="c" x={4} y={41} className="g-bits hot">0010 0011</text>,
      ];
    case 'crc':
      return [
        <text key="a" x={4} y={12} className="g-bits">1001000</text>,
        <text key="b" x={4} y={23} className="g-bits rose">1011</text>,
        <text key="c" x={12} y={34} className="g-bits">0100</text>,
        <text key="d" x={44} y={42} className="g-bits hot">110</text>,
      ];
    default:
      return null;
  }
}
