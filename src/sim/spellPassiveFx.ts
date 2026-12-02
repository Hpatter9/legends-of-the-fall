// KING-FIRST 9, the spell passives in the fight (the words and the unlocks are `spellPassives.ts`; docs/notes/king-first-9.md). A spell cast
// with a passive chosen goes here first (`passiveCast`): the passive plays the spell its own way in place of the usual. What a passive leaves to
// come (an echo, a march, burning ground, a pool of shield) is kept in `Battle.spells.pv`, made by the first such cast, and run each tick
// (`tickPassives`); what it leaves on a fighter is `Unit.pv`, read by the blow's hooks (`passiveHooks.ts`). A fight with no passive cast never
// comes here, so it plays as it always has. Deterministic: no stream is drawn; every choice is by place, health and id.

import { standable, tileAt } from './board';
import { CHARGE_MAX, mendUnit } from './abilities';
import { apart, defOf, hurt, unitAt, wayTo, type Battle, type BattleEvent, type Unit } from './battle';
import { AIL, bleedFor, burnFor, chillFor, cleanse, curseFor, hasAil, poisonFor, stunFor, ward, weakFor } from './ailments';
import { raiseWall, wallAt } from './toolkit/walls';
import { displace, moveMany } from './toolkit/move';
import { passiveHooks, type Later, type PassiveState, type Zone } from './passiveHooks';
import {
  BASH_POWER, BULWARK_MS, EMBER_POWER, HEAL_SHARE, INFERNO_MS, INFERNO_POWER, KING, kingStrike, LANCE_POWER, LEAP_POWER,
  METEOR_MS, METEOR_POWER, PIKE_POWER, QUAKE_LOW, QUAKE_POWER, RADIANCE_MS, RADIANCE_SHARE, RALLY_MS, RALLY_MULT, SHIELD_MS, SHIELD_SHARE,
  SHOWER_GAP, SHOWER_POWER, SMITE_POWER, SPARK_POWER, SPEAR_POWER, SUNBEAM_POWER, VENOM_POWER, VIPER_POWER, type SpellId,
} from './spells';

type At = { u: number; v: number };
/** What `castSpell` hands a passive: the events, the spell's strength, its Enhancement, and the wall it had laid out. */
export interface CastCtx {
  ev: BattleEvent[];
  pot: number;
  top: boolean;
  wallTiles: At[];
}

/* -------------------------------------------------------------- the numbers */

/** Each passive's numbers, by its key (`spell:n`). */
export const PV = {
  chargeBack: 2, holdBash: 1.5, march: 1.6, fearMs: 5000, fear: 0.65, fearCharge: 20, rallyToMe: 1.6, lastStand: 1.1, lastStandEach: 0.2, rolling: 1.4, rollingMs: 4000, ringMs: 4000, hedgePow: 40, formationEach: 0.1,
  formationMax: 0.5, reflexMs: 6000, rearguard: 0.75, fissure: 1.6, crackMs: 6000, aftershock: 0.5, upheaval: 1, statueMs: 3000, flowMs: 6000,
  burdenMs: 4000, windMs: 3000, defyMs: 4000, emberLeapMs: 3000, searing: 1.5, kindled: 1.3, ringHeal: 0.05, cauterise: 0.2, cauterMs: 6000,
  gift: 0.7, split: 0.45, molten: 0.6, crater: 6000, boulder: 0.7, boulderMs: 8000, driftMs: 3000, smokeMs: 3000, followMs: 6000, followPow: 20,
  trailMs: 5000, backdraftPow: 30, phoenixBondMs: 10000, phoenixBurst: 0.2, ash: 0.15, pillar: 5, fuelPow: 60, hazeMs: 5000, trailCut: 0.75,
  rainPow: 0.5, prism: 0.6, kindledSpark: 2, overflowCap: 0.3, slowMend: 0.1, linkMs: 5000, lifeline: 0.2, venomBurst: 3, openWound: 1.25,
  woundMs: 4000, focusedLance: 3, wardMs: 6000, nova: 0.3, novaPow: 30, aura: 0.1, auraMs: 6000, blindMs: 6000, many: 1 / 3, martyr: 0.15,
  shelter: 0.2, noonMs: 5000, noonPow: 30, firstLight: 0.6, morning: 0.4, slowDawn: 0.4,
} as const;

/* -------------------------------------------------------------- the helpers */

const pvOf = (b: Battle): PassiveState => (b.spells.pv ??= { later: [], pools: [], zones: [], nextId: 1 });
const inArea = (x: At, u: number, v: number) => Math.abs(x.u - u) <= 1 && Math.abs(x.v - v) <= 1;
const ring = (x: At, at: At) => Math.max(Math.abs(x.u - at.u), Math.abs(x.v - at.v));
const foes = (b: Battle) => b.units.filter((x) => x.alive && x.side === 'foe');
const foesIn = (b: Battle, u: number, v: number) => foes(b).filter((x) => inArea(x, u, v));
const heroes = (b: Battle) => b.units.filter((x) => x.alive && x.side === 'hero' && x.id !== 0 && !defOf(x).summon);
const allHeroes = (b: Battle) => b.units.filter((x) => x.alive && x.side === 'hero' && x.id !== 0);
const byHp = (x: Unit, y: Unit) => y.hp - x.hp || x.id - y.id;
const near = (at: At) => (x: Unit, y: Unit) => apart(x, at) - apart(y, at) || x.id - y.id;
const mostWounded = (b: Battle) => heroes(b).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp || x.id - y.id)[0];
const free = (b: Battle, at: At) => standable(tileAt(b.board, at.u, at.v)) && !unitAt(b, at.u, at.v);
const fallenHeroes = (b: Battle) => (b.stand ? [] : b.units.filter((x) => !x.alive && x.side === 'hero' && !defOf(x).summon && x.owner === undefined && !unitAt(b, x.u, x.v)));
const idx = (b: Battle, at: At) => at.v * b.board.w + at.u;
/** The nearest hero's distance to a foe (how close it stands to the line). */
const lineOf = (b: Battle) => {
  const hs = heroes(b);
  return (x: Unit) => Math.min(99, ...hs.map((h) => apart(h, x)));
};
/** The foes' side of the board: towards row 0 (the heroes stand on the last rows). */
const FORWARD = -1;

