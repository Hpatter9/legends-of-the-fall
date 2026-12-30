// THE FALL (docs/notes/the-fall.md; the owner: a new save's first fight is one you are meant to lose): the night the last keep but one went down.
// Three waves under another king, before the player has one: a handsome win, a close one, and the Lich King, who cannot be beaten. The fight is
// the game's own (the same heroes, blows, spells and Eidolon); this holds it to its script, so it ends the same way whatever the player does or
// does not do, and can never stop:
//   1  the four are too strong to fall, and what is left of the dead goes down faster the longer it takes;
//   2  no hero falls, though all come near it; an ultimate fills, then the king's mana comes, each used for the player if left; then it is won;
//   3  the War Horn, blown for the player if left: the field is cleared; the dead rise again and do not stop, and the heroes fall one after
//      another on a clock of their own, lives and all, within `LAST_STAND_MS`.
// Only a fight with `Battle.fall` reads any of it, so every other fight plays as it did. No randomness of its own.
//
// Pure rules: no Pixi, no DOM.

import { addUnit, startBattle, unitAt, type Battle, type BattleEvent, type Unit } from './battle';
import { standable, tileAt, type Area } from './board';
import { fallenHeroes, raiseFree } from './lives';
import { orderUltimate } from './orders';
import { ultFull } from './heroKits';
import { castSpell, MANA_MAX } from './spells';
import { UNITS } from './units';

/** The run's mode. */
export type FallMode = { kind: 'fall' };
export const FALL_WAVES = 3;
export const isFall = (run: { mode?: { kind: string } } | undefined): boolean => run?.mode?.kind === 'fall';

/** The four who hold the wall (five before PARTY-FOUR): the one with a second copy to merge in the second wave, and the one whose ultimate is taught. */
export const FALL_PARTY = ['paladin', 'samurai', 'lightningMage', 'seraph'] as const;
export const FALL_TWIN = 'samurai';
export const FALL_ULT = 'lightningMage';
/** The one who stands alone at the end. */
export const FALL_LAST = 'paladin';
export const FALL_SPELL = 'boneSpear';
export const FALL_EIDOLON = 'aurelan';
/** The king who falls: the Gilded Necromancer, keeper of the graves (the owner: "this king should be one we can unlock later, not one of the first
 *  three"). The dead take him here; the Undead Legion's first clear frees him, and his quest wins him (`kingsOwned.ts`). */
export const FALL_KING = 'gilded_necromancer';
export const FALL_LEVEL = 60;
export const FALL_GRADE = 3;
export const FALL_LIVES = 3;
export const FALL_SEED = 1207;
export const FALL_LAND: Area = 'keep';

const BANDS: readonly (readonly string[])[] = [
  ['skeleton', 'skeleton', 'spearman', 'skeleton', 'spearman', 'skeleton', 'boneVolley'],
  ['boneCaptain', 'skeleton', 'spearman', 'skeleton', 'spearman', 'boneVolley', 'skeleton', 'boneVolley', 'spearman'],
  ['lichKing', 'skeleton', 'spearman', 'spearman', 'skeleton', 'boneVolley', 'skeleton', 'spearman', 'boneVolley', 'skeleton', 'spearman'],
];
/** Every foe the Fall puts on the board (for the sheets to be ready). */
export const FALL_FOES: readonly string[] = [...new Set(BANDS.flat())];
const HP = [7, 34, 26];
const ATK = [1.2, 3.4, 3.6];

/** The times (ms of the fight). */
export const FALL_MS = {
  /** Wave 1: from here the heroes' blows grow; wave 1 is over by `W1_MOST` come what may. */
  W1_RAMP: 11_000, W1_MOST: 32_000,
  /** Wave 2: when the ultimate fills; how long each deed waits for the player; from a deed to the next. */
  ULT_AT: 4000, WAIT: 11_000, NEXT: 2600, CLOSE_MOST: 14_000,
  /** Wave 3: when the horn is offered, how long it waits (the page blows it before this), the still after the light, and the last stand. */
  HORN_AT: 2500, HORN_WAIT: 24_000, STILL: 2600, RISE_EVERY: 550, FIRST_FALL: 4500, FALL_EVERY: 2600, FORCE: 1300, REVIVE: 1500,
  /** Once the lives are spent: from one hero down for good to the next, and how long the last stands alone. */
  GOOD_EVERY: 3300, ALONE: 4600,
  /** The dead come for the king: how long he kneels among them before it is over, and how often each takes a step. */
  TAKEN: 3800, CLOSE_IN: 500,
  /** From one ultimate used to the next one ready. */
  TURN: 1500,
} as const;
export const LAST_STAND_MS = 38_000;
/** As many of the dead as stand at once in the last stand. */
const HORDE = 13;

