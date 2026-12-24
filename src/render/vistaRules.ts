// BATTLE-VISTA (docs/notes/battle-vista.md): the view below the battlefield, as plain rules (pure: no Pixi, no DOM; `backdrop.ts` and
// `boardView.ts` draw from them and the tests read them). The board stands on a clifftop; below and round it lies the land, seen from
// the board's own height and angle. The old backdrop was a side-on pixel skyline behind a board seen from above, and the board looked
// like a tile hung in front of wallpaper.
//
// - THE DEPTH: each land's painting (`art-source/battle-vista/<land>.png`, packed to `src/art/vista/<land>.webp`), or until it lands a
//   stand-in: a deep gradient in the land's own colours, drifting mist and the land's motes (embers, snow, spores...).
// - WHERE IT LIES: far below the board, so it follows the camera only in part: it covers the screen with room to spare, swells less than
//   the board as the player zooms in, and slides less than the board as they pan. It is never smaller than the screen, nor moved so far
//   that its edge shows, whatever the zoom, the pan or the march along the road.
// - THE CLIFF: the board's two near edges, the only sides the camera sees, fall away as a face of the land's own painted rock, fading
//   into the depth, so the board stands on something. The far edges are the rim's (`landRimRules.ts`), which already thins into the haze.

import type { Area } from '../sim/board';

/** What a land's motes are: what drifts in the air between the clifftop and the land below. */
export type Mote = 'embers' | 'snow' | 'spores' | 'dust' | 'petals' | 'leaves' | 'motes' | 'ash' | 'wisps' | 'sparks';

/** A land's depth: its stand-in's gradient (the air near the clifftop, then deeper, then the deepest at the screen's foot), its mist, and
 *  its motes with their colour and whether they rise (embers) or fall (snow). */
export interface VistaLook {
  top: string;
  mid: string;
  deep: string;
  mist: string;
  mote: Mote;
  moteColour: string;
  rise: boolean;
}

/** Each land's depth, in its own colours (the old backdrop's `TINT`, the hold sheets' palette, and the story panels'). */
export const VISTA: Record<Area, VistaLook> = {
  highlands: { top: '#5d7a86', mid: '#34503f', deep: '#14201a', mist: 'rgba(214,226,232,0.22)', mote: 'motes', moteColour: '#e8f0e0', rise: true },
  forest: { top: '#3f6658', mid: '#1d3a2a', deep: '#08140e', mist: 'rgba(210,232,214,0.24)', mote: 'spores', moteColour: '#cde8a0', rise: true },
  snow: { top: '#a9bfd6', mid: '#5c7490', deep: '#1c2638', mist: 'rgba(236,244,255,0.3)', mote: 'snow', moteColour: '#ffffff', rise: false },
  desert: { top: '#d9a86a', mid: '#9a6234', deep: '#3a2012', mist: 'rgba(255,226,180,0.2)', mote: 'dust', moteColour: '#ffe2b0', rise: false },
  volcano: { top: '#5a1c12', mid: '#31100a', deep: '#120403', mist: 'rgba(80,40,34,0.34)', mote: 'embers', moteColour: '#ffa040', rise: true },
  dungeon: { top: '#1e2030', mid: '#0e1018', deep: '#030306', mist: 'rgba(90,120,140,0.16)', mote: 'wisps', moteColour: '#80f0d0', rise: true },
  plains: { top: '#a9bc9a', mid: '#5a7440', deep: '#1c2a14', mist: 'rgba(255,248,224,0.2)', mote: 'motes', moteColour: '#fff4c8', rise: true },
  autumn: { top: '#c79a64', mid: '#7a4220', deep: '#2a140a', mist: 'rgba(255,226,190,0.2)', mote: 'leaves', moteColour: '#e0782a', rise: false },
  swamp: { top: '#3c5a48', mid: '#1e3428', deep: '#08120c', mist: 'rgba(160,210,170,0.26)', mote: 'wisps', moteColour: '#b8ff9a', rise: true },
  graveyard: { top: '#3a4a52', mid: '#1c262c', deep: '#06090c', mist: 'rgba(190,214,220,0.3)', mote: 'wisps', moteColour: '#a8e8ff', rise: true },
  ruins: { top: '#b49a78', mid: '#6a5236', deep: '#241a10', mist: 'rgba(255,236,206,0.2)', mote: 'dust', moteColour: '#ffe6c0', rise: false },
  temple: { top: '#7aa284', mid: '#2e5a3a', deep: '#0c1e12', mist: 'rgba(214,240,214,0.26)', mote: 'motes', moteColour: '#f0ffd8', rise: true },
  crystal: { top: '#2c2658', mid: '#140f30', deep: '#04030c', mist: 'rgba(150,130,255,0.16)', mote: 'motes', moteColour: '#c8a8ff', rise: true },
  forge: { top: '#4a2010', mid: '#26100a', deep: '#0c0402', mist: 'rgba(90,50,30,0.3)', mote: 'sparks', moteColour: '#ffc060', rise: true },
  shrine: { top: '#5a4878', mid: '#2c2040', deep: '#0c0814', mist: 'rgba(220,200,255,0.22)', mote: 'petals', moteColour: '#ffc8e0', rise: false },
  warcamp: { top: '#7a4a2e', mid: '#3e2214', deep: '#140a04', mist: 'rgba(150,100,70,0.28)', mote: 'ash', moteColour: '#d8c0a8', rise: false },
  oasis: { top: '#e2c08a', mid: '#a0743e', deep: '#3a2410', mist: 'rgba(255,240,210,0.2)', mote: 'dust', moteColour: '#fff0cc', rise: false },
  // (THE FALL: the keep stands over its own dark country, and then over the same country burning)
  keep: { top: '#1c2a3a', mid: '#101a26', deep: '#04070c', mist: 'rgba(150,180,210,0.24)', mote: 'motes', moteColour: '#b8d0e8', rise: false },
  keepAfire: { top: '#5a1c12', mid: '#31100a', deep: '#120403', mist: 'rgba(80,40,34,0.34)', mote: 'embers', moteColour: '#ffa040', rise: true },
};

