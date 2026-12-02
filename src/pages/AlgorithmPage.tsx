import { Component, type ReactNode } from 'react';
import type { AlgorithmMeta } from '../core/types';
import { SortingVisualizer } from '../visualizers/sorting/SortingVisualizer';
import { SearchVisualizer } from '../visualizers/searching/SearchVisualizer';
import { GraphVisualizer } from '../visualizers/graph/GraphVisualizer';
import { GridVisualizer } from '../visualizers/grid/GridVisualizer';
import { ChecksumVisualizer } from '../visualizers/network/ChecksumVisualizer';
import { CrcVisualizer } from '../visualizers/network/CrcVisualizer';
import { hrefFor } from '../core/hooks/useHashRoute';

class Boundary extends Component<{ children: ReactNode; name: string }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="boundary" role="alert">
          <h2>{this.props.name} stopped unexpectedly</h2>
          <p>{this.state.error.message}</p>
          <button type="button" className="btn btn-primary" onClick={() => this.setState({ error: null })}>
            Reload {this.props.name}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function Visualizer({ meta }: { meta: AlgorithmMeta }) {
  switch (meta.visualizer) {
    case 'sorting':
      return <SortingVisualizer meta={meta} />;
    case 'searching':
      return <SearchVisualizer meta={meta} />;
    case 'graph':
      return <GraphVisualizer meta={meta} />;
    case 'grid':
      return <GridVisualizer meta={meta} />;
    case 'checksum':
      return <ChecksumVisualizer meta={meta} />;
    case 'crc':
      return <CrcVisualizer meta={meta} />;
  }
}

export function AlgorithmPage({ meta, prev, next }: { meta: AlgorithmMeta; prev?: AlgorithmMeta; next?: AlgorithmMeta }) {
  const c = meta.complexity;
  return (
    <article className="algo-page">
      <header className="algo-head">
        <div className="algo-title">
          <h1>{meta.name}</h1>
          <p className="algo-summary">{meta.summary}</p>
        </div>
        <dl className="cx-chips" aria-label="Complexity">
          <div>
            <dt>Average</dt>
            <dd>{c.average}</dd>
          </div>
          <div>
            <dt>Worst</dt>
            <dd>{c.worst}</dd>
          </div>
          <div>
            <dt>Space</dt>
            <dd>{c.space}</dd>
          </div>
          <div className="props">
            <dt className="sr-only">Properties</dt>
            <dd>
              {meta.properties.map((p) => (
                <span key={p} className="prop">
                  {p}
                </span>
              ))}
            </dd>
          </div>
        </dl>
      </header>

      <Boundary key={meta.id} name={meta.name}>
        <Visualizer key={meta.id} meta={meta} />
      </Boundary>

      <section className="learn" aria-labelledby="learn-h">
        <div className="learn-text">
          <h2 id="learn-h">How it works</h2>
          {meta.about.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <h3>Try this</h3>
          <ul className="tips">
            {meta.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className="ref">Reference: {meta.reference}</p>
        </div>
        <div className="learn-side">
          <table className="cx-table">
            <caption>Complexity</caption>
            <tbody>
              <tr>
                <th scope="row">Best time</th>
                <td>{c.best}</td>
              </tr>
              <tr>
                <th scope="row">Average time</th>
                <td>{c.average}</td>
              </tr>
              <tr>
                <th scope="row">Worst time</th>
                <td>{c.worst}</td>
              </tr>
              <tr>
                <th scope="row">Extra space</th>
                <td>{c.space}</td>
              </tr>
            </tbody>
          </table>
          <nav className="prevnext" aria-label="More algorithms">
            {prev ? (
              <a href={hrefFor(`/${prev.family}/${prev.id}`)}>
                <span>Previous</span>
                {prev.name}
              </a>
            ) : (
              <span />
            )}
            {next ? (
              <a href={hrefFor(`/${next.family}/${next.id}`)} className="next">
                <span>Next</span>
                {next.name}
              </a>
            ) : null}
          </nav>
        </div>
      </section>
    </article>
  );
}
