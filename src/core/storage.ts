/** Safe localStorage wrapper — see DATABASE.md §1. Never throws. */

const PREFIX = 'algolens.v1.';

export function readPref<T>(key: string, isValid: (v: unknown) => v is T, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    const parsed: unknown = key === 'theme' ? raw : JSON.parse(raw);
    return isValid(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function writePref(key: string, value: string | number): void {
  try {
    window.localStorage.setItem(PREFIX + key, typeof value === 'string' ? value : JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode, blocked) — preferences just won't persist */
  }
}
