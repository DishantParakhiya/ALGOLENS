import { ALGORITHMS, FAMILIES, algorithmsIn, pathFor } from '../core/registry';
import { hrefFor } from '../core/hooks/useHashRoute';
import type { Theme } from '../core/hooks/useTheme';
import { HeroLens } from './HeroLens';
import { Glyph } from './Glyph';

export function Home({ theme, onQuickOpen }: { theme: Theme; onQuickOpen: () => void }) {
  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy">
          <h1 className="hero-title">Put any algorithm under the lens.</h1>
          <p className="hero-lede">
            Step through {ALGORITHMS.length} classic algorithms for sorting, searching, graphs, pathfinding and error detection. Pause on any step, rewind, change the input, and see exactly why the result
            comes out the way it does.
          </p>
          <div className="hero-cta">
            <a className="btn btn-primary btn-lg" href={hrefFor('/sorting/merge-sort')}>
              Start with merge sort
            </a>
            <button type="button" className="btn btn-secondary btn-lg" onClick={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })}>
              Browse the catalog
            </button>
          </div>
          <p className="hero-tip">
            Press <kbd>{mac ? '⌘' : 'Ctrl'}</kbd>
            <kbd>K</kbd> anywhere to{' '}
            <button type="button" className="link" onClick={onQuickOpen}>
              open an algorithm by name
            </button>
            .
          </p>
        </div>
        <HeroLens theme={theme} />
      </section>

      <div id="catalog" className="catalog">
        {FAMILIES.map((f) => {
          const list = algorithmsIn(f.id);
          return (
            <section key={f.id} className="cat-family" aria-labelledby={`fam-${f.id}`}>
              <header className="cat-head">
                <h2 id={`fam-${f.id}`}>{f.name}</h2>
                <p>{f.blurb}</p>
              </header>
              <ul className="cat-list">
                {list.map((a) => (
                  <li key={a.id}>
                    <a className="cat-row" href={hrefFor(pathFor(a))}>
                      <span className="cat-glyph">
                        <Glyph id={a.id} />
                      </span>
                      <span className="cat-name">
                        <strong>{a.name}</strong>
                        <span>{a.summary}</span>
                      </span>
                      <span className="cat-cx" title="Average time">
                        {a.complexity.average}
                      </span>
                      <span className="cat-props">{a.properties.slice(0, 2).join(', ')}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <footer className="site-foot">
        <p>
          AlgoLens follows the definitions in CLRS (4th ed.), Knuth’s TAOCP, RFC 1071 and the standard CRC catalogue. Every algorithm is checked by automated tests against reference implementations.
        </p>
      </footer>
    </div>
  );
}
