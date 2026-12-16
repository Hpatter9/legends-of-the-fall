// MERGE-MARK (docs/notes/merge-mark.md; the owner: the "Merge" button sat across a hero's face on the bench cards; take it off and make a
// merge just as obvious without covering the portrait). Pure rules the page and the tests share: which bench cards wear the rising-star
// badge and the gold rim (those whose hero has a match ready), the rims' breath kept in step whenever each card was made, what a tap on a
// ready card does, and where the thread of gold light runs between the two. No DOM. `mergeMark.ts` draws it.

/** The gold rim's breath and the badge's pulse (ms a beat), shared by every ready card so a pair reads at a glance. */
export const RIM_MS = 1600;
/** The tap's show: the match's rim flares and a thread of gold runs to it over `THREAD_MS`, then the merge plays (`MERGE_AFTER_MS`). */
export const THREAD_MS = 360;
export const MERGE_AFTER_MS = 460;

/** The animation delay (ms, negative) that puts a rim made at `now` in step with every other: all breathe on the page's one clock. */
export const inStep = (now: number, period = RIM_MS): number => -(((now % period) + period) % period);

/** The cards that wear the badge and the rim: every hero in a ready pair (`mergeReady`), and only those. */
export const readyIds = (pairs: readonly (readonly [number, number])[]): Set<number> => new Set(pairs.flat());

/** Whether a tap on bench card `id` merges it: a tap that did not move, between waves, not under Auto, its hero in a ready pair. Returns the
 *  pair (the bench hero first), or null. */
export function tapMerge(pairs: readonly (readonly [number, number])[], id: number, moved: boolean, deploy: boolean, auto: boolean): [number, number] | null {
  if (moved || !deploy || auto) return null;
  const p = pairs.find((x) => x.includes(id));
  if (!p) return null;
  return p[0] === id ? [p[0], p[1]] : [p[1], p[0]];
}

export interface Pt {
  x: number;
  y: number;
}
/** The thread of gold light from the tapped card to its match: where it starts, how long and at what angle (screen px and radians); `k` how
 *  much of it has run out (0 to 1, eased out). */
export function threadOf(a: Pt, b: Pt, k = 1): { x: number; y: number; len: number; angle: number } {
  const q = 1 - (1 - Math.max(0, Math.min(1, k))) ** 3;
  return { x: a.x, y: a.y, len: Math.hypot(b.x - a.x, b.y - a.y) * q, angle: Math.atan2(b.y - a.y, b.x - a.x) };
}