/** The painting's canvas (portrait, the size the prompts ask for: `docs/notes/battle-vista-art-prompts.md`). */
export const PAINT_W = 1024;
export const PAINT_H = 1536;
/** Where the board's middle rests on the painting, as shares of it (the plain plateau top the prompts leave). */
export const PLATEAU = { x: 0.5, y: 0.39 };
/** How much bigger than the screen the painting is laid at the widest zoom, so it has room to slide. */
export const MARGIN = 1.14;
/** How much of the camera's zoom the painting takes (0 none, 1 all of it: it lies far below the board, so less), and of its pan. */
export const ZOOM_FOLLOW = 0.3;
export const PAN_FOLLOW = 0.32;

/** Where the painting lies on a `w` x `h` screen: its size and its top-left corner, in screen px. `zoom` is the camera's zoom over the
 *  widest the player may pinch out to (1 there, more as they zoom in); `fx`, `fy` how far the camera stands from the board's middle, in
 *  shares of the board (about -0.5 to 0.5; past that on the road behind it). `boardY` is where the board's middle rests on the screen at
 *  the widest zoom, as a share of its height. It covers the screen with room to spare, swells and slides with the camera a part as much as
 *  the board, and is held so no edge of it ever shows. */
export function vistaPlace(w: number, h: number, zoom: number, fx: number, fy: number, boardY = 0.4, img = { w: PAINT_W, h: PAINT_H }): { scale: number; x: number; y: number; width: number; height: number } {
  const cover = Math.max(w / img.w, h / img.h) * MARGIN;
  const scale = cover * Math.pow(Math.max(1, zoom), ZOOM_FOLLOW);
  const width = img.w * scale;
  const height = img.h * scale;
  // (the plateau under the board's middle; the board slides across the screen as the camera pans, the depth a part as far)
  const px = w / 2 - PLATEAU.x * width - clampAbs(fx, 1.5) * w * PAN_FOLLOW;
  const py = h * boardY - PLATEAU.y * height - clampAbs(fy, 1.5) * h * PAN_FOLLOW;
  return { scale, width, height, x: clamp(px, w - width, 0), y: clamp(py, h - height, 0) };
}

/** The stand-in's mist and motes slide with the camera too, a little (screen px): the same share as the painting's, about a resting point. */
export function standInShift(w: number, h: number, zoom: number, fx: number, fy: number): { x: number; y: number; scale: number } {
  return { x: -clampAbs(fx, 1.5) * w * PAN_FOLLOW, y: -clampAbs(fy, 1.5) * h * PAN_FOLLOW, scale: Math.pow(Math.max(1, zoom), ZOOM_FOLLOW) };
}

