// LAND-IDENTITY (docs/notes/land-identity.md): what stands round and on a battlefield that says where you are, as plain rules (pure: no
// Pixi, no DOM; `boardView.ts` and `boardLife.ts` draw from them and the tests read them). Looks only: nothing here is a tile of the
// board, nothing here is read by the fight, and nothing draws from a stream (where things stand is a hash of the board's seed).
//
// - THE RIM: columns of the land's own ground laid OUTSIDE the board, along its two far edges (behind every fighter, so they hide
//   nobody): cavern walls rising round the caves, open water round the mire. Each carries the land's set pieces. A land of water may
//   also ring the two near edges, but only below the board and only with things that lie flat.
// - DRESSING: small things on the board's own tiles where nobody is hidden by them: reeds and lilies on water, wet ground on the
//   lowest tiles.
// - LIGHT: how dark a land is, and what lights it. One dark layer over the board with a pool cut out round each light.

import { type Area, type Board, type Tile } from '../sim/board';
import { hash, noise } from './tileNoise';
import type { Role } from './floorRules';
import { PLANS, sceneAt, sceneNames } from './landScenes';
import { trackOut } from './trackRules';

/** A set piece: a standing sprite of the land's hold sheet (`src/art/assault/<hold>/sprites.webp`, by its name in the atlas). */
export interface RimPiece {
  name: string;
  scale: number;
  /** Px from the tile's middle. */
  dx: number;
  dy: number;
  /** A light it gives (its colour, how far up the piece it sits in px, how far its pool reaches in tiles). */
  light?: { colour: number; up: number; reach: number };
  /** It sways (growth), or drifts and breathes (mist, a wisp). */
  sway?: boolean;
  drift?: boolean;
  /** Mirrored (a fence that runs along the other edge). */
  flip?: boolean;
}

/** One column of the rim: where it stands (outside the board), how high, what it is made of, and what stands on it. */
export interface RimTile {
  u: number;
  v: number;
  h: number;
  role: Role;
  /** The tile it is painted as (its ground, for the painter's marks: water has ripples). */
  ground?: Tile['ground'];
  pieces: RimPiece[];
  /** On a near edge (below the board, in front of it). */
  near: boolean;
  /** Which ring out from the board (0 is beside it), and how solid it is drawn (the outer rings of open water thin away into the
   *  backdrop, so the rim has no hard outer edge). */
  ring: number;
  alpha: number;
}

/** How a land's rim lies: what stands on it, and what its ground is, are its scenes' (`landScenes.ts`). */
export interface RimSpec {
  /** How many columns deep along the two near edges (only a land of water has any there); the two far ones have three. */
  near: number;
  /** A walled land: a wall rises behind the ledge its things stand on, over the board's highest edge by the first of these, no more than the second and its own unevenness. */
  rise?: [number, number];
  /** What the near edges are. */
  role: Role;
  /** The colour of a wall's torches (a walled land only); warm fire unless given. */
  torch?: number;
  /** A wash laid over the rim's liquid, by ring (the mire's water is murky green, darker further out). */
  tones?: string[];
}
const OPEN: RimSpec = { near: 0, role: 'ground' };
export const RIMS: Record<Area, RimSpec> = {
  highlands: OPEN, forest: OPEN, snow: OPEN, desert: OPEN, volcano: OPEN, plains: OPEN, autumn: OPEN, graveyard: OPEN, ruins: OPEN, temple: OPEN, shrine: OPEN, warcamp: OPEN, oasis: OPEN,
  // (the caves, the crypt and the forge: walls along the back and the side, so the board sits inside)
  crystal: { near: 0, rise: [8, 12], role: 'outcrop' },
  dungeon: { near: 0, rise: [7, 8], role: 'outcrop', torch: 0x70e8c8 },
  forge: { near: 0, rise: [7, 8], role: 'outcrop' },
  // (THE FALL: a curtain wall along both far sides)
  keep: { near: 0, rise: [7, 7], role: 'high' },
  keepAfire: { near: 0, rise: [6, 7], role: 'high' },
  // (the mire: open water all round; the board is an island in it)
  swamp: { near: 3, role: 'water', tones: ['rgba(26,104,88,0.62)', 'rgba(16,78,72,0.7)', 'rgba(10,56,58,0.78)', 'rgba(6,40,46,0.85)'] },
};