/** A rally on one hero at this multiplier until then (a rally already on it is undone first). */
function rallyUnit(x: Unit, mult: number, until: number): void {
  if (x.rallyUntil !== undefined) x.power = (x.power ?? 1) / (x.rallyMult ?? RALLY_MULT);
  x.power = (x.power ?? 1) * mult;
  x.rallyMult = mult;
  x.rallyUntil = until;
}
function unRally(x: Unit): void {
  if (x.rallyUntil === undefined) return;
  x.power = (x.power ?? 1) / (x.rallyMult ?? RALLY_MULT);
  x.rallyUntil = undefined;
  x.rallyMult = undefined;
}
/** Raise a fallen hero with this share of its health. */
function raiseHero(b: Battle, x: Unit, share: number, ev: BattleEvent[]): void {
  x.alive = true;
  x.hp = Math.max(1, Math.round(x.maxHp * share));
  x.diedAt = undefined;
  x.busyUntil = b.t + 500;
  x.charge = 0;
  x.charge2 = undefined;
  cleanse(b, x);
  ev.push({ kind: 'heal', to: x.id, amount: x.hp });
}
/** Heal by a share of its health, the heal's own rules (a cursed hero is healed less, `mendUnit`). */
const heal = (x: Unit, share: number, ev: BattleEvent[]) => mendUnit(x, x.maxHp * share * (x.healMult ?? 1), ev);
const later = (b: Battle, l: Later) => pvOf(b).later.push(l);
const look = (ev: BattleEvent[], id: SpellId, x: Unit) => ev.push({ kind: 'spellfx', id, to: x.id });
const mark = (ev: BattleEvent[], at: At, ms = 600) => ev.push({ kind: 'area', by: 0, id: 'meteor', u: at.u, v: at.v, ms });
/** A meteor's fall, through the spells' own falls (`settleFalls`). */
const fall = (b: Battle, at: At, ms: number, power: number, mult: number, ev: BattleEvent[], fire?: boolean) => {
  if (!tileAt(b.board, at.u, at.v)) return;
  b.spells.falls.push({ at: b.t + ms, ...at, power, ...(mult !== 1 ? { mult } : {}), ...(fire ? { fire: { burn: false } } : {}) });
  ev.push({ kind: 'area', by: 0, id: 'meteor', ...at, ms });
};
/** Foes on these tiles now. */
const onTiles = (b: Battle, tiles: readonly number[]) => foes(b).filter((x) => tiles.includes(idx(b, x)));
/** A line of tiles on the board through (u, v): its row, `half` either side, or its column. */
const rowAt = (b: Battle, u: number, v: number, half: number): At[] => Array.from({ length: half * 2 + 1 }, (_, i) => ({ u: u - half + i, v })).filter((at) => tileAt(b.board, at.u, at.v));
const colAt = (b: Battle, u: number, v: number, half: number): At[] => Array.from({ length: half * 2 + 1 }, (_, i) => ({ u, v: v - half + i })).filter((at) => tileAt(b.board, at.u, at.v));

/* -------------------------------------------------------------- may it be cast */

/** Whether a spell with this passive may be cast here, when the passive asks other than the spell does (undefined: the spell's own checks). */
export function passiveCan(b: Battle, id: SpellId, n: number, u: number, v: number): boolean | undefined {
  switch (`${id}:${n}`) {
    case 'pikeWall:1': case 'pikeWall:3': return !!tileAt(b.board, u, v);
    case 'pikeWall:2': return [-1, 0, 1].some((dv) => [-1, 0, 1].some((du) => (du || dv) && free(b, { u: u + du, v: v + dv })));
    case 'firewall:1': return heroes(b).length > 0;
    case 'firewall:2': return colAt(b, u, v, 2).some((at) => standable(tileAt(b.board, at.u, at.v)) && !wallAt(b, at.u, at.v));
    case 'flameLeap:1': return heroes(b).length > 0 && foes(b).length > 0;
    case 'flameLeap:3': return heroes(b).length > 0;
    case 'phoenix:1': return heroes(b).some((x) => inArea(x, u, v));
    case 'phoenix:3': return fallenHeroes(b).length > 0;
    case 'dawn:1': case 'dawn:3': return fallenHeroes(b).length > 0;
    default: return undefined;
  }
}

/* -------------------------------------------------------------- the cast */

