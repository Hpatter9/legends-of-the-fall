// HERO-FIELD part 2 (docs/notes/hero-field.md): the quest board on the war table, one pinned bundle of notes beside the keep; its wax seal
// glows while the board has something to do. WAR-TABLE-NOTES (docs/notes/war-table-notes.md), the owner's call: the notes once pinned for
// each quest where it happens are gone, and the bundle alone stays. Pure rules (no DOM, no clock): where the bundle lies so it covers no
// camp or the keep, what a tap finds, and its seal's glow.

import { KEEP_AT, KEEP_W, MAP, PIECE_W, TAP_MIN_PX } from './warTableRules';

/** The bundle's size on the map (world px). */
export const BUNDLE_W = 110;
export const BUNDLE_H = 104;
/** The room a standing piece takes on the map, as a box round its foot (world px): a camp's miniature rises well above its plinth, and its
 *  name's plate hangs under it; the keep stands on its round plinth. The bundle never lies over one. */
export function pieceBox(foot: readonly [number, number], keep = false): { x0: number; y0: number; x1: number; y1: number } {
  const [x, y] = foot;
  const w = keep ? KEEP_W : PIECE_W;
  return keep ? { x0: x - w * 0.56, y0: y - w * 1.05, x1: x + w * 0.56, y1: y + w * 0.3 } : { x0: x - w * 0.52, y0: y - w * 1.32, x1: x + w * 0.52, y1: y + w * 0.24 };
}
/** A piece's middle sits this far above its foot (as `tapAt` measures it). */
export const PIECE_LIFT = 30;
/** The gap kept between the bundle and a piece (world px). */
export const BUNDLE_GAP = 8;

/** The bundle laid on the map: its middle (world px) and its size. */
export interface Laid {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Whether a box (middle and size) comes within the gap of a piece's box. */
function nearBox(x: number, y: number, w: number, h: number, b: { x0: number; y0: number; x1: number; y1: number }, gap: number): boolean {
  return x + w / 2 + gap > b.x0 && x - w / 2 - gap < b.x1 && y + h / 2 + gap > b.y0 && y - h / 2 - gap < b.y1;
}

/** The spots tried round a place, nearest first: rings at growing distances, each starting below and to the right (where the bundle
 *  sits best beside a piece standing up the map) and going round. */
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
 * Where the bundle lies: the free spot nearest the keep, covering no camp's piece and not the keep, and on the map (`pieces` are every
 * camp's foot). Spots are tried in rings round the keep, nearest first; with none free, the first tried.
 */
export function layBundle(pieces: readonly (readonly [number, number])[]): Laid {
  const boxes = [...pieces.map((p) => pieceBox(p)), pieceBox(KEEP_AT, true)];
  const w = BUNDLE_W;
  const h = BUNDLE_H;
  const onMap = (x: number, y: number) => x - w / 2 >= MAP.x + 12 && x + w / 2 <= MAP.x + MAP.w - 12 && y - h / 2 >= MAP.y + 12 && y + h / 2 <= MAP.y + MAP.h - 12;
  const free = (x: number, y: number) => onMap(x, y) && !boxes.some((b) => nearBox(x, y, w, h, b, BUNDLE_GAP));
  const tries = candidates(KEEP_AT[0], KEEP_AT[1] - PIECE_LIFT, PIECE_W * 0.5 + Math.max(w, h) / 2);
  const [x, y] = tries.find(([x, y]) => free(x, y)) ?? tries[0];
  return { x: Math.round(x), y: Math.round(y), w, h };
}

/** Whether a tap at a world point is on the bundle: inside its box, or within a finger's size of it at the zoom `s`. */
export function onBundle(p: readonly [number, number], s: number, l: Laid): boolean {
  const dx = Math.max(Math.abs(p[0] - l.x) - l.w / 2, 0);
  const dy = Math.max(Math.abs(p[1] - l.y) - l.h / 2, 0);
  return Math.hypot(dx, dy) <= TAP_MIN_PX / s;
}

/** The bundle's seal's glow (a strength about 1, pulsing) while the board has something to do (`lit`); steady with motion reduced; none
 *  otherwise. */
export function bundleGlow(ms: number, lit: boolean, reduced: boolean): number {
  if (!lit) return 0;
  return reduced ? 1 : 0.75 + 0.25 * Math.sin(ms / 420);
}
