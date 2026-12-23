// SAVE-FORMAT (docs/notes/fix-saves.md): the number a keep is written with, so that a version of the game that would lose something of a
// newer version's keep can tell, and leave it alone. A version reads a keep by what it knows: a hero, a building or an army it has never
// heard of is dropped as the keep is read, and its next save wrote the keep without them, for good. It happens when a save code is carried to a
// phone not yet updated, or a release is taken back.
//
// Raised by one ONLY when a keep (or a run) of this version can hold something the version before would drop or misread: a new hero, building,
// army, spell or relic, or a field given another meaning. Never for each release, and never for what an older version merely passes over
// unharmed. `test/save-format.test.ts` fails when a new name comes in without it. The keep carries it for the runs too: they are only ever
// written beside a keep of the same version. Pure: no Pixi, no DOM.

import { SEVENTH } from './seventh';

/** The form this version writes. A keep with no number (every one before 0.804.0) is form 0, and reads as it always did. */
// (DUCHESS-EIDOLON: a keep with the seventh Eidolon bound would lose her in a version before her: one more while her switch is on. Folded into the
//  number when the switch goes)
export const SAVE_FORMAT = 1 + (SEVENTH.on ? 1 : 0);

/** The form a keep was written in: 0 when it says none, or nothing that reads as a number. */
export function formatOf(keep: unknown): number {
  const n = keep && typeof keep === 'object' ? (keep as { format?: unknown }).format : undefined;
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** Whether a keep's text was written by a newer version than this one can keep whole. A text that cannot be read is not (that is a damaged
 *  save's own road, `keepUnreadable`). */
export function tooNew(raw: string | null | undefined, here = SAVE_FORMAT): boolean {
  if (!raw) return false;
  try {
    return formatOf(JSON.parse(raw)) > here;
  } catch {
    return false;
  }
}