/** Play a spell its passive's way. True when it did (the spell's own way is skipped); false for a spell whose passives are not built. */
export function passiveCast(b: Battle, id: SpellId, n: number, u: number, v: number, c: CastCtx): boolean {
  const { ev, pot, top } = c;
  const at = { u, v };
  const strike = (x: Unit, power: number, heavy = false) => {
    look(ev, id, x);
    return kingStrike(b, x, power * pot, heavy, ev);
  };
  const pv = pvOf(b);
  switch (`${id}:${n}`) {
    /* ---------------------------------------------- Steel */
    case 'shieldBash:1': {
      const x = foesIn(b, u, v).sort(near(at))[0];
      if (!x) return true;
      strike(x, BASH_POWER, true);
      const h = heroes(b).sort(near(x))[0];
      if (x.alive && h) moveMany(b, h, [x], 2, 'shove', ev);
      for (const y of foes(b)) if (y !== x && apart(y, x) <= 1 && stunFor(b, y, 1000, true)) y.step = undefined;
      return true;
    }
    case 'shieldBash:2': {
      const x = foesIn(b, u, v).sort(near(at))[0];
      if (!x) return true;
      strike(x, BASH_POWER * PV.holdBash, true);
      const h = heroes(b).sort(near(x))[0];
      if (x.alive && h) x.taunt = { to: h.id, until: b.t + 3000 };
      return true;
    }
    case 'shieldBash:3': {
      const x = foesIn(b, u, v).sort(near(at))[0];
      if (!x) return true;
      strike(x, BASH_POWER, true);
      for (const y of foes(b).filter((y) => y !== x && apart(y, x) <= 2).sort(near(x)).slice(0, 2)) strike(y, BASH_POWER / 2, true);
      return true;
    }
    case 'shield:1': case 'shield:3': {
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v))) {
        const hp = Math.round(x.maxHp * (n === 3 ? 0.2 : SHIELD_SHARE) * pot);
        x.shield = { hp, until: n === 3 ? 1e9 : b.t + SHIELD_MS * (top ? 1.5 : 1), ...(n === 1 ? { burst: hp } : {}) };
        look(ev, id, x);
      }
      return true;
    }
    case 'shield:2': {
      const hs = allHeroes(b).filter((y) => inArea(y, u, v));
      const pool = { id: pv.nextId++, hp: Math.round(hs.reduce((t, x) => t + x.maxHp * SHIELD_SHARE * pot, 0)), until: b.t + SHIELD_MS * (top ? 1.5 : 1) };
      pv.pools.push(pool);
      for (const x of hs) {
        (x.pv ??= {}).pool = pool.id;
        look(ev, id, x);
      }
      return true;
    }
    case 'rally:1':
      for (const x of allHeroes(b).filter((y) => apart(y, at) <= 2)) {
        rallyUnit(x, PV.rallyToMe, b.t + RALLY_MS);
        look(ev, id, x);
      }
      return true;
    case 'rally:2': {
      const fallen = b.units.filter((x) => x.side === 'hero' && !defOf(x).summon && x.id !== 0).reduce((t, x) => t + (x.alive ? 0 : 1) + (x.lifeRises ?? 0), 0);
      for (const x of allHeroes(b)) {
        rallyUnit(x, PV.lastStand + PV.lastStandEach * fallen, b.t + RALLY_MS);
        look(ev, id, x);
      }
      return true;
    }
    case 'rally:3': {
      const x = heroes(b).sort(near(at))[0];
      if (!x) return true;
      const was = pv.rolling && b.units.find((y) => y.id === pv.rolling!.to);
      if (was) unRally(was);
      rallyUnit(x, PV.rolling, b.t + PV.rollingMs);
      pv.rolling = { to: x.id, until: b.t + PV.rollingMs };
      look(ev, id, x);
      return true;
    }
    case 'spearThrow:1': {
      const near0 = lineOf(b);
      for (const x of foes(b).filter((y) => y.u === u).sort((y, z) => near0(y) - near0(z) || y.id - z.id)) strike(x, SPEAR_POWER / 2, true);
      return true;
    }
    case 'spearThrow:2': {
      const near0 = lineOf(b);
      const x = foes(b).filter((y) => y.u === u).sort((y, z) => near0(y) - near0(z) || y.id - z.id)[0];
      if (x) {
        strike(x, SPEAR_POWER, true);
        if (x.alive) {
          x.rootUntil = Math.max(x.rootUntil ?? 0, b.t + 2000);
          x.step = undefined;
        }
      }
      return true;
    }
    case 'spearThrow:3': {
      const near0 = lineOf(b);
      for (const col of [u - 1, u, u + 1]) {
        const x = foes(b).filter((y) => y.u === col).sort((y, z) => near0(y) - near0(z) || y.id - z.id)[0];
        if (x) strike(x, SPEAR_POWER / 3, true);
      }
      return true;
    }
    case 'warcry:1': {
      const x = heroes(b).sort(near(at))[0];
      if (x) {
        x.charge = CHARGE_MAX;
        look(ev, id, x);
      }
      return true;
    }
    case 'warcry:2':
      for (const x of allHeroes(b)) x.charge = Math.min(CHARGE_MAX, x.charge + PV.fearCharge);
      for (const h of heroes(b)) {
        const fs = foes(b).filter((x) => apart(x, h) === 1);
        if (fs.length) moveMany(b, h, fs, 1, 'shove', ev);
        for (const x of fs) {
          weakFor(b, x, PV.fearMs, KING, PV.fear);
          look(ev, id, x);
        }
      }
      return true;
    case 'warcry:3':
      for (let i = 0; i < 4; i++) later(b, { at: b.t + i * 2000, what: 'cry', pow: 15 });
      return true;
    case 'pikeWall:1':
      for (let i = 0; i < 4; i++) later(b, { at: b.t + i * 1000, what: 'pikes', u, v: v + FORWARD * i, pow: PIKE_POWER * PV.march * pot });
      return true;
    case 'pikeWall:2': {
      const tiles: At[] = [];
      for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) if ((du || dv) && free(b, { u: u + du, v: v + dv })) tiles.push({ u: u + du, v: v + dv });
      raiseWall(b, KING, tiles, 'stone', PV.ringMs, ev, {});
      for (const x of foes(b).filter((y) => tiles.some((t) => apart(t, y) <= 1))) strike(x, PIKE_POWER);
      return true;
    }
    case 'pikeWall:3': {
      const tiles = rowAt(b, u, v, top ? 2 : 1).map((t) => idx(b, t));
      pv.zones.push({ kind: 'hedge', tiles, until: b.t + 6000, pow: PV.hedgePow * pot, on: {}, next: b.t + 1000 });
      for (const t of rowAt(b, u, v, top ? 2 : 1)) ev.push({ kind: 'terrain', u: t.u, v: t.v, what: 'thorns', ms: 6000 });
      return true;
    }
    case 'bulwark:1':
      for (const x of allHeroes(b)) {
        const by = allHeroes(b).filter((y) => y !== x && apart(y, x) === 1).length;
        const share = Math.min(PV.formationMax, PV.formationEach * by);
        if (share > 0) x.shield = { hp: Math.round(x.maxHp * share * pot), until: b.t + BULWARK_MS * (top ? 1.5 : 1) };
        look(ev, id, x);
      }
      return true;
    case 'bulwark:2':
      for (const x of allHeroes(b)) {
        (x.pv ??= {}).block = b.t + PV.reflexMs;
        look(ev, id, x);
      }
      return true;
    case 'bulwark:3':
      for (const x of heroes(b).sort((y, z) => y.hp / y.maxHp - z.hp / z.maxHp || y.id - z.id).slice(0, 2)) {
        x.shield = { hp: Math.round(x.maxHp * PV.rearguard * pot), until: b.t + BULWARK_MS * (top ? 1.5 : 1) };
        look(ev, id, x);
      }
      return true;
    case 'quake:1': {
      for (const x of foes(b).filter((y) => y.u === u)) strike(x, QUAKE_POWER * PV.fissure);
      const tiles = colAt(b, u, 0, b.board.d).map((t) => idx(b, t));
      pv.zones.push({ kind: 'crack', tiles, until: b.t + PV.crackMs, pow: 0, next: b.t });
      return true;
    }
    case 'quake:2':
      for (let i = 0; i < 3; i++) later(b, { at: b.t + i * 2000, what: 'quake', pow: QUAKE_POWER * PV.aftershock * pot });
      return true;
    case 'quake:3':
      for (const x of foes(b).filter((y) => tileAt(b.board, y.u, y.v)!.h > QUAKE_LOW + (top ? 1 : 0))) {
        strike(x, QUAKE_POWER * PV.upheaval);
        if (!x.alive) continue;
        const h = tileAt(b.board, x.u, x.v)!.h;
        const down = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([du, dv]) => ({ u: x.u + du, v: x.v + dv })).filter((t) => free(b, t) && tileAt(b.board, t.u, t.v)!.h < h)
          .sort((p, q) => tileAt(b.board, p.u, p.v)!.h - tileAt(b.board, q.u, q.v)!.h || p.v - q.v || p.u - q.u)[0];
        if (down) displace(b, heroes(b)[0] ?? KING, x, wayTo(x, down), 1, 'shove', ev);
        if (x.alive && stunFor(b, x, 1000, true)) x.step = undefined;
      }
      return true;
    case 'ironSkin:1': {
      const x = mostWounded(b);
      if (!x) return true;
      (x.pv ??= {}).statue = b.t + PV.statueMs;
      x.busyUntil = Math.max(x.busyUntil, b.t + PV.statueMs);
      x.step = undefined;
      x.swing = undefined;
      for (const f of foes(b).filter((y) => apart(y, x) <= 2)) f.taunt = { to: x.id, until: b.t + PV.statueMs };
      look(ev, id, x);
      return true;
    }
    case 'ironSkin:2': {
      const x = mostWounded(b);
      if (!x) return true;
      const ms = top ? 6000 : 4000;
      x.guardUntil = Math.max(x.guardUntil ?? 0, b.t + ms);
      (x.pv ??= {}).reflect = b.t + ms;
      look(ev, id, x);
      return true;
    }
    case 'ironSkin:3':
      for (let i = 0; i < PV.flowMs / 1000; i++) later(b, { at: b.t + i * 1000, what: 'flow' });
      return true;
    case 'unbroken:1':
      for (const x of allHeroes(b)) {
        (x.pv ??= {}).burden = b.t + PV.burdenMs;
        look(ev, id, x);
      }
      return true;
    case 'unbroken:2':
      for (const x of allHeroes(b)) {
        x.undyingUntil = b.t + PV.windMs;
        (x.pv ??= {}).wind = { until: b.t + PV.windMs, took: 0 };
        look(ev, id, x);
      }
      later(b, { at: b.t + PV.windMs, what: 'wind' });
      return true;
    case 'unbroken:3':
      for (const x of allHeroes(b)) {
        x.undyingUntil = b.t + PV.defyMs;
        (x.pv ??= {}).defy = b.t + PV.defyMs;
        look(ev, id, x);
      }
      return true;
    /* ---------------------------------------------- Fire */
    case 'ember:1': case 'ember:2': case 'ember:3': {
      const x = foesIn(b, u, v).sort(byHp)[0];
      if (!x) return true;
      const burning = hasAil(x, 'burn', b.t);
      strike(x, EMBER_POWER * (n === 2 ? PV.searing * (burning ? 2 : 1) : 1));
      if (!x.alive || n === 2) return true;
      if (n === 3) {
        burnFor(b, KING, x, AIL.BURN_MS, AIL.BURN_SHARE / 2);
        (x.pv ??= {}).frail = { until: b.t + AIL.BURN_MS, mult: PV.kindled, burning: true };
      } else {
        burnFor(b, KING, x);
        (x.pv ??= {}).ember = b.t + PV.emberLeapMs;
        later(b, { at: b.t + PV.emberLeapMs, what: 'emberLeap', to: x.id });
      }
      return true;
    }
    case 'hearthfire:1':
      for (let i = 0; i < 5; i++) later(b, { at: b.t + i * 1000 + 1, what: 'hearth', u, v, pow: PV.ringHeal * pot });
      return true;
    case 'hearthfire:2':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v))) {
        heal(x, PV.cauterise * pot, ev);
        (x.pv ??= {}).cauter = b.t + PV.cauterMs;
        look(ev, id, x);
      }
      return true;
    case 'hearthfire:3': {
      const x = allHeroes(b).filter((y) => inArea(y, u, v)).sort((y, z) => y.hp / y.maxHp - z.hp / z.maxHp || y.id - z.id)[0];
      if (x) {
        heal(x, PV.gift * pot, ev);
        if (top) cleanse(b, x);
        look(ev, id, x);
      }
      return true;
    }
    case 'meteor:1': {
      const spots = foes(b).filter((x) => apart(x, at) <= 2).sort(byHp).map((x) => ({ u: x.u, v: x.v }));
      for (const off of [[0, 0], [-2, 1], [2, -1]]) spots.push({ u: u + off[0], v: v + off[1] });
      const seen = new Set<number>();
      let k = 0;
      for (const s of spots) {
        if (k >= 3 || seen.has(idx(b, s)) || !tileAt(b.board, s.u, s.v)) continue;
        seen.add(idx(b, s));
        fall(b, s, METEOR_MS + k * 250, METEOR_POWER * PV.split, pot, ev);
        k++;
      }
      return true;
    }
    case 'meteor:2': {
      fall(b, at, METEOR_MS, METEOR_POWER * PV.molten, pot, ev);
      const tiles: number[] = [];
      for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) if (tileAt(b.board, u + du, v + dv)) tiles.push(idx(b, { u: u + du, v: v + dv }));
      pv.zones.push({ kind: 'burn', tiles, until: b.t + METEOR_MS + PV.crater, pow: 0, next: b.t + METEOR_MS + 1000 });
      return true;
    }
    case 'meteor:3':
      fall(b, at, METEOR_MS, METEOR_POWER * PV.boulder, pot, ev);
      later(b, { at: b.t + METEOR_MS, what: 'boulder', u, v });
      return true;
    case 'cinders:1':
      for (let i = 0; i < 3; i++) later(b, { at: b.t + i * 1000, what: 'drift', u, v: v + FORWARD * i, pow: top ? 15 * pot : 0 });
      return true;
    case 'cinders:2':
      for (const x of foesIn(b, u, v)) {
        (x.pv ??= {}).daze = { until: b.t + PV.smokeMs * (top ? 1.5 : 1), every: 2, n: 0 };
        look(ev, id, x);
      }
      return true;
    case 'cinders:3':
      for (const x of foes(b).sort(byHp).slice(0, 3)) {
        look(ev, id, x);
        if (top) strike(x, 15);
        if (x.alive) burnFor(b, KING, x);
      }
      return true;
    case 'firewall:1': {
      const x = heroes(b).sort(near(at))[0];
      for (let i = 0; i < PV.followMs / 1000; i++) later(b, { at: b.t + i * 1000, what: 'follow', to: x.id, pow: PV.followPow * pot });
      return true;
    }
    case 'firewall:2': {
      const tiles = colAt(b, u, v, 2).filter((t) => standable(tileAt(b.board, t.u, t.v)) && !wallAt(b, t.u, t.v));
      raiseWall(b, KING, tiles, 'fire', 6000, ev, { pow: pot, onFighters: true });
      return true;
    }
    case 'firewall:3':
      raiseWall(b, KING, c.wallTiles, 'fire', 6000, ev, { pow: pot, onFighters: true });
      pv.zones.push({ kind: 'backdraft', tiles: c.wallTiles.map((t) => idx(b, t)), until: b.t + 6000, pow: PV.backdraftPow * pot, on: {}, count: {} });
      return true;
    case 'flameLeap:1': {
      const target = foes(b).sort(byHp)[0];
      const x = heroes(b).sort(near(target))[0];
      const land = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([du, dv]) => ({ u: target.u + du, v: target.v + dv })).filter((t) => free(b, t)).sort((p, q) => apart(p, x) - apart(q, x) || p.v - q.v || p.u - q.u)[0];
      if (land) leap(b, x, land, ev, id);
      for (let i = 0; i < 2 && target.alive; i++) strike(target, LEAP_POWER);
      if (target.alive) burnFor(b, KING, target);
      return true;
    }
    case 'flameLeap:2': {
      const x = heroes(b).sort(near(at))[0];
      if (!x || !free(b, at)) return true;
      const from = { u: x.u, v: x.v };
      leap(b, x, at, ev, id);
      for (const y of foes(b).filter((z) => apart(z, at) <= 1)) {
        strike(y, LEAP_POWER);
        if (y.alive) burnFor(b, KING, y);
      }
      const tiles: number[] = [];
      const steps = Math.max(Math.abs(at.u - from.u), Math.abs(at.v - from.v));
      for (let i = 0; i <= steps; i++) {
        const t = { u: Math.round(from.u + ((at.u - from.u) * i) / Math.max(1, steps)), v: Math.round(from.v + ((at.v - from.v) * i) / Math.max(1, steps)) };
        if (tileAt(b.board, t.u, t.v) && !tiles.includes(idx(b, t))) {
          tiles.push(idx(b, t));
          ev.push({ kind: 'terrain', u: t.u, v: t.v, what: 'fire', ms: PV.trailMs });
        }
      }
      pv.zones.push({ kind: 'burn', tiles, until: b.t + PV.trailMs, pow: 0, next: b.t + 1000 });
      return true;
    }
    case 'flameLeap:3': {
      const x = heroes(b).sort(near(at))[0];
      const from = { u: x.u, v: x.v };
      const du = Math.sign(x.u - u), dv = Math.sign(x.v - v) || 1;
      const land = [{ u: x.u + du * 2, v: x.v + dv * 2 }, { u: x.u, v: x.v + dv * 2 }, { u: x.u + du, v: x.v + dv }, { u: x.u, v: x.v + dv }].find((t) => free(b, t));
      if (land) leap(b, x, land, ev, id);
      for (const y of foes(b).filter((z) => apart(z, from) <= 1)) {
        look(ev, id, y);
        burnFor(b, KING, y);
        chillFor(b, y, 3000, true, false);
      }
      return true;
    }
    case 'phoenix:1': {
      const x = allHeroes(b).filter((y) => inArea(y, u, v)).sort((y, z) => y.hp / y.maxHp - z.hp / z.maxHp || y.id - z.id)[0];
      if (x) {
        (x.pv ??= {}).bond = b.t + PV.phoenixBondMs;
        look(ev, id, x);
      }
      return true;
    }
    case 'phoenix:2': {
      const x = b.units.filter((y) => !y.alive && y.side === 'hero' && !defOf(y).summon && inArea(y, u, v) && !unitAt(b, y.u, y.v)).sort(near(at))[0];
      if (!x) return true;
      raiseHero(b, x, PV.phoenixBurst, ev);
      look(ev, id, x);
      for (const y of foes(b).filter((z) => apart(z, x) <= 1)) {
        strike(y, LEAP_POWER * 1.5);
        if (y.alive) burnFor(b, KING, y);
      }
      return true;
    }
    case 'phoenix:3':
      for (const x of fallenHeroes(b)) {
        raiseHero(b, x, PV.ash, ev);
        look(ev, id, x);
      }
      return true;
    case 'inferno:1': {
      const x = foesIn(b, u, v).sort(byHp)[0];
      if (x) {
        strike(x, INFERNO_POWER * PV.pillar, true);
        if (top && x.alive) burnFor(b, KING, x);
      }
      return true;
    }
    case 'inferno:2':
      [1, 0.7, 0.45].forEach((share, k) => later(b, { at: b.t + INFERNO_MS + k * 400, what: 'ring', u, v, n: k, pow: INFERNO_POWER * share * pot }));
      for (let k = 0; k < 3; k++) mark(ev, { u, v }, INFERNO_MS + k * 400);
      return true;
    case 'inferno:3':
      for (const x of foes(b).filter((y) => hasAil(y, 'burn', b.t))) strike(x, PV.fuelPow, true);
      return true;
    case 'heatHaze:1': case 'heatHaze:3':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v))) {
        const until = b.t + PV.hazeMs * (top ? 1.4 : 1);
        if (n === 1) (x.pv ??= {}).haze = { until, n: 0 };
        else (x.pv ??= {}).scorch = until;
        look(ev, id, x);
      }
      return true;
    case 'heatHaze:2': {
      const x = heroes(b).sort(near(at))[0];
      if (x) for (let i = 0; i < 6; i++) later(b, { at: b.t + i * 1000, what: 'trail', to: x.id });
      return true;
    }
    case 'starfall:1':
      for (let i = 0; i < 5; i++) fall(b, at, METEOR_MS + i * SHOWER_GAP, SHOWER_POWER, pot, ev);
      return true;
    case 'starfall:2': {
      const fs = foes(b).sort(byHp).slice(0, 5);
      fs.forEach((x, i) => fall(b, { u: x.u, v: x.v }, METEOR_MS + i * SHOWER_GAP, SHOWER_POWER, pot, ev));
      return true;
    }
    case 'starfall:3': {
      const offs = [[0, 0], [-1, -1], [1, 1], [-2, 0], [2, 0], [0, -2], [0, 2], [1, -1], [-1, 1], [0, 0]];
      offs.forEach(([du, dv], i) => fall(b, { u: u + du, v: v + dv }, METEOR_MS + i * 600, SHOWER_POWER * PV.rainPow, pot, ev));
      return true;
    }
    /* ---------------------------------------------- Sun */
    case 'sunspark:1': {
      const fs = foesIn(b, u, v).sort(near(at)).slice(0, 3);
      const hs = heroes(b).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp || x.id - y.id);
      fs.forEach((x, i) => {
        const before = x.hp;
        strike(x, SPARK_POWER * PV.prism);
        const dealt = Math.max(0, before - Math.max(0, x.hp));
        const h = hs[i % Math.max(1, hs.length)];
        if (h && dealt) mendUnit(h, top ? dealt : dealt / 2, ev);
      });
      return true;
    }
    case 'sunspark:2': {
      const x = foesIn(b, u, v).sort(near(at))[0];
      if (x) strike(x, SPARK_POWER * PV.kindledSpark);
      return true;
    }
    case 'sunspark:3': {
      const x = foesIn(b, u, v).sort(near(at))[0];
      const h = heroes(b).sort(near(at))[0];
      if (!x) return true;
      const before = x.hp;
      strike(x, SPARK_POWER);
      const dealt = Math.max(0, before - Math.max(0, x.hp));
      if (h) {
        if (dealt) mendUnit(h, top ? dealt : dealt / 2, ev);
        h.charge = Math.min(CHARGE_MAX, h.charge + 15);
      }
      return true;
    }
    case 'heal:1':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v))) {
        const want = Math.round(x.maxHp * HEAL_SHARE * pot * (x.healMult ?? 1));
        const fill = Math.min(x.maxHp - x.hp, want);
        x.hp += fill;
        ev.push({ kind: 'heal', to: x.id, amount: fill });
        const over = Math.min(want - fill, Math.round(x.maxHp * PV.overflowCap));
        if (over > 0) x.shield = { hp: Math.max(x.shield?.hp ?? 0, over), until: b.t + SHIELD_MS };
        if (top) cleanse(b, x);
        look(ev, id, x);
      }
      return true;
    case 'heal:2':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v))) {
        x.hot = { amount: x.maxHp * PV.slowMend * pot, every: 1000, next: b.t + 1000, until: b.t + 6001, by: x.id };
        if (top) cleanse(b, x);
        look(ev, id, x);
      }
      return true;
    case 'heal:3': {
      const link = pv.nextId++;
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v))) {
        heal(x, PV.lifeline * pot, ev);
        (x.pv ??= {}).link = { id: link, until: b.t + PV.linkMs };
        look(ev, id, x);
      }
      return true;
    }
    case 'venom:1': case 'venom:2': case 'venom:3': {
      const x = foesIn(b, u, v).sort(byHp)[0];
      if (!x) return true;
      strike(x, VENOM_POWER * (n === 3 ? 1 + PV.venomBurst : 1), n === 3);
      if (!x.alive || n === 3) return true;
      if (n === 1) {
        for (let i = 0; i < (top ? 5 : 3); i++) poisonFor(b, KING, x);
        (x.pv ??= {}).venom = true;
      } else {
        poisonFor(b, KING, x);
        chillFor(b, x, 5000, true, false);
      }
      return true;
    }
    case 'viperStrike:1': {
      const x = foesIn(b, u, v).sort(byHp)[0];
      if (!x) return true;
      for (const y of [x, ...foes(b).filter((z) => z !== x && apart(z, x) <= 2).sort(near(x)).slice(0, 2)]) {
        strike(y, VIPER_POWER);
        if (y.alive) poisonFor(b, KING, y);
      }
      return true;
    }
    case 'viperStrike:2': {
      const x = foesIn(b, u, v).sort(byHp)[0];
      if (!x) return true;
      strike(x, VIPER_POWER);
      if (x.alive) (x.pv ??= {}).frail = { until: b.t + PV.woundMs * (top ? 1.5 : 1), mult: PV.openWound };
      return true;
    }
    case 'viperStrike:3': {
      const x = foesIn(b, u, v).sort((y, z) => y.hp - z.hp || y.id - z.id)[0];
      if (!x) return true;
      (x.pv ??= {}).shed = b.t + 1;
      strike(x, VIPER_POWER);
      if (x.alive) {
        x.pv.shed = undefined;
        for (let i = 0; i < (top ? 4 : 2); i++) poisonFor(b, KING, x);
      }
      return true;
    }
    case 'lance:1': {
      const col = foes(b).filter((y) => y.u === u).sort((y, z) => z.v - y.v || y.id - z.id);
      const first = col[0];
      const hit = [...col, ...(first ? foes(b).filter((y) => y.v === first.v && y.u !== u) : [])];
      for (const x of hit) {
        strike(x, LANCE_POWER);
        if (top && x.alive) burnFor(b, KING, x);
      }
      return true;
    }
    case 'lance:2': {
      const x = foes(b).filter((y) => y.u === u).sort((y, z) => z.v - y.v || y.id - z.id)[0];
      if (x) {
        strike(x, LANCE_POWER * PV.focusedLance, true);
        if (top && x.alive) burnFor(b, KING, x);
      }
      return true;
    }
    case 'lance:3': {
      // (it rebounds down whichever column beside it holds more foes, the left of equals)
      const count = (col: number) => (tileAt(b.board, col, 0) ? foes(b).filter((y) => y.u === col).length : -1);
      const next = count(u + 1) > count(u - 1) ? u + 1 : u - 1;
      for (const x of foes(b).filter((y) => y.u === u || y.u === next).sort((y, z) => y.u - z.u || y.v - z.v || y.id - z.id)) {
        strike(x, LANCE_POWER);
        if (top && x.alive) burnFor(b, KING, x);
      }
      return true;
    }
    case 'cleanse:1': case 'cleanse:2': case 'cleanse:3': {
      const hs = n === 3 ? allHeroes(b) : allHeroes(b).filter((y) => inArea(y, u, v));
      const took = new Set<string>();
      for (const x of hs) {
        for (const a of x.ail ?? []) if (a.until > b.t) took.add(a.kind);
        if (x.slowUntil !== undefined && x.slowUntil > b.t) took.add('chill');
        if (x.stunUntil !== undefined && x.stunUntil > b.t) took.add('stun');
        cleanse(b, x);
        x.slowUntil = undefined;
        x.charmUntil = undefined;
        if (x.weakUntil !== undefined) x.weakUntil = b.t;
        if (x.stunUntil !== undefined && x.stunUntil > b.t) x.busyUntil = Math.min(x.busyUntil, b.t + 100);
        x.stunUntil = undefined;
        if (n === 1) heal(x, 0.15 * pot, ev);
        ward(b, x, n === 2 ? PV.wardMs : undefined);
        look(ev, id, x);
      }
      if (n === 1) {
        const f = foes(b).sort(near(at))[0];
        if (f) {
          look(ev, id, f);
          if (took.has('burn')) burnFor(b, KING, f);
          if (took.has('poison')) poisonFor(b, KING, f);
          if (took.has('curse')) curseFor(b, KING, f);
          if (took.has('chill') || took.has('freeze')) chillFor(b, f, 3000, true, false);
          if (took.has('bleed')) bleedFor(b, KING, f, 0.04);
          if ((took.has('stun') || took.has('freeze')) && stunFor(b, f, 1000, true)) f.step = undefined;
        }
      }
      return true;
    }
    case 'radiance:1':
      later(b, { at: b.t + RADIANCE_MS, what: 'nova', pow: pot });
      for (const x of allHeroes(b)) look(ev, id, x);
      return true;
    case 'radiance:2': {
      const x = heroes(b).sort(near(at))[0];
      if (x) for (let i = 1; i <= PV.auraMs / 1000; i++) later(b, { at: b.t + i * 1000, what: 'aura', to: x.id, pow: PV.aura * pot });
      return true;
    }
    case 'radiance:3':
      for (const x of allHeroes(b)) {
        x.hot = { amount: (x.maxHp * RADIANCE_SHARE * pot) / 2, every: 1000, next: b.t + 1000, until: b.t + RADIANCE_MS + 1, by: x.id };
        if (top) cleanse(b, x);
        look(ev, id, x);
      }
      for (const x of foes(b)) (x.pv ??= {}).daze = { until: b.t + PV.blindMs, every: 3, n: 0 };
      return true;
    case 'smite:1': {
      const x = foesIn(b, u, v).sort(byHp)[0];
      if (x) strike(x, SMITE_POWER * (0.5 + 1.5 * (1 - x.hp / x.maxHp)), true);
      return true;
    }
    case 'smite:2':
      for (const x of foesIn(b, u, v)) strike(x, SMITE_POWER * PV.many, true);
      return true;
    case 'smite:3': {
      const x = foesIn(b, u, v).sort(byHp)[0];
      if (!x) return true;
      (x.pv ??= {}).martyr = true;
      strike(x, SMITE_POWER, true);
      return true;
    }
    case 'sunbeam:1':
      for (let i = 0; i < 3; i++) later(b, { at: b.t + i * 1000, what: 'beam', v: v + FORWARD * i, pow: SUNBEAM_POWER * pot * (top ? 1.2 : 1) });
      return true;
    case 'sunbeam:2':
      for (const x of foes(b).filter((y) => Math.abs(y.v - v) <= (top ? 1 : 0))) {
        strike(x, SUNBEAM_POWER / 2);
        if (x.alive) burnFor(b, KING, x);
      }
      for (const x of allHeroes(b).filter((y) => Math.abs(y.v - v) <= (top ? 1 : 0))) {
        heal(x, PV.shelter * pot, ev);
        look(ev, id, x);
      }
      return true;
    case 'sunbeam:3':
      for (let i = 0; i < PV.noonMs / 1000; i++) later(b, { at: b.t + i * 1000, what: 'noon', v, n: top ? 1 : 0, pow: PV.noonPow * pot });
      return true;
    case 'dawn:1':
      for (const x of fallenHeroes(b)) {
        raiseHero(b, x, PV.firstLight, ev);
        look(ev, id, x);
      }
      return true;
    case 'dawn:2':
      for (const x of allHeroes(b)) {
        heal(x, PV.morning * pot, ev);
        ward(b, x, PV.wardMs);
        look(ev, id, x);
      }
      return true;
    case 'dawn:3':
      for (let i = 0; i < 5; i++) later(b, { at: b.t + i * 2000, what: 'dawn', pow: PV.slowDawn });
      return true;
    default:
      return false;
  }
}

