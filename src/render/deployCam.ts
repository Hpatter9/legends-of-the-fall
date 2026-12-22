// The deploy camera's pure rules (DEPLOY-ZOOM; no Pixi, no DOM, so the tests can run them). The owner: "At the beginning of every wave, zoom
// in on the hero placement box for easy placement." When a wave's deploy begins the camera eases in to frame the tiles a hero may be placed
// on (the near rows, `isDeployTile`), so they are big and easy to tap and drag onto. The camera stays free: a pan or a pinch makes it the
// player's until the next wave, as in a fight (`fightCam.ts`). Fight! hands back to the fight's own framing (`cameraRules.ts`).

import { viewFor, type Box, type View } from './cameraRules';
import { TH, TW } from './iso';
import type { Rect } from './safeRectRules';

/** A placement tile's top as the camera sees it: its centre in world px (its height already lifts it). */
export interface Top {
  x: number;
  y: number;
}

/** Room round the placement tiles: a little to the sides, above for the heroes standing on the far row (their heads and health bars), and
 *  below for the columns' sides. */
export const DEPLOY_PAD = { side: 10, top: 58, bottom: 14 };
/** The closest the deploy camera comes, in screen px to a world px: tiles stay crisp and a hero's neighbours stay in view. */
export const DEPLOY_MAX_K = 2.2;

/** The box round the placement tiles with their padding (null for none). */
export function deployBox(tops: readonly Top[]): Box | null {
  if (!tops.length) return null;
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const t of tops) {
    x0 = Math.min(x0, t.x - TW / 2);
    x1 = Math.max(x1, t.x + TW / 2);
    y0 = Math.min(y0, t.y - TH / 2);
    y1 = Math.max(y1, t.y + TH / 2);
  }
  return { x0: x0 - DEPLOY_PAD.side, x1: x1 + DEPLOY_PAD.side, y0: y0 - DEPLOY_PAD.top, y1: y1 + DEPLOY_PAD.bottom };
}

/**
 * The view that frames the placement box in a room of `w` x `h` px, as a zoom over the layout's scale `base`: as close as fits, up to
 * `DEPLOY_MAX_K` screen px a world px (and the free camera's most, `hi`; never capped below the usual deploy view, zoom 1). A box too big
 * for the room is framed whole, out as far as `lo`, the free camera's least.
 */
export function deployView(box: Box, w: number, h: number, base: number, lo: number, hi: number): View {
  return viewFor(box, w, h, base, lo, Math.max(lo, 1, Math.min(hi, DEPLOY_MAX_K / base)));
}

/** FIRST-FIVE: how much room the placement rows keep inside the frame: the deploy view stands this much further back than an exact fit.
 *  BIGGER-BOARD: 1 (it was 0.92), so the rows fill the room across and the heroes are drawn bigger; the room's own margin and the box's
 *  padding (`DEPLOY_PAD`) still keep every placement tile clear of the screen's edges. */
export const DEPLOY_COMFORT = 1;

/**
 * FIRST-FIVE (the release audit's first deploy): the deploy view set down on the board. The placement rows of an upright board run along
 * its near edge, so a frame centred on them showed as much empty sky and water beyond that edge as board, and ran the board off the far
 * side. The view stands back a little (`DEPLOY_COMFORT`, never past `lo`, nor out of the close view when it was close), then slides
 * towards the middle of the `board` as far as it can with the placement `box` still wholly inside the `w` x `h` room: the rows stay big,
 * comfortably inside, and the rest of the screen is the board.
 */
export function deployFit(view: View, box: Box, board: Box, w: number, h: number, base: number, lo: number): View {
  const zoom = Math.max(lo, Math.min(view.zoom, Math.max(view.zoom * DEPLOY_COMFORT, Math.min(1, view.zoom))));
  const k = base * zoom;
  const hw = w / 2 / k;
  const hh = h / 2 / k;
  // (the centre may move anywhere that keeps the box inside; a box wider than the room stays centred on it)
  const slide = (lo0: number, hi0: number, half: number, want: number, mid: number): number => {
    const a = hi0 - half;
    const b = lo0 + half;
    return a > b ? mid : Math.min(b, Math.max(a, want));
  };
  return {
    cx: slide(box.x0, box.x1, hw, (board.x0 + board.x1) / 2, view.cx),
    cy: slide(box.y0, box.y1, hh, (board.y0 + board.y1) / 2, view.cy),
    zoom,
  };
}

/** FIX-RUNS: a hero's figure over the middle of its tile, world px: half its width, and its height with the health bar. */
export const DEPLOY_BODY = { half: 16, up: 62 };

/** What `deployClear` keeps clear of what. `mid` is where the camera's point is drawn, `room` the space between the bars, `covers` every
 *  part of the page over the board, all in the same screen px. `king` is the king's figure (world px), or null where none stands. */
export interface ClearRoom {
  tops: readonly Top[];
  covers: readonly Rect[];
  room: Rect;
  mid: { x: number; y: number };
  king: Box | null;
  base: number;
  lo: number;
}

