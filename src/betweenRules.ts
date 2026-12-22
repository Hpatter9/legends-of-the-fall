// FIX-RUNS (docs/notes/fix-runs.md, "Between waves"): the pace from a wave's last kill to the next deploy, with no tap, and what the deploy says of a
// hero left on the bench. The director's numbers: about six seconds in all, where it was over ten. On the page's own clock: the fight's speed
// button never multiplies any of it. Pure: no Pixi, no DOM.

/** How long the board stays on show after the last kill (ms): a wave won with more to come, and any other end (a loss, a run's last wave). */
export const END_WAIT_MS = 2000;
export const NEXT_WAIT_MS = 1000;
/** How long the wait is for this end. */
export const endWaitMs = (won: boolean, more: boolean): number => (won && more ? NEXT_WAIT_MS : END_WAIT_MS);
/** The march between two waves is played this many times as fast as it was made: its falling columns, its walk and its last moment alike. */
export const MARCH_RATE = 1.6;
/** How long the short card stays once the march has arrived, and with no march at all (ms); a card with lines stays till they can be read. */
export const PASS_AFTER_MARCH_MS = 700;
export const PASS_NO_MARCH_MS = 3200;
/** How long the card stays, `p`: whether there was a march, how long the card has been up (`shown`), how long since the march ended (`wait`),
 *  and how long its lines take to read. */
export const cardStay = (p: { marched: boolean; shown: number; wait: number; read: number }): number => Math.max(p.marched ? PASS_AFTER_MARCH_MS : PASS_NO_MARCH_MS, p.wait + p.read - p.shown);

/** How many heroes wait on the bench who could be on the board: one of a kind, none of a kind already fielded, none that sits out, and no more
 *  than there is room for. `benched`: the kinds of the heroes off the board who may fight. */
export function waitingOnBench(benched: readonly string[], fielded: readonly string[], limit: number): number {
  const kinds = new Set(benched.filter((k) => !fielded.includes(k)));
  return Math.max(0, Math.min(kinds.size, limit - fielded.length));
}
/** The line by Fight!. */
export const waitingWords = (n: number): string => (n === 1 ? '1 hero waits on the bench' : `${n} heroes wait on the bench`);
