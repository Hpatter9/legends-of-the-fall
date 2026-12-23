// DUCHESS-EIDOLON (docs/notes/duchess-eidolon.md, "The Old Road"): the walk up the hill, a quest battle's `climb` rule (`questRules.ts`). The guest the heroes protect does not
// fight: she walks from their rows to the far edge of the field, round whoever stands in her way, and waits when every way is barred. Badly hurt, she stops
// once a wave to get her breath, and goes on. The wave is won when she reaches the top, lost if she falls (`ruleEnd`). Her health is a share of
// the heroes' own, so the walk is as hard for a party of any level. Pure rules, no random numbers: she goes the cheapest way by the board alone.

import { stepTo, type Battle, type BattleEvent, type Unit } from './battle';
import { isBoss } from './foes';
import { walkFrom, firstStep } from './path';
import { UNITS } from './units';

/** The words' moments on the way (the page shows each once a try). */
export type ClimbBeat = 'out' | 'struck' | 'stopped' | 'on' | 'half' | 'boss' | 'top';

export interface Climb {
  /** The row she is walking to (the farthest she can reach), and the one she set out from. */
  top: number;
  from: number;
  /** She has stopped for breath until then; she does so once a wave. */
  rest?: number;
  rested?: true;
  told: ClimbBeat[];
}

export const CLIMB = {
  /** Under this share of her health she stops, for this long, and gets this share of it back. */
  REST_AT: 0.35,
  REST_MS: 4000,
  REST_HEAL: 0.25,
  /** How often she looks again for a way when there is none. */
  WAIT_MS: 300,
  /** The last tiles: within this many rows of the top. */
  NEAR: 3,
  /** The boss is on the road above her: within this many tiles. */
  BOSS_NEAR: 6,
};

/** She sets out: her health set by the heroes' (`share` of their mean), and the farthest row she can walk to. */
export function startClimb(b: Battle, me: Unit, share: number): void {
  const heroes = b.units.filter((x) => x.side === 'hero' && x.alive && x !== me && x.owner === undefined && !UNITS[x.def]?.summon);
  if (heroes.length) me.maxHp = me.hp = Math.max(1, Math.round((share * heroes.reduce((a, h) => a + h.maxHp, 0)) / heroes.length));
  const open = walkFrom(b.board, me, UNITS[me.def].jump, new Set(), 'hero');
  let top = me.v;
  open.cost.forEach((c, i) => {
    if (c < Infinity) top = Math.min(top, Math.floor(i / b.board.w));
  });
  b.climb = { top, from: me.v, told: [] };
}

/** Whether she has reached the top. */
export function climbed(b: Battle): boolean {
  const me = b.units.find((x) => x.id === b.guard);
  return !!me?.alive && me.v <= b.climb!.top;
}

/** Her turn: a step up the hill, a wait, or her breath. */
export function climbOn(b: Battle, me: Unit, out: BattleEvent[]): void {
  const c = b.climb!;
  const tell = (what: ClimbBeat): void => {
    if (c.told.includes(what)) return;
    c.told.push(what);
    out.push({ kind: 'climb', by: me.id, what });
  };
  tell('out');
  if (me.hp < me.maxHp) tell('struck');
  if (bossNear(b, me)) tell('boss');
  if (c.rest !== undefined) {
    if (b.t < c.rest) return void (me.busyUntil = c.rest);
    c.rest = undefined;
    const amount = Math.min(me.maxHp - me.hp, Math.round(me.maxHp * CLIMB.REST_HEAL));
    me.hp += amount;
    if (amount > 0) out.push({ kind: 'heal', to: me.id, amount });
    tell('on');
  } else if (!c.rested && me.hp < me.maxHp * CLIMB.REST_AT) {
    c.rested = true;
    c.rest = me.busyUntil = b.t + CLIMB.REST_MS;
    tell('stopped');
    return;
  }
  const w = b.board.w;
  const taken = new Set(b.units.filter((x) => x.alive && x !== me).map((x) => x.v * w + x.u));
  const walk = walkFrom(b.board, me, UNITS[me.def].jump, taken, 'hero');
  // (the farthest row she can get to now, the shortest way: ties by the tile's place, so the walk is the same every time)
  let goal = -1;
  walk.cost.forEach((cost, i) => {
    if (cost === Infinity) return;
    const v = Math.floor(i / w);
    const best = goal < 0 ? Infinity : Math.floor(goal / w);
    if (v < best || (v === best && cost < walk.cost[goal])) goal = i;
  });
  const next = goal < 0 || Math.floor(goal / w) >= me.v ? null : firstStep(walk, goal);
  me.step = undefined;
  if (next === null) me.busyUntil = b.t + CLIMB.WAIT_MS;
  else stepTo(b, me, next, out);
  if ((c.from - me.v) * 2 >= c.from - c.top) tell('half');
  if (me.v - c.top <= CLIMB.NEAR) tell('top');
}

/** Whether the wave's boss stands on the road near her. */
export function bossNear(b: Battle, me: Unit): boolean {
  return b.units.some((x) => x.alive && x.side === 'foe' && isBoss(x.def) && Math.max(Math.abs(x.u - me.u), Math.abs(x.v - me.v)) <= CLIMB.BOSS_NEAR);
}
