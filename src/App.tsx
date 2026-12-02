import { useCallback, useEffect, useState } from 'react';
import { ALGORITHMS, algorithmById, pathFor } from './core/registry';
import { hrefFor, useHashRoute } from './core/hooks/useHashRoute';
import { useTheme } from './core/hooks/useTheme';
import { QuickOpen, ShortcutsDialog, Sidebar, TopBar } from './components/layout/Shell';
import { ToastProvider } from './components/ui/primitives';
import { Home } from './pages/Home';
import { AlgorithmPage } from './pages/AlgorithmPage';

function NotFound() {
  return (
    <div className="not-found">
      <h1>That page isn’t here.</h1>
      <p>The link may be mistyped, or the algorithm may have moved.</p>
      <a className="btn btn-primary" href={hrefFor('/')}>
        Go to the catalog
      </a>
    </div>
  );
}

export default function App() {
  const [segments, navigate] = useHashRoute();
  const { theme, toggle } = useTheme();
  const [quick, setQuick] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  const [menu, setMenu] = useState(false);

  const isHome = segments.length === 0;
  const meta = segments.length === 2 ? algorithmById(segments[1]) : undefined;

  // Canonicalise /wrong-family/<id> → /<family>/<id>.
  useEffect(() => {
    if (meta && segments[0] !== meta.family) navigate(pathFor(meta));
  }, [meta, segments, navigate]);

  useEffect(() => {
    document.title = meta ? `${meta.name} · AlgoLens` : 'AlgoLens';
  }, [meta]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuick((q) => !q);
        return;
      }
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (e.key === '?' && !typing) {
        e.preventDefault();
        setShortcuts(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const closeQuick = useCallback(() => setQuick(false), []);
  const closeShortcuts = useCallback(() => setShortcuts(false), []);
  const closeMenu = useCallback(() => setMenu(false), []);

  const idx = meta ? ALGORITHMS.indexOf(meta) : -1;

  return (
    <ToastProvider>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        Skip to content
      </a>
      <TopBar current={meta} theme={theme} onToggleTheme={toggle} onQuickOpen={() => setQuick(true)} onShortcuts={() => setShortcuts(true)} onMenu={meta ? () => setMenu(true) : undefined} />
      <div className={`layout ${meta ? 'with-side' : ''}`}>
        {meta ? <Sidebar current={meta} open={menu} onClose={closeMenu} /> : null}
        <main id="main" tabIndex={-1}>
          {isHome ? (
            <Home theme={theme} onQuickOpen={() => setQuick(true)} />
          ) : meta ? (
            <AlgorithmPage key={meta.id} meta={meta} prev={ALGORITHMS[idx - 1]} next={ALGORITHMS[idx + 1]} />
          ) : (
            <NotFound />
          )}
        </main>
      </div>
      <QuickOpen
        open={quick}
        onClose={closeQuick}
        onGo={(a) => {
          setQuick(false);
          navigate(pathFor(a));
        }}
      />
      <ShortcutsDialog open={shortcuts} onClose={closeShortcuts} />
    </ToastProvider>
  );
}
