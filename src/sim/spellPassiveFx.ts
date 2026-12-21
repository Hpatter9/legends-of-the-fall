// KING-FIRST 9, the spell passives in the fight (the words and the unlocks are `spellPassives.ts`; docs/notes/king-first-9.md). A spell cast
// with a passive chosen goes here first (`passiveCast`): the passive plays the spell its own way in place of the usual. What a passive leaves to
// come (an echo, a march, burning ground, a pool of shield) is kept in `Battle.spells.pv`, made by the first such cast, and run each tick
// (`tickPassives`); what it leaves on a fighter is `Unit.pv`, read by the blow's hooks (`passiveHooks.ts`). A fight with no passive cast never
// comes here, so it plays as it always has. Deterministic: no stream is drawn; every choice is by place, health and id.

import { standable, tileAt } from './board';
import { CHARGE_MAX, mendUnit } from './abilities';
import { addUnit, apart, atkOf, defOf, hurt, unitAt, wayTo, type Battle, type BattleEvent, type Unit } from './battle';
import { UNITS } from './units';
import { AIL, bleedFor, burnFor, charmFor, chillFor, cleanse, curseFor, freezeFor, hasAil, isFrozen, poisonFor, putOut, shockFor, silenceFor, stunFor, tagged, ward, weakFor } from './ailments';
import { raiseWall, wallAt } from './toolkit/walls';
import { displace, moveMany } from './toolkit/move';
import { passiveHooks, type Later, type PassiveState, type Zone } from './passiveHooks';
import { inReach, reachOf, reachTilesOn, type Reach } from './spellShapes';
import {
  BASH_POWER, BULWARK_MS, EMBER_POWER, HEAL_SHARE, INFERNO_MS, INFERNO_POWER, KING, kingStrike, LANCE_POWER, LEAP_POWER,
  METEOR_MS, METEOR_POWER, PIKE_POWER, QUAKE_LOW, QUAKE_POWER, RADIANCE_MS, RADIANCE_SHARE, RALLY_MS, RALLY_MULT, SHIELD_MS, SHIELD_SHARE,
  SHOWER_GAP, SHOWER_POWER, SMITE_POWER, SPARK_POWER, SPEAR_POWER, SUNBEAM_POWER, VENOM_POWER, VIPER_POWER, type SpellId,
  CHAIN_FALLOFF, CHAIN_POWER, CHAIN_REACH, HASTE_MS, HEX_MS, HEX_MULT, kingMight, POISON_DMG, SHATTER_POWER, SLOW_MS, SQUALL_SHARE, STORM_POWER, STRIKES,
  THUNDER_POWER, WALLS,
  ARMY_WRAITHS, BURST_POWER, DECOYS, DRAIN_POWER, ECLIPSE_MS, MANA_MAX, RAISE_COUNT, RENEWAL_MS, RENEWAL_SHARE, RISEN_BOOST, SLIP_COOL_MS, SPELLS, STAR_POWER,
  WALL_HALF, WELL_REACH, WELL_TOP, WOLF_BOOST, WOLVES, feedDecree, layShield, risen, SPILL_MAX, BASIC_MANA,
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
  chargeBack: 2, shedBack: 2, knot: 2, holdBash: 1.5, march: 1.6, fearMs: 5000, fear: 0.65, fearCharge: 20, rallyToMe: 1.45, lastStand: 1.1, lastStandEach: 0.2, rolling: 1.4, rollingMs: 4000, ringMs: 4000, hedgePow: 40, formationEach: 0.1,
  formationMax: 0.5, reflexMs: 6000, rearguard: 0.75, fissure: 1.6, crackMs: 6000, aftershock: 0.5, upheaval: 1, statueMs: 3000, flowMs: 6000,
  burdenMs: 4000, windMs: 3000, defyMs: 4000, emberLeapMs: 3000, searing: 1.5, kindled: 1.3, ringHeal: 0.05, cauterise: 0.2, cauterMs: 6000,
  gift: 0.7, split: 0.45, molten: 0.6, crater: 6000, boulder: 0.7, boulderMs: 8000, driftMs: 3000, smokeMs: 3000, followMs: 6000, followPow: 20,
  trailMs: 5000, backdraftPow: 30, phoenixBondMs: 10000, phoenixBurst: 0.2, ash: 0.15, pillar: 5, fuelPow: 60, hazeMs: 5000, trailCut: 0.75,
  rainPow: 0.5, prism: 0.6, kindledSpark: 2, overflowCap: 0.3, slowMend: 0.1, linkMs: 5000, lifeline: 0.2, venomBurst: 3, openWound: 1.25,
  woundMs: 4000, focusedLance: 3, wardMs: 6000, nova: 0.3, novaPow: 30, aura: 0.1, auraMs: 6000, blindMs: 6000, many: 1 / 3, martyr: 0.15,
  shelter: 0.2, noonMs: 5000, noonPow: 30, firstLight: 0.6, morning: 0.4, slowDawn: 0.4,
  // (KING-FIRST 10: Ice, Storm, Thorns)
  shell: 0.6, frozenMs: 6000, hailstone: 4, hailShield: 0.1, meltMs: 3000, waterMs: 6000, cryo: 0.6, cryoMs: 2000, comfort: 0.15,
  handMs: 6000, tombMs: 4000, tombPow: 240, splinter: 20, coldMs: 10000, cold: 1.2, breaker: 40, breakerMs: 2000, overMs: 4000, tireMs: 1500, coreMs: 2000, corePow: 50, deepMs: 8000, riverMs: 8000, zeroMs: 6000, downpour: 0.25, grounded: 2.5, discharge: 35,
  bounce: 1, slowBall: 0.6, marchMs: 6000, eye: 0.8, choke: 0.6, squeeze: 25, reckoning: 60,
  // (KING-FIRST 11: Stars, Death)
  crescent: 0.85, paleMs: 1500, tidalMs: 2000, repulse: 45, champion: 0.75, cometStun: 1000, pillarPow: 60, pillarHold: 1500, phase1: 0.05, phase2: 0.15, phase3: 0.3, wide: 0.03, wideMs: 10000, mirrorAtk: 0.25, mirrorHp: 0.5, mirrorMs: 8000,
  misdirectMs: 5000, homing: 2, stardust: 15, horizon: 25, collapse: 20, collapseEach: 10, blinkStrike: 2, fadeMs: 4000, premonitionMs: 8000, keenMs: 3000,
  sharedMs: 800, twin: 0.6, tailMs: 6000, rewindMs: 3000, borrowed: 60, darkMs: 6000, leech: 0.1, shadowMs: 10000, shadow: 0.5, echoMs: 3000,
  echoLife: 4000, rattleMs: 1000, siphon: 30, leechMs: 5000, leechShare: 1 / 3, bloodPrice: 0.15, cageMs: 4000, ossuaryMs: 6000,
  bones: { hp: 2, atk: 1.5 }, graspMs: 1000, spearBack: 0.6, marrow: 0.2, alpha: 2, packMs: 10000, ghostWolf: 35, markMs: 4000, marked: 2, doomMs: 6000,
  doom: 3, undying: 0.25, undyingMs: 3000, ritesMs: 8000, feast: 0.1, championMs: 6000, hauntMs: 4000, pillarMs: 4000, legion: 6,
  legionBoost: { hp: 0.65, atk: 0.55 }, legionMs: 5000, knight: { hp: 6, atk: 4 }, knightMs: 12000, popMs: 1000,
} as const;

/* -------------------------------------------------------------- the helpers */

const pvOf = (b: Battle): PassiveState => (b.spells.pv ??= { later: [], pools: [], zones: [], nextId: 1 });
/** The tiles a passive works on round the tile cast on: its spell's own reach (OWNER-LIST C, `spellShapes.ts`), the 3x3 for a spell not
 *  reshaped; Smite's passives keep the 3x3 they choose or sweep in (the spell itself strikes the one tile). */
const passiveReach = (id?: SpellId): Reach => (!id || id === 'smite' ? 'square3' : reachOf(id));
const inArea = (x: At, u: number, v: number, id?: SpellId) => inReach(passiveReach(id), x, u, v);
const ring = (x: At, at: At) => Math.max(Math.abs(x.u - at.u), Math.abs(x.v - at.v));
const foes = (b: Battle) => b.units.filter((x) => x.alive && x.side === 'foe');
const foesIn = (b: Battle, u: number, v: number, id?: SpellId) => foes(b).filter((x) => inArea(x, u, v, id));
const heroes = (b: Battle) => b.units.filter((x) => x.alive && x.side === 'hero' && x.id !== 0 && !defOf(x).summon);
const allHeroes = (b: Battle) => b.units.filter((x) => x.alive && x.side === 'hero' && x.id !== 0);
const byHp = (x: Unit, y: Unit) => y.hp - x.hp || x.id - y.id;
const near = (at: At) => (x: Unit, y: Unit) => apart(x, at) - apart(y, at) || x.id - y.id;
const mostWounded = (b: Battle) => heroes(b).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp || x.id - y.id)[0];
const free = (b: Battle, at: At) => standable(tileAt(b.board, at.u, at.v)) && !unitAt(b, at.u, at.v);
const fallenHeroes = (b: Battle) => b.units.filter((x) => !x.alive && x.side === 'hero' && !defOf(x).summon && x.owner === undefined && !unitAt(b, x.u, x.v));
const idx = (b: Battle, at: At) => at.v * b.board.w + at.u;
/** The nearest hero's distance to a foe (how close it stands to the line). */
const lineOf = (b: Battle) => {
  const hs = heroes(b);
  return (x: Unit) => Math.min(99, ...hs.map((h) => apart(h, x)));
};
/** FIX-RULES: a spell over the whole field has no tapped tile, so its passives that work on one place choose it themselves, by the board
 *  alone (no draw): the heart of a crowd is the one of `xs` with the most others of `xs` within `r` tiles of it, the lowest id of equals. */
