// MAP-SENSE (docs/notes/map-sense.md): a battlefield's ground put in order, so the land reads as a place. `makeBoard` rolls its shapes, its
// puddles, its tall growth and its boulders each from its own stream and none knows of the others: a pool of one tile by itself, a tuft
// here and a tuft there, a boulder in the open, a single tile a step up. This puts what was rolled where it makes sense, and adds nothing:
//
// - HEIGHTS: a tile a step or two off, when nearly all its neighbours stand at one height, takes theirs.
// - WATER, ICE, LAVA: what lay in scraps lies together, a body of three tiles at least: water in the lowest hollow near by, level, with
//   its bank round it, and off the board's near edges; a ford lies level with its river. Too little to make a body is dry ground.
// - TALL GROWTH: in thickets of three or more, near where it was, by water, a wall, a boulder or the board's edge.
// - BOULDERS: at the foot of what they fell from, or against each other.
//
// Heights and ground are the fight's, so this is a rule behind its own switch (off for the recorded fights); it draws from no stream at all
// (every choice is the nearest and lowest, ties by a hash of the seed), and `boardOk` is held after every step. Pure.

import { boardOk, DEPLOY_ROWS, DIRS, LAVA_LANDS, standable, type Board, type Ground, type Tile } from './board';
import { mixSeed } from './rng';

/** The switch: with it off every board is as `makeBoard` left it. Each part has its own, so each can be measured by itself
 *  (`node tools/map-sense/heroes.mjs`). Water, ice and tall growth are gathered; the heights, the boulders and the lava are built but off,
 *  by their measure: the first two move single heroes the most, and lava gathered made the ashlands 2.6 points harder (docs/notes/map-sense.md). */
export const LAND_SENSE = { on: true, levels: false, water: true, lava: false, tall: true, rocks: false };
/** The same for an army's road (its big map, `scenario.ts`; the Long Road's stretches are fought on them too), behind a switch of its own:
 *  ice, tall growth and lava on the road's own tiles lie in bodies. The rivers, the arenas and every height are left as planned. A run
 *  keeps the road it began on (`Run.roadSense`), so the switch and `lava` are read only as a run begins. */
export const ROAD_SENSE = { on: true, lava: false };
/** How a run's road is put in order: as it was planned, its ice and growth gathered, or its lava with them. */
export type RoadSense = 0 | 1 | 2;
export const roadSenseNow = (): RoadSense => (!ROAD_SENSE.on ? 0 : ROAD_SENSE.lava ? 2 : 1);
/** The fewest tiles a body of water, ice or lava, or a thicket, is made of. */
export const BODY_MIN = 3;
/** How far from where it was rolled a thing may be moved (tiles, walked). */
export const SHIFT = 3;

const plain = (t: Tile): boolean => standable(t) && !t.ground && !t.bridge && !t.trap && !t.perch && !t.ramp && !t.scene;

/** Put a board's ground in order (in place). Returns whether anything was done. */
export function senseLand(b: Board): boolean {
  if (!LAND_SENSE.on || b.w * b.d > 400 || b.tiles.some((t) => t.scene) || !boardOk(b)) return false;
  if (LAND_SENSE.levels) levelOdd(b);
  if (LAND_SENSE.water) {
    fords(b);
    for (const kind of ['water', 'ice'] as const) gather(b, kind);
  }
  if (LAND_SENSE.lava) gather(b, 'lava');
  if (LAND_SENSE.tall) gather(b, 'tall');
  if (LAND_SENSE.rocks) settleRocks(b);
  return true;
}

/** Put one section of an army's road in order (in place, before its hazards are laid). */
export function senseRoad(b: Board, how: RoadSense): void {
  if (!how) return;
  for (const kind of ['ice', 'tall'] as const) gather(b, kind);
  if (how > 1) gather(b, 'lava', true);
}

const at = (b: Board, i: number): [number, number] => [i % b.w, Math.floor(i / b.w)];
/** The tiles beside one (its four sides). */
function beside(b: Board, i: number): number[] {
  const [u, v] = at(b, i);
  return DIRS.flatMap(([du, dv]) => (u + du >= 0 && v + dv >= 0 && u + du < b.w && v + dv < b.d ? [(v + dv) * b.w + u + du] : []));
}
const round = (b: Board, i: number): number[] => {
  const [u, v] = at(b, i);
  const out: number[] = [];
  for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) if ((du || dv) && u + du >= 0 && v + dv >= 0 && u + du < b.w && v + dv < b.d) out.push((v + dv) * b.w + u + du);
  return out;
};
/** Do a thing to the board, and undo it if somebody could no longer walk everywhere. */
function tryOn(b: Board, tiles: number[], go: () => void): boolean {
  const was = tiles.map((i) => ({ ...b.tiles[i] }));
  go();
  if (boardOk(b)) return true;
  tiles.forEach((i, k) => {
    const t = b.tiles[i] as unknown as Record<string, unknown>;
    for (const key of Object.keys(t)) delete t[key];
    Object.assign(t, was[k]);
  });
  return false;
}

