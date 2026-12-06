// RECYCLE-SPOT (docs/notes/recycle-spot.md): where the deploy's recycle zone is and what a drop over it does. The owner: "The recycle box
// is in a bad spot. I keep recycling people by accident trying to merge."
//
// It lay inside the bench's own box, over its left fifth: over the first column of cards, so the very match a held hero was aimed at
// could sit under it, hidden, and a drop a finger's width off that card recycled the hero (a one-star hero at once, with no question).
// Now: the zone is a round medallion in the board's top-left corner, far from the bench, shown only while a bench hero is held; a merge
// within reach always wins; the zone's hit is its drawn circle and nothing more; and every recycle asks first (the `#ask` card).
// Pure: no DOM, so the tests read it.

/** A point on the page (client px). */
export interface Pt {
  x: number;
  y: number;
}

/** The zone as drawn: a circle (client px). */
export interface Zone {
  cx: number;
  cy: number;
  r: number;
}

/** The zone's size and its place: its diameter, and its gap from the board area's top-left corner (client px). */
export const ZONE = { SIZE: 92, GAP: 12 };

/** Where the zone is drawn: the top-left corner of the board area, under the top bar (`boardTop`: the bar's foot), clear of the bench at
 *  the foot of the page. */
export function zoneSpot(boardTop: number, left = 0): Zone {
  const r = ZONE.SIZE / 2;
  return { cx: left + ZONE.GAP + r, cy: boardTop + ZONE.GAP + r, r };
}

/** Whether the finger is over the zone: inside its drawn circle, with no reach beyond it. The finger is asked, never the hero held lifted
 *  over it (`HOLD_LIFT`): the hero is drawn above the finger, and the finger is what lets go. */
export const inZone = (finger: Pt, zone: Zone | null): boolean => !!zone && Math.hypot(finger.x - zone.cx, finger.y - zone.cy) <= zone.r;

/** What a drop does: a merge whenever a match is within its snap's reach (whatever else is under the finger); a recycle only for a bench
 *  hero let go over the zone with no match in reach (and that only asks: `recycleAsks`); anything else is the drop's own (placed, taken
 *  back, left). */
export type DropOutcome = 'merge' | 'recycle' | 'other';
export function dropOutcome(o: { mergeOnto: number | null; fromBoard: boolean; finger: Pt; zone: Zone | null }): DropOutcome {
  if (o.mergeOnto !== null) return 'merge';
  if (!o.fromBoard && inZone(o.finger, o.zone)) return 'recycle';
  return 'other';
}

/** Whether the zone lights while a hero is held: as a drop there would recycle (never while a match is in reach). */
export const zoneHot = (o: Parameters<typeof dropOutcome>[0]): boolean => dropOutcome(o) === 'recycle';

/** Every recycle asks first, whatever the hero's rank (before, only a hero of two stars or more did: a one-star hero went at once). */
export const recycleAsks = (_grade: number): boolean => true;
