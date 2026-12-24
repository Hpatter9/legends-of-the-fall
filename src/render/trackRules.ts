// MAP-SENSE: where a board's worn track runs, shared by the floor (`floorRules.ts`) and the land beyond the board (`landRimRules.ts`), which
// each read the other's file. Pure.

import { DIRS, RAMP, canStep, standable, type Board } from '../sim/board';
import { mixSeed, Rng } from '../sim/rng';
import { GATE_U } from '../sim/theFall';
import { roadTrack } from './roadScenes';

const kept = new WeakMap<Board, { at: number; path: Set<number> }>();
/** The parts of a board the track depends on, as one number: a board changed in the fight (ice broken, a barrel gone) walks its track again. */
const stamp = (b: Board): number => b.tiles.reduce((n, t, i) => (Math.imul(n, 31) + t.h * 7 + (t.ground ? t.ground.length : 0) + (standable(t) ? 0 : 100 + i)) | 0, b.seed | 0);

/** The worn track across a board (looks only): the cheapest walk, for a fighter that climbs one level, from the middle of the heroes' edge
 *  to the middle of the foes' and out, wandering a little by a side stream of the seed (`0xf100a`). The tiles' indices; empty on an army's
 *  old road (it has its own track, `Tile.trail`) and on a board no such walk crosses. */
export function pathOf(b: Board): Set<number> {
  const at = stamp(b);
  const had = kept.get(b);
  if (had?.at === at) return had.path;
  const path = walk(b);
  kept.set(b, { at, path });
  return path;
}

/** The tile of the foes' edge the track leaves by (its u), or -1. */
export function trackOut(b: Board): number {
  for (const i of pathOf(b)) if (i < b.w) return i;
  return -1;
}

function walk(b: Board): Set<number> {
  const out = new Set<number>();
  // (an army's road has the one track the whole way: `roadScenes.ts`)
  if (b.road) return roadTrack(b);
  if (b.tiles.some((t) => t.scene || t.trail || t.paved)) return out;
  const { w, d } = b;
  // (THE FALL: a keep has a runner laid straight from its gate)
  if (b.area === 'keep' || b.area === 'keepAfire') {
    for (let v = 0; v < d; v++) out.add(v * w + GATE_U);
    return out;
  }
  const rng = new Rng(mixSeed(b.seed, 0xf100a));
  // (each tile's own extra cost, so the track wanders; ground that is not plain earth costs more, so it keeps to dry land; and the edge
  //  rows cost a little more to walk along, so it leaves the board where it comes to it)
  const extra = b.tiles.map((t, i) => rng.next() * 1.5 + (t.ground ? 3 : 0) + (Math.floor(i / w) === 0 ? 2 : 0));
  const pick = (v: number): number => {
    const mid = Math.floor(w / 2) + rng.int(-1, 1);
    for (let k = 0; k < w; k++) for (const u of [mid + k, mid - k]) if (u >= 0 && u < w && standable(b.tiles[v * w + u])) return v * w + u;
    return -1;
  };
  const from = pick(d - 1);
  const to = pick(0);
  if (from < 0 || to < 0) return out;
  const cost = new Float64Array(w * d).fill(Infinity);
  const prev = new Int32Array(w * d).fill(-1);
  const done = new Uint8Array(w * d);
  cost[from] = 0;
  for (;;) {
    let i = -1;
    for (let k = 0; k < w * d; k++) if (!done[k] && cost[k] < Infinity && (i < 0 || cost[k] < cost[i])) i = k;
    if (i < 0 || i === to) break;
    done[i] = 1;
    for (const [du, dv] of DIRS) {
      const u = (i % w) + du;
      const v = Math.floor(i / w) + dv;
      if (u < 0 || v < 0 || u >= w || v >= d) continue;
      const j = v * w + u;
      const step = canStep(b.tiles[i], b.tiles[j], RAMP);
      if (step === null) continue;
      const c = cost[i] + step + extra[j];
      if (c < cost[j]) {
        cost[j] = c;
        prev[j] = i;
      }
    }
  }
  if (cost[to] === Infinity) return out;
  for (let i = to; i >= 0; i = prev[i]) out.add(i);
  return out;
}