/** A wall's torches: one about every this many columns along a far edge. */
export const TORCH_EVERY = 3;
/** The most set pieces a rim carries (half of what it did before MAP-SENSE), and the most that give light. */
export const RIM_PIECES_MAX = 60;
export const RIM_LIGHTS_MAX = 10;

const LIGHT_WARM = 0xffa040;
const LIGHT_WISP = 0x9affd0;
const LIGHT_LAVA = 0xff7a30;

/** What the mire's near sides carry: only what lies low, a hash of the column says which (most carry none). Beside the board, lilies flat on the
 *  water; further out reeds and a wisp or two. */
function nearPieces(b: Board, u: number, v: number, ring: number): RimPiece[] {
  const salt = (b.seed & 0xffff) + 301;
  // (in beds: a smooth noise says where things grow, the hash what)
  if (noise(u + 9, v + 9, 2.8, salt + 3) < 0.55) return [];
  const r = hash(u + 40, v + 40, salt);
  const jx = Math.round((hash(u + 40, v + 40, salt + 9) - 0.5) * 14);
  if (ring === 0) return r < 0.5 ? [{ name: 'waterFlowers', scale: 0.8, dx: jx, dy: 0 }] : [];
  if (r < 0.3) return [{ name: 'waterFlowers', scale: 0.9, dx: jx, dy: 0 }];
  if (r < 0.62) return [{ name: 'reeds1', scale: 0.75, dx: jx, dy: 2, sway: true }];
  if (r < 0.72) return [{ name: 'waterProp14', scale: 0.7, dx: jx, dy: -8, drift: true, light: { colour: LIGHT_WISP, up: 8, reach: 1.1 } }];
  return [];
}

/** The names a land's rim can carry (the tests check each against the land's sheet). */
export const rimNames = (area: Area): string[] => sceneNames(area);

/** MAP-SENSE: the level top of a walled land's walls: over the board's highest edge tile by the least the land's wall rises. */
export function wallTop(b: Board): number {
  let top = 0;
  for (let u = 0; u < b.w; u++) top = Math.max(top, b.tiles[u].h);
  for (let v = 0; v < b.d; v++) top = Math.max(top, b.tiles[v * b.w].h);
  return top + (RIMS[b.area].rise?.[0] ?? 0);
}

/** A land's rim for a board: every column outside it, back to front. Empty for a land with none, for an army's road (it has its own
 *  land beside it) and for a field too big to be a battlefield. */
