// MAP-SENSE (docs/notes/map-sense.md): what each land IS, and the few scenes that say so. Until now every column round a board drew one thing
// from its land's list by a hash, so a meadow was a shelf of haystacks, firs, wells and sheep side by side. Here each land is a PLACE a
// stranger could name, written out by hand as a few scenes, and the hash only picks which of them stand on this board. Pure: no Pixi, no DOM.
//
// A scene is a strip along one of the board's two far edges, drawn as a little map, as it is seen: three rows, the furthest first, the
// row beside the board last; the first letter of a row is by the far corner. Each letter is a line of the land's `key`; '.' is bare
// ground. The strips are eleven long (a board's longer side); the shorter side takes the first eight, so what matters stands there. The
// corner between the two edges is a map of its own, three by three. The land's track, if it has one, runs on out of the board through
// the scene on the foes' edge: nothing stands on it, and `gate` stands at its sides.
//
// The rules a scene keeps (`test/map-sense.test.ts`): like stands with like; tall at the back, low beside the board; a thing has a
// reason to be where it is; bare ground is good.

import type { Area, Board } from '../sim/board';
import type { Role } from './floorRules';
import type { RimPiece } from './landRimRules';
import { hash } from './tileNoise';

/** One letter of a land's map. */
export interface Mark {
  /** The piece (of the land's hold sheet, or `land:<name>`), or several to take in turn; none for ground alone. */
  name?: string | string[];
  scale?: number;
  dx?: number;
  dy?: number;
  sway?: boolean;
  drift?: boolean;
  light?: RimPiece['light'];
  /** A run (a fence, a wall): which way its picture runs, along u (down to the right on the screen) or along v (down to the left). It is
   *  mirrored on an edge that runs the other way, and `across` lays it across its edge (the side of a pen). `span` is how many tiles long
   *  it is drawn: it lies over its own and the ones after it. */
  runs?: 'u' | 'v';
  across?: boolean;
  span?: number;
  /** The ground under it. */
  role?: Role;
  /** Stands exactly where it is put (a row of graves); anything else is shifted a little, so nothing looks ruled. */
  still?: boolean;
}

export interface Strip {
  /** What the scene is, in a few words (the note's list is made from these). */
  is: string;
  rows: [string, string, string];
}

export interface LandPlan {
  /** The place, in one line. */
  place: string;
  key: Record<string, Mark>;
  strips: Strip[];
  corner: [string, string, string];
  /** How far each row stands over the board's edge, beside the board first (steps). */
  rise: [number, number, number];
  /** What each row's ground is, where no letter says otherwise. */
  floor: [Role, Role, Role];
  /** The track runs on out of the board, and what stands at its two sides, beside the board; or it ends at a thing (`end`), in the row `ring`. */
  track?: { gate?: Mark; end?: Mark & { ring: number } };
}

const WARM = 0xffa040;
const COLD = 0x70e8c8;
const MOLTEN = 0xff7a30;
const fence = (across = false): Mark => ({ name: 'land:fenceFB', scale: across ? 0.36 : 0.62, dy: across ? 9 : 15, runs: 'v', across, span: across ? 1 : 2, still: true });
const iron = (across = false): Mark => ({ name: 'land:ironFenceFB', scale: across ? 0.36 : 0.6, dy: across ? 9 : 15, runs: 'v', across, span: across ? 1 : 2, still: true });

