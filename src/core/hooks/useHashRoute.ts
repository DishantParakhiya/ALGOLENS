import { useCallback, useEffect, useState } from 'react';

/** Minimal hash router: "#/sorting/merge-sort" → ["sorting", "merge-sort"]. */
function parse(hash: string): string[] {
  return hash
    .replace(/^#\/?/, '')
    .split('?')[0]
    .split('/')
    .filter(Boolean)
    .map((s) => decodeURIComponent(s));
}

export function useHashRoute(): [string[], (path: string) => void] {
  const [segments, setSegments] = useState(() => parse(window.location.hash));

  useEffect(() => {
    const onChange = () => {
      setSegments(parse(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback((path: string) => {
    const next = '#' + (path.startsWith('/') ? path : '/' + path);
    if (window.location.hash === next) return;
    window.location.hash = next;
  }, []);

  return [segments, navigate];
}

export function hrefFor(path: string): string {
  return '#' + (path.startsWith('/') ? path : '/' + path);
}
