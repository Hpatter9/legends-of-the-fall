// KING-FIRST 8, the king's presence: the king's moments (docs/notes/king-first-8.md; the design, docs/design/king-first.md section 7): a plate
// in the ruler's face when the king rises a level after a wave, and when a spell is learnt for the first time. Pure: the words, and the record
// of which spells have had their moment (`KingRecord.shown`), so the tests can hold them; `kingMoment.ts` draws the plate.

import type { KingRecord } from './sim/king';

/** How long a moment stays (ms) before it fades by itself; a tap clears it sooner. */
export const MOMENT_MS = 2800;

export interface Moment {
  kind: 'level' | 'learn';
  /** The plate's title ("King level 8", "Rally learnt"). */
  title: string;
  /** Its line under the title. */
  line: string;
  /** For a spell learnt, the spell (its emblem is shown beside the ruler). */
  spell?: string;
}

/** The king rose from `from` to `to` (a level or more at once). */
export function levelMoment(from: number, to: number): Moment | null {
  const n = to - from;
  if (n <= 0) return null;
  return { kind: 'level', title: `King level ${to}`, line: n === 1 ? 'A skill point to spend on the King page' : `${n} skill points to spend on the King page` };
}

/** A spell learnt: its moment the first time only (and the record noted); null when it has had one. `slotted`: learning put it straight
 *  into an empty battle slot. Changes `k`. */
export function learnMoment(k: Pick<KingRecord, 'shown'>, spell: string, name: string, slotted = false): Moment | null {
  if (k.shown?.includes(spell)) return null;
  (k.shown ??= []).push(spell);
  return { kind: 'learn', title: `${name} learnt`, line: slotted ? 'In a battle slot: cast it in your next fight' : 'Put it in a battle slot to cast it in the fight', spell };
}