export const PLANS: Partial<Record<Area, LandPlan>> = {
  plains: {
    place: 'The edge of a farm: hay, sheep and a mill, at the end of a cart track.',
    rise: [0, 0, 1],
    floor: ['ground', 'ground', 'ground'],
    key: {
      T: { name: ['land:youngOak', 'land:greatOak', 'land:youngOak'], scale: 0.95 },
      H: { name: 'land:haystack', scale: 0.62, role: 'second', still: true },
      h: { name: 'land:haystackFork', scale: 0.62, role: 'second' },
      F: fence(),
      f: fence(true),
      s: { name: 'land:sheep', scale: 0.36, role: 'second' },
      ',': { role: 'second' },
      ':': { role: 'path' },
      M: { name: 'land:windmill', scale: 1.25, role: 'path', still: true, dy: 8 },
      p: { name: 'woodpile', scale: 0.65, role: 'path' },
      w: { name: 'land:wildflowers', scale: 0.42 },
    },
    strips: [
      { is: 'a fenced hayfield, its stacks in a row', rows: ['T..T.T..T.T', 'H,H,H,H,.T.', 'F.F.F.F.w..'] },
      { is: 'a sheep pen under the trees', rows: ['.T.T..T.T..', 'f,s,s,f..T.', 'F.F.F....w.'] },
      { is: 'the mill, its yard and its wood stack', rows: ['T..:..T..T.', '.:M::p..T..', '..::...ww..'] },
    ],
    corner: ['.T.', 'T.T', '.T.'],
    track: { gate: { name: 'land:fenceFB', scale: 0.36, dy: 9, runs: 'v', still: true } },
  },
  autumn: {
    place: 'A woodcutter\'s clearing in the autumn wood.',
    rise: [0, 1, 2],
    floor: ['ground', 'second', 'second'],
    key: {
      T: { name: ['land:maple', 'land:maple', 'land:birch'], scale: 0.95 },
      B: { name: 'land:birch', scale: 0.85 },
      l: { name: 'land:leafPile', scale: 0.42 },
      b: { name: 'prop14', scale: 0.8 },
      o: { name: ['stump1', 'stump2'], scale: 0.9, role: 'path' },
      p: { name: 'woodpile', scale: 0.8, role: 'path', still: true },
      ':': { role: 'path' },
      m: { name: 'land:mossLog', scale: 0.55 },
      u: { name: 'land:mushroomLog', scale: 0.42 },
      d: { name: 'land:stag', scale: 0.5 },
    },
    strips: [
      { is: 'the wood, thick behind and thinning to leaves', rows: ['TTTTTTTTTTT', 'T.TT.T.TT.T', '..l...b..l.'] },
      { is: 'the cutting: stumps in a cleared strip, the logs stacked beside them', rows: ['TTTTTTTTTTT', 'T:o:o::T.T.', '.:pp:o:....'] },
      { is: 'a fallen trunk gone to moss and mushrooms, a stag beyond', rows: ['TTTT.T.TTTT', 'T.T..d..T.T', '..um....b..'] },
    ],
    corner: ['TTT', 'TBT', '.TT'],
    track: {},
  },
  graveyard: {
    place: 'An old churchyard: graves in their rows inside one iron fence, and a path to the crypt.',
    rise: [0, 0, 0],
    floor: ['ground', 'ground', 'ground'],
    key: {
      g: { name: ['prop1', 'land:headstone', 'prop1'], scale: 0.6, still: true },
      c: { name: ['prop2', 'land:celticCross'], scale: 0.58, still: true },
      F: iron(),
      t: { name: ['gnarledTree', 'bareTree'], scale: 0.85 },
      a: { name: 'prop9', scale: 0.95, still: true },
      L: { name: 'pier', scale: 0.62, still: true, light: { colour: COLD, up: 70, reach: 1.7 } },
      e: { name: 'prop5', scale: 0.8, role: 'path' },
      m: { name: 'mist', scale: 1.5, drift: true },
    },
    strips: [
      { is: 'two rows of headstones before the fence', rows: ['F.F.F.F.F.F', 'g.g.g.g.g.g', '..g.g...g..'] },
      { is: 'the crosses of one family and its angel', rows: ['F.F.F.F.F.F', '.c.a.c..g.g', '........g..'] },
      { is: 'the newest grave, still open, under the old tree', rows: ['F.F.F.F.F.F', '.t..g.g.g.g', '..e...g.g..'] },
    ],
    corner: ['...', '.t.', '...'],
    track: { gate: { name: 'pier', scale: 0.62, still: true, light: { colour: COLD, up: 70, reach: 1.7 } }, end: { name: 'mausoleum', scale: 0.95, ring: 1, still: true, dy: 6 } },
  },
  forge: {
    place: 'A foundry floor: furnaces in a row at the wall\'s foot, and the runnel of metal they feed.',
    rise: [0, 8, 9],
    floor: ['ground', 'outcrop', 'high'],
    key: {
      f: { name: 'land:furnace', scale: 0.72, still: true, dy: 10, light: { colour: WARM, up: 40, reach: 1.7 } },
      '~': { role: 'lava' },
      A: { name: 'land:anvil', scale: 0.45, still: true },
      i: { name: 'wallGoods', scale: 0.8, still: true },
      k: { name: 'meatPile', scale: 0.72, still: true },
      R: { name: 'prop2', scale: 0.8, still: true },
      G: { name: 'prop4', scale: 0.85 },
      C: { name: 'cauldron', scale: 0.85, still: true, light: { colour: MOLTEN, up: 34, reach: 1.4 } },
      Q: { name: 'land:steamPipe', scale: 0.5, still: true },
    },
    strips: [
      { is: 'the furnaces, a runnel of metal from each to the next', rows: ['...........', '...........', '.f~f~f~f~f.'] },
      { is: 'the smithy: an anvil, the racks of hot bar, the stacked ingots', rows: ['...........', '...........', '.C.A..R.ii.'] },
      { is: 'the coal store, and the crucible it feeds', rows: ['...........', '...........', '.kk.C...G.Q'] },
    ],
    corner: ['...', '...', '...'],
  },
};