/** A hero leaping to a tile (Flame Leap's ways). */
function leap(b: Battle, x: Unit, to: At, ev: BattleEvent[], id: SpellId): void {
  const from = { u: x.u, v: x.v };
  x.u = to.u;
  x.v = to.v;
  x.step = undefined;
  x.swing = undefined;
  x.busyUntil = Math.max(x.busyUntil, b.t + 200);
  ev.push({ kind: 'blink', by: x.id, from, to: { ...to } });
  look(ev, id, x);
}

/* -------------------------------------------------------------- each tick */

/** Every tick (from `settleFalls`): the passives' work to come, the watched tiles, the pools and the rolling rally. */
export function tickPassives(b: Battle, out: BattleEvent[]): void {
  const pv = b.spells.pv;
  if (!pv) return;
  pv.later.sort((x, y) => x.at - y.at);
  while (pv.later.length && pv.later[0].at <= b.t) doLater(b, pv.later.shift()!, out);
  for (const z of pv.zones) tickZone(b, z, out);
  pv.zones = pv.zones.filter((z) => z.until > b.t);
  pv.pools = pv.pools.filter((p) => p.until > b.t && p.hp > 0);
  if (pv.rolling && pv.rolling.until <= b.t) pv.rolling = undefined;
}

function doLater(b: Battle, l: Later, out: BattleEvent[]): void {
  const strike = (x: Unit, power: number, heavy = false, id: SpellId = 'meteor') => {
    look(out, id, x);
    kingStrike(b, x, power, heavy, out);
  };
  switch (l.what) {
    case 'cry':
      for (const x of allHeroes(b)) {
        x.charge = Math.min(CHARGE_MAX, x.charge + (l.pow ?? 15));
        look(out, 'warcry', x);
      }
      break;
    case 'pikes': {
      const tiles = rowAt(b, l.u!, l.v!, 1);
      for (const t of tiles) out.push({ kind: 'terrain', u: t.u, v: t.v, what: 'stone', ms: 700 });
      const fs = foes(b).filter((x) => tiles.some((t) => t.u === x.u && t.v === x.v));
      for (const x of fs) strike(x, l.pow!, false, 'pikeWall');
      const h = heroes(b)[0];
      const left = fs.filter((x) => x.alive);
      if (h && left.length) moveMany(b, h, left, 1, 'shove', out);
      break;
    }
    case 'quake':
      for (const x of foes(b).filter((y) => tileAt(b.board, y.u, y.v)!.h <= QUAKE_LOW)) strike(x, l.pow!, false, 'quake');
      break;
    case 'flow': {
      const x = mostWounded(b);
      if (x) {
        x.guardUntil = Math.max(x.guardUntil ?? 0, b.t + 1100);
        look(out, 'ironSkin', x);
      }
      break;
    }
    case 'wind':
      for (const x of allHeroes(b)) {
        const w = x.pv?.wind;
        if (w && w.took > 0) mendUnit(x, w.took / 2, out);
        if (x.pv) x.pv.wind = undefined;
      }
      break;
    case 'emberLeap': {
      const x = b.units.find((y) => y.id === l.to);
      if (x?.pv?.ember !== undefined) emberLeap(b, x, out);
      break;
    }
    case 'hearth':
      for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) if (Math.max(Math.abs(du), Math.abs(dv)) === 2 && tileAt(b.board, l.u! + du, l.v! + dv)) out.push({ kind: 'terrain', u: l.u! + du, v: l.v! + dv, what: 'fire', ms: 1000 });
      for (const x of allHeroes(b).filter((y) => inArea(y, l.u!, l.v!))) heal(x, l.pow!, out);
      for (const x of foes(b).filter((y) => ring(y, { u: l.u!, v: l.v! }) === 2)) {
        look(out, 'hearthfire', x);
        burnFor(b, KING, x);
      }
      break;
    case 'boulder':
      if (free(b, { u: l.u!, v: l.v! })) raiseWall(b, KING, [{ u: l.u!, v: l.v! }], 'stone', PV.boulderMs, out, {});
      break;
    case 'drift':
      for (const x of foesIn(b, l.u!, l.v!)) {
        look(out, 'cinders', x);
        if (l.pow) kingStrike(b, x, l.pow, false, out);
        if (x.alive) burnFor(b, KING, x);
      }
      mark(out, { u: l.u!, v: l.v! }, 300);
      break;
    case 'follow': {
      const h = b.units.find((y) => y.id === l.to && y.alive);
      if (!h) break;
      for (const x of foes(b).filter((y) => ring(y, h) === 1)) {
        strike(x, l.pow!, false, 'firewall');
        if (x.alive) burnFor(b, KING, x);
      }
      for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) if ((du || dv) && tileAt(b.board, h.u + du, h.v + dv)) out.push({ kind: 'terrain', u: h.u + du, v: h.v + dv, what: 'fire', ms: 1000 });
      break;
    }
    case 'ring':
      for (const x of foes(b).filter((y) => ring(y, { u: l.u!, v: l.v! }) === l.n)) {
        const blaze = hasAil(x, 'burn', b.t) ? 3 : 1;
        strike(x, l.pow! * blaze, true, 'inferno');
      }
      break;
    case 'trail': {
      const h = b.units.find((y) => y.id === l.to && y.alive);
      if (!h) break;
      for (const x of allHeroes(b).filter((y) => apart(y, h) <= 1)) {
        (x.pv ??= {}).trail = b.t + 1100;
        look(out, 'heatHaze', x);
      }
      break;
    }
    case 'nova':
      for (const h of allHeroes(b)) {
        heal(h, PV.nova * (l.pow ?? 1), out);
        look(out, 'radiance', h);
        for (const x of foes(b).filter((y) => apart(y, h) === 1)) strike(x, PV.novaPow * (l.pow ?? 1), false, 'radiance');
      }
      break;
    case 'aura': {
      const h = b.units.find((y) => y.id === l.to && y.alive);
      if (!h) break;
      for (const x of allHeroes(b).filter((y) => apart(y, h) <= 2)) {
        heal(x, l.pow!, out);
        look(out, 'radiance', x);
      }
      break;
    }
    case 'beam':
      for (const t of rowAt(b, Math.floor(b.board.w / 2), l.v!, Math.ceil(b.board.w / 2))) out.push({ kind: 'terrain', u: t.u, v: t.v, what: 'light', ms: 700 });
      for (const x of foes(b).filter((y) => y.v === l.v)) {
        strike(x, l.pow!, false, 'sunbeam');
        if (x.alive) burnFor(b, KING, x);
      }
      break;
    case 'noon':
      for (const t of rowAt(b, Math.floor(b.board.w / 2), l.v!, Math.ceil(b.board.w / 2))) out.push({ kind: 'terrain', u: t.u, v: t.v, what: 'light', ms: 1000 });
      for (const x of foes(b).filter((y) => Math.abs(y.v - l.v!) <= (l.n ?? 0))) {
        strike(x, l.pow!, false, 'sunbeam');
        if (x.alive) burnFor(b, KING, x);
      }
      break;
    case 'dawn': {
      const x = fallenHeroes(b).sort((p, q) => p.id - q.id)[0];
      if (x) {
        raiseHero(b, x, l.pow!, out);
        look(out, 'dawn', x);
      }
      break;
    }
  }
}

