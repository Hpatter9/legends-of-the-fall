// ROAD-BOONS (docs/notes/road-boons.md): the Boons the old Calamity left without a home, found again on the Long Road. After each stretch's
// mid-boss (stage 5 of every ten) a road run is offered three of them, for the rest of that run: the Eidolons' hoards (eighteen, `relicSets.ts`)
// and the Storied Boons (five, `relics.ts`; the Crown of the First King is a kept relic now). The run events stay off everywhere
// (`RUN_EVENTS`): this offer is not one of them, and no other mode has it.
//
// The draw is the old one (`pickRelic`: a hoard's Boon as often as a Common, a Storied one a third as often), with a hoard whose Eidolon the
// save has bound at twice the weight (about 1.5 times as often among the three offered; its echo works only for a bound Eidolon, RELICS-3), from the Boons the run does not hold yet, on the
// road's own side stream (the same road for everyone: the stretch decides it, never the run's own seed). Pure: no Pixi, no DOM, no clock.

import { GREAT_RELIC_IDS, pickRelic, RELICS } from './relics';
import { SET_RELICS, setOf } from './relicSets';
import { Rng, mixSeed } from './rng';
import { ROAD_SEED } from './road';
import type { Run } from './run';
import type { Meta } from './meta';

/** The offer's switch (on: the road's mid-bosses offer Boons; `roadSave.ts`). */
export { ROAD_BOONS } from './roadSave';
import { LONG_ROAD, ROAD_BOONS } from './roadSave';

/** The road stage within a stretch whose win brings the offer: its mid-boss. */
export const BOON_STAGE = 5;
/** Boons offered at once. */
export const BOON_PICKS = 3;
/** How much heavier a hoard's Boon weighs in the draw when its Eidolon is bound (the echo's own Eidolon). */
export const BOUND_WEIGHT = 2;
const SALT = 0xb0057;

/** The Boons the road can offer: every hoard's three and the Storied ones. */
export const ROAD_BOON_IDS: readonly string[] = [...Object.keys(SET_RELICS), ...GREAT_RELIC_IDS];

/** Whether a Boon is one of the road's. */
export const isRoadBoon = (id: string): boolean => ROAD_BOON_IDS.includes(id);

/** The pool a run draws from: the road's Boons it does not hold, a bound Eidolon's hoard listed `BOUND_WEIGHT` times. */
export function boonPool(held: readonly string[] = [], bound: readonly string[] = []): string[] {
  const out: string[] = [];
  for (const id of ROAD_BOON_IDS) {
    if (held.includes(id)) continue;
    const e = setOf(id)?.eidolon;
    const n = e && bound.includes(e) ? BOUND_WEIGHT : 1;
    for (let i = 0; i < n; i++) out.push(id);
  }
  return out;
}

/** Three Boons (fewer when fewer are left) for stretch `leg`, none the run holds, on the road's own stream. */
export function drawBoons(leg: number, held: readonly string[] = [], bound: readonly string[] = []): string[] {
  const rng = new Rng(mixSeed(ROAD_SEED, SALT, leg));
  const got: string[] = [];
  let pool = boonPool(held, bound);
  while (got.length < BOON_PICKS && pool.length) {
    const id = pickRelic(() => rng.next(), pool);
    got.push(id);
    pool = pool.filter((x) => x !== id);
  }
  return got;
}

/** Whether a road run has just won its stretch's mid-boss (the run has moved on to the stage after it). */
export const boonDue = (run: Pick<Run, 'mode' | 'stage' | 'over' | 'cleared'>): boolean =>
  ROAD_BOONS.on && LONG_ROAD.on && run.mode?.kind === 'road' && !run.over && !run.cleared && run.stage === BOON_STAGE + 1;

/**
 * At a road mid-boss's win: lay the offer on the run (`Run.boons`), drawn for its stretch. Nothing in any other mode or at any other stage,
 * and nothing when the run holds every Boon. Returns the offer.
 */
export function offerBoons(run: Run, bound: readonly string[] = []): string[] | undefined {
  if (!boonDue(run) || run.mode?.kind !== 'road') return undefined;
  const ids = drawBoons(run.mode.leg, run.relics ?? [], bound);
  run.boons = ids.length ? ids : undefined;
  return run.boons;
}

/** Take one of the offer (it joins the run's Boons and the save's found list), or none (`null`: Skip). The offer is gone either way.
 *  Returns the Boon taken. */
export function takeBoon(run: Run, meta: Pick<Meta, 'longRoad'> | undefined, id: string | null): string | undefined {
  const offer = run.boons ?? [];
  run.boons = undefined;
  if (!id || !offer.includes(id) || !RELICS[id]) return undefined;
  (run.relics ??= []).includes(id) || run.relics.push(id);
  if (meta) noteFound(meta, id);
  return id;
}

/** Mark a Boon found on the save (the codex's Boons). */
export function noteFound(meta: Pick<Meta, 'longRoad'>, id: string): void {
  if (!isRoadBoon(id)) return;
  const road = (meta.longRoad ??= { best: 0, paid: 0 });
  const found = (road.boons ??= []);
  if (!found.includes(id)) found.push(id);
}

/** The Boons the save has found. */
export const boonsFoundOf = (meta: Pick<Meta, 'longRoad'>): readonly string[] => meta.longRoad?.boons ?? [];

/** The bot's pick (the balance tools and the reach): the first offered, which the draw already weighs. */
export const autoBoon = (run: Pick<Run, 'boons'>): string | null => run.boons?.[0] ?? null;