/** A side of a tile the cliff falls from: the tile (the board's own `u`, `v`), and which of its two near faces shows (`u`: the face towards
 *  the world's +U, down and to the right on the screen; `v`: towards +V, down and to the left). */
export interface CliffTile {
  u: number;
  v: number;
  side: 'u' | 'v';
}

/** The faces the cliff falls from: every drawn tile whose neighbour towards the camera (+U, +V in the world, however the section lies) is
 *  not drawn. That is the board's two near edges, an edge left ragged by an army road's trimmed tiles, and the near side of a chasm. `cells`
 *  are the drawn tiles with where each lies in the world (`U`, `V`, through the section's turn). `skip`: none at all (the mire, whose open
 *  water runs out into the mist on its near sides instead). */
export function cliffTiles(cells: readonly { u: number; v: number; U: number; V: number }[], skip = false): CliffTile[] {
  if (skip) return [];
  const at = new Set(cells.map((c) => `${c.U},${c.V}`));
  const out: CliffTile[] = [];
  for (const c of cells) {
    if (!at.has(`${c.U + 1},${c.V}`)) out.push({ u: c.u, v: c.v, side: 'u' });
    if (!at.has(`${c.U},${c.V + 1}`)) out.push({ u: c.u, v: c.v, side: 'v' });
  }
  return out;
}

/** How far the cliff falls below the board's foot, in world px, and how much of that fades into the depth (from the foot down). */
export const CLIFF_DROP = 300;
export const CLIFF_FADE_FROM = 0.25;

/** ALIVE over a painting: a spot of life laid on it, in shares of the painting (its middle `x`, `y`, its size `w`, `h`): water's shimmer, a
 *  light's slow glow (lava, a forge, crystal veins, torches), birds crossing, a bank of mist lying in a hollow. Each land's are placed where
 *  its painting is expected to have them (the prompts' layout: the plateau about the middle, the land below and round it, the far
 *  distance at the top); they are set again by eye as each painting lands. Still for reduced motion. */
export interface LifeSpot {
  kind: 'shimmer' | 'glow' | 'birds' | 'mist';
  x: number;
  y: number;
  w: number;
  h: number;
  /** The glow's or shimmer's colour (CSS). */
  colour?: string;
}