export function rimOf(b: Board): RimTile[] {
  const spec = RIMS[b.area];
  if (!spec || b.w * b.d > 400 || b.tiles.some((t) => t.scene)) return [];
  const { w, d } = b;
  const salt = b.seed & 0xffff;
  const tiles: RimTile[] = [];
  const edgeH = (u: number, v: number) => b.tiles[Math.max(0, Math.min(d - 1, v)) * w + Math.max(0, Math.min(w - 1, u))].h;
  let lights = 0;
  // (MAP-SENSE: each land's scenes stand on it, `landScenes.ts`: its ground level by stretches, not choppy, and its track running on)
  const plan = PLANS[b.area];
  const track = plan.track ? trackOut(b) : -1;
  const level = (u: number, v: number) => {
    // (the board's edge beside it, taken over three tiles each way: the middle one of the seven)
    const hs: number[] = [];
    for (let k = -3; k <= 3; k++) hs.push(v < 0 && u >= 0 ? edgeH(u + k, 0) : u < 0 && v >= 0 ? edgeH(0, v + k) : edgeH(k < 0 ? -k : 0, k > 0 ? k : 0));
    return hs.sort((x, y) => x - y)[3];
  };
  const add = (t: Omit<RimTile, 'ground'>) => {
    let ps = t.pieces;
    if (ps.some((p) => p.light) && lights >= RIM_LIGHTS_MAX) ps = ps.map(({ light, ...p }) => (void light, p));
    lights += ps.filter((p) => p.light).length;
    const liquid = t.role === 'water' || t.role === 'deep' || t.role === 'lava';
    tiles.push({ ...t, pieces: ps, ground: liquid ? (t.role as Tile['ground']) : undefined });
  };
  const far = 3;
  for (let v = -far; v < d + spec.near; v++)
    for (let u = -far; u < w + spec.near; u++) {
      if (u >= 0 && v >= 0) continue;
      const ring = Math.max(-1 - u, -1 - v);
      const cell = sceneAt(b, u, v, track);
      const role = cell.role ?? plan.floor[ring];
      const edge = edgeH(u, v);
      const walled = !!spec.rise && ring > 0;
      let h: number;
      if (walled) h = wallTop(b) + (ring - 1) + (plan.rough ? Math.round(noise(u + 20, v + 20, 2.2, salt + 5) * 4) : 0);
      else if (plan.sunk?.[ring] && (role === 'water' || role === 'lava')) h = 0;
      else if (u === track && v < 0) h = edge;
      // (a scene's ground stands level; over the board's own edge no more than its rise and a step)
      else h = Math.max(0, Math.min(edge + plan.rise[ring] + 1, level(u, v) + plan.rise[ring]) - (role === 'water' ? 1 : 0));
      // (the outermost row lies in a little haze, and where nothing stands on it its edge is broken)
      if (!spec.rise && ring === 2 && !cell.pieces.length && role !== 'path' && noise(u + 31, v + 17, 1.7, salt + 77) < 0.42) continue;
      add({ u, v, h, role, pieces: cell.pieces, near: false, ring, alpha: !spec.rise && ring === 2 ? 0.82 : 1 });
    }
  // the near edges (a land of water only): beyond the last row and the last column, below the board, thinning away
  const nearAt = (u: number, v: number, ring: number) => {
    const out = spec.near - 1 - ring;
    if (out === 0 && noise(u + 31, v + 17, 1.7, salt + 77) < 0.45) return;
    add({ u, v, h: 0, role: spec.role, pieces: nearPieces(b, u, v, ring), near: true, ring, alpha: out === 0 ? 0.4 : out === 1 ? 0.72 : 1 });
  };
  for (let ring = 0; ring < spec.near; ring++) {
    for (let u = 0; u < w + ring + 1; u++) nearAt(u, d + ring, ring);
    for (let v = 0; v < d + ring; v++) nearAt(w + ring, v, ring);
  }
  // back to front, as the board is drawn
  return tiles.sort((x, y) => x.u + x.v - (y.u + y.v) || x.u - y.u);
}

/** Which row out the wall stands in: (MAP-SENSE) behind the ledge at its foot where the land's things stand. */
const wallAt = -2;
/** The torches on a wall's face that looks onto the board: one about every `TORCH_EVERY` columns along each far edge, at two heights
 *  in turn (low, near the floor, to light it; and higher up the rock). Each is where it hangs (the board tile it stands behind, which
 *  edge, and how many steps up the wall from that tile). */