/** One column's scene: what stands on it and what its ground is. */
export interface SceneCell {
  pieces: RimPiece[];
  role?: Role;
}

/** Which strips a board has: the scene on the foes' edge (along u) and the one on its flank (along v), always two different ones. */
export function stripsFor(b: Board): [Strip, Strip] | null {
  const plan = PLANS[b.area];
  if (!plan) return null;
  const n = plan.strips.length;
  const r = Math.floor(hash(3, 5, (b.seed & 0xffff) + 1501) * n * (n - 1));
  const i = Math.floor(r / (n - 1)) % n;
  const j = (i + 1 + (r % (n - 1))) % n;
  return [plan.strips[i], plan.strips[j]];
}

/** What stands on the column (u, v) outside the board, `ring` rows out, by the land's scenes. `track` is where the track leaves by the foes'
 *  edge (its u), or -1. */
export function sceneAt(b: Board, u: number, v: number, track = -1): SceneCell {
  const plan = PLANS[b.area]!;
  const strips = stripsFor(b)!;
  const ring = Math.max(-1 - u, -1 - v);
  if (ring < 0 || ring > 2) return { pieces: [] };
  const inCorner = u < 0 && v < 0;
  const edge: 'u' | 'v' = v < 0 ? 'u' : 'v';
  const at = edge === 'u' ? u : v;
  const ch = inCorner ? plan.corner[3 + v][3 + u] : strips[edge === 'u' ? 0 : 1].rows[2 - ring][at] ?? '.';
  if (!inCorner && edge === 'u' && track >= 0) {
    const t = plan.track ?? {};
    if (u === track) return t.end && t.end.ring < ring ? { pieces: [], role: plan.floor[ring] } : { pieces: t.end?.ring === ring ? [stand(b, t.end, u, v, edge)] : [], role: 'path' };
    // (a thing at the track's end takes the room of a tile at each side)
    if (t.end && ring >= t.end.ring - 1 && Math.abs(u - track) <= 1 && ring > 0) return { pieces: [] };
    if (ring === 0 && t.gate && Math.abs(u - track) === 1) return { pieces: [stand(b, t.gate, u, v, edge)] };
    // (and a run that would lie over the track stops short of it)
    const m = plan.key[ch];
    if (m?.span && u < track && u + m.span > track) return { pieces: [], role: m.role };
  }
  const m = plan.key[ch];
  if (!m) return { pieces: [] };
  // (a run that would lie past the end of its edge stops short too)
  const len = edge === 'u' ? b.w : b.d;
  if (!inCorner && m.span && at + m.span > len) return { pieces: [], role: m.role };
  return { pieces: m.name ? [stand(b, m, u, v, edge)] : [], role: m.role };
}

