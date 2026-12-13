// A hero's wounds between the waves of a run: each hero's hp is carried from fight to fight as a share of its full hp (`run.wounds`, by
// roster id; a hero not listed is whole; `wounds.ts`). Pure rules: no Pixi, no DOM; it imports only the Run's type.

import type { Run } from './run';

/** A hero's share of its hp: the run's wounds (SEVEN-SLOT GEAR batch 6, `wounds.ts`), else whole. */
export const hpShare = (run: Run, id: number): number => run.wounds?.[String(id)] ?? 1;
/** Set a hero's share of its hp (a whole hero is dropped from the run's record). */
export function setShare(run: Run, id: number, share: number): void {
  const s = Math.max(0, Math.min(1, share));
  if (s >= 1) {
    if (run.wounds) delete run.wounds[String(id)];
  } else (run.wounds ??= {})[String(id)] = s;
}