export const TORCH_UPS: readonly number[] = [1.6, 4.4];
export function wallTorches(b: Board): { u: number; v: number; edge: 'v' | 'u'; up: number }[] {
  const spec = RIMS[b.area];
  if (!spec?.rise || b.w * b.d > 400 || b.tiles.some((t) => t.scene)) return [];
  const salt = (b.seed & 0xffff) + 811;
  const out: { u: number; v: number; edge: 'v' | 'u'; up: number }[] = [];
  const start = Math.floor(hash(1, 2, salt) * TORCH_EVERY);
  let k = 0;
  // (a wall lower than the high torch takes the low one)
  const up = () => TORCH_UPS[spec.rise![0] >= 6 ? k++ % 2 : 0];
  for (let u = start; u < b.w; u += TORCH_EVERY) out.push({ u, v: wallAt, edge: 'v', up: up() });
  for (let v = (start + 1) % TORCH_EVERY; v < b.d; v += TORCH_EVERY) out.push({ u: wallAt, v, edge: 'u', up: up() });
  return out;
}

/** The colour of a wall torch's light: warm fire, or the land's own (the crypt's lamps burn cold). */
export const TORCH_LIGHT = LIGHT_WARM;
export const torchLight = (area: Area): number => RIMS[area].torch ?? TORCH_LIGHT;

// ---- dressing on the board's own tiles ----------------------------------------------------------------------------------------------

/** A small thing standing on one of the board's own tiles, at its back corner (behind whoever stands there). */
export interface Dressing {
  i: number;
  piece: RimPiece;
}

/** The dressing a land lays on its own tiles: reeds and lilies on the mire's water. Never on a trap or a strike's tile, and low: a
 *  fighter standing in the water shows over it. */
export function dressingOf(b: Board): Dressing[] {
  if (b.w * b.d > 400 || b.tiles.some((t) => t.scene)) return [];
  const salt = (b.seed & 0xffff) + 517;
  const out: Dressing[] = [];
  if (b.area !== 'swamp') return out;
  b.tiles.forEach((t, i) => {
    if (t.trap || t.risk || t.bridge) return;
    const u = i % b.w;
    const v = Math.floor(i / b.w);
    const r = hash(u, v, salt);
    const back = r < 0.5 ? -14 : 14;
    if (t.ground === 'water' && r < 0.6) out.push({ i, piece: { name: 'reeds1', scale: 0.7, dx: back, dy: -5, sway: true } });
    else if (t.ground === 'water' && r < 0.85) out.push({ i, piece: { name: 'waterFlowers', scale: 0.55, dx: back * 0.6, dy: 3 } });
    else if (t.ground === 'deep' && r < 0.5) out.push({ i, piece: { name: 'waterFlowers', scale: 0.7, dx: Math.round((r - 0.25) * 30), dy: 2 } });
    else if (t.ground === 'deep' && r < 0.75) out.push({ i, piece: { name: 'waterPlants', scale: 0.7, dx: back * 0.5, dy: 2, sway: true } });
  });
  return out;
}

/** The lands whose lowest open ground lies wet (looks only: it is drawn as the land's shore, with standing water lying on it; to the
 *  rules it is plain ground). */
export const WET_LOW: readonly Area[] = ['swamp'];
/** Whether a tile is one of a wet land's lowest: at the board's lowest open height, plain ground. */
export function wetLow(b: Board, i: number): boolean {
  if (!WET_LOW.includes(b.area)) return false;
  const t = b.tiles[i];
  if (t.ground || t.rock || t.wall || t.barrel || t.brazier || t.bridge || t.scene || t.trap) return false;
  let low = Infinity;
  for (const x of b.tiles) if (!x.ground && !x.rock && !x.wall && !x.scene) low = Math.min(low, x.h);
  return t.h === low;
}

// ---- light --------------------------------------------------------------------------------------------------------------------------

export interface LandLight {
  /** How dark the land lies under its own roof or sky (the dark layer's alpha, 0 to 1) and in what colour. */
  dark: number;
  colour: number;
}

/** The lands that are dark, lit by their own lights. The alpha is capped by `MAX_DARK`: under it a hero and a dark foe still stand out
 *  from the ground (the test holds the same contrast rule the floors pass). */