const birds = (y = 0.1): LifeSpot => ({ kind: 'birds', x: 0.5, y, w: 0.9, h: 0.1 });
const mist = (y: number, w = 0.9, h = 0.12): LifeSpot => ({ kind: 'mist', x: 0.5, y, w, h });
/** (the paintings, as they landed: the distant land in the top third, the plateau about the middle, its cliffs and the dark below it) */
export const VISTA_LIFE: Record<Area, LifeSpot[]> = {
  highlands: [birds(), mist(0.3, 0.9, 0.08), mist(0.82)],
  forest: [birds(0.08), mist(0.26, 0.9, 0.1), mist(0.84)],
  snow: [mist(0.3, 0.9, 0.1), mist(0.82)],
  desert: [birds(0.1), { kind: 'shimmer', x: 0.5, y: 0.16, w: 0.9, h: 0.1, colour: '#ffe2b0' }],
  volcano: [{ kind: 'glow', x: 0.5, y: 0.1, w: 0.5, h: 0.1, colour: '#ff6a1a' }, { kind: 'glow', x: 0.3, y: 0.22, w: 0.5, h: 0.12, colour: '#ff4a10' }, { kind: 'glow', x: 0.75, y: 0.24, w: 0.4, h: 0.1, colour: '#ff5a20' }],
  dungeon: [{ kind: 'glow', x: 0.62, y: 0.17, w: 0.22, h: 0.1, colour: '#ffb060' }, { kind: 'glow', x: 0.9, y: 0.55, w: 0.12, h: 0.14, colour: '#70e8c8' }, mist(0.86)],
  plains: [birds(), { kind: 'shimmer', x: 0.35, y: 0.2, w: 0.4, h: 0.06, colour: '#e6f2ff' }, mist(0.84)],
  autumn: [birds(), mist(0.28, 0.9, 0.08), mist(0.84)],
  swamp: [mist(0.24, 0.9, 0.1), { kind: 'shimmer', x: 0.5, y: 0.2, w: 0.7, h: 0.08, colour: '#a8e0b0' }, { kind: 'glow', x: 0.85, y: 0.16, w: 0.06, h: 0.04, colour: '#c8ff9a' }, mist(0.84)],
  graveyard: [birds(0.08), mist(0.25, 1, 0.12), mist(0.84)],
  ruins: [birds(), mist(0.84)],
  temple: [birds(0.08), { kind: 'shimmer', x: 0.3, y: 0.18, w: 0.1, h: 0.12, colour: '#e0fff0' }, mist(0.84)],
  crystal: [{ kind: 'glow', x: 0.4, y: 0.14, w: 0.5, h: 0.12, colour: '#a080ff' }, { kind: 'glow', x: 0.75, y: 0.1, w: 0.3, h: 0.1, colour: '#60c0ff' }, { kind: 'glow', x: 0.2, y: 0.6, w: 0.3, h: 0.16, colour: '#a060ff' }],
  forge: [{ kind: 'glow', x: 0.62, y: 0.2, w: 0.3, h: 0.12, colour: '#ff8a20' }, { kind: 'glow', x: 0.92, y: 0.25, w: 0.14, h: 0.12, colour: '#ffa040' }, { kind: 'glow', x: 0.1, y: 0.66, w: 0.16, h: 0.12, colour: '#ff7a20' }],
  shrine: [birds(0.08), { kind: 'glow', x: 0.6, y: 0.18, w: 0.1, h: 0.06, colour: '#ffb060' }, mist(0.84)],
  warcamp: [birds(0.08), { kind: 'glow', x: 0.58, y: 0.12, w: 0.16, h: 0.08, colour: '#ff8a30' }, { kind: 'glow', x: 0.3, y: 0.2, w: 0.14, h: 0.06, colour: '#ff8a30' }],
  oasis: [birds(0.08), { kind: 'shimmer', x: 0.76, y: 0.17, w: 0.26, h: 0.06, colour: '#c8fff4' }],
  keep: [mist(0.25, 1, 0.12), mist(0.84)],
  keepAfire: [{ kind: 'glow', x: 0.5, y: 0.1, w: 0.5, h: 0.1, colour: '#ff6a1a' }, { kind: 'glow', x: 0.3, y: 0.22, w: 0.5, h: 0.12, colour: '#ff4a10' }],
};

/** The plateau each painting has (the owner's paintings, PR #798): its four corners in the painting's px, measured from the paintings
 *  (`tools/battle-vista/plateau.py`: the flat, plain ground about the middle; the dungeon's and the forge's far corner set by eye, their
 *  backgrounds being busy). The paintings' plateaus came out about twice the prompt's, so the board is fitted to each painting's own. */
export interface Plateau {
  left: [number, number];
  top: [number, number];
  right: [number, number];
  bottom: [number, number];
}
export const PLATEAUS: Record<Area, Plateau> = {
  highlands: { left: [113, 678], top: [530, 462], right: [948, 675], bottom: [516, 940] },
  forest: { left: [52, 706], top: [518, 491], right: [967, 730], bottom: [503, 1023] },
  snow: { left: [93, 725], top: [512, 499], right: [933, 722], bottom: [503, 962] },
  desert: { left: [34, 704], top: [496, 475], right: [974, 694], bottom: [506, 982] },
  volcano: { left: [98, 702], top: [474, 469], right: [972, 700], bottom: [498, 975] },
  dungeon: { left: [72, 653], top: [480, 390], right: [979, 684], bottom: [503, 975] },
  plains: { left: [63, 750], top: [513, 497], right: [978, 742], bottom: [473, 992] },
  autumn: { left: [85, 673], top: [529, 447], right: [939, 661], bottom: [506, 963] },
  swamp: { left: [99, 715], top: [522, 498], right: [942, 707], bottom: [487, 956] },
  graveyard: { left: [77, 734], top: [461, 494], right: [957, 736], bottom: [501, 1030] },
  ruins: { left: [67, 644], top: [485, 443], right: [943, 673], bottom: [501, 938] },
  temple: { left: [85, 672], top: [505, 469], right: [928, 734], bottom: [515, 1019] },
  crystal: { left: [117, 620], top: [467, 439], right: [965, 614], bottom: [482, 904] },
  forge: { left: [68, 717], top: [486, 450], right: [940, 739], bottom: [516, 1007] },
  shrine: { left: [62, 666], top: [522, 480], right: [989, 698], bottom: [538, 962] },
  warcamp: { left: [100, 699], top: [550, 513], right: [994, 712], bottom: [482, 1008] },
  oasis: { left: [37, 683], top: [500, 449], right: [957, 652], bottom: [484, 984] },
  keep: { left: [77, 734], top: [461, 494], right: [957, 736], bottom: [501, 1030] },
  keepAfire: { left: [98, 702], top: [474, 469], right: [972, 700], bottom: [498, 975] },
};
/** How much wider than the board's tiles a plateau is laid: a narrow edge of clifftop round the board, not a field. */
export const PLATEAU_FIT = 1.04;