/** A letter's piece on its column. */
function stand(b: Board, m: Mark, u: number, v: number, edge: 'u' | 'v'): RimPiece {
  const salt = (b.seed & 0xffff) + 1601;
  const names = Array.isArray(m.name) ? m.name : [m.name!];
  const name = names[Math.floor(hash(u + 40, v + 40, salt) * names.length)];
  const jx = m.still ? 0 : Math.round((hash(u + 40, v + 40, salt + 9) - 0.5) * 12);
  const jy = m.still ? 0 : Math.round((hash(u + 40, v + 40, salt + 11) - 0.5) * 6);
  // (a run lies over its own tile and the ones after it: half its length on, along the edge)
  const along = ((m.span ?? 1) - 1) / 2;
  const lie = m.across ? (edge === 'u' ? 'v' : 'u') : edge;
  return {
    name,
    scale: m.scale ?? 1,
    dx: (m.dx ?? 0) + jx + (edge === 'u' ? 32 : -32) * along,
    dy: (m.dy ?? 3) + jy + 16 * along,
    ...(m.runs && m.runs !== lie ? { flip: true } : {}),
    ...(m.sway ? { sway: true } : {}),
    ...(m.drift ? { drift: true } : {}),
    ...(m.light ? { light: m.light } : {}),
  };
}

/** Every piece a land's scenes can stand (the tests check each against the land's sheet). */
export function sceneNames(area: Area): string[] {
  const plan = PLANS[area];
  if (!plan) return [];
  const marks: Mark[] = [...Object.values(plan.key), ...(plan.track?.gate ? [plan.track.gate] : []), ...(plan.track?.end ? [plan.track.end] : [])];
  return [...new Set(marks.flatMap((m) => m.name ?? []))];
}

// ---- what stands on the board's own tiles -------------------------------------------------------------------------------------------

/** A land's own look for what the rules lay on its board: its ruined wall, its barrel, its totem and its tall growth, as pieces of its sheets
 *  (looks only: a wall is a wall and tall growth is cover, whatever they look like). What a land does not name keeps the shared picture. */
export interface BoardLook {
  wall?: { name: string; scale: number; dy: number; runs?: 'u' | 'v' };
  barrel?: { name: string; scale: number };
  totem?: { name: string; scale: number };
  shrine?: { name: string; scale: number };
  tall?: { names: string[]; scale: number; n: number; tint?: number };
}
export const LOOKS: Partial<Record<Area, BoardLook>> = {
  plains: { wall: { name: 'land:hedgeFB', scale: 0.5, dy: 10, runs: 'v' }, totem: { name: 'land:cairn', scale: 0.55 }, shrine: { name: 'well', scale: 0.8 }, tall: { names: ['tallGrass'], scale: 0.62, n: 3, tint: 0xd8dc90 } },
  autumn: { wall: { name: 'palisadeRun', scale: 0.95, dy: 4, runs: 'v' }, totem: { name: 'land:cairn', scale: 0.55 }, tall: { names: ['shrub1', 'prop14'], scale: 0.6, n: 2 } },
  graveyard: { totem: { name: 'land:celticCross', scale: 0.55 }, shrine: { name: 'landmarkB', scale: 0.55 }, tall: { names: ['tallGrass'], scale: 0.6, n: 3, tint: 0x7f8c84 } },
  forge: { wall: { name: 'crenel', scale: 0.95, dy: 4 }, totem: { name: 'greatBanner', scale: 0.42 }, tall: { names: ['waterPlants', 'thornBush'], scale: 0.7, n: 2 } },
};