const heartOf = (xs: Unit[], r: number = PV.knot): Unit | undefined => {
  const round = (x: Unit) => xs.filter((y) => y !== x && apart(y, x) <= r).length;
  return [...xs].sort((x, y) => round(y) - round(x) || x.id - y.id)[0];
};
/** FIX-RULES: the line (a column `u` or a row `v`) that holds the most of `xs`: the lowest column, or the row nearest the foes, of equals. */
const fullest = (xs: Unit[], line: 'u' | 'v'): number | undefined => {
  const n = new Map<number, number>();
  for (const x of xs) n.set(x[line], (n.get(x[line]) ?? 0) + 1);
  return [...n].sort((p, q) => q[1] - p[1] || p[0] - q[0])[0]?.[0];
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
/** The 3x3 round a tile, on the board. */
/** The tiles of the passive's reach round `at` on the board (`passiveReach`: the 3x3 unless its spell is reshaped). */
const area = (b: Battle, at: At, id?: SpellId): At[] => reachTilesOn(passiveReach(id), at.u, at.v, b.board.w, b.board.d).filter((t) => tileAt(b.board, t.u, t.v));
/** Mana for the king, what will not fit spilt as a Basic's is (or fed to an armed Decree). */
function giveMana(b: Battle, n: number): void {
  const s = b.spells;
  s.mana += n;
  if (s.mana <= MANA_MAX) return;
  const over = s.mana - MANA_MAX;
  s.mana = MANA_MAX;
  if (s.decree && !s.decree.used) feedDecree(b, over);
  else s.spill = Math.min(SPILL_MAX, (s.spill ?? 0) + over);
}
/** The free tiles within `r` of a tile (itself first), nearest first. */
const freeNear = (b: Battle, at: At, r: number): At[] => {
  const out: At[] = [];
  for (let dv = -r; dv <= r; dv++) for (let du = -r; du <= r; du++) if (free(b, { u: at.u + du, v: at.v + dv })) out.push({ u: at.u + du, v: at.v + dv });
  return out.sort((x, y) => apart(x, at) - apart(y, at) || x.v - y.v || x.u - y.u);
};
/** The free tiles on the foes' far edge (row 0) round a column, nearest it first (March of the Dead). */
const farEdge = (b: Battle, u: number): At[] =>
  Array.from({ length: b.board.w }, (_, i) => ({ u: i, v: 0 })).filter((t) => free(b, t)).sort((x, y) => Math.abs(x.u - u) - Math.abs(y.u - u) || x.u - y.u);
const colAt = (b: Battle, u: number, v: number, half: number): At[] => Array.from({ length: half * 2 + 1 }, (_, i) => ({ u, v: v - half + i })).filter((at) => tileAt(b.board, at.u, at.v));

/* -------------------------------------------------------------- may it be cast */

/** Whether a spell with this passive may be cast here, when the passive asks other than the spell does (undefined: the spell's own checks). */
export function passiveCan(b: Battle, id: SpellId, n: number, u: number, v: number): boolean | undefined {
  switch (`${id}:${n}`) {
    case 'pikeWall:1': case 'pikeWall:3': return !!tileAt(b.board, u, v);
    case 'pikeWall:2': return [-1, 0, 1].some((dv) => [-1, 0, 1].some((du) => (du || dv) && free(b, { u: u + du, v: v + dv })));
    case 'firewall:1': return heroes(b).length > 0;
    case 'icewall:1': return rowAt(b, u, v + FORWARD * 2, 1).some((t) => free(b, t) && !wallAt(b, t.u, t.v));
    case 'firewall:2': return colAt(b, u, v, 2).some((at) => standable(tileAt(b.board, at.u, at.v)) && !wallAt(b, at.u, at.v));
    case 'flameLeap:1': return heroes(b).length > 0 && foes(b).length > 0;
    case 'flameLeap:3': return heroes(b).length > 0;
    case 'phoenix:1': return heroes(b).some((x) => inArea(x, u, v));
    case 'phoenix:3': return fallenHeroes(b).length > 0;
    case 'dawn:1': case 'dawn:3': return fallenHeroes(b).length > 0;
    // (KING-FIRST 11)
    case 'blink:1': return heroes(b).length > 1;
    case 'blink:2': return heroes(b).length > 0 && foesIn(b, u, v, id).some((x) => freeNear(b, x, 1).length > 0);
    case 'blink:3': return heroes(b).length > 0;
    case 'mirage:3': { const h = mostWounded(b); return !!h && freeNear(b, h, 1).length > 0; }
    case 'wolves:3': return !!tileAt(b.board, u, v);
    case 'armyOfDead:3': return farEdge(b, u).length > 0;
    case 'bonewall:1': return foesIn(b, u, v, id).some((x) => area(b, x).some((t) => (t.u !== x.u || t.v !== x.v) && free(b, t) && !wallAt(b, t.u, t.v)));
    case 'bonewall:3': return !!tileAt(b.board, u, v);
    case 'resurrect:3': return heroes(b).some((x) => inArea(x, u, v) && x.hp > 1);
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
      const x = foesIn(b, u, v, id).sort(near(at))[0];
      if (!x) return true;
      strike(x, BASH_POWER, true);
      const h = heroes(b).sort(near(x))[0];
      if (x.alive && h) moveMany(b, h, [x], 2, 'shove', ev);
      for (const y of foes(b)) if (y !== x && apart(y, x) <= 1 && stunFor(b, y, 1000, true)) y.step = undefined;
      return true;
    }
    case 'shieldBash:2': {
      const x = foesIn(b, u, v, id).sort(near(at))[0];
      if (!x) return true;
      strike(x, BASH_POWER * PV.holdBash, true);
      const h = heroes(b).sort(near(x))[0];
      if (x.alive && h) x.taunt = { to: h.id, until: b.t + 3000 };
      return true;
    }
    case 'shieldBash:3': {
      const x = foesIn(b, u, v, id).sort(near(at))[0];
      if (!x) return true;
      strike(x, BASH_POWER, true);
      for (const y of foes(b).filter((y) => y !== x && apart(y, x) <= 2).sort(near(x)).slice(0, 2)) strike(y, BASH_POWER / 2, true);
      return true;
    }
    case 'shield:1': case 'shield:3': {
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        const hp = Math.round(x.maxHp * (n === 3 ? 0.2 : SHIELD_SHARE) * pot);
        layShield(b, x, { hp, until: n === 3 ? 1e9 : b.t + SHIELD_MS * (top ? 1.5 : 1), ...(n === 1 ? { burst: hp } : {}) });
        look(ev, id, x);
      }
      return true;
    }
    case 'shield:2': {
      const hs = allHeroes(b).filter((y) => inArea(y, u, v, id));
      const pool = { id: pv.nextId++, hp: Math.round(hs.reduce((t, x) => t + x.maxHp * SHIELD_SHARE * pot, 0)), until: b.t + SHIELD_MS * (top ? 1.5 : 1) };
      pv.pools.push(pool);
      for (const x of hs) {
        (x.pv ??= {}).pool = pool.id;
        look(ev, id, x);
      }
      return true;
    }
    case 'rally:1': {
      // (FIX-RULES: Rally has no tapped tile: the heart of your heroes' tightest knot, and those within two tiles of it)
      const c = heartOf(heroes(b));
      for (const x of c ? allHeroes(b).filter((y) => apart(y, c) <= PV.knot) : []) {
        rallyUnit(x, PV.rallyToMe, b.t + RALLY_MS);
        look(ev, id, x);
      }
      return true;
    }
    case 'rally:2': {
      const fallen = b.units.filter((x) => x.side === 'hero' && !defOf(x).summon && x.id !== 0).reduce((t, x) => t + (x.alive ? 0 : 1) + (x.lifeRises ?? 0), 0);
      for (const x of allHeroes(b)) {
        rallyUnit(x, PV.lastStand + PV.lastStandEach * fallen, b.t + RALLY_MS);
        look(ev, id, x);
      }
      return true;
    }
    case 'rally:3': {
      // (FIX-RULES: no tapped tile: it starts on the hero who strikes hardest, the lowest id of equals)
      const x = heroes(b).sort((p, q) => atkOf(q) - atkOf(p) || p.id - q.id)[0];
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
      // (FIX-RULES: no tapped tile: the hero whose meter is emptiest, the lowest id of equals)
      const x = heroes(b).sort((p, q) => p.charge - q.charge || p.id - q.id)[0];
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
        if (share > 0) layShield(b, x, { hp: Math.round(x.maxHp * share * pot), until: b.t + BULWARK_MS * (top ? 1.5 : 1) });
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
        layShield(b, x, { hp: Math.round(x.maxHp * PV.rearguard * pot), until: b.t + BULWARK_MS * (top ? 1.5 : 1) });
        look(ev, id, x);
      }
      return true;
    case 'quake:1': {
      // (FIX-RULES: no tapped tile: the column that holds the most foes, the lowest of equals)
      const col = fullest(foes(b), 'u');
      if (col === undefined) return true;
      for (const x of foes(b).filter((y) => y.u === col)) strike(x, QUAKE_POWER * PV.fissure);
      const tiles = colAt(b, col, 0, b.board.d).map((t) => idx(b, t));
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
      const x = foesIn(b, u, v, id).sort(byHp)[0];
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
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        heal(x, PV.cauterise * pot, ev);
        (x.pv ??= {}).cauter = b.t + PV.cauterMs;
        look(ev, id, x);
      }
      return true;
    case 'hearthfire:3': {
      const x = allHeroes(b).filter((y) => inArea(y, u, v, id)).sort((y, z) => y.hp / y.maxHp - z.hp / z.maxHp || y.id - z.id)[0];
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
      for (const x of foesIn(b, u, v, id)) {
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
      const x = allHeroes(b).filter((y) => inArea(y, u, v, id)).sort((y, z) => y.hp / y.maxHp - z.hp / z.maxHp || y.id - z.id)[0];
      if (x) {
        (x.pv ??= {}).bond = b.t + PV.phoenixBondMs;
        look(ev, id, x);
      }
      return true;
    }
    case 'phoenix:2': {
      const x = b.units.filter((y) => !y.alive && y.side === 'hero' && !defOf(y).summon && inArea(y, u, v, id) && !unitAt(b, y.u, y.v)).sort(near(at))[0];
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
      const x = foesIn(b, u, v, id).sort(byHp)[0];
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
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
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
      const fs = foesIn(b, u, v, id).sort(near(at)).slice(0, 3);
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
      const x = foesIn(b, u, v, id).sort(near(at))[0];
      if (x) strike(x, SPARK_POWER * PV.kindledSpark);
      return true;
    }
    case 'sunspark:3': {
      const x = foesIn(b, u, v, id).sort(near(at))[0];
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
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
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
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        x.hot = { amount: x.maxHp * PV.slowMend * pot, every: 1000, next: b.t + 1000, until: b.t + 6001, by: x.id };
        if (top) cleanse(b, x);
        look(ev, id, x);
      }
      return true;
    case 'heal:3': {
      const link = pv.nextId++;
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        heal(x, PV.lifeline * pot, ev);
        (x.pv ??= {}).link = { id: link, until: b.t + PV.linkMs };
        look(ev, id, x);
      }
      return true;
    }
    case 'venom:1': case 'venom:2': case 'venom:3': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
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
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (!x) return true;
      for (const y of [x, ...foes(b).filter((z) => z !== x && apart(z, x) <= 2).sort(near(x)).slice(0, 2)]) {
        strike(y, VIPER_POWER);
        if (y.alive) poisonFor(b, KING, y);
      }
      return true;
    }
    case 'viperStrike:2': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (!x) return true;
      strike(x, VIPER_POWER);
      if (x.alive) (x.pv ??= {}).frail = { until: b.t + PV.woundMs * (top ? 1.5 : 1), mult: PV.openWound };
      return true;
    }
    case 'viperStrike:3': {
      const x = foesIn(b, u, v, id).sort((y, z) => y.hp - z.hp || y.id - z.id)[0];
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
      const hs = n === 3 ? allHeroes(b) : allHeroes(b).filter((y) => inArea(y, u, v, id));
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
      // (FIX-RULES: no tapped tile: the heart of your heroes' tightest knot)
      const x = heartOf(heroes(b));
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
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (x) strike(x, SMITE_POWER * (0.5 + 1.5 * (1 - x.hp / x.maxHp)), true);
      return true;
    }
    case 'smite:2':
      for (const x of foesIn(b, u, v, id)) strike(x, SMITE_POWER * PV.many, true);
      return true;
    case 'smite:3': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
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

    /* ---------------------------------------------- Ice (KING-FIRST 10) */
    case 'iceShard:1': {
      for (const y of foesIn(b, u, v, id)) {
        strike(y, PV.splinter);
        if (y.alive) chillFor(b, y, SLOW_MS, true, true);
      }
      return true;
    }
    case 'iceShard:2': case 'iceShard:3': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (!x) return true;
      const cold = hasAil(x, 'chill', b.t) || (x.slowUntil !== undefined && x.slowUntil > b.t);
      strike(x, STRIKES.iceShard!.power);
      if (!x.alive) return true;
      if (n === 2 && cold && freezeFor(b, x, 1000, true)) x.step = undefined;
      if (n === 3) (x.pv ??= {}).snap = true;
      return true;
    }
    case 'frostArmour:1': case 'frostArmour:3':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        const until = b.t + SHIELD_MS * (top ? 1.5 : 1);
        const hp = Math.round(x.maxHp * (n === 1 ? 0.2 : 0.35) * pot);
        layShield(b, x, { hp, until, ...(n === 3 ? { burst: hp } : {}) });
        if (n === 1) (x.pv ??= {}).bite = until;
        else (x.pv ??= {}).rime = true;
        look(ev, id, x);
      }
      return true;
    case 'frostArmour:2': {
      const x = allHeroes(b).filter((y) => inArea(y, u, v, id)).sort((y, z) => y.hp / y.maxHp - z.hp / z.maxHp || y.id - z.id)[0];
      if (!x) return true;
      const until = b.t + SHIELD_MS * (top ? 1.5 : 1);
      layShield(b, x, { hp: Math.round(x.maxHp * PV.shell * pot), until });
      x.rootUntil = Math.max(x.rootUntil ?? 0, until);
      x.step = undefined;
      look(ev, id, x);
      return true;
    }
    case 'frost:1':
      for (const x of foesIn(b, u, v, id)) {
        chillFor(b, x, PV.coldMs, true, true);
        (x.pv ??= {}).frail = { until: b.t + PV.coldMs, mult: PV.cold };
        look(ev, id, x);
      }
      return true;
    case 'frost:2':
      for (let i = 0; i < 3; i++) later(b, { at: b.t + i * 1500, what: 'pulse', u, v });
      return true;
    case 'frost:3':
      pv.zones.push({ kind: 'frost', tiles: area(b, at, id).map((t) => idx(b, t)), until: b.t + PV.frozenMs, pow: 0, on: {}, next: b.t });
      for (const x of foesIn(b, u, v, id)) if (freezeFor(b, x, 1000, true)) x.step = undefined;
      return true;
    case 'hail:1': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (x) for (let i = 0; i < 3; i++) later(b, { at: b.t + i * 1000, what: 'hail', to: x.id, pow: STRIKES.hail!.power * pot });
      return true;
    }
    case 'hail:2': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (!x) return true;
      strike(x, STRIKES.hail!.power * PV.hailstone, true);
      const h = heroes(b).sort(near(x))[0];
      if (x.alive && h) moveMany(b, h, [x], 1, 'shove', ev);
      return true;
    }
    case 'hail:3':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        x.shield = { hp: Math.max(x.shield?.hp ?? 0, Math.round(x.maxHp * PV.hailShield * pot)), until: b.t + SHIELD_MS };
        look(ev, id, x);
      }
      return true;
    case 'shatter:1':
      for (const x of foesIn(b, u, v, id)) {
        const frozen = isFrozen(b, x);
        const brittle = frozen || (x.slowUntil !== undefined && x.slowUntil > b.t) || hasAil(x, 'chill', b.t);
        strike(x, SHATTER_POWER * (brittle ? 2 : 1), true);
        if (frozen) for (const y of foes(b).filter((z) => z !== x && apart(z, x) === 1)) strike(y, SHATTER_POWER / 2);
      }
      return true;
    case 'shatter:2':
      for (const x of foesIn(b, u, v, id)) {
        (x.pv ??= {}).brittle = true;
        look(ev, id, x);
      }
      return true;
    case 'shatter:3':
      for (const x of foes(b).filter((y) => isFrozen(b, y) || (y.slowUntil !== undefined && y.slowUntil > b.t) || hasAil(y, 'chill', b.t))) strike(x, SHATTER_POWER, true);
      return true;
    case 'icewall:1': {
      const tiles = rowAt(b, u, v + FORWARD * 2, top ? 2 : 1).filter((t) => !wallAt(b, t.u, t.v));
      const h = heroes(b)[0];
      const fs = foes(b).filter((x) => tiles.some((t) => t.u === x.u && Math.abs(t.v - x.v) <= 1));
      if (h && fs.length) moveMany(b, h, fs, 2, 'shove', ev);
      for (const x of fs) look(ev, id, x);
      raiseWall(b, KING, tiles.filter((t) => free(b, t)), 'ice', WALLS.icewall.ms, ev, {});
      return true;
    }
    case 'icewall:2':
      raiseWall(b, KING, c.wallTiles, 'wind', WALLS.icewall.ms, ev, {});
      return true;
    case 'icewall:3':
      raiseWall(b, KING, c.wallTiles, 'ice', PV.meltMs, ev, {});
      pv.zones.push({ kind: 'ice', tiles: c.wallTiles.map((t) => idx(b, t)), until: b.t + PV.meltMs + PV.waterMs, pow: 0, next: b.t + PV.meltMs });
      return true;
    case 'mendingFrost:1':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        heal(x, PV.cryo * pot, ev);
        stunFor(b, x, PV.cryoMs, true, 'freeze');
        (x.pv ??= {}).statue = b.t + PV.cryoMs;
        look(ev, id, x);
      }
      return true;
    case 'mendingFrost:2':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        heal(x, PV.comfort * pot, ev);
        (x.pv ??= {}).chillHand = b.t + PV.handMs;
        look(ev, id, x);
      }
      return true;
    case 'mendingFrost:3':
      for (let i = 1; i <= 16; i++) later(b, { at: b.t + i * 500, what: 'bloom', u, v, pow: 0.3 * pot, n: i === 16 ? 1 : 0 });
      pv.nextId++;
      return true;
    case 'deepfreeze:1': case 'deepfreeze:2': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (!x) return true;
      const ms = n === 1 ? PV.tombMs : PV.coreMs;
      if (freezeFor(b, x, ms, true)) x.step = undefined;
      // (Ice Tomb: out of the fight while it holds, then the ice cracks on it a moment after)
      if (n === 1) {
        (x.pv ??= {}).statue = b.t + ms;
        later(b, { at: b.t + ms + 100, what: 'crack', to: x.id, pow: PV.tombPow * pot });
      } else later(b, { at: b.t + ms, what: 'core', to: x.id, pow: PV.corePow * pot });
      look(ev, id, x);
      return true;
    }
    case 'deepfreeze:3': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (!x) return true;
      chillFor(b, x, PV.deepMs, true, false);
      (x.pv ??= {}).frail = { until: b.t + PV.deepMs, mult: 1.15 };
      look(ev, id, x);
      return true;
    }
    case 'glacier:1': {
      const fs = foes(b).filter((y) => y.v === v);
      const h = heroes(b)[0];
      for (const x of fs) {
        chillFor(b, x, SLOW_MS, true, true);
        look(ev, id, x);
      }
      if (h && fs.length) moveMany(b, h, fs, 2, 'shove', ev);
      return true;
    }
    case 'glacier:2':
      for (const x of foes(b).filter((y) => y.v === v && Math.abs(y.u - u) <= 1)) {
        if (stunFor(b, x, 2000, true)) x.step = undefined;
        look(ev, id, x);
      }
      return true;
    case 'glacier:3': {
      const tiles = rowAt(b, u, v, b.board.w).map((t) => idx(b, t));
      pv.zones.push({ kind: 'ice', tiles: [...new Set(tiles)], until: b.t + PV.riverMs, pow: 0, next: b.t });
      return true;
    }
    case 'absoluteZero:1': {
      // (FIX-RULES: no tapped tile: the heart of the foes' thickest knot, and those within two tiles of it)
      const c = heartOf(foes(b));
      for (const x of c ? foes(b).filter((y) => apart(y, c) <= PV.knot) : []) {
        if (freezeFor(b, x, PV.zeroMs, true)) x.step = undefined;
        look(ev, id, x);
      }
      return true;
    }
    case 'absoluteZero:2': case 'absoluteZero:3':
      for (const x of foes(b)) {
        if (freezeFor(b, x, n === 2 ? 1500 : 2000, true)) x.step = undefined;
        if (n === 2) (x.pv ??= {}).frail = { until: b.t + 6000, mult: 1.5 };
        look(ev, id, x);
      }
      if (n === 3) later(b, { at: b.t + 2000, what: 'toll', pow: 0.1 });
      return true;
    /* ---------------------------------------------- Storm (KING-FIRST 10) */
    case 'spark:1': {
      const x = foesIn(b, u, v, id).sort(near(at))[0];
      if (!x) return true;
      const more = foes(b).filter((y) => y !== x && apart(y, x) <= 3).sort(near(x)).slice(0, top ? 2 : 1);
      for (const y of [x, ...more]) {
        strike(y, STRIKES.spark!.power);
        if (y.alive) shockFor(b, KING, y);
      }
      return true;
    }
    case 'spark:2': {
      const x = foesIn(b, u, v, id).sort(near(at))[0];
      if (!x) return true;
      const shocked = hasAil(x, 'shock', b.t);
      strike(x, STRIKES.spark!.power);
      if (x.alive && shocked && stunFor(b, x, 1000, true)) x.step = undefined;
      return true;
    }
    case 'spark:3': {
      const h = heroes(b).sort(near(at))[0];
      if (h) {
        (h.pv ??= {}).charged = top ? 5 : 3;
        look(ev, id, h);
      }
      return true;
    }
    case 'squall:1': {
      const h = heroes(b).sort(near(at))[0];
      if (h) for (let i = 1; i <= 5; i++) later(b, { at: b.t + i * 1000, what: 'squall', to: h.id, pow: SQUALL_SHARE * pot });
      return true;
    }
    case 'squall:2':
      for (const x of foesIn(b, u, v, id)) {
        (x.pv ??= {}).drench = b.t + 5000;
        look(ev, id, x);
      }
      for (let i = 1; i <= 5; i++) later(b, { at: b.t + i * 1000, what: 'drench' });
      return true;
    case 'squall:3':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        heal(x, PV.downpour * pot, ev);
        putOut(x);
        look(ev, id, x);
      }
      return true;
    case 'chain:1': case 'chain:2': case 'chain:3': {
      const first = foesIn(b, u, v, id).sort(near(at));
      if (!first.length) return true;
      if (n === 3) {
        const x = first[0];
        strike(x, CHAIN_POWER * PV.grounded, true);
        if (x.alive) {
          shockFor(b, KING, x);
          if (stunFor(b, x, 1000, true)) x.step = undefined;
        }
        return true;
      }
      const hit = new Set<number>();
      const run = (start: Unit, jumps: number, power: number, fall: number) => {
        let atU: Unit | undefined = start;
        for (let k = 0; atU && k <= jumps; k++) {
          hit.add(atU.id);
          strike(atU, power);
          if (atU.alive) shockFor(b, KING, atU);
          power *= fall;
          const from: Unit = atU;
          if (k === jumps) break;
          atU = foes(b).filter((y) => !hit.has(y.id) && apart(y, from) <= CHAIN_REACH).sort(near(from))[0];
          if (atU) ev.push({ kind: 'arc', from: from.id, to: atU.id });
        }
      };
      if (n === 1) run(first[0], 6 + (top ? 1 : 0), CHAIN_POWER * 0.75, 0.9);
      else for (const x of first.slice(0, 2)) run(x, 1 + (top ? 1 : 0), CHAIN_POWER, CHAIN_FALLOFF);
      return true;
    }
    case 'staticShock:1':
      pv.zones.push({ kind: 'static', tiles: area(b, at, id).map((t) => idx(b, t)), until: b.t + 4000, pow: 0, on: {}, next: b.t });
      for (const x of foesIn(b, u, v, id)) shockFor(b, KING, x);
      return true;
    case 'staticShock:2':
      for (const x of foesIn(b, u, v, id).filter((y) => hasAil(y, 'shock', b.t))) strike(x, PV.discharge);
      return true;
    case 'staticShock:3':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        (x.pv ??= {}).zap = b.t + 6000;
        look(ev, id, x);
      }
      return true;
    case 'thunderclap:1': {
      // (FIX-RULES: no tapped tile: the hero with the most foes beside it, the lowest id of equals)
      const beset = (x: Unit) => foes(b).filter((y) => apart(y, x) <= 1).length;
      const h = heroes(b).sort((p, q) => beset(q) - beset(p) || p.id - q.id)[0];
      if (!h) return true;
      for (const x of foes(b).filter((y) => apart(y, h) <= 1)) {
        strike(x, THUNDER_POWER);
        if (x.alive && stunFor(b, x, 2500, true)) x.step = undefined;
      }
      return true;
    }
    case 'thunderclap:2': {
      const fs = foes(b).filter((y) => heroes(b).some((h) => apart(h, y) <= 1));
      for (const x of fs) strike(x, THUNDER_POWER * (0.6 + 0.2 * fs.length));
      return true;
    }
    case 'thunderclap:3':
      later(b, { at: b.t + 3000, what: 'thunder', pow: THUNDER_POWER * pot });
      return true;
    case 'gale:1':
      for (const h of heroes(b).filter((y) => inArea(y, u, v, id))) {
        const ahead = [2, 1].map((k) => ({ u: h.u, v: h.v + FORWARD * k })).find((t) => free(b, t));
        if (ahead) leap(b, h, ahead, ev, id);
        h.hasteUntil = b.t + 3000;
        ev.push({ kind: 'haste', to: h.id, ms: 3000 });
      }
      return true;
    case 'gale:2':
      for (const x of foesIn(b, u, v, id)) {
        if (stunFor(b, x, 1500, true)) x.step = undefined;
        look(ev, id, x);
      }
      return true;
    case 'gale:3': {
      const h = heroes(b).sort(near(at))[0];
      const fs = foesIn(b, u, v, id);
      if (!h || !fs.length) return true;
      for (const x of fs) strike(x, PV.breaker);
      const left = fs.filter((x) => x.alive);
      const plans = moveMany(b, h, left, 3, 'shove', ev);
      plans.forEach((p, i) => {
        const x = left[i];
        if (p?.slam && x?.alive && stunFor(b, x, PV.breakerMs, true)) x.step = undefined;
      });
      return true;
    }
    case 'seaSpray:1': case 'seaSpray:2': case 'seaSpray:3': {
      // (FIX-RULES: Spray Line has no tapped row: the row that holds the most heroes, the one nearest the foes of equals)
      const line = n === 3 ? fullest(heroes(b), 'v') : undefined;
      const hs = n === 3 ? allHeroes(b).filter((y) => y.v === line) : allHeroes(b);
      for (const x of hs) {
        if (n !== 1) layShield(b, x, { hp: Math.round(x.maxHp * (n === 2 ? 0.3 : 0.4) * pot), until: b.t + SHIELD_MS });
        if (n !== 2) {
          const ms = n === 1 ? 6000 : 5000;
          x.hasteUntil = b.t + ms;
          ev.push({ kind: 'haste', to: x.id, ms });
        }
        look(ev, id, x);
      }
      if (n === 2) for (const f of foes(b).filter((y) => heroes(b).some((h) => apart(h, y) <= 1))) chillFor(b, f, 3000, true, false);
      return true;
    }
    case 'ballLightning:1': {
      const count = (col: number) => (tileAt(b.board, col, 0) ? foes(b).filter((y) => y.u === col).length : -1);
      const next = count(u + 1) > count(u - 1) ? u + 1 : u - 1;
      for (const x of foes(b).filter((y) => y.u === u || y.u === next).sort((y, z) => y.u - z.u || y.v - z.v || y.id - z.id)) {
        strike(x, STRIKES.ballLightning!.power * PV.bounce);
        if (x.alive) shockFor(b, KING, x);
      }
      return true;
    }
    case 'ballLightning:2':
      for (let i = 0; i < 5; i++) later(b, { at: b.t + i * 1000, what: 'ball', u, v: v + FORWARD * i, pow: STRIKES.ballLightning!.power * PV.slowBall * pot });
      return true;
    case 'ballLightning:3': {
      const near0 = lineOf(b);
      const x = foes(b).filter((y) => y.u === u).sort((y, z) => near0(y) - near0(z) || y.id - z.id)[0];
      if (!x) return true;
      for (const y of foesIn(b, x.u, x.v)) {
        strike(y, STRIKES.ballLightning!.power);
        if (y.alive) shockFor(b, KING, y);
      }
      mark(ev, { u: x.u, v: x.v }, 300);
      return true;
    }
    case 'haste:1': case 'haste:2': case 'haste:3':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        if (n === 3) (x.pv ??= {}).march = b.t + PV.marchMs;
        {
          const ms = n === 1 ? PV.overMs : HASTE_MS;
          x.hasteUntil = b.t + ms;
          ev.push({ kind: 'haste', to: x.id, ms });
          if (n === 1) {
            (x.pv ??= {}).over = b.t + ms;
            later(b, { at: b.t + ms, what: 'tire', to: x.id });
          } else if (n === 2) (x.pv ??= {}).gust = b.t + ms;
        }
        if (top) x.charge = Math.min(CHARGE_MAX, x.charge + 20);
        look(ev, id, x);
      }
      return true;
    case 'eyeOfStorm:1': {
      // (FIX-RULES: no tapped tile: the heart of the foes' thickest knot, and those within two tiles of it)
      const c = heartOf(foes(b));
      for (const x of c ? foes(b).filter((y) => apart(y, c) <= PV.knot) : []) {
        for (let i = 0; i < 2 && x.alive; i++) strike(x, STORM_POWER);
        if (x.alive) shockFor(b, KING, x);
      }
      return true;
    }
    case 'eyeOfStorm:2':
      for (const x of foes(b).sort(byHp).slice(0, top ? 10 : 6)) {
        shockFor(b, KING, x);
        if (stunFor(b, x, 2000, true)) x.step = undefined;
        look(ev, id, x);
      }
      return true;
    case 'eyeOfStorm:3': {
      const x = foes(b).sort(byHp)[0];
      if (x) for (let i = 0; i < 6; i++) later(b, { at: b.t + i * 1000, what: 'eye', to: x.id, pow: STORM_POWER * PV.eye * pot });
      return true;
    }
    /* ---------------------------------------------- Thorns (KING-FIRST 10) */
    case 'thornDart:1': case 'thornDart:3': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (!x) return true;
      strike(x, STRIKES.thornDart!.power);
      if (!x.alive) return true;
      if (n === 1) {
        bleedFor(b, KING, x, 0.04, 3000);
        chillFor(b, x, 3000, true, false);
      } else silenceFor(b, x, 4000);
      return true;
    }
    case 'thornDart:2':
      for (const x of foesIn(b, u, v, id).sort(near(at)).slice(0, 3)) {
        strike(x, STRIKES.thornDart!.power / 3);
        if (x.alive) poisonFor(b, KING, x);
      }
      return true;
    case 'rosewater:1':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        heal(x, 0.2 * pot, ev);
        (x.pv ??= {}).venomHand = b.t + 6000;
        look(ev, id, x);
      }
      return true;
    case 'rosewater:2':
      for (let i = 1; i <= 8; i++) later(b, { at: b.t + i * 1000, what: 'rose', u, v, pow: 0.05 * pot });
      ev.push({ kind: 'terrain', u, v, what: 'thorns', ms: 1000 });
      return true;
    case 'rosewater:3':
      for (const x of heroes(b).sort((y, z) => y.hp / y.maxHp - z.hp / z.maxHp || y.id - z.id).slice(0, 3)) {
        heal(x, 0.25 * pot, ev);
        if (top) cleanse(b, x);
        look(ev, id, x);
      }
      return true;
    case 'hex:1': case 'hex:2': case 'hex:3':
      for (const x of foesIn(b, u, v, id)) {
        if (n === 3) (x.pv ??= {}).frail = { until: b.t + HEX_MS, mult: 1.3 };
        else {
          if (x.weakUntil === undefined) x.power = (x.power ?? 1) * HEX_MULT;
          x.weakUntil = b.t + HEX_MS;
          if (n === 1) (x.pv ??= {}).folly = { until: b.t + HEX_MS, n: 0 };
          else (x.pv ??= {}).linger = true;
        }
        curseFor(b, KING, x, HEX_MS);
        if (top) chillFor(b, x, SLOW_MS, true, true);
        look(ev, id, x);
      }
      return true;
    case 'briarLash:1': {
      const x = foes(b).filter((y) => y.v === v).sort((y, z) => Math.abs(y.u - u) - Math.abs(z.u - u) || y.id - z.id)[0];
      if (x) {
        strike(x, STRIKES.briarLash!.power);
        if (x.alive && stunFor(b, x, 1500, true)) x.step = undefined;
      }
      return true;
    }
    case 'briarLash:2': case 'briarLash:3': {
      const fs = foes(b).filter((y) => y.v === v).sort((y, z) => y.u - z.u || y.id - z.id);
      for (const x of fs) {
        strike(x, STRIKES.briarLash!.power * (top ? 2 : 1));
        if (!x.alive) continue;
        if (n === 3) bleedFor(b, KING, x, 0.04, 4000);
        else chillFor(b, x, SLOW_MS, true, true);
      }
      // (Thorn Pull: each dragged a tile towards the hero nearest it)
      if (n === 2) for (const x of fs.filter((y) => y.alive)) {
        const h = heroes(b).sort(near(x))[0];
        if (h) moveMany(b, h, [x], 1, 'drag', ev);
      }
      return true;
    }
    case 'poison:1':
      for (let i = 0; i < 6; i++) b.spells.clouds.push({ u, v: v + FORWARD * i, until: b.t + (i + 1) * 1000, next: b.t + i * 1000 + 1000, ...(pot !== 1 ? { mult: pot } : {}) });
      return true;
    case 'poison:2':
      b.spells.clouds.push({ u, v, until: b.t + 6000 + (top ? 3000 : 0), next: b.t + 1000, mult: pot * PV.choke });
      for (let i = 0; i < 6; i++) later(b, { at: b.t + i * 1000, what: 'choke', u, v });
      return true;
    case 'poison:3':
      for (let i = 1; i <= 6; i++) later(b, { at: b.t + i * 1000, what: 'drop', u, v, pow: pot });
      ev.push({ kind: 'terrain', u, v, what: 'thorns', ms: 1000 });
      return true;
    case 'snare:1': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (x) {
        if (stunFor(b, x, 5000, true)) x.step = undefined;
        look(ev, id, x);
      }
      return true;
    }
    case 'snare:2':
      pv.zones.push({ kind: 'trap', tiles: area(b, at, id).map((t) => idx(b, t)), until: b.t + 15000, pow: 0, on: Object.fromEntries(foesIn(b, u, v, id).map((x) => [x.id, idx(b, x)])) });
      return true;
    case 'snare:3':
      for (const x of foesIn(b, u, v, id)) {
        if (stunFor(b, x, 3000, true)) x.step = undefined;
        look(ev, id, x);
      }
      for (let i = 1; i <= 3; i++) later(b, { at: b.t + i * 1000, what: 'squeeze', u, v, pow: PV.squeeze * pot });
      return true;
    case 'thornMantle:1':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        (x.pv ??= {}).thorn = b.t + 6000;
        look(ev, id, x);
      }
      return true;
    case 'thornMantle:2': case 'thornMantle:3':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        const until = b.t + SHIELD_MS * (top ? 1.5 : 1);
        layShield(b, x, { hp: Math.round(x.maxHp * (n === 2 ? 0.3 : 0.15) * pot), until });
        if (n === 2) later(b, { at: until - 100, what: 'roseEnd', to: x.id });
        else ward(b, x, until - b.t);
        look(ev, id, x);
      }
      return true;
    case 'wilt:1': case 'wilt:2': {
      let stripped = 0;
      for (const x of foesIn(b, u, v, id)) {
        stripped += x.shield && x.shield.until > b.t ? x.shield.hp : 0;
        x.shield = undefined;
        strike(x, STRIKES.wilt!.power * (top ? 2 : 1));
        if (n === 1 && x.alive) {
          x.healMult = 0.5;
          later(b, { at: b.t + 8000, what: 'unwither', to: x.id });
        }
      }
      if (n === 2 && stripped > 0) {
        const hs = heroes(b).sort(near(at)).slice(0, 2);
        for (const h of hs) {
          h.shield = { hp: Math.max(h.shield?.hp ?? 0, Math.round(stripped / hs.length)), until: b.t + SHIELD_MS };
          look(ev, id, h);
        }
      }
      return true;
    }
    case 'wilt:3': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (!x) return true;
      const held = x.shield && x.shield.until > b.t ? x.shield.hp : 0;
      x.shield = undefined;
      strike(x, Math.max(STRIKES.wilt!.power * (top ? 2 : 1), held), true);
      return true;
    }
    case 'charm:1': case 'charm:3': {
      const x = foesIn(b, u, v, id).filter((y) => (y.size ?? 1) <= 1).sort(byHp)[0];
      if (!x) return true;
      const ms = n === 1 ? 10000 : top ? 6000 : 4000;
      charmFor(b, x, ms);
      look(ev, id, x);
      if (n === 1) for (let i = 1; i <= 10; i++) later(b, { at: b.t + i * 1000, what: 'wilt', to: x.id, pow: 0.03 });
      else later(b, { at: b.t + ms, what: 'heartbreak', to: x.id, pow: 0.25 });
      return true;
    }
    case 'charm:2':
      for (const x of foesIn(b, u, v, id).filter((y) => (y.size ?? 1) <= 1)) {
        charmFor(b, x, 1500);
        look(ev, id, x);
      }
      return true;
    case 'gardensDue:1': {
      let stacks = 0;
      for (const x of foes(b)) {
        const before = (x.ail ?? []).length;
        x.ail = (x.ail ?? []).filter((a) => a.kind !== 'poison' && a.kind !== 'curse');
        stacks += before - x.ail.length;
        if (x.weakUntil !== undefined && x.weakUntil > b.t) {
          stacks++;
          x.weakUntil = b.t;
        }
        if (before !== x.ail.length) look(ev, id, x);
      }
      for (const h of allHeroes(b)) heal(h, Math.min(0.4, 0.04 * stacks) * pot, ev);
      return true;
    }
    case 'gardensDue:2':
      for (const x of foes(b).filter((y) => hasAil(y, 'poison', b.t)))
        for (const y of foes(b).filter((z) => z !== x && apart(z, x) === 1)) {
          look(ev, id, y);
          poisonFor(b, KING, y);
          poisonFor(b, KING, y);
        }
      return true;
    case 'gardensDue:3': {
      const sick = foes(b).filter((y) => hasAil(y, 'poison', b.t) || hasAil(y, 'curse', b.t) || (y.weakUntil !== undefined && y.weakUntil > b.t));
      const x = foes(b).filter((y) => hasAil(y, 'poison', b.t)).sort(byHp)[0];
      if (x) for (let i = 0; i < sick.length && x.alive; i++) strike(x, PV.reckoning * (top ? 1.5 : 1), true);
      return true;
    }
    /* ---------------------------------------------- Stars (KING-FIRST 11) */
    case 'moonbeam:1':
      for (const x of foesIn(b, u, v, id).sort(byHp).slice(0, 2)) strike(x, STRIKES.moonbeam!.power * PV.crescent);
      return true;
    case 'moonbeam:2': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (!x) return true;
      (x.pv ??= {}).daze = { until: b.t + PV.paleMs, every: 1, n: 0 };
      look(ev, id, x);
      return true;
    }
    case 'moonbeam:3': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (!x) return true;
      strike(x, STRIKES.moonbeam!.power);
      if (x.alive && stunFor(b, x, PV.tidalMs, true)) x.step = undefined;
      return true;
    }
    case 'renewal:1':
      [PV.phase1, PV.phase2, PV.phase3].forEach((sh, i) => later(b, { at: b.t + i * 2000, what: 'phase', u, v, pow: sh * pot }));
      return true;
    case 'renewal:2': case 'renewal:3': {
      const hs = n === 2 ? allHeroes(b) : allHeroes(b).filter((y) => inArea(y, u, v, id));
      const ms = n === 2 ? PV.wideMs : RENEWAL_MS;
      for (const x of hs) {
        x.hot = { amount: x.maxHp * (n === 2 ? PV.wide : RENEWAL_SHARE / 2) * pot, every: 1000, next: b.t + 1000, until: b.t + ms + 1, by: x.id };
        look(ev, id, x);
      }
      if (n === 3) for (let i = 1; i <= RENEWAL_MS / 2000; i++) later(b, { at: b.t + i * 2000, what: 'tithe' });
      return true;
    }
    case 'mirage:1': {
      const h = heroes(b).sort(near(at))[0];
      const spot = freeNear(b, at, 1)[0];
      if (!h || !spot) return true;
      const atk = defOf(h).atk * (h.power ?? 1) * PV.mirrorAtk;
      const m = addUnit(b, 'mirror', spot.u, spot.v, { hp: (h.maxHp * PV.mirrorHp) / UNITS.mirror.hp, atk: atk / UNITS.mirror.atk });
      m.expires = b.t + PV.mirrorMs;
      m.life = PV.mirrorMs;
      look(ev, id, m);
      return true;
    }
    case 'mirage:2': case 'mirage:3': {
      const h = n === 3 ? mostWounded(b) : undefined;
      const spots = n === 3 && h ? freeNear(b, h, 1) : freeNear(b, at, 1);
      const made = spots.slice(0, top ? 3 : DECOYS).map((t) => addUnit(b, 'decoy', t.u, t.v));
      for (const d of made) {
        if (n === 2) (d.pv ??= {}).pop = true;
        look(ev, id, d);
      }
      if (n === 3 && h && made.length) foes(b).filter((y) => apart(y, h) <= 2).forEach((y, i) => (y.taunt = { to: made[i % made.length].id, until: b.t + PV.misdirectMs }));
      return true;
    }
    case 'fallingStar:1':
      for (let i = 0; i < 3; i++) fall(b, { u, v: v + FORWARD * 2 * i }, METEOR_MS + i * 300, STAR_POWER * (top ? 1.5 : 1), pot, ev);
      return true;
    case 'fallingStar:2': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (!x) return true;
      later(b, { at: b.t + METEOR_MS, what: 'homing', to: x.id, pow: STAR_POWER * PV.homing * (top ? 1.5 : 1) * pot });
      mark(ev, x, METEOR_MS);
      return true;
    }
    case 'fallingStar:3':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        x.charge = Math.min(CHARGE_MAX, x.charge + PV.stardust);
        look(ev, id, x);
      }
      return true;
    case 'gravityWell:1': {
      const by = heroes(b).sort(near(at))[0];
      for (const x of foes(b).filter((y) => apart(y, at) <= WELL_REACH && apart(y, at) > 0).sort((y, z) => apart(y, at) - apart(z, at) || y.id - z.id)) {
        strike(x, PV.repulse);
        if (by && x.alive) displace(b, by, x, wayTo(at, x), top ? WELL_TOP : WELL_REACH, 'shove', ev);
      }
      return true;
    }
    case 'gravityWell:2':
      for (let i = 0; i < 4; i++) later(b, { at: b.t + i * 1000, what: 'horizon', u, v, pow: PV.horizon * pot });
      return true;
    case 'gravityWell:3': {
      const by = heroes(b).sort(near(at))[0];
      // (FIX-RULES: the Enhancement reaches a tile further, as the spell's own does)
      const reach = top ? WELL_TOP : WELL_REACH;
      const fs = foes(b).filter((y) => apart(y, at) <= reach);
      for (const x of fs.filter((y) => apart(y, at) > 0).sort((y, z) => apart(y, at) - apart(z, at) || y.id - z.id)) if (by && x.alive) displace(b, by, x, wayTo(x, at), Math.min(reach, apart(x, at)), 'shove', ev);
      for (const x of fs) if (x.alive) strike(x, PV.collapse + PV.collapseEach * fs.length);
      return true;
    }
    case 'blink:1': {
      const a = mostWounded(b);
      const c2 = heroes(b).filter((y) => y !== a).sort(near(at))[0];
      if (!a || !c2) return true;
      const from = { u: a.u, v: a.v };
      leap(b, a, { u: c2.u, v: c2.v }, ev, id);
      leap(b, c2, from, ev, id);
      return true;
    }
    case 'blink:2': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      const h = heroes(b).sort(near(at))[0];
      const spot = x && freeNear(b, x, 1)[0];
      if (!x || !h || !spot) return true;
      leap(b, h, spot, ev, id);
      hurt(b, h, x, Math.max(1, Math.round(defOf(h).atk * (h.power ?? 1) * PV.blinkStrike) - defOf(x).def), true, false, ev, 'skill');
      return true;
    }
    case 'blink:3': {
      const x = mostWounded(b);
      if (!x) return true;
      x.hideUntil = Math.max(x.hideUntil ?? 0, b.t + PV.fadeMs);
      x.busyUntil = Math.max(x.busyUntil, b.t + PV.fadeMs);
      x.step = undefined;
      x.swing = undefined;
      look(ev, id, x);
      return true;
    }
    case 'foresight:1': case 'foresight:2':
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        if (n === 1) (x.pv ??= {}).dodge = b.t + PV.premonitionMs;
        else (x.pv ??= {}).keen = b.t + PV.keenMs;
        look(ev, id, x);
      }
      return true;
    case 'foresight:3':
      for (const x of allHeroes(b)) {
        x.hideUntil = Math.max(x.hideUntil ?? 0, b.t + PV.sharedMs);
        look(ev, id, x);
      }
      return true;
    case 'comet:1': case 'comet:2': {
      const rows = n === 2 ? [v, v + FORWARD] : [v];
      for (const r of rows)
        for (const x of foes(b).filter((y) => y.v === r).sort((y, z) => y.u - z.u || y.id - z.id)) {
          strike(x, STRIKES.comet!.power * (n === 2 ? PV.twin : 1), true);
          if (top && x.alive) burnFor(b, KING, x);
        }
      if (n === 1) pv.zones.push({ kind: 'ice', tiles: rowAt(b, u, v, b.board.w).map((t) => idx(b, t)), until: b.t + PV.tailMs, pow: 0, next: b.t });
      return true;
    }
    case 'comet:3': {
      const by = heroes(b).sort(near(at))[0];
      for (const x of foes(b).filter((y) => y.u === u).sort((y, z) => y.v - z.v || y.id - z.id)) {
        strike(x, STRIKES.comet!.power, true);
        if (top && x.alive) burnFor(b, KING, x);
        if (by && x.alive) moveMany(b, by, [x], 1, 'shove', ev);
        if (x.alive && stunFor(b, x, PV.cometStun, true)) x.step = undefined;
      }
      return true;
    }
    case 'timeSlip:1':
      for (const x of allHeroes(b)) {
        later(b, { at: b.t + PV.rewindMs, what: 'rewind', to: x.id, pow: x.hp });
        look(ev, id, x);
      }
      return true;
    case 'timeSlip:2':
      for (const k of Object.keys(b.spells.ready) as SpellId[]) if (k !== id) b.spells.ready[k] = Math.min(b.spells.ready[k], b.t);
      for (const x of allHeroes(b)) look(ev, id, x);
      return true;
    case 'timeSlip:3':
      for (const x of allHeroes(b)) {
        x.charge = Math.min(CHARGE_MAX, x.charge + PV.borrowed);
        look(ev, id, x);
      }
      for (const k of Object.keys(b.spells.ready) as SpellId[]) if (k !== id) b.spells.ready[k] = Math.max(b.spells.ready[k], b.t) + SLIP_COOL_MS;
      return true;
    case 'eclipse:1': {
      const x = foes(b).sort(byHp)[0];
      if (!x) return true;
      pv.zones.push({ kind: 'dark', tiles: area(b, x).map((t) => idx(b, t)), until: b.t + PV.darkMs, pow: 0, next: b.t });
      look(ev, id, x);
      return true;
    }
    case 'eclipse:2':
      for (const x of foes(b)) {
        if (x.weakUntil === undefined) x.power = (x.power ?? 1) * HEX_MULT;
        x.weakUntil = Math.max(x.weakUntil ?? 0, b.t + (top ? 7000 : ECLIPSE_MS));
        look(ev, id, x);
      }
      for (const x of allHeroes(b)) (x.pv ??= {}).leech = b.t + (top ? 7000 : ECLIPSE_MS);
      return true;
    case 'eclipse:3': {
      const x = foes(b).sort(byHp)[0];
      if (!x) return true;
      (x.pv ??= {}).shadow = b.t + PV.shadowMs;
      chillFor(b, x, PV.shadowMs, true, true);
      look(ev, id, x);
      return true;
    }

    /* ---------------------------------------------- Death (KING-FIRST 11) */
    case 'graveBolt:1': case 'graveBolt:2': case 'graveBolt:3': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (x) strike(x, STRIKES.graveBolt!.power);
      if (n === 1 && x?.alive) (x.pv ??= {}).echo = b.t + PV.echoMs;
      if (n === 2 && x) for (const y of foes(b).filter((y) => apart(y, x) <= 1)) curseFor(b, KING, y, top ? HEX_MS * 2 : HEX_MS);
      if (n === 3)
        for (const y of foesIn(b, u, v, id)) {
          y.rootUntil = Math.max(y.rootUntil ?? 0, b.t + PV.rattleMs);
          y.step = undefined;
          look(ev, id, y);
        }
      return true;
    }
    case 'drain:1': {
      let dealt = 0;
      for (const x of foesIn(b, u, v, id)) {
        const before = x.hp;
        strike(x, PV.siphon, false);
        dealt += Math.max(0, before - Math.max(0, x.hp));
      }
      const hs = heroes(b);
      for (const h of hs) if (dealt) mendUnit(h, dealt / hs.length, ev);
      return true;
    }
    case 'drain:2': case 'drain:3': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (!x) return true;
      const low = mostWounded(b);
      if (n === 3) {
        // (the blood price: the king's mana back, the sturdiest hero's health in its place)
        const big = heroes(b).sort((p, q) => q.hp - p.hp || p.id - q.id)[0];
        giveMana(b, SPELLS.drain.cost);
        if (big) {
          const cost = Math.min(big.hp - 1, Math.round(big.maxHp * PV.bloodPrice));
          big.hp -= cost;
          ev.push({ kind: 'hit', by: 0, to: big.id, dmg: cost, heavy: false, splash: true, killed: false, src: 'skill' });
        }
      }
      const before = x.hp;
      strike(x, DRAIN_POWER * (n === 3 ? 2 : 1), true);
      const dealt = Math.max(0, before - Math.max(0, x.hp));
      if (n === 3 && low && dealt) mendUnit(low, dealt, ev);
      if (n === 2 && low && x.alive) (x.pv ??= {}).leechTo = { to: low.id, until: b.t + PV.leechMs };
      return true;
    }
    case 'bonewall:1': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (!x) return true;
      raiseWall(b, KING, area(b, x).filter((t) => (t.u !== x.u || t.v !== x.v) && free(b, t) && !wallAt(b, t.u, t.v)), 'stone', PV.cageMs, ev, {});
      look(ev, id, x);
      return true;
    }
    case 'bonewall:2': {
      const laid = raiseWall(b, KING, c.wallTiles, 'stone', WALLS.bonewall.ms, ev, {});
      later(b, { at: b.t + WALLS.bonewall.ms + 100, what: 'ossuary', u, v });
      if (!laid.length) return true;
      return true;
    }
    case 'bonewall:3':
      pv.zones.push({ kind: 'grasp', tiles: rowAt(b, u, v, top ? 2 : WALL_HALF).map((t) => idx(b, t)), until: b.t + WALLS.bonewall.ms, pow: 0, on: Object.fromEntries(foes(b).map((x) => [x.id, idx(b, x)])) });
      return true;
    case 'boneSpear:1': {
      // (down the column as ever, and it shatters at the first foe, striking the others round it)
      const line = foes(b).filter((y) => y.u === u).sort((y, z) => z.v - y.v || y.id - z.id);
      const pow = STRIKES.boneSpear!.power * (top ? 1.5 : 1);
      const x = line[0];
      for (const y of line) strike(y, pow);
      if (x) for (const y of foes(b).filter((y) => y.u !== u && Math.abs(y.u - x.u) <= 1 && Math.abs(y.v - x.v) <= 1)) strike(y, pow);
      return true;
    }
    case 'boneSpear:2': case 'boneSpear:3': {
      const line = foes(b).filter((y) => y.u === u).sort((y, z) => y.v - z.v || y.id - z.id);
      const pow = STRIKES.boneSpear!.power * (top ? 1.5 : 1) * (n === 3 ? PV.spearBack : 1);
      for (const x of line) strike(x, pow);
      if (n === 2) giveMana(b, PV.marrow * line.length);
      if (n === 3) later(b, { at: b.t + 400, what: 'spearBack', u, pow: pow * pot });
      return true;
    }
    case 'wolves:1': {
      const spot = freeNear(b, at, 1)[0];
      if (!spot) return true;
      look(ev, id, addUnit(b, 'direWolf', spot.u, spot.v, risen(b, { hp: WOLF_BOOST.hp * PV.alpha, atk: WOLF_BOOST.atk * PV.alpha })));
      return true;
    }
    case 'wolves:2':
      for (const t of freeNear(b, at, 1).slice(0, WOLVES + (top ? 1 : 0))) {
        const w = addUnit(b, 'wolf', t.u, t.v, risen(b, WOLF_BOOST));
        w.expires = b.t + PV.packMs;
        w.life = PV.packMs;
        (w.pv ??= {}).hunt = true;
        look(ev, id, w);
      }
      later(b, { at: b.t, what: 'hunt' });
      return true;
    case 'wolves:3':
      for (const col of [u - 1, u, u + 1, u + 2])
        for (const x of foes(b).filter((y) => y.u === col).sort((y, z) => z.v - y.v || y.id - z.id)) strike(x, PV.ghostWolf);
      return true;
    case 'deathMark:1': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (!x) return true;
      (x.pv ??= {}).frail = { until: b.t + PV.markMs, mult: PV.marked };
      curseFor(b, KING, x, HEX_MS);
      look(ev, id, x);
      return true;
    }
    case 'deathMark:2': case 'deathMark:3': {
      const x = foesIn(b, u, v, id).sort(byHp)[0];
      if (!x) return true;
      const pow = STRIKES.deathMark!.power * (top ? 1.5 : 1);
      if (n === 2) {
        strike(x, pow, true);
        if (x.alive) (x.pv ??= {}).passMark = true;
      } else later(b, { at: b.t + PV.doomMs, what: 'doom', to: x.id, pow: pow * PV.doom * pot });
      curseFor(b, KING, x, HEX_MS);
      look(ev, id, x);
      return true;
    }
    case 'resurrect:1': case 'resurrect:2': case 'resurrect:3': {
      const x = fallenHeroes(b).filter((y) => inArea(y, u, v, id)).sort(near(at))[0];
      if (!x) return true;
      if (n === 3) {
        const giver = heroes(b).filter((y) => inArea(y, u, v, id)).sort((p, q) => q.hp - p.hp || p.id - q.id)[0];
        const gift = giver ? Math.floor(giver.hp / 2) : 0;
        if (!giver || gift < 1) return true;
        giver.hp -= gift;
        raiseHero(b, x, gift / x.maxHp, ev);
        look(ev, id, giver);
      } else raiseHero(b, x, n === 1 ? PV.undying : 1, ev);
      if (n === 1) x.undyingUntil = b.t + PV.undyingMs;
      if (n === 2) later(b, { at: b.t + PV.ritesMs, what: 'rites', to: x.id });
      look(ev, id, x);
      return true;
    }
    case 'corpseBurst:1': case 'corpseBurst:2': {
      const reach = n === 2 ? 2 : 1;
      const dead = (y: Unit) => !y.alive && y.side === 'foe';
      const went = new Set<number>();
      const queue = b.units.filter((y) => dead(y) && inArea(y, u, v, id));
      while (queue.length) {
        const d = queue.shift()!;
        if (went.has(d.id)) continue;
        went.add(d.id);
        for (const x of foes(b).filter((y) => apart(y, d) <= reach)) {
          strike(x, BURST_POWER);
          if (x.alive && n === 2) bleedFor(b, KING, x, 0.05);
          if (x.alive && top) poisonFor(b, KING, x);
        }
        if (n === 1) queue.push(...b.units.filter((y) => dead(y) && !went.has(y.id) && apart(y, d) <= 2).sort(near(d)).slice(0, 1));
      }
      return true;
    }
    case 'corpseBurst:3': {
      const k = b.units.filter((y) => !y.alive && y.side === 'foe' && inArea(y, u, v, id)).length;
      for (const x of allHeroes(b).filter((y) => inArea(y, u, v, id))) {
        if (k) heal(x, PV.feast * k * pot, ev);
        look(ev, id, x);
      }
      return true;
    }
    case 'raisedead:1': {
      // (the strongest fallen foe on the field stands up as the king's own: a summon in its shape and with its strength, on its timer)
      const x = b.units.filter((y) => !y.alive && y.side === 'foe' && (y.size ?? 1) <= 1 && !defOf(y).summon && !b.spells.risen?.includes(y.id) && !unitAt(b, y.u, y.v)).sort((p, q) => q.maxHp - p.maxHp || p.id - q.id)[0];
      if (!x) return true;
      (b.spells.risen ??= []).push(x.id);
      const d = defOf(x);
      const w = addUnit(b, 'wraith', x.u, x.v, risen(b, { hp: (x.maxHp * PV.champion) / UNITS.wraith.hp, atk: (d.atk * (x.power ?? 1) * PV.champion) / UNITS.wraith.atk }));
      w.look = d.sheet;
      w.expires = b.t + PV.championMs;
      w.life = PV.championMs;
      look(ev, id, w);
      return true;
    }
    case 'raisedead:2': case 'raisedead:3': {
      const corpses = b.units.filter((y) => !y.alive && y.side === 'foe' && (y.size ?? 1) <= 1 && !defOf(y).summon && inArea(y, u, v, id) && !b.spells.risen?.includes(y.id) && !unitAt(b, y.u, y.v)).sort(near(at)).slice(0, top ? 3 : RAISE_COUNT);
      for (const x of corpses) (b.spells.risen ??= []).push(x.id);
      if (n === 3) {
        const laid = raiseWall(b, KING, corpses.map((x) => ({ u: x.u, v: x.v })), 'stone', PV.pillarMs, ev, {});
        for (const y of foes(b).filter((y) => laid.some((t) => apart(t, y) === 1))) {
          strike(y, PV.pillarPow);
          if (y.alive && stunFor(b, y, PV.pillarHold, true)) y.step = undefined;
        }
        return true;
      }
      for (const x of corpses) {
        const w = addUnit(b, 'wraith', x.u, x.v, risen(b, RISEN_BOOST));
        w.expires = b.t + PV.hauntMs;
        w.life = PV.hauntMs;
        (w.pv ??= {}).haunt = true;
        look(ev, id, w);
      }
      return true;
    }
    case 'armyOfDead:1': case 'armyOfDead:2': case 'armyOfDead:3': {
      const spots = n === 3 ? farEdge(b, u) : freeNear(b, at, 1);
      const count = n === 1 ? PV.legion : n === 2 ? 1 : top ? 5 : ARMY_WRAITHS;
      for (const t of spots.slice(0, count)) {
        const w = n === 2 ? addUnit(b, 'graveWarrior', t.u, t.v, risen(b, PV.knight)) : addUnit(b, 'wraith', t.u, t.v, risen(b, n === 1 ? PV.legionBoost : RISEN_BOOST));
        if (n !== 3) {
          w.expires = b.t + (n === 1 ? PV.legionMs : PV.knightMs);
          w.life = n === 1 ? PV.legionMs : PV.knightMs;
        }
        look(ev, id, w);
      }
      return true;
    }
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
    case 'pulse':
      for (const x of foesIn(b, l.u!, l.v!)) {
        look(out, 'frost', x);
        if (freezeFor(b, x, 1000, true)) x.step = undefined;
        chillFor(b, x, SLOW_MS, true, true);
      }
      break;
    case 'hail': {
      const f = b.units.find((y) => y.id === l.to && y.alive);
      if (!f) break;
      for (const x of foesIn(b, f.u, f.v)) {
        strike(x, l.pow!, false, 'hail');
        if (x.alive) chillFor(b, x, SLOW_MS, true, true);
      }
      break;
    }
    case 'bloom': {
      const h = allHeroes(b).filter((y) => inArea(y, l.u!, l.v!) && y.hp < y.maxHp / 2).sort((p, q) => p.hp / p.maxHp - q.hp / q.maxHp || p.id - q.id)[0];
      if (h) {
        heal(h, l.pow!, out);
        look(out, 'mendingFrost', h);
        // (it blooms once: the rest of its waits are dropped)
        if (b.spells.pv) b.spells.pv.later = b.spells.pv.later.filter((x) => !(x.what === 'bloom' && x.u === l.u && x.v === l.v));
      }
      break;
    }
    case 'crack': {
      // (Ice Tomb's end: the ice cracks on the foe it held)
      const f = b.units.find((y) => y.id === l.to && y.alive);
      if (!f) break;
      for (const x of foes(b).filter((y) => y !== f && apart(y, f) <= 1)) strike(x, l.pow! / 2, false, 'deepfreeze');
      strike(f, l.pow!, true, 'deepfreeze');
      break;
    }
    case 'core': {
      const f = b.units.find((y) => y.id === l.to);
      if (!f) break;
      for (const x of foes(b).filter((y) => y !== f && apart(y, f) <= 1)) {
        strike(x, l.pow!, false, 'deepfreeze');
        if (x.alive) chillFor(b, x, SLOW_MS, true, true);
      }
      break;
    }
    case 'toll':
      for (const x of foes(b)) {
        look(out, 'absoluteZero', x);
        hurt(b, KING, x, Math.max(1, Math.round(x.maxHp * l.pow!)), true, false, out, 'skill');
      }
      break;
    case 'squall': {
      const h = b.units.find((y) => y.id === l.to && y.alive);
      if (!h) break;
      for (const x of allHeroes(b).filter((y) => apart(y, h) <= 1)) {
        heal(x, l.pow!, out);
        look(out, 'squall', x);
      }
      break;
    }
    case 'drench':
      for (const x of foes(b).filter((y) => y.pv?.drench !== undefined && y.pv.drench > b.t && hasAil(y, 'shock', b.t))) if (stunFor(b, x, 500, true)) x.step = undefined;
      break;
    case 'thunder':
      for (const x of foes(b).filter((y) => heroes(b).some((h) => apart(h, y) <= 1))) {
        strike(x, l.pow!, false, 'thunderclap');
        if (x.alive && stunFor(b, x, 1500, true)) x.step = undefined;
      }
      break;
    case 'ball':
      if (!tileAt(b.board, l.u!, l.v!)) break;
      mark(out, { u: l.u!, v: l.v! }, 300);
      for (const x of foes(b).filter((y) => ring(y, { u: l.u!, v: l.v! }) <= 1)) {
        strike(x, l.pow!, false, 'ballLightning');
        if (x.alive) shockFor(b, KING, x);
      }
      break;
    case 'tire': {
      const h = b.units.find((y) => y.id === l.to && y.alive);
      if (h) h.slowUntil = Math.max(h.slowUntil ?? 0, b.t + PV.tireMs);
      break;
    }
    case 'eye': {
      const f = b.units.find((y) => y.id === l.to && y.alive);
      if (f) {
        strike(f, l.pow!, false, 'eyeOfStorm');
        if (f.alive) shockFor(b, KING, f);
      }
      break;
    }
    case 'rose':
      out.push({ kind: 'terrain', u: l.u!, v: l.v!, what: 'thorns', ms: 1000 });
      for (const x of allHeroes(b).filter((y) => ring(y, { u: l.u!, v: l.v! }) <= 1)) heal(x, l.pow!, out);
      break;
    case 'choke':
      for (const x of foesIn(b, l.u!, l.v!)) silenceFor(b, x, 1100);
      break;
    case 'drop':
      out.push({ kind: 'terrain', u: l.u!, v: l.v!, what: 'thorns', ms: 1000 });
      for (const x of foes(b).filter((y) => y.u === l.u && y.v === l.v)) {
        tagged(out, 'poison', () => hurt(b, KING, x, Math.round(POISON_DMG * 5 * kingMight(b) * (l.pow ?? 1)), false, false, out, 'dot'));
        poisonFor(b, KING, x);
      }
      break;
    case 'squeeze':
      // (FIX-RULES: the foes on the snare's own lance, where the hold was laid, not the 3x3 round its foot)
      for (const x of foesIn(b, l.u!, l.v!, 'snare').filter((y) => y.stunUntil !== undefined && y.stunUntil > b.t)) strike(x, l.pow!, false, 'snare');
      break;
    case 'roseEnd': {
      const h = b.units.find((y) => y.id === l.to && y.alive);
      if (h?.shield && h.shield.hp > 0) {
        mendUnit(h, h.shield.hp, out);
        look(out, 'thornMantle', h);
      }
      break;
    }
    case 'unwither': {
      const f = b.units.find((y) => y.id === l.to);
      if (f) f.healMult = undefined;
      break;
    }
    case 'wilt': {
      const f = b.units.find((y) => y.id === l.to && y.alive);
      if (f) hurt(b, KING, f, Math.max(1, Math.round(f.maxHp * l.pow!)), false, false, out, 'dot');
      break;
    }
    case 'heartbreak': {
      const f = b.units.find((y) => y.id === l.to && y.alive);
      if (f) {
        look(out, 'charm', f);
        hurt(b, KING, f, Math.max(1, Math.round(f.maxHp * l.pow!)), true, false, out, 'skill');
      }
      break;
    }
    case 'dawn': {
      const x = fallenHeroes(b).sort((p, q) => p.id - q.id)[0];
      if (x) {
        raiseHero(b, x, l.pow!, out);
        look(out, 'dawn', x);
      }
      break;
    }
    /* ---------------------------------------------- KING-FIRST 11 */
    case 'phase':
      for (const x of allHeroes(b).filter((y) => inArea(y, l.u!, l.v!))) {
        heal(x, l.pow!, out);
        look(out, 'renewal', x);
      }
      break;
    case 'tithe':
      giveMana(b, 1);
      break;
    case 'homing': {
      const x = b.units.find((y) => y.id === l.to && y.alive);
      if (x) strike(x, l.pow!, true, 'fallingStar');
      break;
    }
    case 'horizon': {
      const at = { u: l.u!, v: l.v! };
      const by = heroes(b).sort(near(at))[0];
      for (const x of foes(b).filter((y) => apart(y, at) <= WELL_REACH + 1 && apart(y, at) > 1).sort((y, z) => apart(y, at) - apart(z, at) || y.id - z.id)) if (by) displace(b, by, x, wayTo(x, at), 1, 'drag', out);
      for (const x of foes(b).filter((y) => apart(y, at) <= 1)) strike(x, l.pow!, false, 'gravityWell');
      break;
    }
    case 'rewind': {
      const x = b.units.find((y) => y.id === l.to && y.alive);
      if (x && x.hp < l.pow!) mendUnit(x, l.pow! - x.hp, out);
      break;
    }
    case 'ossuary':
      for (const t of freeNear(b, { u: l.u!, v: l.v! }, 1).slice(0, 2)) {
        const s = addUnit(b, 'graveWarrior', t.u, t.v, PV.bones);
        s.expires = b.t + PV.ossuaryMs;
        s.life = PV.ossuaryMs;
        look(out, 'bonewall', s);
      }
      break;
    case 'spearBack':
      for (const x of foes(b).filter((y) => y.u === l.u).sort((y, z) => z.v - y.v || y.id - z.id)) strike(x, l.pow!, false, 'boneSpear');
      break;
    case 'hunt': {
      const pack = b.units.filter((y) => y.alive && y.pv?.hunt);
      const prey = foes(b).sort((p, q) => p.hp - q.hp || p.id - q.id)[0];
      for (const w of pack) if (prey) w.taunt = { to: prey.id, until: b.t + 1100 };
      if (pack.length) later(b, { at: b.t + 1000, what: 'hunt' });
      break;
    }
    case 'doom': {
      const x = b.units.find((y) => y.id === l.to && y.alive);
      if (x) strike(x, l.pow!, true, 'deathMark');
      break;
    }
    case 'rites': {
      // (Last Rites: the spirit's time is up and it falls again)
      const x = b.units.find((y) => y.id === l.to && y.alive);
      if (x) {
        // (whatever would soften it, its time is up: the blow is only the fall)
        x.undyingUntil = undefined;
        x.shield = undefined;
        x.guardUntil = undefined;
        x.hp = 1;
        hurt(b, KING, x, 999, false, true, out, 'skill');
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
  const what = z.kind === 'hedge' ? 'thorns' : z.kind === 'burn' ? 'fire' : z.kind === 'crack' ? 'stone' : z.kind === 'ice' || z.kind === 'frost' ? 'ice' : z.kind === 'static' || z.kind === 'dark' ? 'light' : z.kind === 'grasp' ? 'stone' : null;
  if (!what) return;
  for (const i of z.tiles.slice(0, 12)) out.push({ kind: 'terrain', u: i % b.board.w, v: Math.floor(i / b.board.w), what, ms: 1000 });
}

function tickZone(b: Battle, z: Zone, out: BattleEvent[]): void {
  const crossing = z.kind === 'hedge' || z.kind === 'backdraft' || z.kind === 'frost' || z.kind === 'static' || z.kind === 'trap' || z.kind === 'grasp';
  // (Total Eclipse's darkness only shows: the blow's hook reads it)
  if (z.kind === 'dark') {
    if (z.next !== undefined && z.next <= b.t) {
      z.next += 1000;
      zoneLook(b, z, out);
    }
    return;
  }
  if (crossing && z.kind !== 'backdraft' && z.kind !== 'trap' && z.next !== undefined && z.next <= b.t) {
    z.next += 1000;
    zoneLook(b, z, out);
  }
  if (crossing) {
    for (const x of foes(b)) {
      const here = idx(b, x);
      const was = z.on![x.id];
      z.on![x.id] = here;
      if (!z.tiles.includes(here) || was === here) continue;
      if (z.kind === 'hedge') {
        look(out, 'pikeWall', x);
        kingStrike(b, x, z.pow, false, out);
        if (x.alive) bleedFor(b, KING, x, 0.04);
      } else if (z.kind === 'frost') {
        look(out, 'frost', x);
        if (freezeFor(b, x, 1000, true)) x.step = undefined;
      } else if (z.kind === 'static') {
        look(out, 'staticShock', x);
        shockFor(b, KING, x);
      } else if (z.kind === 'grasp') {
        // (Grasping Bones: each crossing is held a moment)
        look(out, 'bonewall', x);
        if (stunFor(b, x, PV.graspMs, true)) x.step = undefined;
      } else if (z.kind === 'trap') {
        // (the hidden snare springs on the first foe to step in, and is spent)
        for (const y of onTiles(b, z.tiles)) {
          look(out, 'snare', y);
          if (stunFor(b, y, 3000, true)) y.step = undefined;
        }
        z.until = b.t;
        return;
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
    if (z.kind === 'crack' || z.kind === 'ice') chillFor(b, x, 1200, true, false);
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
  // (Brittle: the next blow it takes lands three times as heavy)
  if (tp?.brittle && src !== 'dot') {
    tp.brittle = undefined;
    dmg *= 3;
  }
  if (src === 'blow' && by.side === 'foe' && by.alive) {
    // (Cold Snap: its next blow never lands)
    if (bp?.snap) {
      bp.snap = undefined;
      out.push({ kind: 'dodge', to: to.id });
      return 0;
    }
    // (Folly: every third blow of a hexed foe strikes its nearest fellow instead)
    if (bp?.folly && bp.folly.until > t && to.side === 'hero' && ++bp.folly.n % 3 === 0) {
      const fellow = foes(b).filter((x) => x !== by).sort(near(by))[0];
      if (fellow) {
        hurt(b, by, fellow, dmg, false, true, out, 'skill');
        return 0;
      }
    }
  }
  // (a foe's blow missing: Smoke and Blinding Radiance on the striker, Mirage Haze on the struck)
  if (src === 'blow' && by.side === 'foe' && to.side === 'hero') {
    // (Premonition: the next blow on it misses; Total Eclipse: no foe in the dark strikes from range)
    if (tp?.dodge !== undefined && tp.dodge > t) {
      tp.dodge = undefined;
      out.push({ kind: 'dodge', to: to.id });
      return 0;
    }
    if (apart(by, to) > 1 && b.spells.pv?.zones.some((z) => z.kind === 'dark' && z.until > t && z.tiles.includes(idx(b, by)))) {
      out.push({ kind: 'dodge', to: to.id });
      return 0;
    }
    // (Shadow: it strikes 50% weaker)
    if (bp?.shadow !== undefined && bp.shadow > t) dmg *= PV.shadow;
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
    if (src === 'blow' && bp) {
      if (bp.chillHand !== undefined && bp.chillHand > t) chillFor(b, to, 2000, true, false, by);
      if (bp.venomHand !== undefined && bp.venomHand > t) poisonFor(b, by, to);
      if (bp.charged) {
        bp.charged--;
        shockFor(b, by, to);
      }
      if (bp.gust !== undefined && bp.gust > t && to.alive) moveMany(b, by, [to], 1, 'shove', out);
    }
    const f = tp?.frail;
    if (f && f.until > t && (!f.burning || hasAil(to, 'burn', t))) dmg *= f.mult;
  }
  if (to.side === 'hero') {
    if (tp?.trail !== undefined && tp.trail > t) dmg *= PV.trailCut;
    // (Scorching Haze: the striker burns)
    if (src === 'blow' && tp?.scorch !== undefined && tp.scorch > t && by.side === 'foe' && by.alive) burnFor(b, KING, by);
    // (Biting Frost, Static Ward, Venom Mantle: the striker chilled, shocked or poisoned)
    if (src === 'blow' && tp && by.side === 'foe' && by.alive) {
      if (tp.bite !== undefined && tp.bite > t) chillFor(b, by, 2000, true, false);
      if (tp.zap !== undefined && tp.zap > t) shockFor(b, to, by);
      if (tp.thorn !== undefined && tp.thorn > t) poisonFor(b, to, by);
    }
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
  // (Rime Burst: the foes beside it freeze)
  if (to.pv?.rime) {
    to.pv.rime = undefined;
    for (const x of foes(b).filter((y) => apart(y, to) === 1)) {
      look(out, 'frostArmour', x);
      if (freezeFor(b, x, 1500, true)) x.step = undefined;
    }
    return;
  }
  for (const x of foes(b).filter((y) => apart(y, to) === 1)) {
    look(out, 'shield', x);
    hurt(b, KING, x, Math.max(1, Math.round(held * 0.6)), false, true, out, 'skill');
  }
};

passiveHooks.landed = (b, by, to, dmg, out) => {
  const tp = to.pv;
  // (Blood Moon: a hero heals a tenth of what it deals; Leech Link: a third of what the linked foe takes heals its hero)
  if (by.side === 'hero' && to.side === 'foe' && dmg > 0) {
    if (by.pv?.leech !== undefined && by.pv.leech > b.t && by.alive) mendUnit(by, dmg * PV.leech, out);
    const l = tp?.leechTo;
    const h = l && l.until > b.t ? b.units.find((y) => y.id === l.to && y.alive) : undefined;
    if (h) mendUnit(h, dmg * PV.leechShare, out);
  }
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
  // (a decoy that bursts, a haunting wraith)
  if (to.side === 'hero' && p) {
    if (p.pop)
      for (const x of foes(b).filter((y) => apart(y, to) <= 1)) {
        look(out, 'mirage', x);
        if (stunFor(b, x, PV.popMs, true)) x.step = undefined;
      }
    if (p.haunt) for (const x of foes(b).filter((y) => apart(y, to) <= 1)) curseFor(b, KING, x, HEX_MS);
  }
  if (to.side === 'foe') {
    // (Grave Echo: it rises as the king's wraith a while)
    if (p?.echo !== undefined && p.echo >= b.t && !unitAt(b, to.u, to.v)) {
      const w = addUnit(b, 'wraith', to.u, to.v, risen(b, RISEN_BOOST));
      w.expires = b.t + PV.echoLife;
      w.life = PV.echoLife;
      look(out, 'graveBolt', w);
    }
    // (Passing Mark: the mark goes on to the next sturdiest)
    if (p?.passMark) {
      const y = foes(b).filter((x) => x !== to).sort(byHp)[0];
      if (y) {
        (y.pv ??= {}).passMark = true;
        curseFor(b, KING, y, HEX_MS);
        look(out, 'deathMark', y);
      }
    }
    if (p?.ember !== undefined) emberLeap(b, to, out);
    if (p?.venom) {
      for (const y of foes(b).filter((x) => x !== to).sort(near(to)).slice(0, 2)) {
        look(out, 'venom', y);
        for (let i = 0; i < 3; i++) poisonFor(b, KING, y);
      }
    }
    if (p?.martyr) for (const h of allHeroes(b)) heal(h, PV.martyr, out);
    // (Lingering Hex: the hex passes to the foe nearest it)
    if (p?.linger) {
      const y = foes(b).filter((x) => x !== to).sort(near(to))[0];
      if (y) {
        if (y.weakUntil === undefined) y.power = (y.power ?? 1) * HEX_MULT;
        y.weakUntil = b.t + HEX_MS;
        (y.pv ??= {}).linger = true;
        curseFor(b, KING, y, HEX_MS);
        look(out, 'hex', y);
      }
    }
    // (Shed Skin: `shedBack` mana in all, the Basic's own among them; FIX-RULES: its own number, and the bar's own top)
    if (p?.shed !== undefined && p.shed >= b.t) b.spells.mana = Math.min(MANA_MAX, b.spells.mana + PV.shedBack - BASIC_MANA);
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
