// HERO-FIELD part 2 (docs/notes/hero-field.md): the quests on the war table. Each quest the player has (QUEST-BOARD: each paper up on the
// quest board) is a small parchment note pinned on the campaign map where it happens: by the camp of the army its
// goal names, by the camp whose lands its quest battle is fought in, or by the keep when it has no place. Its wax seal glows while it is
// new (offered) or ready to hand in. The board itself is one pinned bundle of notes beside the keep. Pure rules (no DOM, no clock): where
// each note belongs, the collision pass that lays them so none covers a camp, the keep or another note, and what a tap finds.

import type { Meta } from './sim/meta';
import { ARMIES, landsOf } from './sim/armies';
import { questById, type QuestDef } from './sim/questData';
import { activeDef, boardOf, isDone, objectivesOf } from './sim/quests';
import { armyNamed } from './sim/questGoto';
import { questBattleById } from './sim/questBattles';
import { KEEP_AT, KEEP_W, MAP, PIECE_W, TAP_MIN_PX } from './warTableRules';

/** A note's size on the map (world px): about a camp's plinth across, a little taller than wide. The bundle is bigger. */
export const NOTE_W = 74;
export const NOTE_H = 84;
export const BUNDLE_W = 110;
export const BUNDLE_H = 104;
/** The room a standing piece takes on the map, as a box round its foot (world px): a camp's miniature rises well above its plinth, and its
 *  name's plate hangs under it; the keep stands on its round plinth. A note never lies over one. */
export function pieceBox(foot: readonly [number, number], keep = false): { x0: number; y0: number; x1: number; y1: number } {
  const [x, y] = foot;
  const w = keep ? KEEP_W : PIECE_W;
  return keep ? { x0: x - w * 0.56, y0: y - w * 1.05, x1: x + w * 0.56, y1: y + w * 0.3 } : { x0: x - w * 0.52, y0: y - w * 1.32, x1: x + w * 0.52, y1: y + w * 0.24 };
}
/** A piece's middle sits this far above its foot (as `tapAt` measures it). */
export const PIECE_LIFT = 30;
/** The gap kept between two notes (world px). */
export const NOTE_GAP = 8;

/** How a note looks (QUEST-BOARD): its paper on the board not yet read (new), stamped Complete (ready to claim), or under way. */
export type NoteState = 'new' | 'ready' | 'going';
/** Where a quest happens: an army's camp (by the army's order), or the keep. */
export type QuestPlace = { kind: 'camp'; i: number; by: 'army' | 'land' } | { kind: 'keep' };

/** A quest's place: the army its first goal names (its `army`, its boss, its foes), else the camp whose lands its quest battle is fought
 *  in, else the keep. */
export function placeOf(q: QuestDef): QuestPlace {
  const goal = objectivesOf(q)[0];
  const army = armyNamed(goal);
  if (army) {
    const i = ARMIES.findIndex((a) => a.id === army.id);
    if (i >= 0) return { kind: 'camp', i, by: 'army' };
  }
  if (goal.kind === 'battle') {
    const land = questBattleById(goal.battle)?.land;
    const i = land ? ARMIES.findIndex((a) => landsOf(a).includes(land)) : -1;
    if (i >= 0) return { kind: 'camp', i, by: 'land' };
  }
  return { kind: 'keep' };
}

/** One quest's note: its quest, its giver (whose card a tap opens), its look and its place. */
export interface QuestNote {
  id: string;
  giver: string;
  state: NoteState;
  place: QuestPlace;
  title: string;
}

/** The notes for a save (QUEST-BOARD: only the papers up on the board; the waiting pool is not shown): the ones stamped Complete first,
 *  then the unread, then the rest, each in its board order. */
export function questNotes(m: Meta, giverOf: (q: QuestDef) => string): QuestNote[] {
  const s = m.quests;
  if (!s) return [];
  const rank = (a: (typeof s.active)[number]) => (!a.unread && isDone(a) ? 0 : a.unread ? 1 : 2);
  const order = boardOf(s);
  const active = [...s.active].sort((a, b) => rank(a) - rank(b) || order.indexOf(a.id) - order.indexOf(b.id));
  const out: QuestNote[] = [];
  for (const a of active) {
    const q = activeDef(a) ?? questById(a.id);
    if (q) out.push({ id: a.id, giver: giverOf(q), state: a.unread ? 'new' : isDone(a) ? 'ready' : 'going', place: placeOf(q), title: q.title });
  }
  return out;
}

/** A note laid on the map: its middle (world px), its size and a small tilt (radians, the same each time for a quest). */
export interface Laid {
  x: number;
  y: number;
  w: number;
  h: number;
  tilt: number;
}

/** A small tilt from a quest's id, so each note lies a little askew and the same way each visit. */
export function tiltOf(id: string): number {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  return (((h >>> 0) % 13) - 6) * (Math.PI / 180);
}

