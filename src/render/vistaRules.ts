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

const birds = (y = 0.16): LifeSpot => ({ kind: 'birds', x: 0.5, y, w: 0.9, h: 0.1 });
const mist = (y: number, w = 0.9, h = 0.12): LifeSpot => ({ kind: 'mist', x: 0.5, y, w, h });
export const VISTA_LIFE: Record<Area, LifeSpot[]> = {
  highlands: [birds(), mist(0.66), { kind: 'shimmer', x: 0.3, y: 0.72, w: 0.3, h: 0.08, colour: '#cfe6ff' }],
  forest: [birds(0.12), mist(0.62), mist(0.2, 0.8, 0.1)],
  snow: [mist(0.64), mist(0.18, 0.8, 0.1)],
  desert: [birds(0.14), { kind: 'shimmer', x: 0.5, y: 0.18, w: 0.9, h: 0.1, colour: '#ffe2b0' }],
  volcano: [{ kind: 'glow', x: 0.25, y: 0.74, w: 0.5, h: 0.2, colour: '#ff6a1a' }, { kind: 'glow', x: 0.75, y: 0.66, w: 0.45, h: 0.18, colour: '#ff4a10' }, { kind: 'glow', x: 0.5, y: 0.16, w: 0.8, h: 0.14, colour: '#ff5a20' }],
  dungeon: [{ kind: 'glow', x: 0.2, y: 0.7, w: 0.16, h: 0.1, colour: '#70e8c8' }, { kind: 'glow', x: 0.8, y: 0.62, w: 0.16, h: 0.1, colour: '#70e8c8' }, mist(0.8, 0.9, 0.14)],
  plains: [birds(), { kind: 'shimmer', x: 0.65, y: 0.7, w: 0.3, h: 0.08, colour: '#e6f2ff' }],
  autumn: [birds(), mist(0.66)],
  swamp: [mist(0.66), mist(0.2, 0.8, 0.1), { kind: 'shimmer', x: 0.4, y: 0.72, w: 0.5, h: 0.1, colour: '#a8e0b0' }, { kind: 'glow', x: 0.7, y: 0.7, w: 0.08, h: 0.05, colour: '#c8ff9a' }],
  graveyard: [birds(0.14), mist(0.64, 1, 0.16), mist(0.22, 0.9, 0.12)],
  ruins: [birds(), mist(0.7)],
  temple: [birds(0.12), mist(0.6), { kind: 'shimmer', x: 0.8, y: 0.66, w: 0.14, h: 0.12, colour: '#e0fff0' }],
  crystal: [{ kind: 'glow', x: 0.22, y: 0.7, w: 0.3, h: 0.16, colour: '#a080ff' }, { kind: 'glow', x: 0.78, y: 0.66, w: 0.3, h: 0.16, colour: '#60c0ff' }, { kind: 'shimmer', x: 0.5, y: 0.78, w: 0.5, h: 0.08, colour: '#b8a8ff' }],
  forge: [{ kind: 'glow', x: 0.3, y: 0.72, w: 0.4, h: 0.18, colour: '#ff8a20' }, { kind: 'glow', x: 0.75, y: 0.68, w: 0.35, h: 0.16, colour: '#ffa040' }],
  shrine: [birds(0.14), mist(0.66), { kind: 'glow', x: 0.35, y: 0.7, w: 0.08, h: 0.05, colour: '#ffb060' }, { kind: 'glow', x: 0.68, y: 0.66, w: 0.08, h: 0.05, colour: '#ffb060' }],
  warcamp: [birds(0.12), { kind: 'glow', x: 0.3, y: 0.7, w: 0.12, h: 0.07, colour: '#ff8a30' }, { kind: 'glow', x: 0.72, y: 0.66, w: 0.12, h: 0.07, colour: '#ff8a30' }],
  oasis: [birds(0.14), { kind: 'shimmer', x: 0.5, y: 0.72, w: 0.32, h: 0.08, colour: '#c8fff4' }, { kind: 'shimmer', x: 0.5, y: 0.16, w: 0.9, h: 0.08, colour: '#fff0cc' }],
};

/** A land's painting, as the build serves it (`build.mjs` copies `src/art/vista/` and the service worker keeps it). */
export const vistaUrl = (area: Area): string => `vista/${area}.webp`;

function clamp(v: number, lo: number, hi: number): number {
  return lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v));
}
function clampAbs(v: number, m: number): number {
  return Math.max(-m, Math.min(m, Number.isFinite(v) ? v : 0));
}
