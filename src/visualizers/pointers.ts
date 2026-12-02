/** Merge pointers that sit on the same slot (e.g. "i" and "j") into one label "i/j" so they never overlap. */
export function groupPointers<P extends { label: string; index: number; lane?: 'main' | 'aux' }>(ptrs: P[]): P[] {
  const out: P[] = [];
  const at = new Map<string, number>();
  for (const p of ptrs) {
    const key = `${p.lane ?? 'main'}:${p.index}`;
    const i = at.get(key);
    if (i === undefined) {
      at.set(key, out.length);
      out.push({ ...p });
    } else if (!out[i].label.split('/').includes(p.label)) {
      out[i] = { ...out[i], label: `${out[i].label}/${p.label}` };
    }
  }
  return out;
}