export const LAND_LIGHT: Partial<Record<Area, LandLight>> = {
  crystal: { dark: 0.4, colour: 0x0a0824 },
  dungeon: { dark: 0.32, colour: 0x06081a },
  forge: { dark: 0.3, colour: 0x140804 },
  // (the graveyard lies under a dusk of its own, lighter than a roof's)
  graveyard: { dark: 0.24, colour: 0x060a14 },
  // (THE FALL: night in an open ward, and the light of the fires)
  keep: { dark: 0.36, colour: 0x060c20 },
  keepAfire: { dark: 0.28, colour: 0x160604 },
  // (the mire is not darkened: its ground sits just lighter than a hero, and any dark over it brings the two together)
};
export const MAX_DARK = 0.42;

/** One light on the board: where (in tiles, fractions allowed, and how high), its colour, and how far its pool reaches (in tiles). */
export interface LightSpot {
  u: number;
  v: number;
  h: number;
  colour: number;
  reach: number;
  kind: 'torch' | 'lava' | 'magic';
}

/** Every light of a board: its wall torches and its rim's glowing pieces, braziers, lava and coals, shrines, wards and totems. */
export function lightsOf(b: Board, rim: readonly RimTile[] = rimOf(b)): LightSpot[] {
  const out: LightSpot[] = [];
  const w = b.w;
  for (const t of wallTorches(b)) {
    const edge = b.tiles[Math.max(0, t.v) * w + Math.max(0, t.u)];
    out.push({ u: t.u + (t.edge === 'u' ? 0.5 : 0), v: t.v + (t.edge === 'v' ? 0.5 : 0), h: edge.h + t.up, colour: torchLight(b.area), reach: t.up > 2 ? 2.4 : 3.3, kind: 'torch' });
  }
  for (const r of rim) for (const p of r.pieces) if (p.light) out.push({ u: r.u, v: r.v, h: r.h, colour: p.light.colour, reach: p.light.reach, kind: 'magic' });
  for (const r of rim) if (r.role === 'lava' && r.ring === 0 && (r.u + r.v) % 2 === 0) out.push({ u: r.u, v: r.v, h: r.h, colour: LIGHT_LAVA, reach: 1.6, kind: 'lava' });
  b.tiles.forEach((t, i) => {
    const at = { u: i % w, v: Math.floor(i / w), h: t.h };
    if (t.brazier) out.push({ ...at, colour: LIGHT_WARM, reach: 2.4, kind: 'torch' });
    else if (t.ground === 'lava' || t.ground === 'coals') out.push({ ...at, colour: 0xff7a30, reach: 1.5, kind: 'lava' });
    else if (t.ground === 'shrine') out.push({ ...at, colour: 0x90ffe0, reach: 1.8, kind: 'magic' });
    else if (t.trap === 'ward' || t.trap === 'totem') out.push({ ...at, colour: t.trap === 'ward' ? 0xaa82ff : 0xe6963c, reach: 1.3, kind: 'magic' });
  });
  return out;
}

// ---- daylight, cold light and underglow ---------------------------------------------------------------------------------------------

/** The lands under an open sky: on a clear day the sun lies on them and the shadows of clouds drift across (how many at once). */
export const CLOUDS: Partial<Record<Area, number>> = { highlands: 2, plains: 2, forest: 1, desert: 1, oasis: 1, autumn: 2, ruins: 2, temple: 1, warcamp: 2, snow: 1 };
/** How long a cloud's shadow takes to cross the board (ms), and how dark it lies. */
export const CLOUD_CROSS_MS = 42000;
export const CLOUD_DARK = 0.12;
/** The clouds over a board in a weather: only on a clear day; one fewer on a battery saver (reduced motion holds them where they lie). */
export const cloudsFor = (area: Area, weather: string, saver: boolean): number => (weather === 'clear' ? Math.max(0, (CLOUDS[area] ?? 0) - (saver ? 1 : 0)) : 0);