/** Whether a note's box (middle and size) comes within the gap of a piece's box. */
function nearBox(x: number, y: number, w: number, h: number, b: { x0: number; y0: number; x1: number; y1: number }, gap: number): boolean {
  return x + w / 2 + gap > b.x0 && x - w / 2 - gap < b.x1 && y + h / 2 + gap > b.y0 && y - h / 2 - gap < b.y1;
}
/** Whether two boxes overlap, with a gap kept between them. */
const overlaps = (a: Laid, b: Laid, gap: number) => Math.abs(a.x - b.x) * 2 < a.w + b.w + gap * 2 && Math.abs(a.y - b.y) * 2 < a.h + b.h + gap * 2;

/** The spots tried round a place, nearest first: rings at growing distances, each starting below and to the right (where a note sits
 *  best beside a piece standing up the map) and going round. */
function candidates(ax: number, ay: number, start: number): [number, number][] {
  const out: [number, number][] = [];
  for (let ring = 0; ring < 9; ring++) {
    const r = start + ring * 40;
    const steps = 10 + ring * 4;
    for (let k = 0; k < steps; k++) {
      // (from 35 degrees below the right, alternating either side of it, so the nearest free side is taken)
      const off = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * ((Math.PI * 2) / steps);
      const a = Math.PI * 0.2 + off;
      out.push([ax + Math.cos(a) * r, ay + Math.sin(a) * r]);
    }
  }
  return out;
}

/**
 * The collision pass: lay each note near its anchor so it covers no camp's piece, not the keep, and no note laid before it, and stays on
 * the map. `anchors` are the places (world px, a piece's foot), each with its note's size and tilt; `pieces` are every camp's foot. The
 * first free spot nearest its anchor is taken; a note with none free (a crowded map) takes the free-of-pieces spot nearest it, else its
 * first try. Notes are laid in the order given, so the most pressing (the bundle, the ready ones) find the nearest places.
 */
export function layNotes(anchors: readonly { at: readonly [number, number]; w: number; h: number; tilt: number }[], pieces: readonly (readonly [number, number])[]): Laid[] {
  const laid: Laid[] = [];
  const boxes = [...pieces.map((p) => pieceBox(p)), pieceBox(KEEP_AT, true)];
  const clearOfPieces = (x: number, y: number, w: number, h: number) => !boxes.some((b) => nearBox(x, y, w, h, b, NOTE_GAP));
  const onMap = (x: number, y: number, w: number, h: number) => x - w / 2 >= MAP.x + 12 && x + w / 2 <= MAP.x + MAP.w - 12 && y - h / 2 >= MAP.y + 12 && y + h / 2 <= MAP.y + MAP.h - 12;
  for (const a of anchors) {
    const [ax, ay] = a.at;
    // (a note's own size, a little more for its tilt)
    const w = a.w + Math.abs(Math.sin(a.tilt)) * a.h;
    const h = a.h + Math.abs(Math.sin(a.tilt)) * a.w;
    const tries = candidates(ax, ay - PIECE_LIFT, PIECE_W * 0.5 + Math.max(w, h) / 2);
    let pick: [number, number] | null = null;
    let fallback: [number, number] | null = null;
    for (const [x, y] of tries) {
      if (!onMap(x, y, w, h) || !clearOfPieces(x, y, w, h)) continue;
      fallback ??= [x, y];
      if (laid.some((l) => overlaps(l, { x, y, w, h, tilt: 0 }, NOTE_GAP))) continue;
      pick = [x, y];
      break;
    }
    const [x, y] = pick ?? fallback ?? tries[0];
    laid.push({ x: Math.round(x), y: Math.round(y), w, h, tilt: a.tilt });
  }
  return laid;
}

/** Where a note's wax seal sits on it (world px from its middle, before its tilt). */
export const sealOn = (w: number, h: number): [number, number] => [w * 0.22, h * 0.26];

/** What a tap at a world point finds among the notes laid: the one whose box holds it (the top one, laid last, if two), else the nearest
 *  within a finger's size at the zoom `s`. -1 for none. The box is the note's own, grown to a finger's size on the screen. */
export function noteAt(p: readonly [number, number], s: number, laid: readonly Laid[]): number {
  const reach = TAP_MIN_PX / s;
  let best = -1;
  let bd = Infinity;
  laid.forEach((l, i) => {
    const dx = Math.max(Math.abs(p[0] - l.x) - l.w / 2, 0);
    const dy = Math.max(Math.abs(p[1] - l.y) - l.h / 2, 0);
    const d = Math.hypot(dx, dy);
    if (d <= reach && (d < bd || (d === bd && d === 0))) [best, bd] = [i, d];
  });
  return best;
}

/** A seal's glow (a strength about 1, pulsing) while its quest is new or ready; steady with motion reduced; none while under way. */
export function sealGlow(ms: number, state: NoteState | 'board', lit: boolean, reduced: boolean, phase = 0): number {
  if (state === 'going' || (state === 'board' && !lit)) return 0;
  return reduced ? 1 : 0.75 + 0.25 * Math.sin(ms / 420 + phase);
}