/** A tile off by itself takes the height most of what is round it stands at (never water's own bed, a stair or a perch). */
function levelOdd(b: Board): void {
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (let i = 0; i < b.tiles.length; i++) {
      const t = b.tiles[i];
      if (t.ground === 'deep' || t.bridge || t.perch || t.ramp) continue;
      const count = (list: number[]): [number, number] => {
        const n = new Map<number, number>();
        for (const j of list) if (b.tiles[j].ground !== 'deep') n.set(b.tiles[j].h, (n.get(b.tiles[j].h) ?? 0) + 1);
        let best: [number, number] = [t.h, 0];
        for (const [h, k] of n) if (k > best[1] || (k === best[1] && Math.abs(h - t.h) < Math.abs(best[0] - t.h))) best = [h, k];
        return best;
      };
      const sides = beside(b, i);
      const [h, n] = count(sides);
      const near = round(b, i);
      const [h8, n8] = count(near);
      const want = h !== t.h && n >= Math.max(2, sides.length - 1) ? h : h8 !== t.h && Math.abs(h8 - t.h) === 1 && n8 >= Math.ceil(near.length * 0.62) ? h8 : t.h;
      if (want !== t.h && tryOn(b, [i], () => (t.h = want))) moved = true;
    }
    if (!moved) break;
  }
}

/** A ford's shallows lie level with the river they cross, not a step over it. */
function fords(b: Board): void {
  if (LAVA_LANDS.includes(b.area)) return; // (the deep there is lava: a puddle beside it is no ford)
  b.tiles.forEach((t, i) => {
    if (t.ground !== 'water') return;
    const river = beside(b, i).map((j) => b.tiles[j]).find((n) => n.ground === 'deep');
    if (river && t.h > river.h) tryOn(b, [i], () => (t.h = river.h));
  });
}

/** The bodies of one ground: tiles of it that touch (an army's road: the river's own tiles, and the land beside the road, are none of them). */
function bodies(b: Board, kind: Ground): number[][] {
  const out: number[][] = [];
  const seen = new Set<number>();
  const of = (i: number) => b.tiles[i].ground === kind && !b.tiles[i].stream && !b.tiles[i].scene;
  for (let s = 0; s < b.tiles.length; s++) {
    if (seen.has(s) || !of(s)) continue;
    const body = [s];
    seen.add(s);
    for (let k = 0; k < body.length; k++) for (const j of beside(b, body[k])) if (!seen.has(j) && of(j)) (seen.add(j), body.push(j));
    out.push(body);
  }
  return out;
}

const apart = (b: Board, i: number, j: number): number => {
  const [u, v] = at(b, i);
  const [x, y] = at(b, j);
  return Math.abs(u - x) + Math.abs(v - y);
};
const rowOf = (b: Board, i: number) => Math.floor(i / b.w);
/** Which part of the field a tile lies in: the foes' rows, the middle, the heroes' rows (nothing is moved from one to another). */
const part = (b: Board, i: number): number => (rowOf(b, i) < DEPLOY_ROWS ? 0 : rowOf(b, i) >= b.d - DEPLOY_ROWS ? 2 : 1);

/** Bring a ground's scraps together: those that lie near each other in one part of the field become one body, where such a thing would lie
 *  (`keepLevel`: no height is moved, so a liquid's body lies on tiles of one height). */
function gather(b: Board, kind: 'water' | 'ice' | 'lava' | 'tall', keepLevel = false): void {
  const deepLava = LAVA_LANDS.includes(b.area);
  // (a ford, or shallows on a river's or a lake's edge, is where it belongs)
  const found = bodies(b, kind).filter((body) => !body.some((i) => beside(b, i).some((j) => b.tiles[j].ground === 'deep' && !(kind === 'water' && deepLava))));
  const groups: number[][] = [];
  for (const body of found) {
    const g = groups.find((g) => part(b, g[0]) === part(b, body[0]) && g.some((i) => body.some((j) => apart(b, i, j) <= SHIFT + 1)));
    if (g) g.push(...body);
    else groups.push([...body]);
  }
  for (const g of groups) {
    const liquid = kind === 'water' || kind === 'lava';
    // (a scrap of one tile or two: growth and ice fill out to a body; water and lava that are too little are left out)
    const size = liquid ? (g.length < 2 ? 0 : Math.max(BODY_MIN, g.length)) : Math.max(BODY_MIN, g.length);
    const was = g.map((i) => b.tiles[i]);
    for (const t of was) delete t.ground;
    if (!size) continue;
    // (nowhere better: a body stays as it was rolled, a scrap goes)
    const back = () => { for (const body of found) if (body.length >= BODY_MIN && g.includes(body[0])) for (const i of body) b.tiles[i].ground = kind; };
    const spot = site(b, kind, g, size, keepLevel);
    if (!spot) {
      back();
      continue;
    }
    const low = Math.min(...spot.map((i) => b.tiles[i].h));
    const lay = () => {
      for (const i of spot) {
        b.tiles[i].ground = kind;
        delete b.tiles[i].bush;
        if (liquid) b.tiles[i].h = low;
      }
    };
    // (what lies on the ground stops nobody: only a height moved can)
    const laid = spot.every((i) => !liquid || b.tiles[i].h === low) ? (lay(), true) : tryOn(b, spot, lay);
    if (!laid) back();
  }
}