/** Spreading Ember: the burn leaps to the nearest other foe (once). */
function emberLeap(b: Battle, from: Unit, out: BattleEvent[]): void {
  if (from.pv) from.pv.ember = undefined;
  const y = foes(b).filter((x) => x !== from).sort(near(from))[0];
  if (!y) return;
  look(out, 'ember', y);
  burnFor(b, KING, y);
}

/** A zone's look, renewed each second while it lasts (a look with no wall under it fades in a moment): thorns, fire or cracked ground. */
function zoneLook(b: Battle, z: Zone, out: BattleEvent[]): void {
  const what = z.kind === 'hedge' ? 'thorns' : z.kind === 'burn' ? 'fire' : z.kind === 'crack' ? 'stone' : null;
  if (!what) return;
  for (const i of z.tiles.slice(0, 12)) out.push({ kind: 'terrain', u: i % b.board.w, v: Math.floor(i / b.board.w), what, ms: 1000 });
}

function tickZone(b: Battle, z: Zone, out: BattleEvent[]): void {
  if (z.kind === 'hedge' && z.next !== undefined && z.next <= b.t) {
    z.next += 1000;
    zoneLook(b, z, out);
  }
  if (z.kind === 'hedge' || z.kind === 'backdraft') {
    for (const x of foes(b)) {
      const here = idx(b, x);
      const was = z.on![x.id];
      z.on![x.id] = here;
      if (!z.tiles.includes(here) || was === here) continue;
      if (z.kind === 'hedge') {
        look(out, 'pikeWall', x);
        kingStrike(b, x, z.pow, false, out);
        if (x.alive) bleedFor(b, KING, x, 0.04);
      } else z.count![x.id] = (z.count![x.id] ?? 0) + 1;
    }
    // (Backdraft: as the wall dies, each foe that crossed it is struck once for each crossing)
    if (z.kind === 'backdraft' && z.until <= b.t + 100) {
      for (const [id, n] of Object.entries(z.count!)) {
        const x = b.units.find((y) => y.id === Number(id) && y.alive);
        if (!x) continue;
        look(out, 'firewall', x);
        kingStrike(b, x, z.pow * n, false, out);
      }
      z.count = {};
      z.until = b.t;
    }
    return;
  }
  if (z.next === undefined || z.next > b.t) return;
  z.next += 1000;
  zoneLook(b, z, out);
  for (const x of onTiles(b, z.tiles)) {
    if (z.kind === 'crack') chillFor(b, x, 1200, true, false);
    else {
      look(out, 'meteor', x);
      burnFor(b, KING, x);
    }
  }
}

