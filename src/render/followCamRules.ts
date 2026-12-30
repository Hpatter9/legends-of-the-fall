// BATTLE-POLISH (docs/notes/battle-polish.md): where the fight camera looks, and how long it leaves a camera the player moved. Pure: no
// Pixi, no DOM, so the tests run it; `main.ts` feeds it the fighters and the clock.
//
// The owner's ask: "the camera follows the action better". Before, the follow framed every living fighter alike, so a wave whose foes had
// not reached the line yet, or a fighter wandered off to a corner, pulled the view from the fight. Now each fighter has a heat: a little for
// being alive, more for being in a fight (a foe within `ENGAGED_TILES`), more for having struck or been struck a moment ago, and most for
// an ultimate just cast. The camera looks at the heat-weighted middle of the fighters in combat, and zooms out enough to keep all of them
// in view (moved from that middle as far as it must be so none is cut off). With nobody in a fight yet, it frames
// everyone, as before.
//
// A pan or a pinch: the camera stays where the player put it for `HOLD_MS` after their last touch (a finger still on the board keeps it
// theirs), then the follow takes it back, easing more slowly than usual for `RETURN_MS` so it glides home rather than snapping.

import { framing, PAD, type Box, type Spot, type View } from './cameraRules';

export const FOLLOW = {
  /** A fighter with a foe this many tiles away or nearer (either way, diagonals counting one) is in a fight. */
  ENGAGED_TILES: 2,
  /** The heat of a fighter alive but out of the fight, in it, just in a blow (struck or striking), and just casting an ultimate. */
  IDLE: 0.35,
  ENGAGED: 3,
  BLOW: 2,
  ULT: 6,
  /** How long (battle ms) a blow and an ultimate keep their heat, fading straight down to none. */
  BLOW_MS: 1200,
  ULT_MS: 2500,
};

/** The camera a pan or a pinch took: left alone this long (real ms) after the last touch, then eased back over `RETURN_MS`, more slowly. */
export const HOLD_MS = 4000;
export const RETURN_MS = 1600;
/** The ease's lengths (ms) while it glides back (the usual are `EASE_MOVE_MS` and `EASE_ZOOM_MS`). */
export const RETURN_MOVE_MS = 1100;
export const RETURN_ZOOM_MS = 1300;

/** How long ago (battle ms) a fighter was last in a blow and last cast an ultimate (undefined: not this fight). */
export interface HeatIn {
  engaged: boolean;
  sinceBlow?: number;
  sinceUlt?: number;
}

/** A fighter's heat: how much the camera wants it in the middle of the picture. */
export function heatOf(h: HeatIn): number {
  const fade = (since: number | undefined, ms: number) => (since === undefined || since < 0 || since >= ms ? 0 : 1 - since / ms);
  return (h.engaged ? FOLLOW.ENGAGED : FOLLOW.IDLE) + FOLLOW.BLOW * fade(h.sinceBlow, FOLLOW.BLOW_MS) + FOLLOW.ULT * fade(h.sinceUlt, FOLLOW.ULT_MS);
}

/** Whether a fighter at tile (u, v) has one of `foes` within `ENGAGED_TILES`. `foes` are bucketed by tile (`tileKey`), so a crowded field
 *  costs only the few tiles round each fighter. */
export const tileKey = (u: number, v: number): number => u * 4096 + v;
export function engagedAt(u: number, v: number, foes: ReadonlySet<number>): boolean {
  const r = FOLLOW.ENGAGED_TILES;
  for (let du = -r; du <= r; du++) for (let dv = -r; dv <= r; dv++) if (foes.has(tileKey(Math.round(u) + du, Math.round(v) + dv))) return true;
  return false;
}

/** A fighter as the follow sees it: where it is drawn, whether it is in a fight, and its heat. */
export interface HotSpot extends Spot {
  engaged: boolean;
  heat: number;
}