/** A 2D affine map, CSS's `matrix(a, b, c, d, e, f)`: (x, y) goes to (a x + c y + e, b x + d y + f). */
export interface Affine {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

/** The affine map that best carries the points `src` onto `dst` (least squares; three or more points, not all in a line). */
export function fitAffine(src: readonly (readonly [number, number])[], dst: readonly (readonly [number, number])[]): Affine {
  // (normal equations: [x y 1] times the unknowns, once for the x row and once for the y row)
  let sxx = 0, sxy = 0, sx = 0, syy = 0, sy = 0, n = 0;
  let bx = [0, 0, 0], by = [0, 0, 0];
  src.forEach(([x, y], i) => {
    const [X, Y] = dst[i];
    sxx += x * x; sxy += x * y; sx += x; syy += y * y; sy += y; n += 1;
    bx = [bx[0] + x * X, bx[1] + y * X, bx[2] + X];
    by = [by[0] + x * Y, by[1] + y * Y, by[2] + Y];
  });
  const m = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n]];
  const solve = (v: number[]): number[] => {
    const det = (q: number[][]) => q[0][0] * (q[1][1] * q[2][2] - q[1][2] * q[2][1]) - q[0][1] * (q[1][0] * q[2][2] - q[1][2] * q[2][0]) + q[0][2] * (q[1][0] * q[2][1] - q[1][1] * q[2][0]);
    const d0 = det(m) || 1e-9;
    return [0, 1, 2].map((c) => det(m.map((row, r) => row.map((x, k) => (k === c ? v[r] : x)))) / d0);
  };
  const [a, c, e] = solve(bx);
  const [b, d, f] = solve(by);
  return { a, b, c, d, e, f };
}

/** The four corners of a board's top surface, in world px: its leftmost, topmost, rightmost and lowest points, from its tiles' tops (`at`
 *  of each tile drawn, at its height). These are what a painting's plateau is laid under, however the board is shaped or turned. */
export function surfaceCorners(tops: readonly { x: number; y: number }[], tw: number, th: number): Plateau {
  let l = tops[0], t = tops[0], r = tops[0], b = tops[0];
  for (const p of tops) {
    if (p.x < l.x || (p.x === l.x && p.y > l.y)) l = p;
    if (p.y < t.y) t = p;
    if (p.x > r.x || (p.x === r.x && p.y > r.y)) r = p;
    if (p.y > b.y) b = p;
  }
  return { left: [l.x - tw / 2, l.y], top: [t.x, t.y - th / 2], right: [r.x + tw / 2, r.y], bottom: [b.x, b.y + th / 2] };
}

/** A painted land's painting LOCKED to the board, so its plateau stays under the board at every zoom and pan: the CSS matrix that lays the
 *  painting's px on the screen, from the world's scale `k` and origin (`ox`, `oy`: screen px) and the board's top surface's corners (world
 *  px). The plateau's four corners are carried onto the board's, a little wider (`PLATEAU_FIT`), so a narrow edge of clifftop shows round
 *  it. Where it is smaller than the screen (pinched well out) its edges feather into a blurred copy of itself that fills the screen. */
