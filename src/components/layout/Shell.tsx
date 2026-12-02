import { useEffect, useMemo, useRef, useState } from 'react';
import type { AlgorithmMeta } from '../../core/types';
import { ALGORITHMS, FAMILIES, algorithmsIn, familyById, pathFor } from '../../core/registry';
import { hrefFor } from '../../core/hooks/useHashRoute';
import type { Theme } from '../../core/hooks/useTheme';
import { IconButton, Modal } from '../ui/primitives';
import { IconClose, IconKeyboard, IconMenu, IconMoon, IconSearch, IconSun, LogoMark } from '../ui/Icons';

const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

export function TopBar({ current, theme, onToggleTheme, onQuickOpen, onShortcuts, onMenu }: { current?: AlgorithmMeta; theme: Theme; onToggleTheme: () => void; onQuickOpen: () => void; onShortcuts: () => void; onMenu?: () => void }) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        {onMenu ? (
          <IconButton label="Open algorithm list" className="menu-btn" onClick={onMenu}>
            <IconMenu />
          </IconButton>
        ) : null}
        <a className="brand" href={hrefFor('/')} aria-label="AlgoLens home">
          <LogoMark />
          <span className="wordmark">AlgoLens</span>
        </a>
        {current ? (
          <nav className="crumbs" aria-label="Breadcrumb">
            <span className="crumb-fam">{familyById(current.family).name}</span>
            <span className="crumb-sep" aria-hidden="true">/</span>
            <span aria-current="page">{current.name}</span>
          </nav>
        ) : null}
      </div>
      <div className="topbar-right">
        <button type="button" className="quick-btn" onClick={onQuickOpen}>
          <IconSearch />
          <span className="quick-label">Find an algorithm</span>
          <kbd>{isMac() ? '⌘K' : 'Ctrl K'}</kbd>
        </button>
        <IconButton label="Keyboard shortcuts" shortcut="?" onClick={onShortcuts} className="hide-sm">
          <IconKeyboard />
        </IconButton>
        <IconButton label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={onToggleTheme}>
          {theme === 'dark' ? <IconSun /> : <IconMoon />}
        </IconButton>
      </div>
    </header>
  );
}

export function Sidebar({ current, open, onClose }: { current?: AlgorithmMeta; open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <>
      <div className={`side-scrim ${open ? 'open' : ''}`} onClick={onClose} aria-hidden="true" />
      <nav className={`sidebar ${open ? 'open' : ''}`} aria-label="Algorithms">
        <div className="side-head">
          <span>All algorithms</span>
          <IconButton label="Close algorithm list" onClick={onClose} className="side-close">
            <IconClose />
          </IconButton>
        </div>
        {FAMILIES.map((f) => (
          <div key={f.id} className="side-group">
            <p className="side-fam">{f.name}</p>
            <ul>
              {algorithmsIn(f.id).map((a) => (
                <li key={a.id}>
                  <a href={hrefFor(pathFor(a))} className={current?.id === a.id ? 'on' : ''} aria-current={current?.id === a.id ? 'page' : undefined} onClick={onClose}>
                    {a.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </>
  );
}

export function QuickOpen({ open, onClose, onGo }: { open: boolean; onClose: () => void; onGo: (a: AlgorithmMeta) => void }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return ALGORITHMS;
    const score = (a: AlgorithmMeta) => {
      const name = a.name.toLowerCase();
      const short = a.short.toLowerCase();
      if (name.startsWith(s) || short.startsWith(s)) return 0;
      if (name.includes(s) || short.includes(s)) return 1;
      if (familyById(a.family).name.toLowerCase().includes(s)) return 2;
      if (a.summary.toLowerCase().includes(s) || a.properties.join(' ').toLowerCase().includes(s)) return 3;
      return 9;
    };
    return ALGORITHMS.map((a) => [a, score(a)] as const)
      .filter(([, sc]) => sc < 9)
      .sort((x, y) => x[1] - y[1])
      .map(([a]) => a);
  }, [q]);

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
    }
  }, [open]);
  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      onGo(results[active]);
    }
  };

  return (
    <Modal open={open} onClose={onClose} labelledBy="qo-title" className="quick-open">
      <h2 id="qo-title" className="sr-only">
        Find an algorithm
      </h2>
      <div className="qo-input">
        <IconSearch />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKey}
          placeholder="Type a name, family or property…"
          aria-label="Search algorithms"
          aria-controls="qo-list"
          aria-activedescendant={results[active] ? `qo-${results[active].id}` : undefined}
          role="combobox"
          aria-expanded="true"
          autoFocus
          autoComplete="off"
          spellCheck={false}
        />
        <kbd>Esc</kbd>
      </div>
      <ul id="qo-list" ref={listRef} role="listbox" className="qo-list">
        {results.length === 0 ? <li className="qo-empty">No algorithm matches “{q}”. Try a family like “sorting” or “graphs”.</li> : null}
        {results.map((a, i) => (
          <li key={a.id} id={`qo-${a.id}`} role="option" aria-selected={i === active} className={i === active ? 'on' : ''} onMouseMove={() => setActive(i)} onClick={() => onGo(a)}>
            <span className="qo-name">{a.name}</span>
            <span className="qo-fam">{familyById(a.family).name}</span>
            <span className="qo-cx">{a.complexity.average}</span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const mod = isMac() ? '⌘' : 'Ctrl';
  const rows: [string[], string][] = [
    [['Space'], 'Play or pause'],
    [['←', '→'], 'Step back or forward'],
    [['Shift', '← / →'], 'Jump 10 steps'],
    [['Home', 'End'], 'Go to the first or last step'],
    [['R'], 'New random input'],
    [[mod, 'K'], 'Find an algorithm'],
    [['?'], 'Show this list'],
    [['Esc'], 'Close a dialog'],
  ];
  return (
    <Modal open={open} onClose={onClose} labelledBy="sc-title" className="shortcuts">
      <div className="modal-head">
        <h2 id="sc-title">Keyboard shortcuts</h2>
        <IconButton label="Close" onClick={onClose}>
          <IconClose />
        </IconButton>
      </div>
      <dl className="sc-list">
        {rows.map(([keys, what]) => (
          <div key={what}>
            <dt>
              {keys.map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}
            </dt>
            <dd>{what}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
