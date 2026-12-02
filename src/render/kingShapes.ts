// KING-FIRST art (docs/notes/king-first-art.md): the release of each of the 45 new king's spells is a shape of its own, as the first 35
// spells' are (`signatures.ts`, the test of different release geometry). Each is a layout of the spell's own painting: where its copies stand
// (a polygon, a star, a line across the way, a column, an arc, a zigzag, a grid, a spiral, a cross, a wave, rays), how many, how far out, how
// they move (still, rising, falling, flying out, drawn in, spinning, swelling) and in what order they come. Pure data: `signatureFx.ts` draws.

export type KingPattern = 'poly' | 'star' | 'line' | 'column' | 'arc' | 'zig' | 'grid' | 'spiral' | 'cross' | 'xcross' | 'wave' | 'rays';
export type KingMotion = 'still' | 'rise' | 'fall' | 'out' | 'in' | 'spin' | 'swell';
export type KingOrder = 'seq' | 'together' | 'reverse' | 'outward';

export interface KingGeo {
  pat: KingPattern;
  n: number;
  /** How far out, in px at size 1. */
  r: number;
  motion: KingMotion;
  order: KingOrder;
  /** A turn of the whole layout (radians). */
  turn?: number;
}

const g = (pat: KingPattern, n: number, r: number, motion: KingMotion, order: KingOrder, turn = 0): KingGeo => ({ pat, n, r, motion, order, turn });

/** The 45 shapes, by name; each names its spell. */
export const KING_GEOS = {
  kgBash: g('poly', 3, 26, 'out', 'together'),
  kgSpear: g('zig', 4, 70, 'still', 'seq'),
  kgPikes: g('line', 5, 64, 'rise', 'outward'),
  kgIronSkin: g('column', 4, 54, 'swell', 'seq'),
  kgUnbroken: g('star', 10, 46, 'spin', 'together'),
  kgEmber: g('wave', 5, 60, 'still', 'seq'),
  kgHearth: g('poly', 6, 40, 'rise', 'seq', 0.5),
  kgCinders: g('grid', 9, 40, 'fall', 'seq'),
  kgLeap: g('arc', 7, 50, 'out', 'reverse'),
  kgPhoenix: g('rays', 8, 52, 'rise', 'outward'),
  kgInferno: g('cross', 9, 44, 'rise', 'outward'),
  kgHaze: g('spiral', 8, 42, 'swell', 'seq'),
  kgSunspark: g('xcross', 5, 30, 'out', 'together'),
  kgViper: g('zig', 6, 54, 'in', 'seq'),
  kgRadiance: g('poly', 8, 56, 'out', 'together', 0.39),
  kgDawn: g('arc', 9, 66, 'rise', 'seq'),
  kgIceShard: g('line', 3, 30, 'fall', 'together'),
  kgFrostArmour: g('poly', 5, 34, 'still', 'seq', 0.63),
  kgHail: g('grid', 9, 48, 'fall', 'reverse'),
  kgMendFrost: g('spiral', 10, 50, 'rise', 'reverse'),
  kgGlacier: g('line', 7, 76, 'still', 'outward'),
  kgZero: g('star', 12, 70, 'in', 'together'),
  kgSpark: g('rays', 4, 34, 'out', 'seq'),
  kgSquall: g('wave', 7, 70, 'fall', 'seq'),
  kgStatic: g('xcross', 9, 44, 'spin', 'outward'),
  kgSpray: g('arc', 5, 40, 'swell', 'together'),
  kgBallLightning: g('column', 3, 30, 'spin', 'seq'),
  kgEye: g('poly', 12, 74, 'in', 'seq'),
  kgThornDart: g('zig', 3, 40, 'out', 'reverse'),
  kgRosewater: g('star', 6, 36, 'rise', 'seq'),
  kgBriar: g('wave', 9, 80, 'rise', 'outward'),
  kgMantle: g('poly', 7, 46, 'spin', 'seq'),
  kgWilt: g('spiral', 6, 56, 'in', 'together'),
  kgGarden: g('cross', 5, 60, 'swell', 'together'),
  kgMoonbeam: g('column', 6, 70, 'fall', 'reverse'),
  kgFallingStar: g('rays', 6, 60, 'fall', 'seq'),
  kgGravity: g('spiral', 12, 74, 'in', 'reverse'),
  kgComet: g('line', 4, 48, 'out', 'seq'),
  kgTimeSlip: g('star', 8, 54, 'spin', 'reverse'),
  kgEclipse: g('poly', 4, 62, 'swell', 'reverse', 0.785),
  kgGraveBolt: g('xcross', 4, 24, 'rise', 'seq'),
  kgBoneSpear: g('column', 5, 40, 'out', 'outward'),
  kgDeathMark: g('cross', 4, 30, 'in', 'seq'),
  kgCorpseBurst: g('grid', 9, 56, 'out', 'outward'),
  kgArmy: g('arc', 11, 84, 'rise', 'outward'),
} as const satisfies Record<string, KingGeo>;
export type KingShape = keyof typeof KING_GEOS;
export const KING_SHAPES = Object.keys(KING_GEOS) as KingShape[];