/** What the follow frames: the fighters in combat (or everyone, with none), their heat-weighted middle, and the box round them (null: nobody to
 *  frame). */
export function followFrame(spots: readonly HotSpot[]): { box: Box; cx: number; cy: number } | null {
  if (!spots.length) return null;
  // (the fighters in combat, and any whose heat a blow or an ultimate has raised to a fight's; else everyone)
  const hot = spots.filter((s) => s.engaged || s.heat >= FOLLOW.ENGAGED);
  const active = hot.length ? hot : spots;
  const box = framing(active)!;
  let w = 0;
  let x = 0;
  let y = 0;
  for (const s of active) {
    const k = Math.max(0.01, s.heat);
    w += k;
    x += k * s.x;
    // (the middle of the figure, not its feet)
    y += k * (s.y - s.tall / 2);
  }
  // (the middle, kept inside the box less its padding so it is always over a fighter's ground)
  const cx = Math.min(box.x1 - PAD.side, Math.max(box.x0 + PAD.side, x / w));
  const cy = Math.min(box.y1 - PAD.bottom, Math.max(box.y0 + PAD.top, y / w));
  return { box, cx, cy };
}

/** BIGGER-BOARD (docs/notes/bigger-board.md): the owner's ask, "even sharper, more detailed", answered with a bigger board rather than
 *  bigger sheets. Across, the follow frames the fighters `ACROSS` times closer than their padded box would allow, as long as every
 *  fighter's body keeps `SIDE` world px of room at the sides (so the fighters at the edges keep their whole bodies, and only the room
 *  round them is spent). Up and down the padding is kept whole, so the health bars and names stay clear of the spell row's medallions. */
export const FILL = { ACROSS: 1.25, SIDE: 14 };

/** BIGGER-BOARD: the view set down on the board. With more room up and down than the fighters need, the view slides so the room shows
 *  board rather than the sky beyond its far edge: its top no higher than the board's top (`board.y0`), the fighters' box (`box`) always
 *  wholly inside. A view without room to spare is left where it is. */
export function seatView(view: View, box: Box, board: Box, h: number, base: number): View {
  const hh = h / 2 / (base * view.zoom);
  const lo = box.y1 - hh;
  const hi = box.y0 + hh;
  if (lo > hi) return view;
  const cy = Math.min(hi, Math.max(lo, Math.max(view.cy, board.y0 + hh)));
  return cy === view.cy ? view : { ...view, cy };
}

/** The view for `followFrame`'s box in a room `w` x `h`, between the zooms `lo` and `hi` (multiples of `base`): it looks at the weighted
 *  middle, moved as far as keeps everyone in, and zooms out as far as the box needs (across, as far as `FILL` lets it). Given the `board`'s box, the view is set down on it
 *  (`seatView`). */
export function followView(spots: readonly HotSpot[], w: number, h: number, base: number, lo: number, hi: number, board?: Box): View | null {
  const f = followFrame(spots);
  if (!f) return null;
  // (SMART-CAMERA: the box round them as it is, not made even about the leaning middle, which spent a third of the picture on nothing; the middle is
  //  moved instead, just far enough that nobody at an edge is cut)
  const { box } = f;
  const bw = Math.max(1, box.x1 - box.x0);
  const across = Math.min((w * FILL.ACROSS) / bw, w / Math.max(1, bw - 2 * (PAD.side - FILL.SIDE)));
  const fit = Math.min(across, h / Math.max(1, box.y1 - box.y0)) / base;
  const zoom = Math.min(hi, Math.max(lo, fit));
  const inside = (c: number, from: number, to: number, half: number) => (to - from > 2 * half ? c : Math.min(from + half, Math.max(to - half, c)));
  const spare = PAD.side - FILL.SIDE;
  const view = { cx: inside(f.cx, box.x0 + spare, box.x1 - spare, w / 2 / (base * zoom)), cy: inside(f.cy, box.y0, box.y1, h / 2 / (base * zoom)), zoom };
  if (!board) return view;
  // (SMART-CAMERA: set down on the board, but never so far that the fight ends up under the top bar with half the picture empty below it)
  const seated = seatView(view, box, board, h, base);
  return { ...seated, cy: Math.min(seated.cy, Math.max(view.cy, f.cy + (SMART.LOW * h) / (base * zoom))) };
}

