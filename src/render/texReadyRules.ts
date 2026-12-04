// WAVE-DELAY (docs/notes/wave-delay.md): the large sheets a fight draws from (the king's spells' and the ground loops' atlases, their
// glows, the painted spell sheets) are handed to the graphics card before the fight needs them, one a frame, and are
// not taken back while a fight is on. Before, each went up on the frame it was first drawn, in the middle of the fight, the page
// stopped while the browser decoded the whole picture to do it; and Pixi takes back whatever has not been drawn for a minute, so it
// happened again and again. Pure: the tests read it; `texReady.ts` carries it out.

/** The one sheet to hand over this frame: the first kept sheet that is not on the graphics card (null: all are). One a frame, so no
 *  frame carries more than one. */
export function nextToWarm<T>(kept: readonly T[], onCard: (x: T) => boolean): T | null {
  for (const x of kept) if (!onCard(x)) return x;
  return null;
}

/** EIDOLON-SMOOTH: the sheets a fight's fighters draw from: each one's own sheet and its view from behind (a fighter that turned its
 *  back for the first time had that sheet handed to the graphics card there and then, in the middle of the fight), each once, and only
 *  those the game has. */
export function fighterSheets(own: readonly string[], rear: (sheet: string) => string, has: (sheet: string) => boolean): string[] {
  const out = new Set<string>();
  for (const s of own) for (const x of [s, rear(s)]) if (has(x)) out.add(x);
  return [...out];
}

/** The kept names of a group after it is named afresh: every name of another group stays, the group's own are only the new ones (a
 *  fight's fighters are the next fight's no longer: their sheets are let go, not kept for good). Names are `group:name`. */
export function regroup(kept: readonly string[], group: string, names: readonly string[]): { keep: string[]; drop: string[] } {
  const mine = new Set(names.map((n) => `${group}:${n}`));
  const drop = kept.filter((k) => k.startsWith(`${group}:`) && !mine.has(k));
  return { keep: [...kept.filter((k) => !k.startsWith(`${group}:`)), ...mine], drop };
}

/** Whether the kept sheets may be taken back by the graphics memory's own tidying now: never while the board is up, in a fight or between
 *  two waves (MARCH-STUTTER: let go after each fight, the sheets the next went to the graphics card again one a frame in the deploy, under
 *  the camera's ease and the king's glide, a stutter the owner saw; a fight holds them all, so keeping them adds nothing to the most the
 *  game holds), and freely once the board is left for the home screen. */
export const mayRelease = (onBoard: boolean): boolean => !onBoard;

/** Whether a sheet may be handed over on this frame: not in the middle of a fight (there it goes up when it is first drawn, as it
 *  always did), and, outside one, only on a still frame (MARCH-STUTTER: no march, the camera at rest, the king's disc arrived:
 *  `handOverRules.ts` `stillFrame`), where a hand-over's stop is not seen. */
export const mayWarm = (fighting: boolean, still = true): boolean => !fighting && still;