/* -------------------------------------------------------------- the blow's hooks */

passiveHooks.taken = (b, by, to, dmg, src, _splash, out) => {
  const t = b.t;
  const tp = to.pv;
  const bp = by.pv;
  // (Iron Statue: nothing reaches it)
  if (tp?.statue !== undefined && tp.statue > t) return 0;
  // (a foe's blow missing: Smoke and Blinding Radiance on the striker, Mirage Haze on the struck)
  if (src === 'blow' && by.side === 'foe' && to.side === 'hero') {
    if (bp?.daze && bp.daze.until > t && ++bp.daze.n % bp.daze.every === 0) {
      out.push({ kind: 'dodge', to: to.id });
      return 0;
    }
    if (tp?.haze && tp.haze.until > t && ++tp.haze.n % 2 === 0) {
      out.push({ kind: 'dodge', to: to.id });
      return 0;
    }
    // (Bulwark Reflex: the first blow is blocked outright and struck back)
    if (tp?.block !== undefined && tp.block > t) {
      tp.block = undefined;
      out.push({ kind: 'dodge', to: to.id });
      if (by.alive) hurt(b, to, by, Math.max(1, Math.round(dmg / 2)), false, true, out, 'skill');
      return 0;
    }
  }
  // (a hero's blow: Defiance's, a Cauterised hero's, and on a foe left frail)
  if (by.side === 'hero' && to.side === 'foe') {
    if (bp?.defy !== undefined && bp.defy > t && by.hp <= 1) dmg *= 2;
    if (src === 'blow' && bp?.cauter !== undefined && bp.cauter > t) burnFor(b, by, to);
    const f = tp?.frail;
    if (f && f.until > t && (!f.burning || hasAil(to, 'burn', t))) dmg *= f.mult;
  }
  if (to.side === 'hero') {
    if (tp?.trail !== undefined && tp.trail > t) dmg *= PV.trailCut;
    // (Scorching Haze: the striker burns)
    if (src === 'blow' && tp?.scorch !== undefined && tp.scorch > t && by.side === 'foe' && by.alive) burnFor(b, KING, by);
    // (Shared Burden and Lifeline: the blow spread over every hero, or over the linked ones)
    const linked = tp?.burden !== undefined && tp.burden > t ? allHeroes(b) : tp?.link && tp.link.until > t ? allHeroes(b).filter((x) => x.pv?.link?.id === tp.link!.id && x.pv.link.until > t) : null;
    if (linked && linked.length > 1) {
      const share = dmg / linked.length;
      for (const x of linked) {
        if (x === to) continue;
        const d = Math.min(Math.round(share), Math.max(0, x.hp - (x.undyingUntil !== undefined && x.undyingUntil > t ? 1 : 0)));
        if (d <= 0) continue;
        x.hp -= d;
        x.hurtAt = t;
        out.push({ kind: 'hit', by: by.id, to: x.id, dmg: d, heavy: false, splash: true, killed: false, src: 'skill' });
        if (x.hp <= 0) hurt(b, by, x, 1, false, true, out, 'skill');
      }
      dmg = share;
    }
  }
  return Math.max(0, Math.round(dmg));
};