/** COMBAT-ZOOM (docs/notes/combat-zoom.md): the owner's ask, "i like this zoom level as the auto height for regular combat", from a shot of a
 *  fight with each tile's top about 15% of the screen's width (58 css px at 393). The follow holds a regular fight at that zoom, a tile
 *  `TILE` of the room's width on any phone (the room is the safe rectangle, a little narrower than the screen: 0.154 of it is 58 px at 393), rather than fitting the fighters (which went from a tenth of the width before the lines met
 *  to a fifth once they had). It still looks at the heat-weighted middle and is set down on the board as before. */
export const COMBAT = { TILE: 0.154 };
/** THE FALL: a new player's first sight of the game is nearer: the heroes large, the fight in the middle of the room (not set down on the board: a
 *  keep has walls over its far edge, where another field has only sky). */
export const NEAR_TILE = 0.215;

/** The fight's zoom (a multiple of `base`) for a room `w` wide, a tile `tw` world px across: `COMBAT.TILE` of the room a tile, kept
 *  between the follow's limits `lo` and `hi`. */
export function combatZoom(w: number, tw: number, base: number, lo: number, hi: number, tile = COMBAT.TILE): number {
  return Math.min(hi, Math.max(lo, (tile * w) / (tw * base)));
}

/** SMART-CAMERA (docs/notes/smart-camera.md): the owner's ask, "the camera needs to be smarter and zoomed in more". A tile's share of the room at
 *  the widest the follow goes for a fight (COMBAT-ZOOM's own zoom, once held always), at the closest, and at the widest before the lines meet. */
export const SMART = {
  WIDE: COMBAT.TILE,
  CLOSE: 0.21,
  OPENING: 0.1,
  /** How far above the middle of the room the fight may stand (a share of its height) so the board, not the sky, fills the picture. */
  LOW: 0.1,
  /** Before the lines meet the picture holds the heroes and this many of the foes nearest them: the ones who will be fought first. */
  COMING: 4,
  /** How much more a hero, a boss and a fighter already in the picture count, in where the camera looks. */
  HERO: 1.35,
  BOSS: 1.6,
  KEPT: 1.5,
  /** The heat of a hero standing back from the fight: kept in the picture while it fits, with little say in where the camera looks. */
  BACK: 1,
  /** The camera closes in only by this much or more, and only once it has been wanted this long (ms); it widens at once. */
  CLOSER: 0.08,
  CLOSER_MS: 700,
};

/** SMART-CAMERA: whether the lines have met: a fighter in a fight, or struck (`followFrame`'s own test). */
export const linesMet = (spots: readonly HotSpot[]): boolean => spots.some((s) => s.engaged || s.heat >= FOLLOW.ENGAGED);

/** SMART-CAMERA: the zooms the follow may take, `[lo, hi]`, given the zoom of a tile each share of the room wide (`zoomOf`): a fight is fitted between
 *  its widest and its closest, and before the lines meet it may stand a little further back. */
export function smartRange(met: boolean, zoomOf: (tile: number) => number): [number, number] {
  return [zoomOf(met ? SMART.WIDE : SMART.OPENING), zoomOf(met ? SMART.CLOSE : SMART.WIDE)];
}

/** SMART-CAMERA: a fighter with the side it is on, for the approach, whether it is one of the party (no summon), and whether it is the wave's boss. */
export interface SideSpot extends HotSpot {
  foe: boolean;
  own?: boolean;
  boss?: boolean;
}