/** Whether a tile's top (the diamond round (`x`, `y`), at `k` screen px a world px) lies under a cover at all. */
export function tileUnder(x: number, y: number, k: number, c: Rect): boolean {
  const dx = Math.max(c.x0 - x, 0, x - c.x1);
  const dy = Math.max(c.y0 - y, 0, y - c.y1);
  return dx / ((TW / 2) * k) + dy / ((TH / 2) * k) < 1;
}

const share = (a: Rect, b: Rect): number => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/** How far apart the views tried are, screen px, and how much further back each try stands when none at a distance will do. */
const STEP = 6;
const BACK = 0.96;
/** What a wholly hidden king costs against the px the view is moved: he is kept in sight wherever the tiles leave the room for it. */
const KING_COST = 900;
/** How far the camera stands back for the king's sake alone, as a share of the closest view that will do, and what each step of it costs. */
const KING_BACK_TO = 0.84;
const BACK_COST = 45;

/**
 * FIX-RUNS: the deploy view moved, no further than it must be, until no placement tile, nor a hero standing on any of them, lies under a
 * part of the page or out of the room; the camera stands back only when no move will do. The safe rect cuts the room by whole bands and
 * lets a corner button hang half into it, which is right for a fight's middle; but a turned section puts the placement rows in the very
 * corner a button hangs in, and the heroes there could be neither seen nor picked up. Of the views that will do, the one that keeps the
 * king in sight and is nearest to `view`; for a king still hidden the camera may stand a little further back (`KING_BACK_TO`). `view`
 * itself when none will.
 */
export function deployClear(view: View, o: ClearRoom): View {
  const { tops, room, mid } = o;
  if (!tops.length) return view;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const t of tops) {
    x0 = Math.min(x0, t.x - TW / 2);
    x1 = Math.max(x1, t.x + TW / 2);
    y0 = Math.min(y0, t.y - DEPLOY_BODY.up);
    y1 = Math.max(y1, t.y + TH / 2);
  }
  // (the covers that can matter: those reaching into the room; the bars that made the room are its own edges)
  const covers = o.covers.filter((c) => share(c, room) > 0);
  const clear = (sx: number, sy: number, k: number): boolean => {
    for (const c of covers)
      for (const t of tops) {
        const x = sx + t.x * k;
        const y = sy + t.y * k;
        if (tileUnder(x, y, k, c)) return false;
        if (x + DEPLOY_BODY.half * k > c.x0 && x - DEPLOY_BODY.half * k < c.x1 && y > c.y0 && y - DEPLOY_BODY.up * k < c.y1) return false;
      }
    return true;
  };
  let first = 0;
  let kept: { view: View; cost: number } | null = null;
  for (let zoom = view.zoom; ; zoom = Math.max(o.lo, zoom * BACK)) {
    const k = o.base * zoom;
    // (where the world's own origin is drawn: from the view, and the least and most that keep the box in the room)
    const wx = mid.x - view.cx * k;
    const wy = mid.y - view.cy * k;
    const ax = room.x0 - x0 * k, bx = room.x1 - x1 * k, ay = room.y0 - y0 * k, by = room.y1 - y1 * k;
    let best: { sx: number; sy: number; cost: number } | null = null;
    if (ax <= bx && ay <= by) {
      const clampTo = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
      const fx = clampTo(wx, ax, bx);
      const fy = clampTo(wy, ay, by);
      const tries = (at: number, a: number, b: number): number[] => {
        const out = [at];
        for (let d = STEP; at - d > a || at + d < b; d += STEP) {
          if (at - d > a) out.push(at - d);
          if (at + d < b) out.push(at + d);
        }
        return [...out, a, b];
      };
      const ys = tries(fy, ay, by);
      for (const sx of tries(fx, ax, bx))
        for (const sy of ys) {
          let cost = Math.hypot(sx - wx, sy - wy);
          if (best && cost >= best.cost) continue;
          if (o.king) {
            const b = { x0: sx + o.king.x0 * k, x1: sx + o.king.x1 * k, y0: sy + o.king.y0 * k, y1: sy + o.king.y1 * k };
            const all = Math.max(1, (b.x1 - b.x0) * (b.y1 - b.y0));
            const hid = covers.reduce((n, c) => n + share(b, c), all - share(b, room));
            cost += KING_COST * Math.min(1, hid / all);
            if (best && cost >= best.cost) continue;
          }
          if (clear(sx, sy, k)) best = { sx, sy, cost };
        }
    }
    if (best) {
      first ||= zoom;
      const cost = best.cost + (BACK_COST * Math.log(first / zoom)) / -Math.log(BACK);
      if (!kept || cost < kept.cost) kept = { view: { cx: (mid.x - best.sx) / k, cy: (mid.y - best.sy) / k, zoom }, cost };
    }
    // (nothing nearer to be had by standing further back, or as far back as it goes)
    if (kept && (!o.king || kept.cost < KING_COST * 0.1 || zoom * BACK < first * KING_BACK_TO)) return kept.view;
    if (zoom <= o.lo) return kept?.view ?? view;
  }
}
