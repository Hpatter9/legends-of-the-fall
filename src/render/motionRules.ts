// Presentation curves only: these never change an attack's time or outcome.
export function attackMotion(progress: number): { offset: number; stretch: number } {
  const p = Math.max(0, Math.min(1, progress));
  if (p === 0 || p === 1) return { offset: 0, stretch: 0 };
  if (p < 0.25) return { offset: -3 * Math.sin((p / 0.25) * Math.PI / 2), stretch: -0.04 * p / 0.25 };
  if (p < 0.45) {
    const k = (p - 0.25) / 0.2;
    return { offset: -3 + 9 * (1 - (1 - k) ** 3), stretch: -0.04 + 0.12 * k };
  }
  const k = (1 - p) / 0.55;
  return { offset: 6 * k * k, stretch: 0.08 * k * k };
}

/** PIXEL-MOTION (docs/notes/pixel-motion.md): how long the strike key is held before the follow-through, as a share of the whole swing (what
 * the old drawing gave it: six tenths of a quarter), and the shortest a made cell is shown, in the fight's ms. */
export const STRIKE_HOLD = 0.15;
export const CELL_MS = 33;
/** FIX-RUNS: when a swing's hit is told, by the swing's own drawn clock (ms). The fight acts on the tick and the board is drawn a tick behind it, so the
 * number, the sound and a shot come up a tick before the tick the blow falls on. A swing is its wind-up and 250 ms more (`swing` in `battle.ts`). */
export const TICK = 100;
export const toldAt = (ms: number): number => (Math.ceil((ms - 250) / TICK) - 1) * TICK;
/** Which cell of a fuller swing shows at `progress`, or -1 for the contact pose. It comes up when it always
 * has (`strike` of the row's `count` poses), sooner for a swing whose hit is told first; the cells before it share the time ahead of it and those after it the time left. A quick
 * swing skips cells, evenly, and is never made longer. */
export function swingCell(progress: number, ms: number, count: number, s: { strike: number; before: number; after: number }): number {
  const p = Math.max(0, Math.min(1, progress));
  const blow = (ms - 250) / ms;
  // (up with the hit's number and never after it, however quick the swing: it used to wait for the blow's own ms, up to 100 ms behind the number)
  const from = Math.min(s.strike / count, Math.max(0.2, toldAt(ms) / ms));
  // (held until the blow has landed: a swing is its wind-up and 250 ms more, `battle.ts`)
  const to = Math.min(1, Math.max(from + STRIKE_HOLD, blow + 0.03));
  const pick = (k: number, share: number, n: number): number => {
    const shown = Math.max(1, Math.min(n, Math.floor(share * ms / CELL_MS)));
    return Math.floor((Math.min(shown - 1, Math.floor(k * shown)) + 0.5) * n / shown);
  };
  if (p < from) return s.before ? pick(p / from, from, s.before) : -1;
  if (p < to || !s.after) return -1;
  return s.before + pick((p - to) / (1 - to || 1), 1 - to, s.after);
}

/** Insert a short in-between before the first and last pose changes. Authored poses
 * still start at the same points in the swing, including the strike pose. */
export function attackTween(progress: number, count: number): number {
  const position = progress * count;
  const frame = Math.floor(position);
  const lastChange = count - 2;
  return (frame === 0 || frame === lastChange) && frame < count - 1 && position - frame >= 0.6
    ? frame : -1;
}

/** The frames an attack of `count` poses is eased out of (`attackTween`): its first and its last change of pose. */
export const easedFrames = (count: number): number[] => [...new Set([0, count - 2])].filter((f) => f >= 0 && f < count - 1);