/** Where the script stands. `ask` is the deed now wanted of the player. */
export interface FallState {
  wave: 1 | 2 | 3;
  ask?: 'ult' | 'spell' | 'horn';
  /** When the deed was asked, and the last one done. */
  asked?: number;
  did?: number;
  /** Wave 2: the ultimate and the spell are done, and since when it may be won. */
  ult?: boolean;
  spell?: boolean;
  close?: number;
  /** Wave 3: the light has cleared the field; the dead are up; the next fall, and who is to fall. */
  cleared?: number;
  risen?: number;
  nextRise?: number;
  nextFall?: number;
  doomed?: { id: number; at: number };
  /** The last of them down: the king's end began. */
  taken?: number;
  /** Whose ultimate is ready (one at a time), and when the last was used. */
  turn?: number;
  turned?: number;
  /** Where the dead lay, to rise from. */
  graves?: { u: number; v: number; def: string }[];
}

/** A hero of the four (not what one calls up). */
const own = (u: Unit): boolean => u.side === 'hero' && u.owner === undefined && u.id !== 0 && !UNITS[u.def]?.summon;
const party = (b: Battle): Unit[] => b.units.filter((u) => u.alive && own(u));
const foes = (b: Battle): Unit[] => b.units.filter((u) => u.alive && u.side === 'foe');
const king = (u: Unit): boolean => u.def === 'lichKing';

/** Where along the foes' edge the gate stands (the page's own wall is built to it: `trackRules.ts`). */
export const GATE_U = 3;
const fromGate = (p: { u: number; v: number }): number => Math.abs(p.u - GATE_U) + p.v * 1.4;

/** The wave's fight. */
export function fallStage(run: { stage: number }): Battle {
  const wave = Math.max(1, Math.min(FALL_WAVES, run.stage)) as 1 | 2 | 3;
  const i = wave - 1;
  const b = startBattle(FALL_SEED + i * 7, BANDS[i], {
    area: wave === 3 ? 'keepAfire' : FALL_LAND,
    layout: 'plain',
    foes: { hp: HP[i], atk: ATK[i] },
    ...(wave > 1 ? { boss: wave === 3 ? { hp: 6, atk: 1.6, size: 1.5 } : { hp: 1.4, atk: 1.1, size: 1.2 } } : {}),
    ...(wave === 3 ? { lives: FALL_LIVES } : {}),
  });
  // (a ward's floor: level, and nothing on it)
  const h = 2;
  b.board.tiles = b.board.tiles.map((t) => ({ h, deco: t.deco }));
  // (they come in by the gate: the nearest tiles to it, the one who leads them before it)
  const spots: { u: number; v: number }[] = [];
  for (let v = 0; v < 4; v++) for (let u = 0; u < b.board.w; u++) spots.push({ u, v });
  spots.sort((x, y) => fromGate(x) - fromGate(y) || x.v - y.v || x.u - y.u);
  const band = b.units.filter((u) => u.side === 'foe');
  band.forEach((u, k) => Object.assign(u, wave > 1 && k === 0 ? { u: GATE_U, v: 1 } : spots.filter((p) => wave === 1 || p.u !== GATE_U || p.v !== 1)[wave > 1 ? k - 1 : k]));
  b.fall = { wave };
  b.reviveMs = FALL_MS.REVIVE;
  b.spells.mana = 0;
  b.spells.rate = 0;
  return b;
}

/** A blow of the Fall as it lands: what the script lets it do. A fighter held up by it takes the whole blow and stands where it was held. */
export function fallHurt(b: Battle, by: Unit, to: Unit, dmg: number): number {
  const s = b.fall!;
  if (to.side === 'foe') {
    if (s.wave === 1) dmg = Math.round(dmg * (1 + Math.max(0, b.t - FALL_MS.W1_RAMP) / 4000));
    if (s.wave === 2 && s.close !== undefined) dmg = Math.round(dmg * (2 + (b.t - s.close) / 2500));
    // (the second wave is not won before its two deeds are done: its last four hold on)
    const held = s.wave === 2 && s.close === undefined && foes(b).length <= 4 ? 0.12 : s.wave === 3 && king(to) ? 0.6 : 0;
    return held ? hold(to, dmg, held) : dmg;
  }
  if (!own(to) || by === to) return own(to) ? hold(to, dmg, 0.1) : dmg;
  if (s.wave === 1) return hold(to, dmg, 0.6);
  if (s.wave === 2) return hold(to, dmg, 0.13);
  if (s.doomed?.id === to.id) return Math.max(dmg, to.hp);
  return hold(to, dmg, s.risen === undefined ? 0.45 : 0.16);
}
const hold = (to: Unit, dmg: number, share: number): number => {
  const floor = Math.max(1, Math.round(to.maxHp * share));
  if (to.hp - dmg < floor) to.hp = floor + dmg;
  return dmg;
};