/** Where the copies of a shape stand, round a middle (px at size 1; y is the ground's, squashed by half as the board is). */
export function geoPoints(geo: KingGeo, dir: { x: number; y: number }): { x: number; y: number }[] {
  const { pat, n, r } = geo;
  const turn = geo.turn ?? 0;
  const out: { x: number; y: number }[] = [];
  const at = (a: number, d: number) => out.push({ x: Math.cos(a + turn) * d, y: Math.sin(a + turn) * d * 0.5 });
  const across = { x: -dir.y, y: dir.x };
  const span = (i: number) => (n === 1 ? 0 : (i / (n - 1)) * 2 - 1);
  for (let i = 0; i < n; i++) {
    switch (pat) {
      case 'poly': at((i / n) * Math.PI * 2, r); break;
      case 'star': at((i / n) * Math.PI * 2, i % 2 ? r * 0.45 : r); break;
      case 'line': out.push({ x: across.x * span(i) * r, y: across.y * span(i) * r * 0.5 }); break;
      case 'column': out.push({ x: 0, y: -(i / Math.max(1, n - 1)) * r }); break;
      case 'arc': at(Math.PI + (i / Math.max(1, n - 1)) * Math.PI, r); break;
      case 'zig': out.push({ x: dir.x * (i / n) * r + across.x * (i % 2 ? 10 : -10), y: (dir.y * (i / n) * r + across.y * (i % 2 ? 10 : -10)) * 0.5 }); break;
      case 'grid': out.push({ x: ((i % 3) - 1) * r * 0.6, y: (Math.floor(i / 3) - 1) * r * 0.3 }); break;
      case 'spiral': at(i * 1.1, (r * (i + 1)) / n); break;
      case 'cross': { const arm = i % 4; const d = (Math.floor(i / 4) + 1) * (r / Math.ceil(n / 4)); out.push({ x: [d, 0, -d, 0][arm], y: [0, d, 0, -d][arm] * 0.5 }); break; }
      case 'xcross': { const arm = i % 4; const d = (Math.floor(i / 4) + 1) * (r / Math.ceil(n / 4)) * 0.7; out.push({ x: [d, -d, -d, d][arm], y: [d, d, -d, -d][arm] * 0.5 }); break; }
      case 'wave': out.push({ x: dir.x * span(i) * r + across.x * Math.sin(i * 1.4) * 14, y: (dir.y * span(i) * r + across.y * Math.sin(i * 1.4) * 14) * 0.5 }); break;
      case 'rays': at((i / n) * Math.PI * 2, r * (0.5 + 0.5 * ((i * 7) % 3) / 2)); break;
    }
  }
  return out;
}

/** In which order the copies come (their delays, ms), by the shape's order. */
export function geoDelays(geo: KingGeo, pts: readonly { x: number; y: number }[], step = 55): number[] {
  const d = pts.map((p) => Math.hypot(p.x, p.y * 2));
  const far = Math.max(1, ...d);
  return pts.map((_, i) => {
    switch (geo.order) {
      case 'together': return 0;
      case 'seq': return i * step;
      case 'reverse': return (pts.length - 1 - i) * step;
      case 'outward': return Math.round((d[i] / far) * step * 4);
    }
  });
}
