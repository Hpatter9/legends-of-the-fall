// FIX-SPEED 2 (docs/notes/fix-speed.md): how long a new player's film waits, after Begin, for the fight's pictures. Pure: no DOM.
// The film needs none of them, so on a slow line it does not wait for them to be fetched: they come while it plays. On a fast line they are
// at hand, and what is left is the phone's own work on them: started in the middle of it, the film had no frame for so long on a slow phone
// that its player, which gives four seconds, passed it over. There it waits for the work to be done, as it always did.

/** The line is fast when the game's code came at this many megabits a second or more (it shares the line with the icon packs, so a line is
 *  about two and a half times what this measures). */
export const FAST_MBPS = 25;
/** The longest wait on a slow line, and on a fast one (ms). */
export const FILM_WAITS = { slow: 2000, fast: 10000 } as const;

/** How long the film may wait: `bytes` of the game's code came in `ms` (none known, or from the phone itself in no time: a fast line). */
export function filmWait(bytes: number, ms: number): number {
  if (!(bytes > 0) || !(ms > 0)) return FILM_WAITS.fast;
  return (bytes * 8) / 1000 / ms >= FAST_MBPS ? FILM_WAITS.fast : FILM_WAITS.slow;
}