/** Each tick, before anyone acts. */
export function tickFall(b: Battle, out: BattleEvent[]): void {
  const s = b.fall!;
  if (s.wave < 3) for (const u of fallenHeroes(b)) raiseFree(b, u, 0.3, out);
  oneReady(b, s);
  if (s.wave === 1) {
    if (b.t >= FALL_MS.W1_MOST) fellAll(b, out, foes(b));
  } else if (s.wave === 2) craft(b, s, out);
  else last(b, s, out);
}

function craft(b: Battle, s: FallState, out: BattleEvent[]): void {
  const waited = b.t - (s.asked ?? 0);
  if (!s.ult) {
    const who = party(b).find((u) => u.def === FALL_ULT);
    if (b.t < FALL_MS.ULT_AT) return;
    if (s.ask !== 'ult') {
      s.ask = 'ult';
      s.asked = b.t;
      if (who) who.charge2 = 100;
      return;
    }
    if (!who || !ultFull(who) || waited > FALL_MS.WAIT + 6000) {
      s.ult = true;
      s.did = b.t;
      s.ask = s.asked = undefined;
    } else if (waited >= FALL_MS.WAIT && who.ultOrder === undefined) orderUltimate(b, who.id);
    return;
  }
  if (!s.spell) {
    if (b.t - s.did! < FALL_MS.NEXT) return;
    if (s.ask !== 'spell') {
      s.ask = 'spell';
      s.asked = b.t;
      b.spells.mana = MANA_MAX;
      return;
    }
    if ((b.log ?? []).some((e) => e.kind === 'spell') || waited > FALL_MS.WAIT + 3000) {
      s.spell = true;
      s.did = b.t;
      s.ask = s.asked = undefined;
      s.close = b.t + 1200;
    } else if (waited >= FALL_MS.WAIT) {
      const at = thick(b);
      if (at) castSpell(b, FALL_SPELL, at.u, at.v);
    }
    return;
  }
  if (b.t - s.close! > FALL_MS.CLOSE_MOST) fellAll(b, out, foes(b));
}
/** The foe with the most foes in its column (the spear goes down the whole of it). */
function thick(b: Battle): Unit | undefined {
  const fs = foes(b);
  const near = (x: Unit) => fs.filter((y) => y.u === x.u).length;
  return fs.sort((x, y) => near(y) - near(x) || x.id - y.id)[0];
}

function last(b: Battle, s: FallState, out: BattleEvent[]): void {
  if (s.cleared === undefined) {
    if (b.t >= FALL_MS.HORN_AT && s.ask !== 'horn') {
      s.ask = 'horn';
      s.asked = b.t;
    }
    // (the light has struck, all of it; or nobody ever blew the horn)
    const struck = b.eidolon?.called !== undefined && !b.eidolon.next?.length;
    if (!struck && b.t < FALL_MS.HORN_AT + FALL_MS.HORN_WAIT) return;
    s.ask = s.asked = undefined;
    s.cleared = b.t;
    s.graves = b.units.filter((u) => u.side === 'foe' && !king(u)).map((u) => ({ u: u.u, v: u.v, def: u.def }));
    fellAll(b, out, foes(b).filter((u) => !king(u)));
    return;
  }
  if (s.risen === undefined) {
    if (b.t - s.cleared < FALL_MS.STILL) return;
    s.risen = s.nextRise = b.t;
    s.nextFall = b.t + FALL_MS.FIRST_FALL;
    b.spells.rate = 1;
  }
  if (b.t >= s.nextRise! && foes(b).length < HORDE + 1) {
    // (the first of them all at once, then one after another, as fast as they are cut down)
    for (let n = b.t === s.risen ? 5 : 1; n > 0; n--) riseOne(b, s);
    s.nextRise = b.t + FALL_MS.RISE_EVERY;
  }
  const up = party(b);
  if (!up.length) {
    if (b.lives && b.lives.left > 0 && b.t - s.risen < LAST_STAND_MS) return;
    // (nobody is left: the dead come for the king)
    s.taken ??= b.t;
    b.spells.mana = b.spells.rate = 0;
    if ((b.t - s.taken) % FALL_MS.CLOSE_IN === 0) closeIn(b);
    return;
  }
  const over = b.t - s.risen >= LAST_STAND_MS;
  if (over && b.lives) b.lives.left = 0;
  if (s.doomed && !up.some((u) => u.id === s.doomed!.id)) s.doomed = undefined;
  if (!s.doomed && (over || b.t >= s.nextFall!)) {
    // (the shield of them all stands last)
    const who = [...up].sort((x, y) => Number(x.def === FALL_LAST) - Number(y.def === FALL_LAST) || x.hp / x.maxHp - y.hp / y.maxHp || x.id - y.id)[0];
    s.doomed = { id: who.id, at: b.t };
    s.nextFall = b.t + ((b.lives?.left ?? 0) > 1 ? FALL_MS.FALL_EVERY : up.length === 2 ? FALL_MS.ALONE : FALL_MS.GOOD_EVERY);
  }
  // (nothing struck the one whose hour it is: the Lich King does)
  if (s.doomed && b.t - s.doomed.at >= (over ? 200 : FALL_MS.FORCE)) {
    const who = up.find((u) => u.id === s.doomed!.id);
    if (who) fellAll(b, out, [who], b.units.find(king));
  }
}