passiveHooks.pool = (b, to, dmg) => {
  const p = b.spells.pv?.pools.find((x) => x.id === to.pv!.pool && x.until > b.t && x.hp > 0);
  if (!p) {
    to.pv!.pool = undefined;
    return dmg;
  }
  const soaked = Math.min(dmg, p.hp);
  p.hp -= soaked;
  return dmg - soaked;
};

passiveHooks.broke = (b, to, held, out) => {
  for (const x of foes(b).filter((y) => apart(y, to) === 1)) {
    look(out, 'shield', x);
    hurt(b, KING, x, Math.max(1, Math.round(held * 0.6)), false, true, out, 'skill');
  }
};

passiveHooks.landed = (b, by, to, dmg, out) => {
  const tp = to.pv;
  if (!tp || to.side !== 'hero') return;
  // (Thorned Iron: half of what it took is dealt back)
  if (tp.reflect !== undefined && tp.reflect > b.t && by.side === 'foe' && by.alive && dmg > 0) hurt(b, to, by, Math.max(1, Math.round(dmg / 2)), false, true, out, 'skill');
  if (tp.wind && tp.wind.until > b.t) tp.wind.took += dmg;
};

passiveHooks.spare = (b, to, out) => {
  const p = to.pv;
  if (!p || p.bond === undefined || p.bond <= b.t || to.side !== 'hero') return false;
  p.bond = undefined;
  to.hp = Math.max(1, Math.round(to.maxHp / 2));
  out.push({ kind: 'heal', to: to.id, amount: to.hp });
  look(out, 'phoenix', to);
  return true;
};

