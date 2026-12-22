// CAMP-REST (docs/notes/camp-rest.md): what is let go while the player sits at the camp. The effect atlases (the painted spells', the core
// Blender ones and the glows) are held decoded from the first minute, 150 MB of pixels, and the fight's pictures stay on the graphics card
// long after it, though the camp draws none of them: an app put away with that much is one of the first a phone short of memory closes.
// After a moment at the camp each is held once at the most. One the graphics card has gives back its copy in memory: the board goes on
// drawing it from the card, so going back costs nothing. One that is not on the card rests altogether unless Continue's next fight will
// use it. Only the packed files are kept (6 MB for them all). As the home screen is left, what the fight needs and the card has not is
// decoded again at once, off the page's own thread, before the War Council is done; the spare copies come back later, one at a time.
// (Letting go of the card's as well, with no run under way, saved 100 MB more and cost the next board 0.4 s of long frames: not done.)
// Pure: the tests read it; `restArt.ts`, `texReady.ts` and `main.ts` carry it out.

import { leanSheet } from './texReadyRules';

/** How long the camp must have been up before anything rests (ms): a look at the camp between two waves costs nothing. */
export const REST_AFTER_MS = 10_000;
/** How many atlases are decoded again at once. */
export const WAKE_AT_ONCE = 3;
/** How long after the home screen is left the copies nothing is waiting for begin to come back (ms), and the time between two: past the
 *  deploy's opening, whose frames sixteen decodings at once were felt in. */
export const LAZY_AFTER_MS = 6000;
export const LAZY_GAP_MS = 700;

/** The atlases that rest altogether at the camp, of those not on the graphics card. With a run under way that Continue would take up, only those its next fight will not use: the
 *  large ones no fight of it is known to draw (`predicted`), just as a fight itself keeps them (KEEP-LEAN). With none, all of them. */
export const restsAtCamp = (ids: readonly string[], predicted: ReadonlySet<string>, underWay: boolean): string[] => (underWay ? ids.filter((id) => leanSheet(id) && !predicted.has(id)) : [...ids]);

/** Whether a fight waits for this atlas, at rest, as the home screen is left: any but a large one it is not known to draw. */
export const wakesAtOnce = (id: string, predicted: ReadonlySet<string>): boolean => !leanSheet(id) || predicted.has(id);

/** The order they wake in: what the fight is known to draw, then what every fight may, then the rest. */
export function wakeOrder(ids: readonly string[], predicted: ReadonlySet<string>): string[] {
  const rank = (id: string): number => (predicted.has(id) ? 0 : leanSheet(id) ? 2 : 1);
  return [...ids].sort((a, b) => rank(a) - rank(b));
}

/** Whether a fighter's sheet comes off the graphics card at the camp: one of an older fight's, neither kept by the last fight (`kept`) nor
 *  drawn in the board's last moments (`lastUsed`, `leftAt`: when the board was last drawn). The last fight's stay even with its run over:
 *  the same party marches again more often than not, and its sheets decoded afresh cost the next board 0.2 s for 28 MB. */
export const fighterRests = (kept: boolean, lastUsed: number, leftAt: number): boolean => !kept && lastUsed < leftAt - 1500;

/** The most megabytes of effect atlases the camp holds once it has rested, in memory and on the graphics card together: each once, on the
 *  card or in memory and never both; and before any fight with no run under way, only the ultimates' kit, which never rests (held by `test/camp-rest.test.ts` against the
 *  atlases' real sizes). It was 253 after any fight, and 150 before one. */
export const CAMP_BUDGET_MB = { fresh: 4, most: 150 };
