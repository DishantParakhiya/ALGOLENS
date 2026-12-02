import { useCallback, useEffect, useState } from 'react';
import { readPref, writePref } from '../storage';

export type ThemePref = 'light' | 'dark' | 'system';
export type Theme = 'light' | 'dark';

const isPref = (v: unknown): v is ThemePref => v === 'light' || v === 'dark' || v === 'system';

function systemTheme(): Theme {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/** Theme preference + the effective theme currently on screen. */
export function useTheme(): { theme: Theme; toggle: () => void } {
  const [pref, setPref] = useState<ThemePref>(() => readPref<ThemePref>('theme', isPref, 'system'));
  const [sys, setSys] = useState<Theme>(systemTheme);

  useEffect(() => {
    let mq: MediaQueryList | null = null;
    try {
      mq = window.matchMedia('(prefers-color-scheme: dark)');
    } catch {
      return;
    }
    const on = () => setSys(mq!.matches ? 'dark' : 'light');
    mq.addEventListener('change', on);
    return () => mq!.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (pref === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', pref);
  }, [pref]);

  const theme: Theme = pref === 'system' ? sys : pref;

  const toggle = useCallback(() => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setPref(next);
    writePref('theme', next);
  }, [theme]);

  return { theme, toggle };
}