/** One of the dead stands again where one lay, or at the board's far edge. */
function riseOne(b: Battle, s: FallState): void {
  const free = (at: { u: number; v: number }) => standable(tileAt(b.board, at.u, at.v)) && !unitAt(b, at.u, at.v);
  const g = s.graves!;
  let spot = g.find(free);
  if (spot) g.push(...g.splice(g.indexOf(spot), 1));
  else {
    // (none left to rise: more come in by the gate)
    const by: { u: number; v: number }[] = [];
    for (let v = 0; v < b.board.d; v++) for (let u = 0; u < b.board.w; u++) if (free({ u, v })) by.push({ u, v });
    const at = by.sort((x, y) => fromGate(x) - fromGate(y))[0];
    if (at) spot = { ...at, def: 'skeleton' };
  }
  if (!spot) return;
  const x = addUnit(b, spot.def === 'boneCaptain' ? 'skeleton' : spot.def, spot.u, spot.v, { hp: HP[2], atk: ATK[2] });
  x.facing = 1;
  x.busyUntil = b.t + 700;
}

/** One ultimate ready at a time, so there is one thing to see to: none before it is taught, none while another deed is asked, and in the last
 *  stand each in turn, the next a moment after the last was used. */
function oneReady(b: Battle, s: FallState): void {
  const up = party(b);
  if (s.risen !== undefined) {
    const now = up.find((u) => u.id === s.turn);
    if (s.turn !== undefined && (!now || !ultFull(now))) {
      s.turn = undefined;
      s.turned = b.t;
    }
    if (s.turn === undefined && b.t - Math.max(s.risen, s.turned ?? 0) >= FALL_MS.TURN) {
      const next = [...up].filter((u) => u.id !== s.doomed?.id).sort((x, y) => (y.charge2 ?? 0) - (x.charge2 ?? 0) || x.id - y.id)[0];
      if (next) {
        next.charge2 = 100;
        s.turn = next.id;
      }
    }
  }
  for (const u of up) if (u.id !== s.turn && !(s.ask === 'ult' && u.def === FALL_ULT)) u.charge2 = Math.min(u.charge2 ?? 0, 30);
}

/** The dead walk to where the king kneels, behind the middle of the heroes' edge. */
function closeIn(b: Battle): void {
  const to = { u: (b.board.w - 1) / 2, v: b.board.d };
  const far = (p: { u: number; v: number }) => Math.max(Math.abs(p.u - to.u), Math.abs(p.v - to.v)) + (Math.abs(p.u - to.u) + Math.abs(p.v - to.v)) / 100;
  for (const x of foes(b).sort((p, q) => far(p) - far(q) || p.id - q.id)) {
    const way = [[-1, 0], [0, 1], [1, 0], [0, -1]].map(([du, dv]) => ({ u: x.u + du, v: x.v + dv })).filter((p) => far(p) < far(x) && standable(tileAt(b.board, p.u, p.v)) && !unitAt(b, p.u, p.v)).sort((p, q) => far(p) - far(q))[0];
    if (!way) continue;
    x.step = { u: x.u, v: x.v, h: tileAt(b.board, x.u, x.v)!.h, at: b.t, ms: FALL_MS.CLOSE_IN };
    Object.assign(x, way);
    x.facing = way.u > x.step.u ? 0 : way.v > x.step.v ? 1 : way.u < x.step.u ? 2 : 3;
    x.busyUntil = b.t + FALL_MS.CLOSE_IN;
    x.movedAt = b.t;
  }
}

/** Down they go, the way a last blow takes anyone. */
function fellAll(b: Battle, out: BattleEvent[], who: readonly Unit[], by?: Unit): void {
  for (const u of who) {
    const dmg = u.hp;
    u.hp = 0;
    u.alive = false;
    u.diedAt = b.t;
    u.step = u.swing = u.cast = undefined;
    out.push({ kind: 'hit', by: by?.id ?? u.id, to: u.id, dmg, heavy: true, splash: true, killed: true, src: 'skill' });
  }
}

/** Whether the wave is over, and how: the first two are always won, the third always lost. */
export function fallEnd(b: Battle): 'won' | 'lost' | null {
  if (b.fall!.wave < 3) return foes(b).length ? null : 'won';
  const at = b.fall!.taken;
  return at !== undefined && b.t - at >= FALL_MS.TAKEN ? 'lost' : null;
}