/** Whether these fighters, their bodies whole, fit a room `w` x `h` world px. */
function fitsIn(spots: readonly HotSpot[], w: number, h: number): boolean {
  const b = framing(spots);
  return !b || (b.x1 - b.x0 - 2 * (PAD.side - FILL.SIDE) <= w && b.y1 - b.y0 <= h);
}

/** SMART-CAMERA: the fight that fits. Where the fighters in combat are spread too wide for a room `w` x `h` world px, the middle of them all may be bare
 *  ground between two fights; so the one furthest from the middle for its heat is let go, one at a time, until the rest fit. The hotter fight is
 *  what stays, and with `KEPT` on the ones already in the picture the camera does not swing between two as hot as each other. */
export function fightThatFits<T extends HotSpot>(spots: readonly T[], w: number, h: number): T[] {
  let keep = spots.filter((s) => s.engaged || s.heat >= FOLLOW.ENGAGED);
  if (!keep.length) keep = [...spots];
  for (;;) {
    const f = followFrame(keep);
    if (!f || keep.length <= 2 || fitsIn(keep, w, h)) return keep;
    let out = 0;
    let most = -1;
    keep.forEach((s, i) => {
      const d = Math.hypot(s.x - f.cx, s.y - s.tall / 2 - f.cy) / Math.max(0.01, s.heat);
      if (d > most) [most, out] = [d, i];
    });
    keep = keep.filter((_, i) => i !== out);
  }
}

/** SMART-CAMERA: whom the picture is of before the lines meet, in a room `w` x `h` world px at its widest: the heroes first, as many as fit, then the
 *  foes nearest them, one by one, up to `COMING` while they fit too. So the party is never lost for the bare ground between two far lines. */
export function approach(spots: readonly SideSpot[], w: number, h: number): SideSpot[] {
  const heroes = fightThatFits(spots.filter((s) => !s.foe), w, h);
  if (!heroes.length) return fightThatFits(spots, w, h);
  const far = (f: SideSpot) => Math.min(...heroes.map((p) => Math.hypot(p.x - f.x, p.y - f.y)));
  const near = spots.filter((s) => s.foe).map((f) => ({ f, d: far(f) })).sort((a, b) => a.d - b.d).slice(0, SMART.COMING);
  const seen = [...heroes];
  for (const { f } of near) if (fitsIn([...seen, f], w, h)) seen.push(f);
  return seen;
}

/** SMART-CAMERA: the zoom held steady: wider at once (a fighter must not be lost), closer only when it is worth it and has been wanted a while. `wanted` is how
 *  long a closer view has been wanted (ms), `dt` this frame's; the answer's own is handed back in next time. */
export function steadyZoom(held: number | null, want: number, wanted: number, dt: number): { zoom: number; wanted: number } {
  if (held === null || want <= held) return { zoom: want, wanted: 0 };
  if (want < held * (1 + SMART.CLOSER)) return { zoom: held, wanted: 0 };
  return wanted + dt >= SMART.CLOSER_MS ? { zoom: want, wanted: 0 } : { zoom: held, wanted: wanted + dt };
}

/** Whether a camera the player moved is still theirs: a finger on the board, or less than `HOLD_MS` since the last touch. */
export function manualHeld(lastTouch: number | null, now: number, touching: boolean): boolean {
  if (touching) return true;
  return lastTouch !== null && now - lastTouch < HOLD_MS;
}

/** The ease's lengths (ms) for the move and the zoom: slower for `RETURN_MS` after a held camera is let go, else the usual ones. */
export function returnEase(releasedAt: number | null, now: number, usual: { move: number; zoom: number }): { move: number; zoom: number } {
  if (releasedAt === null || now - releasedAt >= RETURN_MS || now < releasedAt) return usual;
  return { move: Math.max(usual.move, RETURN_MOVE_MS), zoom: Math.max(usual.zoom, RETURN_ZOOM_MS) };
}