/** A wash of light over a whole land: the snows' cold light, the dunes' and the oasis's heat, the ashlands' red glow from below (which
 *  breathes). Weak: a tint, never a veil (`WASH_MAX`). Not at night or in fog, which have their own light. */
export interface LandWash {
  colour: number;
  alpha: number;
  /** Laid over (a tint) or added (a glow); a glow from below is strongest at the board's foot. */
  mode: 'tint' | 'glow';
  below?: boolean;
}
export const LAND_WASH: Partial<Record<Area, LandWash>> = {
  snow: { colour: 0xa8c8ff, alpha: 0.07, mode: 'tint' },
  desert: { colour: 0xffd070, alpha: 0.06, mode: 'glow' },
  oasis: { colour: 0xffe090, alpha: 0.05, mode: 'glow' },
  volcano: { colour: 0xff4a18, alpha: 0.1, mode: 'glow', below: true },
  keepAfire: { colour: 0xff5a20, alpha: 0.1, mode: 'glow' },
  shrine: { colour: 0xc8a0ff, alpha: 0.05, mode: 'glow' },
};
export const WASH_MAX = 0.1;
/** OWNER-LIST C: how far (world px) the sky's wash reaches above the board's far row, for the trees, rocks and set pieces standing there. */
export const WASH_ABOVE = 140;
export const washFor = (area: Area, weather: string): LandWash | null => (weather === 'night' || weather === 'fog' ? null : LAND_WASH[area] ?? null);

/** The share of a wet land's lowest tiles with a puddle standing on them (looks only: to the rules it is plain ground), and whether a
 *  tile has one. */
export const PUDDLE_SHARE = 0.65;
export const puddleOn = (b: Board, i: number): boolean => wetLow(b, i) && hash(i % b.w, Math.floor(i / b.w), (b.seed & 0xffff) + 933) < PUDDLE_SHARE;

/** A dark land's dark as a tint (what multiplying a picture by it does is near what laying the dark over it does): the walls take it
 *  this way, so the dark layer need only cover the board's floor. White for a land that is not dark. */
export function darkTint(area: Area): number {
  const spec = LAND_LIGHT[area];
  if (!spec) return 0xffffff;
  const a = Math.min(MAX_DARK, spec.dark);
  const ch = (shift: number) => Math.round(255 * (1 - a) + ((spec.colour >> shift) & 255) * a);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}
/** How far past the board's own tiles the dark layer reaches (tiles): the walls beyond are darkened by `darkTint` instead. */
export const DARK_MARGIN = 1;

/** OWNER-LIST C ("weird shade blocks"): where a board lies on the screen, for a layer laid over all of it (the dark of a dark land, the
 *  sky's wash). `project` is the board's own projection (`at`, through its frame), the board's four corners `margin` tiles out are
 *  taken at the height `top` and at the ground (`foot` px lower still): the box round all eight, and the outline round them (the board's
 *  floor and its near sides). Every corner is taken, not two named ones: a section lying a quarter turn round puts other corners at
 *  its left and right, and a box from two fixed corners shrank to a strip as wide as the board's length less its width, a block of
 *  shade over one stripe of the board. Pure. */
export function boardOutline(b: { w: number; d: number }, project: (u: number, v: number, h: number) => [number, number], margin: number, top: number, foot = 0): { x0: number; y0: number; x1: number; y1: number; shape: [number, number][] } {
  const pts: [number, number][] = [];
  for (const [u, v] of [[-margin, -margin], [b.w + margin, -margin], [b.w + margin, b.d + margin], [-margin, b.d + margin]] as const) {
    pts.push(project(u, v, top));
    const [x, y] = project(u, v, 0);
    pts.push([x, y + foot]);
  }
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), shape: hull(pts) };
}

/** The convex hull of some points, round the edge in order (Andrew's monotone chain). */
function hull(pts: [number, number][]): [number, number][] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: [number, number][]) => {
    const out: [number, number][] = [];
    for (const q of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
      out.push(q);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half([...p].reverse())];
}