passiveHooks.fell = (b, by, to, out) => {
  const pv = b.spells.pv;
  const p = to.pv;
  if (to.side === 'foe') {
    if (p?.ember !== undefined) emberLeap(b, to, out);
    if (p?.venom) {
      for (const y of foes(b).filter((x) => x !== to).sort(near(to)).slice(0, 2)) {
        look(out, 'venom', y);
        for (let i = 0; i < 3; i++) poisonFor(b, KING, y);
      }
    }
    if (p?.martyr) for (const h of allHeroes(b)) heal(h, PV.martyr, out);
    if (p?.shed !== undefined && p.shed >= b.t) b.spells.mana = Math.min(10, b.spells.mana + PV.chargeBack - 1);
    // (Rolling Rally: a hero's killing blow takes the rally on)
    if (pv?.rolling && pv.rolling.until > b.t && by.side === 'hero' && by.id !== 0 && by.alive && by.id !== pv.rolling.to) {
      const was = b.units.find((y) => y.id === pv.rolling!.to);
      if (was) unRally(was);
      rallyUnit(by, PV.rolling, b.t + PV.rollingMs);
      pv.rolling = { to: by.id, until: b.t + PV.rollingMs };
      look(out, 'rally', by);
    } else if (pv?.rolling && by.id === pv.rolling.to && by.alive) {
      rallyUnit(by, PV.rolling, b.t + PV.rollingMs);
      pv.rolling.until = b.t + PV.rollingMs;
    }
  }
};