export function lockedMatrix(p: Plateau, k: number, ox: number, oy: number, board: Plateau): Affine {
  const corners = (q: Plateau) => [q.left, q.top, q.right, q.bottom];
  const mid = corners(board).reduce((s, c) => [s[0] + c[0] / 4, s[1] + c[1] / 4], [0, 0]);
  const dst = corners(board).map(([x, y]) => [ox + (mid[0] + (x - mid[0]) * PLATEAU_FIT) * k, oy + (mid[1] + (y - mid[1]) * PLATEAU_FIT) * k] as [number, number]);
  return fitUpright(corners(p), dst);
}

/** The map that best carries `src` onto `dst` with no shear and no turn: a scale and a shift along each axis (least squares, each axis on
 *  its own). A board's surface is a lopsided diamond (its two sides are not as long) and a painting's plateau a nearly even one, so a free
 *  map would lean the whole painting to make them meet; this one keeps it upright, the plateau's corners as near the board's as that
 *  allows. Its two scales are kept within a fifth of each other, so the painting is never visibly squashed. */
export function fitUpright(src: readonly (readonly [number, number])[], dst: readonly (readonly [number, number])[]): Affine {
  const axis = (k: 0 | 1): [number, number] => {
    const n = src.length;
    const ms = src.reduce((s, p) => s + p[k], 0) / n;
    const md = dst.reduce((s, p) => s + p[k], 0) / n;
    let num = 0, den = 0;
    src.forEach((p, i) => { num += (p[k] - ms) * (dst[i][k] - md); den += (p[k] - ms) ** 2; });
    const s = den > 0 ? num / den : 1;
    return [s, md - s * ms];
  };
  let [a, e] = axis(0);
  let [d, f] = axis(1);
  // (a fifth apart at most: the scale between the two is shared out, about the same middles)
  const lim = 1.2;
  if (a / d > lim || d / a > lim) {
    const g = Math.sqrt(a * d);
    const [na, nd] = a > d ? [g * Math.sqrt(lim), g / Math.sqrt(lim)] : [g / Math.sqrt(lim), g * Math.sqrt(lim)];
    const ms = [src.reduce((s, p) => s + p[0], 0) / src.length, src.reduce((s, p) => s + p[1], 0) / src.length];
    e += (a - na) * ms[0];
    f += (d - nd) * ms[1];
    a = na;
    d = nd;
  }
  return { a, b: 0, c: 0, d, e, f };
}

/** A locked painting kept over the whole `w` x `h` screen: where the fit (`m`, upright) would leave it smaller than the screen (pinched well
 *  out), it is grown just enough about the board's middle (`cx`, `cy`, screen px), so only then does the plateau show more ground round the
 *  board; and it is held so none of its edges comes onto the screen. */
export function coverMatrix(m: Affine, w: number, h: number, cx: number, cy: number): Affine {
  const g = Math.max(1, w / (m.a * PAINT_W), h / (m.d * PAINT_H));
  const a = m.a * g;
  const d = m.d * g;
  let e = cx - (cx - m.e) * g;
  let f = cy - (cy - m.f) * g;
  e = Math.min(0, Math.max(w - a * PAINT_W, e));
  f = Math.min(0, Math.max(h - d * PAINT_H, f));
  return { a, b: 0, c: 0, d, e, f };
}

/** Where a matrix lays the painting's corners on the screen (its box), to check it covers a room. */
export function matrixBox(m: Affine): { x0: number; y0: number; x1: number; y1: number } {
  const pts = [[0, 0], [PAINT_W, 0], [0, PAINT_H], [PAINT_W, PAINT_H]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
  return { x0: Math.min(...pts.map((q) => q[0])), y0: Math.min(...pts.map((q) => q[1])), x1: Math.max(...pts.map((q) => q[0])), y1: Math.max(...pts.map((q) => q[1])) };
}

/** A land's painting, as the build serves it (`build.mjs` copies `src/art/vista/` and the service worker keeps it). */
export const vistaUrl = (area: Area): string => `vista/${paintingOf(area)}.webp`;
/** THE FALL: whose painting a place shows: the keep has none of its own. */
export const paintingOf = (area: Area): string => (area === 'keep' ? 'graveyard' : area === 'keepAfire' ? 'volcano' : area);

function clamp(v: number, lo: number, hi: number): number {
  return lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v));
}
function clampAbs(v: number, m: number): number {
  return Math.max(-m, Math.min(m, Number.isFinite(v) ? v : 0));
}