/** The best place for a body of `size` tiles near where its scraps lay: grown tile by tile from each tile near by, the one that costs least. */
function site(b: Board, kind: Ground, from: number[], size: number, keepLevel: boolean): number[] | null {
  const home = part(b, from[0]);
  const liquid = kind === 'water' || kind === 'lava';
  // (worked out once a search: how far each tile is from the nearest of the scraps, and whether it may be built on)
  const far = b.tiles.map((_, i) => from.reduce((n, j) => Math.min(n, apart(b, i, j)), Infinity));
  const may = b.tiles.map((t, i) => far[i] <= SHIFT && part(b, i) === home && plain(t));
  const ok = (i: number) => may[i];
  const nearEdge = (i: number) => { const [u, v] = at(b, i); return u === b.w - 1 || v === b.d - 1; };
  const farEdge = (i: number) => i % b.w === 0 || i < b.w;
  let best: number[] | null = null;
  let least = Infinity;
  for (let s = 0; s < b.tiles.length; s++) {
    if (!ok(s)) continue;
    const h = b.tiles[s].h;
    const body = [s];
    while (body.length < size) {
      // (compact: the next tile is the one that touches the most of it, and for water the nearest its level)
      let next = -1;
      let score = -Infinity;
      for (const i of body)
        for (const j of beside(b, i)) {
          if (body.includes(j) || !ok(j) || (liquid && Math.abs(b.tiles[j].h - h) > (keepLevel ? 0 : 1))) continue;
          const touch = beside(b, j).filter((k) => body.includes(k)).length;
          const sc = touch * 2 - Math.abs(b.tiles[j].h - h) * 3 - (liquid && nearEdge(j) ? 4 : 0) + ((mixSeed(b.seed, 0x5e75e, j) >>> 0) % 100) / 200;
          if (sc > score) (score = sc), (next = j);
        }
      if (next < 0) break;
      body.push(next);
    }
    if (body.length < Math.min(size, BODY_MIN)) continue;
    const low = Math.min(...body.map((i) => b.tiles[i].h));
    let cost = body.reduce((n, i) => n + far[i], 0) / body.length;
    cost += (size - body.length) * 2;
    if (liquid) {
      const bank = new Set(body.flatMap((i) => beside(b, i)).filter((j) => !body.includes(j)));
      // (its bank must hold it: every tile of it lower than the water costs dear; and it does not lie on the board's near edges)
      for (const j of bank) if (b.tiles[j].h < low) cost += 5;
      for (const i of body) cost += (nearEdge(i) ? 6 : 0) + (b.tiles[i].h - low) * 1.5;
    } else if (kind === 'tall') {
      // (growth keeps to the edges of things)
      const held = body.filter((i) => farEdge(i) || nearEdge(i) || beside(b, i).some((j) => { const t = b.tiles[j]; return !!t.rock || !!t.wall || t.ground === 'water' || t.ground === 'deep' || t.h > b.tiles[i].h + 1; })).length;
      cost += (1 - held / body.length) * 3;
    } else cost += body.reduce((n, i) => n + Math.abs(b.tiles[i].h - h), 0);
    if (cost < least) (least = cost), (best = body);
  }
  return liquid && least > 9 ? null : best;
}

/** A boulder out in the open is moved to the foot of a height it could have come down from, or against another, if there is one near. */
function settleRocks(b: Board): void {
  const held = (i: number, but: number) => beside(b, i).some((j) => j !== but && (b.tiles[j].h >= b.tiles[i].h + 2 || !!b.tiles[j].rock || !!b.tiles[j].wall));
  for (let i = 0; i < b.tiles.length; i++) {
    const t = b.tiles[i];
    if (!t.rock || held(i, -1)) continue;
    const spots = b.tiles.map((_, j) => j).filter((j) => part(b, j) === 1 && plain(b.tiles[j]) && apart(b, i, j) <= SHIFT && held(j, i));
    spots.sort((x, y) => apart(b, i, x) - apart(b, i, y) || x - y);
    for (const j of spots) if (tryOn(b, [i, j], () => { delete t.rock; b.tiles[j].rock = true; delete b.tiles[j].bush; })) break;
  }
}
