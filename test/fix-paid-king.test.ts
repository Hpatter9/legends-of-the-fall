// FIX-PAID, the king (docs/notes/fix-paid-king.md): everything a player pays a skill point or a crown for on the King page gives what
// its words say, measured in a fight the sim itself runs: a level's point, a spell's ranks (first and last), its Enhancement, the tree's
// passives at every rank, the Key Passives, the Decrees, a bought ruler, and a respec's or a point back's refund to the last point.
// Every check loops over the catalogue (`SCHOOLS`, `SPELLS`, `PASSIVES`, `KEYS`, `DECREES`, `RULERS`), so a spell, passive, Decree or
// ruler added later is held to the same.
// FIX-PAID 2 (the foot of this file): the owner's decisions on round one's open questions, each held the same way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, defOf, fight, place, startBattle, stepBattle, type Battle, type Unit } from '../src/sim/battle';
import { burnFor, chillFor, fearFor, hasAil, isFeared, poisonFor } from '../src/sim/ailments';
import { ARMIES } from '../src/sim/armies';
import { tileAt } from '../src/sim/board';
import { BUILDINGS } from '../src/sim/castle';
import { armDecree, castDecree, DECREE_FULL, DECREE_PER_SEC, DECREE_PER_SPENT, decreeReady, DECREES, type DecreeId } from '../src/sim/decrees';
import { gainKingXp, KING_AT, KING_CAP, kingLevel, kingPoints, kingProgress, tellKing } from '../src/sim/king';
import {
  armKing, convertOld, enhance, enhanceBlock, FREE_PLACES, FREE_RESPEC_BELOW, KEY_NEED, keyBlock, KEYS, KING_ROW, kingFxOf, learn, learnBlock, PASSIVE_NEED, PASSIVE_RANKS,
  passiveBlock, PASSIVES, passiveUp, passiveWords, pointsFree, pointsHeld, pointsIn, pointsSpent, rankBlock, rankUp, refund, refundCost, respec, respecCost, RISEN_PASSIVE, takeKey, treeOf,
  type KingTree,
} from '../src/sim/kingTree';
import { loadMeta, newMeta, saveMeta, type Meta } from '../src/sim/meta';
import { dailyRun } from '../src/sim/modes';
import { QUEST_BATTLES } from '../src/sim/questBattleData';
import { startRoad } from '../src/sim/road';
import { armyRun, newRun, startStage, type Run } from '../src/sim/run';
import { SCHOOL_IDS, SCHOOLS, schoolOf, SHARED_SCHOOL, type SchoolId } from '../src/sim/schools';
import { choosePassive, chosenPassive, passivesOf, SPELL_PASSIVES, type PassiveN } from '../src/sim/spellPassives';
import { TOWER_ROW } from '../src/sim/spellSources';
import {
  BASIC_MANA, canAfford, castSpell, costOf, fillMana, HASTE_MS, MANA_MAX, MANA_START, noMods, RIDERS, SLOW_MS, speedOf, SPELL_IDS, SPELLS, TREE_RANK_MAX, WALLS, WARD_SPELLS,
  type KingFx, type KingMods, type SpellId,
} from '../src/sim/spells';
import { spellCard, statDefs } from '../src/sim/spellStats';
import { weekOf } from '../src/sim/traders';
import { PAID_RULERS, RULERS } from '../src/rulerRules';
import { weekDayKey } from '../src/weekClock';

/* ------------------------------------------------------------------ the saves and the arenas */

/** A save with a king at this level, every army cleared, the Mage Tower at its top and crowns to spend. */
function crowned(level = KING_CAP, crowns = 1_000_000): Meta {
  const m = newMeta(7);
  m.king = { xp: KING_AT[level], told: level, owned: [...SCHOOL_IDS], quests: true };
  m.castle.mageTower = BUILDINGS.mageTower.costs.length;
  for (const a of ARMIES) m.armies[a.id] = { waves: 15, best: 15, won: 15, clears: 1, stars: {} } as Meta['armies'][string];
  m.crowns = crowns;
  return m;
}

/** A bare board mid-fight with nobody on it and the king's tree on it, put there as the page puts it (`armKing`). */
function bare(fx: KingFx): Battle {
  const b = startBattle(5);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  b.kits = {};
  b.spells.mana = MANA_MAX;
  armKing(b, fx);
  b.spells.mana = MANA_MAX;
  return b;
}
const fxOf = (id: SpellId, rank = 1, enh = false, mods: KingMods = noMods()): KingFx => ({ ranks: { [id]: rank }, enh: enh ? { [id]: true } : {}, mods });

/** Where each spell is cast in the arenas: a wall on a free row, a leap to a free tile, the wards on the heroes, the rest on the foes. */
const TILE = (id: SpellId): [number, number] =>
  WALLS[id as keyof typeof WALLS] || id === 'flameLeap' || id === 'frost' ? [3, 7] : id === 'blink' ? [5, 8] : WARD_SPELLS.has(id) ? [3, 9] : [3, 6];

/** A still arena for measuring: three heroes on one health and five sturdy foes, none of whom ever acts, a fallen hero and a fallen foe,
 *  one foe poisoned. What the cast does is all that happens. */
function still(fx: KingFx): Battle {
  const b = bare(fx);
  const hero = (u: number, v: number): Unit => {
    const h = addUnit(b, 'knight', u, v);
    h.hp = 1;
    h.busyUntil = 1e9;
    return h;
  };
  const foe = (u: number, v: number): Unit => {
    const f = addUnit(b, 'orcGrunt', u, v);
    f.hp = f.maxHp = 100000;
    f.busyUntil = 1e9;
    return f;
  };
  hero(3, 9);
  hero(4, 9);
  hero(2, 10);
  const down = hero(4, 10);
  down.alive = false;
  down.hp = 0;
  down.diedAt = 0;
  const fs = [foe(3, 6), foe(4, 6), foe(2, 6), foe(3, 4), foe(3, 8)];
  poisonFor(b, b.units[0], fs[0]);
  const corpse = foe(4, 5);
  corpse.alive = false;
  corpse.hp = 0;
  corpse.diedAt = 0;
  return b;
}
/** One cast in the still arena, played out for 13 s: the harm done to the foes, the health the heroes gained and the most shield they
 *  wore, the cooldown it set and the mana it took. (Each hero is put back to one health as it is healed, so no heal is lost to a full bar.) */
function measure(id: SpellId, fx: KingFx, tile = TILE(id)): { cast: boolean; harm: number; ward: number; cool: number; mana: number } {
  const b = still(fx);
  const foes0 = b.units.filter((x) => x.side === 'foe').reduce((n, x) => n + x.hp, 0);
  const heroes = () => b.units.filter((x) => x.side === 'hero' && x.alive && !defOf(x).summon);
  let healed = 0;
  let shield = 0;
  const tally = () => {
    for (const h of heroes()) {
      healed += h.hp - 1;
      h.hp = 1;
    }
    shield = Math.max(shield, heroes().reduce((n, x) => n + (x.shield?.hp ?? 0), 0));
  };
  const cast = castSpell(b, id, tile[0], tile[1]);
  const cool = b.spells.ready[id] - b.t;
  const mana = MANA_MAX - b.spells.mana;
  tally();
  for (let i = 0; i < 130 && b.phase === 'fight'; i++) {
    stepBattle(b);
    tally();
  }
  return { cast, harm: foes0 - b.units.filter((x) => x.side === 'foe').reduce((n, x) => n + x.hp, 0), ward: healed + shield, cool, mana };
}
/** What one cast in the still arena raises to fight for the king (wraiths, wolves...): each one's kind, health and attack's share. */
function raised(id: SpellId, fx: KingFx, tile = TILE(id)): { def: string; hp: number; atk: number }[] {
  const b = still(fx);
  const before = new Set(b.units.map((x) => x.id));
  castSpell(b, id, tile[0], tile[1]);
  return b.units.filter((x) => !before.has(x.id) && x.side === 'hero' && defOf(x).summon).map((x) => ({ def: x.def, hp: x.maxHp, atk: x.power ?? 1 }));
}
/** Whether a spell's card shows a greater blow, heal or shield under one tree than another (a share too small to move a small blow's
 *  rounded number moves nothing in the fight either, and the card says so). */
const cardGrows = (id: SpellId, was: KingFx, now: KingFx): boolean =>
  grown(id).some((d) => spellCard(now, id).lines.find((l) => l.label === d.label)!.value > spellCard(was, id).lines.find((l) => l.label === d.label)!.value);
/** The stats a spell's card says a rank or a share grows (a blow, a heal, a shield); a spell with none grows only in its cooldown. */
const grown = (id: SpellId) => statDefs(id).filter((d) => d.kind === 'blow' || d.kind === 'share' || d.kind === 'perSec');
const side = (id: SpellId): 'ward' | 'harm' => (WARD_SPELLS.has(id) ? 'ward' : 'harm');

/** A busy arena for an Enhancement to show in: wounded and burning heroes, one fallen, a dozen foes (one chilled, one poisoned, one on high
 *  ground, some three tiles off), three fallen foes, and a spell already cast this fight. */
function busy(fx: KingFx): Battle {
  const b = bare(fx);
  const hero = (u: number, v: number, share: number): Unit => {
    const h = addUnit(b, 'knight', u, v);
    h.hp = Math.max(1, Math.round(h.maxHp * share));
    return h;
  };
  const foe = (u: number, v: number, hp = 5000): Unit => {
    const f = addUnit(b, 'orcGrunt', u, v);
    f.hp = f.maxHp = hp;
    return f;
  };
  const sore = hero(3, 9, 0.33);
  hero(4, 9, 0.4);
  hero(2, 10, 0.7);
  hero(2, 5, 0.5);
  const down = hero(4, 10, 1);
  down.alive = false;
  down.hp = 0;
  down.diedAt = 0;
  const first = foe(3, 6);
  foe(4, 6);
  const cold = foe(2, 6);
  const sick = foe(3, 5);
  foe(3, 4);
  foe(3, 3);
  foe(3, 8);
  foe(5, 6);
  foe(6, 6);
  foe(1, 6);
  const high = foe(5, 5);
  foe(1, 5);
  tileAt(b.board, high.u, high.v)!.h = 2;
  for (const [u, v] of [[4, 5], [2, 7], [4, 7]] as const) {
    const c = foe(u, v);
    c.alive = false;
    c.hp = 0;
    c.diedAt = 0;
  }
  chillFor(b, cold, 8000, true, true);
  poisonFor(b, sore, sick);
  burnFor(b, first, sore);
  burnFor(b, first, b.units[1]);
  b.log = [{ t: 0, kind: 'spell', id: 'heal', u: 0, v: 0 }, { t: 0, kind: 'spell', id: 'heal', u: 0, v: 0 }] as Battle['log'];
  return b;
}
const sign = (b: Battle) => JSON.stringify({ u: b.units, f: b.spells.falls, c: b.spells.clouds, w: b.walls, m: b.spells.mana });
/** One cast in the busy arena and the fight played on: everything it left, at the cast and four times after. */
function play(id: SpellId, fx: KingFx): { cast: boolean; sig: string } {
  const b = busy(fx);
  const [u, v] = TILE(id);
  const cast = castSpell(b, id, u, v);
  let sig = sign(b);
  for (let i = 0; i < 130 && b.phase === 'fight'; i++) {
    stepBattle(b);
    if (i === 5 || i === 30 || i === 70 || i === 129) sig += sign(b);
  }
  return { cast, sig };
}

/** Spend a tree's points the way a player would, through the page's own functions: learn every spell, rank each to the top, enhance
 *  each, raise every passive to its top and take a Key Passive. Returns what was bought, in order. */
function spendAll(m: Meta, school: SchoolId, key = 0): string[] {
  const bought: string[] = [];
  const s = SCHOOLS[school];
  for (const id of s.spells) if (!treeOf(m, school).nodes[id] && learn(m, school, id)) bought.push(`learn ${id}`);
  for (const id of s.spells) while (rankUp(m, school, id)) bought.push(`rank ${id}`);
  for (const id of s.spells) if (enhance(m, school, id)) bought.push(`enhance ${id}`);
  for (const p of PASSIVES[school] ?? []) while (passiveUp(m, school, p.id)) bought.push(`passive ${p.id}`);
  const k = KEYS[school]?.[key];
  if (k && takeKey(m, school, k.id)) bought.push(`key ${k.id}`);
  return bought;
}
/** A save with points enough to buy a whole tree (the crown's own are fewer: `KingRecord.bonus` is an old save's refunded marks). */
function flush(): Meta {
  const m = crowned();
  m.king!.bonus = 99;
  return m;
}

/* ------------------------------------------------------------------ the king's levels */

test('a level: each from the second gives one skill point, the rise is told with its points, and each army cleared gives one more', () => {
  const m = newMeta(3);
  m.king = { xp: 0, told: 1, owned: ['iron_stag'], quests: true };
  assert.equal(pointsHeld(m), 0, 'a new king holds none');
  for (let n = 2; n <= KING_CAP; n++) {
    const before = pointsHeld(m);
    // (what the level costs is what the King page's bar shows: one XP short of it is not the level)
    const bar = kingProgress(m);
    assert.equal(bar.need - bar.into, KING_AT[n] - m.king.xp, `level ${n}: the bar's XP to go`);
    assert.deepEqual(gainKingXp(m, bar.need - bar.into - 1), [], `level ${n}: not one XP early`);
    const rose = gainKingXp(m, KING_AT[n] - m.king.xp);
    assert.deepEqual(rose, [n], `level ${n} is reached by its XP exactly`);
    assert.equal(pointsHeld(m) - before, 1, `level ${n}: one point`);
    assert.match(tellKing(m)[0], new RegExp(`King level ${n} · a skill point earned`));
  }
  assert.deepEqual(gainKingXp(m, 1e9), [], 'nothing past the cap');
  assert.equal(kingLevel(m), KING_CAP);
  let held = pointsHeld(m);
  for (const a of ARMIES) {
    m.armies[a.id] = { waves: 15, best: 15, won: 15, clears: 1, stars: {} } as Meta['armies'][string];
    assert.equal(pointsHeld(m) - held, 1, `${a.name}: its first clear is a point`);
    held = pointsHeld(m);
  }
  assert.equal(kingPoints(m), KING_CAP - 1 + ARMIES.length);
});

test('every node of every tree can be reached: its king level, its Mage Tower level and the points that open it exist in the game', () => {
  const most = KING_CAP - 1 + ARMIES.length;
  for (const k of SCHOOL_IDS) {
    assert.equal(SCHOOLS[k].spells.length, KING_ROW.length, `${k}: a row for each spell`);
    SCHOOLS[k].spells.forEach((id, i) => {
      assert.ok(KING_ROW[i] <= KING_CAP, `${id}: king level ${KING_ROW[i]} exists`);
      assert.ok(TOWER_ROW[i] <= BUILDINGS.mageTower.costs.length, `${id}: Mage Tower level ${TOWER_ROW[i]} exists`);
    });
    assert.ok(PASSIVES[k]?.length && KEYS[k]?.length, `${k}: passives and Key Passives`);
    for (const p of PASSIVES[k]!) assert.ok(p.need < most, `${p.name}: opens within a save's points`);
  }
  assert.ok(KEY_NEED < most && Math.max(...PASSIVE_NEED) < KEY_NEED);
});

/* ------------------------------------------------------------------ what a point buys */

test('every node costs one point, is refused without one, and the first two spells are free', () => {
  for (const school of SCHOOL_IDS) {
    const m = flush();
    const s = SCHOOLS[school];
    const t = treeOf(m, school);
    assert.deepEqual(Object.keys(t.nodes), s.spells.slice(0, FREE_PLACES), `${school}: its first two learnt`);
    assert.equal(pointsSpent(t, school), 0, 'and free');
    const each = (what: string, fn: () => boolean) => {
      const free = pointsFree(m, school);
      assert.ok(fn(), `${school}: ${what}`);
      assert.equal(free - pointsFree(m, school), 1, `${school}: ${what} costs one point`);
    };
    for (const id of s.spells.slice(FREE_PLACES)) each(`learn ${id}`, () => learn(m, school, id));
    for (const id of s.spells) {
      assert.equal(enhanceBlock(m, school, id), 'Needs rank 2', `${id}: no Enhancement at rank 1`);
      for (let r = 2; r <= TREE_RANK_MAX; r++) each(`${id} to rank ${r}`, () => rankUp(m, school, id));
      assert.equal(rankBlock(m, school, id), 'At its top rank');
      each(`enhance ${id}`, () => enhance(m, school, id));
      assert.equal(enhanceBlock(m, school, id), 'Already enhanced');
    }
    for (const p of PASSIVES[school]!) {
      for (let r = 1; r <= PASSIVE_RANKS; r++) each(`${p.name} ${r}`, () => passiveUp(m, school, p.id));
      assert.equal(passiveBlock(m, school, p.id), 'At its top rank');
    }
    const [a, b] = KEYS[school]!;
    each(`take ${a.name}`, () => takeKey(m, school, a.id));
    assert.match(keyBlock(m, school, b.id)!, /Only one/);
    // (and with none left, every buy is refused and nothing changes)
    const poor = crowned(1);
    poor.armies = {};
    assert.equal(pointsFree(poor, school), 0);
    const before = JSON.stringify(treeOf(poor, school));
    assert.equal(learn(poor, school, s.spells[2]), false);
    assert.equal(rankUp(poor, school, s.spells[0]), false);
    assert.equal(passiveUp(poor, school, PASSIVES[school]![0].id), false);
    assert.equal(JSON.stringify(treeOf(poor, school)), before);
  }
});

test('the gates say what they need: a spell waits for its king level and its Mage Tower level, a passive for the points spent', () => {
  for (const school of SCHOOL_IDS) {
    SCHOOLS[school].spells.forEach((id, i) => {
      if (i < FREE_PLACES) return;
      if (KING_ROW[i] > 1) {
        const low = crowned(KING_ROW[i] - 1);
        assert.equal(learnBlock(low, school, id), `Needs king level ${KING_ROW[i]}`, id);
      }
      const at = crowned(KING_ROW[i]);
      at.king!.bonus = 99;
      at.castle.mageTower = TOWER_ROW[i] - 1;
      if (TOWER_ROW[i] > 0) assert.equal(learnBlock(at, school, id), `Needs the Mage Tower at level ${TOWER_ROW[i]}`, id);
      at.castle.mageTower = TOWER_ROW[i];
      assert.equal(learnBlock(at, school, id), null, `${id}: learnt at king level ${KING_ROW[i]}, tower ${TOWER_ROW[i]}`);
    });
    for (const p of PASSIVES[school]!.filter((x) => x.need > 0)) {
      const m = flush();
      const first = SCHOOLS[school].spells[0];
      // (spend one short of what it asks, on the first passive and a spell's ranks)
      let spent = 0;
      while (spent < p.need - 1 && (passiveUp(m, school, PASSIVES[school]![0].id) || rankUp(m, school, first) || rankUp(m, school, SCHOOLS[school].spells[1]) || learn(m, school, SCHOOLS[school].spells[2 + (spent % 8)]))) spent++;
      assert.equal(pointsSpent(treeOf(m, school), school), p.need - 1);
      assert.equal(passiveBlock(m, school, p.id), `Opens at ${p.need} points spent`, p.name);
      assert.ok(rankUp(m, school, SCHOOLS[school].spells[1]) || learn(m, school, SCHOOLS[school].spells[9]) || learn(m, school, SCHOOLS[school].spells[8]));
      assert.equal(passiveBlock(m, school, p.id), null, `${p.name} opens at ${p.need}`);
    }
  }
});

/* ------------------------------------------------------------------ a spell's ranks */

test('a Rank up: at the first rank and the last, the cast cools and costs what its card says, and grows where the card says it grows', () => {
  for (const id of SPELL_IDS) {
    const name = SPELLS[id].name;
    const one = measure(id, fxOf(id, 1));
    const top = measure(id, fxOf(id, TREE_RANK_MAX));
    assert.ok(one.cast && top.cast, `${name}: cast in the arena`);
    for (const [rank, got] of [[1, one], [TREE_RANK_MAX, top]] as const) {
      const card = spellCard(fxOf(id, rank), id);
      assert.equal(got.cool, card.lines.find((l) => l.label === 'Cooldown')!.value, `${name} at rank ${rank}: the cooldown on its card`);
      if (!SPELLS[id].basic) assert.equal(got.mana, card.lines.find((l) => l.label === 'Mana')!.value, `${name} at rank ${rank}: the mana on its card`);
    }
    assert.ok(top.cool < one.cool, `${name}: the top rank cools sooner`);
    const s = side(id);
    if (grown(id).length) assert.ok(top[s] > one[s], `${name}: its card says a rank grows its ${grown(id).map((d) => d.label).join(', ')}, and rank ${TREE_RANK_MAX} does more (${one[s]} to ${top[s]})`);
    else assert.equal(top[s], one[s], `${name}: its card promises a shorter cooldown alone, and that is all a rank changes`);
    // (a heal or a shield has no armour in its way: it grows by the rank's share to the point)
    if (s === 'ward' && grown(id).length && id !== 'phoenix' && id !== 'dawn') {
      const d = grown(id)[0];
      const a = spellCard(fxOf(id, 1), id).lines.find((l) => l.label === d.label)!.value;
      const z = spellCard(fxOf(id, TREE_RANK_MAX), id).lines.find((l) => l.label === d.label)!.value;
      // (a heal over time is rounded each second: a point's play)
      assert.ok(Math.abs(top.ward / one.ward - z / a) < 0.03, `${name}: ${d.label} grows by the card's share (${(top.ward / one.ward).toFixed(3)} against ${(z / a).toFixed(3)})`);
    }
  }
});

test('a rank bought on the King page is the rank the fight casts at, in every school', () => {
  for (const school of SCHOOL_IDS) {
    const m = flush();
    for (const id of SCHOOLS[school].spells) {
      if (!treeOf(m, school).nodes[id]) assert.ok(learn(m, school, id));
      for (let r = 1; r <= TREE_RANK_MAX; r++) {
        assert.equal(kingFxOf(m, school).ranks[id], r, `${id}: rank ${r} reaches the fight`);
        if (r < TREE_RANK_MAX) assert.ok(rankUp(m, school, id));
      }
    }
  }
});

/* ------------------------------------------------------------------ the Enhancements */

test('an Enhancement: bought at rank 2 for a point, carried into the fight, and the cast plays differently for it, for every spell', () => {
  for (const school of SCHOOL_IDS) {
    const m = flush();
    for (const id of SCHOOLS[school].spells) {
      if (!treeOf(m, school).nodes[id]) assert.ok(learn(m, school, id));
      assert.equal(kingFxOf(m, school).enh[id], undefined, `${id}: not before it is bought`);
      assert.ok(rankUp(m, school, id) && enhance(m, school, id));
      assert.equal(kingFxOf(m, school).enh[id], true, `${id}: its Enhancement reaches the fight`);
    }
  }
  for (const id of SPELL_IDS) {
    const plain = play(id, fxOf(id, 2, false));
    const enh = play(id, fxOf(id, 2, true));
    assert.ok(plain.cast && enh.cast, `${SPELLS[id].name}: cast`);
    assert.equal(enh.sig, play(id, fxOf(id, 2, true)).sig, `${SPELLS[id].name}: the same every time`);
    assert.notEqual(enh.sig, plain.sig, `${SPELLS[id].name}: "${RIDERS[id]}" changes the cast`);
  }
});

/* ------------------------------------------------------------------ the tree's passives */

/** The number a passive's words give for one rank ("5%" is 0.05, "0.3s" 0.3, "half a mana" 0.5). */
function wordStep(words: string): number {
  if (/\bhalf\b/.test(words)) return 0.5;
  const pc = words.match(/([\d.]+)%/);
  if (pc) return Number(pc[1]) / 100;
  return Number(words.match(/[\d.]+/)![0]);
}

test('the tree\'s passives: each, at every rank, does in a fight what its words say a rank does', () => {
  const barren = new Set<string>();
  for (const school of SCHOOL_IDS) {
    const s = SCHOOLS[school];
    const basic = s.spells.find((id) => SPELLS[id].basic)!;
    assert.ok(basic, `${school} has a Basic`);
    for (const p of PASSIVES[school]!) {
      const step = wordStep(passiveWords(p));
      const m = flush();
      // (the points that open it, spent on spells)
      for (const id of s.spells) if (!treeOf(m, school).nodes[id]) learn(m, school, id);
      for (const id of s.spells) while (pointsSpent(treeOf(m, school), school) < p.need && rankUp(m, school, id));
      const none = kingFxOf(m, school);
      for (let r = 1; r <= PASSIVE_RANKS; r++) {
        assert.ok(passiveUp(m, school, p.id), `${p.name} to rank ${r}`);
        const fx = kingFxOf(m, school);
        const what = `${p.name} at rank ${r} ("${passiveWords(p)}")`;
        if (p.kind === 'basicCool') {
          assert.equal(measure(basic, none).cool - measure(basic, fx).cool, Math.round(step * 1000 * r), `${what}: the Basic's cooldown`);
          for (const id of s.spells.filter((x) => !SPELLS[x].basic)) assert.equal(measure(id, fx).cool, measure(id, none).cool, `${what}: no other spell's`);
        } else if (p.kind === 'basicMana') {
          const b0 = bare(none);
          const b1 = bare(fx);
          b0.spells.mana = b1.spells.mana = 5;
          addUnit(b0, 'orcGrunt', 3, 6);
          addUnit(b1, 'orcGrunt', 3, 6);
          assert.ok(castSpell(b0, basic, 3, 6) && castSpell(b1, basic, 3, 6));
          assert.equal(Math.round((b0.spells.mana - 5) * 1000), BASIC_MANA * 1000, 'a Basic gives its mana back');
          assert.equal(Math.round((b1.spells.mana - b0.spells.mana) * 1000), Math.round(step * 1000 * r), `${what}: the mana back`);
        } else if (p.kind === 'cool') {
          for (const id of s.spells) {
            const was = measure(id, none).cool;
            const now = measure(id, fx).cool;
            // (the fight rounds each to the millisecond: a millisecond's play)
            assert.ok(Math.abs(now - was * (1 - step * r)) <= 1, `${what}: ${SPELLS[id].name} cools in ${now} ms, ${was} before`);
          }
        } else if (p.kind === 'start') {
          const b0 = startBattle(5);
          const b1 = startBattle(5);
          armKing(b0, none);
          armKing(b1, fx);
          assert.equal(b0.spells.mana, MANA_START);
          assert.equal(Math.round((b1.spells.mana - b0.spells.mana) * 1000), Math.round(step * 1000 * r), `${what}: the mana a fight starts with`);
        } else if (p.id === RISEN_PASSIVE) {
          // (FIX-PAID 2, Gilded Bones: the dead the king raises and the wolves he calls, each with the share more health and attack; a
          // spell that raises nothing plays the same)
          let reached = 0;
          for (const id of s.spells) {
            const was = raised(id, none);
            const now = raised(id, fx);
            assert.equal(now.length, was.length, `${what}: ${SPELLS[id].name} raises as many`);
            if (!was.length) {
              assert.deepEqual(measure(id, fx), measure(id, none), `${what}: ${SPELLS[id].name} raises nothing and plays the same`);
              continue;
            }
            reached++;
            was.forEach((w, i) => {
              assert.ok(Math.abs(now[i].hp / w.hp - (1 + step * r)) < 0.01, `${what}: ${SPELLS[id].name}'s ${w.def} has ${now[i].hp} health, ${w.hp} before`);
              assert.ok(Math.abs(now[i].atk / w.atk - (1 + step * r)) < 1e-9, `${what}: ${SPELLS[id].name}'s ${w.def} strikes ${(now[i].atk / w.atk).toFixed(3)} as hard`);
            });
          }
          if (!reached) barren.add(p.id);
        } else {
          let reached = 0;
          for (const id of s.spells) {
            const was = measure(id, none);
            const now = measure(id, fx);
            const name = SPELLS[id].name;
            if (side(id) === p.kind && grown(id).length && r === PASSIVE_RANKS) assert.ok(cardGrows(id, none, fx), `${what}: at its top it moves ${name}`);
            if (side(id) !== p.kind || !cardGrows(id, none, fx)) {
              assert.equal(now.harm, was.harm, `${what}: ${name} is not its to grow`);
              assert.equal(now.ward, was.ward, `${what}: ${name} is not its to grow`);
              continue;
            }
            reached++;
            assert.ok(now[p.kind] > was[p.kind], `${what}: ${name} does more (${was[p.kind]} to ${now[p.kind]})`);
            if (p.kind === 'ward' && id !== 'phoenix' && id !== 'dawn') assert.ok(Math.abs(now.ward / was.ward - (1 + step * r)) < 0.03, `${what}: ${name} by ${(now.ward / was.ward).toFixed(3)}`);
          }
          if (!reached) barren.add(p.id);
        }
      }
    }
  }
  // (a passive that takes its three points and moves nothing in its school fails here. FIX-PAID 2: the one known exception, Gilded
  // Bones, now grows what the Death school raises, so the list is empty)
  assert.deepEqual([...barren].sort(), [], 'the passives that reach no spell of their school');
});

test('a passive\'s words name only what its share reaches: no buff grows, so none is promised', () => {
  // (a ward spell with no heal or shield on its card: a haste, a rally, a guard. If one ever grows with the share, the words may say so)
  const buffs = SPELL_IDS.filter((id) => WARD_SPELLS.has(id) && !grown(id).length);
  const growing = buffs.filter((id) => {
    const a = play(id, fxOf(id, 1));
    const z = play(id, fxOf(id, 1, false, { ...noMods(), ward: 0.2 }));
    return a.sig !== z.sig;
  });
  for (const school of SCHOOL_IDS) {
    for (const p of PASSIVES[school]!.filter((x) => x.kind === 'ward')) if (!growing.length) assert.doesNotMatch(passiveWords(p), /buff/i, p.name);
    for (const k of KEYS[school]!.filter((x) => x.mods.ward)) {
      if (/rall/i.test(k.text)) assert.ok(growing.includes('rally'), `${k.name} says rallies are stronger: "${k.text}"`);
      assert.doesNotMatch(k.text, /buff/i);
    }
  }
});

test('the top of everything is not capped away: with a whole tree bought, each last rank still moved its number', () => {
  for (const school of SCHOOL_IDS) {
    const s = SCHOOLS[school];
    const basic = s.spells.find((id) => SPELLS[id].basic)!;
    const m = flush();
    spendAll(m, school, 1);
    const full = kingFxOf(m, school);
    for (const p of PASSIVES[school]!) {
      const less = { ...full, mods: { ...full.mods, [p.kind]: full.mods[p.kind] - wordStep(passiveWords(p)) } };
      if (p.kind === 'basicCool') assert.ok(measure(basic, full).cool < measure(basic, less).cool, `${p.name}: the Basic's cooldown still falls at the top (${measure(basic, full).cool} ms)`);
      if (p.kind === 'cool') for (const id of s.spells) assert.ok(measure(id, full).cool < measure(id, less).cool, `${p.name}: ${SPELLS[id].name} still cools sooner at the top`);
      if (p.kind === 'start') {
        const b = startBattle(5, 'skeletons', {});
        // (the Mage Tower's top levels add their own: the bar must hold both)
        b.spells.mana = MANA_START + 3;
        armKing(b, full);
        assert.ok(b.spells.mana <= MANA_MAX, `${p.name}: the start mana fits the bar`);
      }
    }
    for (const id of s.spells) {
      const lower = { ...full, ranks: { ...full.ranks, [id]: TREE_RANK_MAX - 1 } };
      assert.ok(measure(id, full).cool < measure(id, lower).cool, `${SPELLS[id].name}: rank ${TREE_RANK_MAX} still cools sooner with the whole tree bought`);
    }
  }
});

/* ------------------------------------------------------------------ the Key Passives */

test('the Key Passives: bought at their points, each does in a fight what its line says', () => {
  for (const school of SCHOOL_IDS) {
    const s = SCHOOLS[school];
    KEYS[school]!.forEach((k) => {
      const m = flush();
      assert.equal(keyBlock(m, school, k.id), `Opens at ${KEY_NEED} points spent`);
      for (const id of s.spells) if (!treeOf(m, school).nodes[id]) learn(m, school, id);
      for (const id of s.spells) while (pointsSpent(treeOf(m, school), school) < KEY_NEED && rankUp(m, school, id));
      const none = kingFxOf(m, school);
      assert.ok(takeKey(m, school, k.id), k.name);
      const fx = kingFxOf(m, school);
      if (k.mods.thirdFree) {
        assert.match(k.text, /third spell you pay for costs no mana/);
        // (three paid casts and a Basic between them: the third paid cast is free, the Basic is not counted)
        const paid = s.spells.filter((id) => !SPELLS[id].basic && measure(id, none).cast && SPELLS[id].cost > 0).slice(0, 3);
        assert.equal(paid.length, 3);
        const b = still(fx);
        const took: number[] = [];
        for (const id of [paid[0], paid[1], paid[2], paid[0]]) {
          b.spells.mana = MANA_MAX;
          b.spells.ready[id] = 0;
          assert.ok(castSpell(b, id, ...TILE(id)), `${k.name}: ${id}`);
          took.push(MANA_MAX - b.spells.mana);
        }
        assert.deepEqual(took, [SPELLS[paid[0]].cost, SPELLS[paid[1]].cost, 0, SPELLS[paid[0]].cost], `${k.name}: every third paid spell is free`);
        return;
      }
      const kind = k.mods.harm ? 'harm' : 'ward';
      const share = Number(k.text.match(/(\d+)%/)![1]) / 100;
      assert.equal(share, k.mods[kind], `${k.name}: its line's share`);
      let reached = 0;
      for (const id of s.spells) {
        const was = measure(id, none);
        const now = measure(id, fx);
        if (side(id) !== kind || !cardGrows(id, none, fx)) {
          assert.deepEqual([now.harm, now.ward], [was.harm, was.ward], `${k.name}: ${SPELLS[id].name} is not its to grow`);
          continue;
        }
        reached++;
        assert.ok(now[kind] > was[kind], `${k.name}: ${SPELLS[id].name} does more (${was[kind]} to ${now[kind]})`);
        if (kind === 'ward' && id !== 'phoenix' && id !== 'dawn') assert.ok(Math.abs(now.ward / was.ward - (1 + share)) < 0.03, `${k.name}: ${SPELLS[id].name} by ${(now.ward / was.ward).toFixed(3)}`);
      }
      assert.ok(reached > 0, `${k.name}: it reaches a spell of its school`);
    });
  }
});

/* ------------------------------------------------------------------ the Decrees */

/** A fight with the Decree armed and full: three heroes (one at a third of its health and afraid), one fallen, and three sturdy foes. */
function decreeFight(id: DecreeId): { b: Battle; heroes: Unit[]; down: Unit; foes: Unit[] } {
  const b = bare({ ranks: {}, enh: {}, mods: noMods() });
  const heroes = [[3, 9], [4, 9], [2, 10]].map(([u, v]) => addUnit(b, 'knight', u, v));
  for (const h of heroes) h.hp = Math.round(h.maxHp / 3);
  fearFor(b, heroes[0], 9000);
  const down = addUnit(b, 'knight', 4, 10);
  down.alive = false;
  down.hp = 0;
  down.diedAt = 0;
  const foes = [[3, 5], [4, 5], [2, 4]].map(([u, v]) => addUnit(b, 'orcGrunt', u, v));
  for (const f of foes) f.hp = f.maxHp = 5000;
  for (const x of [...heroes, ...foes]) x.busyUntil = 1e9;
  armDecree(b, id);
  b.spells.decree!.fill = DECREE_FULL;
  return { b, heroes, down, foes };
}
const pcIn = (text: string, n = 0): number => Number([...text.matchAll(/(\d+)%/g)][n][1]) / 100;
const secsIn = (text: string, n = 0): number => Number([...text.matchAll(/([\d.]+)s\b/g)][n][1]) * 1000;

test('every school has its Decree, and every Decree is cast once a fight when its meter is full', () => {
  for (const k of SCHOOL_IDS) assert.ok(DECREES[SCHOOLS[k].decree], `${k}: its Decree`);
  for (const id of Object.keys(DECREES) as DecreeId[]) {
    const { b } = decreeFight(id);
    b.spells.decree!.fill = DECREE_FULL - 0.1;
    assert.equal(castDecree(b), false, `${id}: not before it is full`);
    b.spells.decree!.fill = DECREE_FULL;
    assert.ok(decreeReady(b) && castDecree(b), `${id}: cast`);
    assert.equal(castDecree(b), false, `${id}: once a fight`);
  }
});

test('the Decrees: each does to every hero or every foe what its line says, to the number', () => {
  const done = new Set<string>();
  for (const id of Object.keys(DECREES) as DecreeId[]) {
    const text = DECREES[id].text;
    const { b, heroes, down, foes } = decreeFight(id);
    const hp = heroes.map((h) => h.hp);
    assert.ok(castDecree(b), id);
    const lost = foes.map((f) => 5000 - f.hp);
    const def = defOf(foes[0]).def;
    if (id === 'standFast') {
      for (const h of heroes) {
        assert.equal(h.shield!.hp, Math.round(h.maxHp * pcIn(text)), 'the shield\'s share');
        assert.equal(h.shield!.until - b.t, secsIn(text), 'and its time');
      }
      assert.equal(isFeared(b, heroes[0]), false, 'no hero stays afraid');
    } else if (id === 'redSky') {
      // (a meteor's blow: no less than the Meteor spell's own card)
      const meteor = spellCard(fxOf('meteor'), 'meteor').lines.find((l) => l.label === 'Blow')!.value;
      for (const [i, f] of foes.entries()) {
        assert.ok(lost[i] >= meteor - def, `a meteor's blow on each (${lost[i]})`);
        assert.ok(hasAil(f, 'burn', b.t), 'and it burns');
      }
    } else if (id === 'longWinter' || id === 'stopClock') {
      for (const f of foes) {
        assert.equal(f.stunUntil! - b.t, secsIn(text), `${id}: frozen for the time it says`);
        assert.ok(hasAil(f, 'freeze', b.t));
      }
      if (id === 'longWinter') {
        const t0 = b.t;
        while (b.t < t0 + secsIn(text) + 200) stepBattle(b);
        for (const f of foes) assert.equal(speedOf(b, f), 0.5, 'then at half speed');
        assert.ok(SLOW_MS > secsIn(text), 'the slow outlasts the freeze');
      } else for (const h of heroes) assert.equal(h.hasteUntil! - b.t, HASTE_MS, 'every hero hasted, as the Haste spell hastes');
    } else if (id === 'tempest') {
      for (const [i, f] of foes.entries()) {
        assert.ok(lost[i] > 0, 'lightning strikes every foe');
        assert.ok(hasAil(f, 'shock', b.t), 'and leaves it shocked');
      }
    } else if (id === 'rosePrice') {
      for (const f of foes) {
        assert.equal(f.ail!.filter((a) => a.kind === 'poison').reduce((n, a) => n + (a.stacks ?? 1), 0), 3, 'poisoned three times over');
        assert.ok(Math.abs((f.power ?? 1) - (1 - pcIn(text))) < 1e-9, 'strikes weaker by its share');
        assert.equal(f.weakUntil! - b.t, secsIn(text), 'for its time');
      }
      const t0 = b.t;
      while (b.t < t0 + secsIn(text) + 300) stepBattle(b);
      for (const f of foes) assert.ok(Math.abs((f.power ?? 1) - 1) < 1e-9, 'and its strength comes back after');
    } else if (id === 'highNoon') {
      heroes.forEach((h, i) => assert.equal(h.hp - hp[i], Math.round(h.maxHp * pcIn(text)), 'every hero regains its share'));
      for (const n of lost) assert.ok(n > 0, 'a beam strikes every foe');
    } else if (id === 'gildedToll') {
      assert.ok(down.alive, 'the fallen hero rises');
      // (it rises with the first share, then every hero regains the second, the risen one too)
      assert.equal(down.hp, Math.round(down.maxHp * pcIn(text, 0)) + Math.round(down.maxHp * pcIn(text, 1)), 'with its share, and the heal every hero has');
      heroes.forEach((h, i) => assert.equal(h.hp - hp[i], Math.round(h.maxHp * pcIn(text, 1)), 'every hero regains its share'));
    }
    done.add(id);
  }
  assert.deepEqual([...done].sort(), Object.keys(DECREES).sort(), 'every Decree measured (a new one needs its check here)');
});

test('the Decree\'s meter fills as its card says: from the mana that will not fit, from the mana spent, and slowly by itself', () => {
  const id = SCHOOLS.iron_stag.decree;
  // (by itself: its trickle a second, with the bar not full)
  let b = bare({ ranks: {}, enh: {}, mods: noMods() });
  armDecree(b, id);
  b.spells.mana = 0;
  b.spells.rate = 0;
  for (let i = 0; i < 100; i++) fillMana(b);
  assert.ok(Math.abs(b.spells.decree!.fill - DECREE_PER_SEC * 10) < 0.01, `ten seconds' trickle (${b.spells.decree!.fill})`);
  // (the mana that will not fit: all of it, where without a Decree it would spill)
  b = bare({ ranks: {}, enh: {}, mods: noMods() });
  armDecree(b, id);
  for (let i = 0; i < 10; i++) fillMana(b);
  assert.ok(Math.abs(b.spells.decree!.fill - (0.5 + DECREE_PER_SEC)) < 0.01, `a second's mana over the top, and the trickle (${b.spells.decree!.fill})`);
  // (the mana spent: its share)
  b = still(fxOf('shield'));
  armDecree(b, id);
  assert.ok(castSpell(b, 'shield', 3, 9));
  assert.equal(b.spells.decree!.fill, SPELLS.shield.cost * DECREE_PER_SPENT);
});

/* ------------------------------------------------------------------ every mode */

/** A real fight of a run's first wave, begun as the page begins it: a hero placed, `fight`, then the king's tree and the Decree. */
function begun(run: Run, m: Meta, school: SchoolId): Battle {
  const b = startStage(run);
  let placed = false;
  for (let v = b.board.d - 1; v >= 0 && !placed; v--) for (let u = 0; u < b.board.w && !placed; u++) placed = place(b, 'knight', u, v);
  assert.ok(placed && fight(b), 'the fight begins');
  armDecree(b, schoolOf(school).decree);
  armKing(b, { ...kingFxOf(m, school), pass: passivesOf(m, school) });
  return b;
}

test('the tree and the Decree reach an army run, the daily, the Long Road and a quest battle alike; a duel has neither', () => {
  const school: SchoolId = 'iron_stag';
  const m = flush();
  spendAll(m, school, 1);
  const quest = newRun(11, ['knight'], m.castle, 0, 100);
  quest.mode = { kind: 'quest', quest: QUEST_BATTLES[0].id, cast: [] };
  const runs: [string, Run][] = [
    ['an army run', armyRun(11, ARMIES[0].id, ['knight'], m.castle)],
    ['the daily', dailyRun(20260105)],
    ['the Long Road', startRoad(['knight'], m.castle, 11)],
    ['a quest battle', quest],
  ];
  const fx = kingFxOf(m, school);
  const start = PASSIVES[school]!.find((p) => p.kind === 'start')!;
  for (const [name, run] of runs) {
    const plain = startStage(run).spells.mana;
    const b = begun(run, m, school);
    assert.equal(b.duel, undefined);
    assert.ok(Math.abs(b.spells.mana - plain - PASSIVE_RANKS * wordStep(passiveWords(start))) < 1e-9, `${name}: the tree's start mana`);
    // (a spell at its bought rank, with the tree's cooldown: the card's)
    b.spells.mana = MANA_MAX;
    assert.ok(castSpell(b, 'shield', b.units.find((x) => x.side === 'hero')!.u, b.units.find((x) => x.side === 'hero')!.v), `${name}: a spell cast`);
    assert.equal(b.spells.ready.shield - b.t, spellCard(fx, 'shield').lines.find((l) => l.label === 'Cooldown')!.value, `${name}: at the tree's rank`);
    const h = b.units.find((x) => x.side === 'hero')!;
    assert.equal(h.shield!.until - b.t, 9000, `${name}: with its Enhancement`);
    assert.equal(h.shield!.hp, Math.round(h.maxHp * spellCard(fx, 'shield').lines.find((l) => l.label === 'Shield')!.value), `${name}: as strong as its card`);
    // (FIX-PAID 2, the owner's call: a shield never takes the place of a larger one. The Shield spell's, at its top rank, is the larger;
    // it is taken off here so the Decree's own is read. That the larger one stays is held at the foot of this file.)
    assert.ok(h.shield!.hp > Math.round(h.maxHp * pcIn(DECREES.standFast.text)));
    h.shield = undefined;
    b.spells.decree!.fill = DECREE_FULL;
    assert.ok(castDecree(b), `${name}: the Decree`);
    assert.equal(h.shield!.hp, Math.round(h.maxHp * pcIn(DECREES.standFast.text)), `${name}: and it does what it says`);
  }
  // (a duel: the king stays out of it, the words of its card)
  const d = begun(armyRun(11, ARMIES[0].id, ['knight'], m.castle), m, school);
  d.duel = { hero: 1, nem: 2, id: 1, mid: { u: 3, v: 5 }, r: 2 } as Battle['duel'];
  d.spells.mana = MANA_MAX;
  d.spells.decree!.fill = DECREE_FULL;
  assert.equal(castSpell(d, 'shield', 3, 9), false, 'no spell in a duel');
  assert.equal(castDecree(d), false, 'no Decree in a duel');
});

/* ------------------------------------------------------------------ the rulers */

test('every ruler leads a school with ten spells and a Decree; a ruler bought in the Shop is a look alone, as its line says', () => {
  for (const r of RULERS) {
    const s = schoolOf(r.id);
    assert.equal(s.spells.length, 10, `${r.name}: ten spells`);
    assert.ok(DECREES[s.decree], `${r.name}: a Decree`);
    assert.ok(PASSIVES[s.id]?.length === 6 && KEYS[s.id]?.length === 2, `${r.name}: six passives and two Key Passives`);
    if (!PAID_RULERS[r.id]) {
      assert.equal(s.id, r.id, `${r.name}: its own school`);
      continue;
    }
    // (a bought ruler: the free ruler's own tree, the same object, so nothing bought with points is kept apart or lost by changing the look)
    const free = SHARED_SCHOOL[r.id];
    assert.ok(free, `${r.name}: leads a free ruler's school`);
    const m = flush();
    spendAll(m, free, 0);
    assert.equal(treeOf(m, r.id), treeOf(m, free));
    assert.deepEqual(kingFxOf(m, r.id), kingFxOf(m, free), `${r.name}: the same fight`);
    assert.equal(schoolOf(r.id).decree, schoolOf(free).decree);
    assert.equal(pointsFree(m, r.id), pointsFree(m, free));
  }
  const schools = new Set(RULERS.filter((r) => !PAID_RULERS[r.id]).map((r) => schoolOf(r.id).id));
  assert.equal(schools.size, SCHOOL_IDS.length, 'each school has its free ruler');
});

/* ------------------------------------------------------------------ the refunds */

const WEEK = 'w1';

test('a respec gives every point back, charges what its button says, keeps the first two spells, and is free once a week', () => {
  for (const school of SCHOOL_IDS) {
    for (const key of [0, 1]) {
      const m = flush();
      const held = pointsHeld(m);
      const bought = spendAll(m, school, key);
      assert.equal(pointsSpent(treeOf(m, school), school), bought.length, `${school}: every buy is a point`);
      assert.equal(pointsFree(m, school), held - bought.length);
      // (the passives of the first two are chosen free, and stay chosen: they were never paid for)
      m.king!.casts = Object.fromEntries(SCHOOLS[school].spells.map((id) => [id, 99999]));
      for (const id of SCHOOLS[school].spells.slice(0, FREE_PLACES)) assert.ok(choosePassive(m, school, id, 1));
      const casts = JSON.stringify(m.king!.casts);
      const xp = m.king!.xp;
      const crowns = m.crowns;
      const stones = m.stones;
      // (the week's free one)
      assert.equal(respecCost(m, WEEK, school), 0, 'the week\'s first is free');
      assert.ok(respec(m, school, WEEK));
      assert.equal(m.crowns, crowns, 'and takes no crowns');
      assert.equal(pointsSpent(treeOf(m, school), school), 0, `${school}: nothing left spent`);
      assert.equal(pointsFree(m, school), held, `${school}: every point back, to the last`);
      assert.deepEqual(Object.keys(treeOf(m, school).nodes), SCHOOLS[school].spells.slice(0, FREE_PLACES), 'the first two stay learnt');
      for (const id of SCHOOLS[school].spells.slice(0, FREE_PLACES)) assert.equal(chosenPassive(m, school, id), 1, `${id}: its passive stays chosen`);
      assert.deepEqual(treeOf(m, school).slots, SCHOOLS[school].spells.slice(0, FREE_PLACES), 'and in their slots');
      assert.deepEqual(kingFxOf(m, school), { ranks: Object.fromEntries(SCHOOLS[school].spells.slice(0, FREE_PLACES).map((id) => [id, 1])), enh: {}, mods: noMods() }, 'the fight has nothing of the old tree');
      assert.equal(JSON.stringify(m.king!.casts), casts, 'the casts counted are kept');
      assert.deepEqual([m.king!.xp, m.stones], [xp, stones], 'the level and the stones untouched');
      // (the same tree bought again costs the same points)
      assert.equal(spendAll(m, school, key).length, bought.length, 'and the same tree can be bought again');
      // (a second in the week costs what the button says, and still gives every point back)
      const cost = respecCost(m, WEEK, school);
      assert.ok(cost > 0, 'a second in the week costs crowns');
      assert.ok(respec(m, school, WEEK));
      assert.equal(crowns - m.crowns, cost, 'the crowns its button says');
      assert.equal(pointsFree(m, school), held);
      // (and the next week's first is free again)
      spendAll(m, school, key);
      assert.equal(respecCost(m, 'w2', school), 0, 'free again the week after');
    }
  }
});

test('a respec too dear changes nothing; below the level where it stops being free it costs nothing and uses no free week', () => {
  const school: SchoolId = 'ash_empress';
  const m = flush();
  spendAll(m, school);
  assert.ok(respec(m, school, WEEK));
  spendAll(m, school);
  m.crowns = respecCost(m, WEEK, school) - 1;
  const before = JSON.stringify(m);
  assert.equal(respec(m, school, WEEK), false);
  assert.equal(JSON.stringify(m), before, 'nothing taken, nothing reset');
  const young = crowned(FREE_RESPEC_BELOW - 1, 0);
  young.king!.bonus = 20;
  for (let i = 0; i < 3; i++) {
    const n: number = spendAll(young, school).length;
    assert.ok(n > 0);
    assert.equal(respecCost(young, WEEK, school), 0);
    assert.equal(refundCost(young), 0);
    assert.ok(respec(young, school, WEEK));
    assert.equal(pointsFree(young, school), pointsHeld(young));
  }
  assert.equal(young.king!.freeWeek, undefined, 'the week\'s free one is not used up while every respec is free');
});

test('a point back: one point for one press, at the crowns its button says, down to the bare tree and no further', () => {
  for (const school of SCHOOL_IDS) {
    const m = flush();
    const held = pointsHeld(m);
    const n = spendAll(m, school, 1).length;
    const cost = refundCost(m);
    assert.equal(cost, 20 * kingLevel(m), 'its price: 20 crowns a king level');
    const crowns = m.crowns;
    let back = 0;
    const press = (what: Parameters<typeof refund>[2]): boolean => {
      const free = pointsFree(m, school);
      const paid = m.crowns;
      if (!refund(m, school, what)) {
        assert.equal(pointsFree(m, school), free, 'a refused press gives nothing');
        assert.equal(m.crowns, paid, 'and takes nothing');
        return false;
      }
      assert.equal(pointsFree(m, school) - free, 1, `${school}: one point back for ${JSON.stringify(what)}`);
      assert.equal(paid - m.crowns, cost, 'at its price');
      back++;
      return true;
    };
    assert.ok(press({ key: true }));
    assert.equal(press({ key: true }), false);
    for (const p of PASSIVES[school]!) while (press({ passive: p.id }));
    for (const id of [...SCHOOLS[school].spells].reverse()) while (press({ spell: id }));
    assert.equal(back, n, `${school}: as many points back as were spent`);
    assert.equal(pointsFree(m, school), held, 'to the last');
    assert.equal(crowns - m.crowns, n * cost, 'and no crown more than the presses');
    const t: KingTree = treeOf(m, school);
    assert.deepEqual(Object.keys(t.nodes), SCHOOLS[school].spells.slice(0, FREE_PLACES), 'the first two cannot be given back');
    assert.deepEqual(t.passives, {});
    // (too poor: nothing happens)
    assert.ok(rankUp(m, school, SCHOOLS[school].spells[0]));
    m.crowns = cost - 1;
    assert.equal(press({ spell: SCHOOLS[school].spells[0] }), false);
  }
});

test('the week of the free respec turns on Monday at midnight, Mountain time, and at no other moment', () => {
  const week = (iso: string) => weekOf(weekDayKey(new Date(iso)));
  // (2026: the 4th of January is a Sunday; Mountain standard time is UTC-7, so its Monday begins at 07:00 UTC)
  assert.notEqual(week('2026-01-05T06:59:59Z'), week('2026-01-05T07:00:00Z'), 'Sunday 23:59:59 and Monday 00:00:00');
  const monday = week('2026-01-05T07:00:00Z');
  for (let h = 0; h < 7 * 24; h += 5) assert.equal(week(new Date(Date.UTC(2026, 0, 5, 7) + h * 3600_000).toISOString()), monday, `hour ${h} of the week`);
  assert.equal(week('2026-01-12T06:59:59Z'), monday, 'the last second of Sunday');
  assert.equal(week('2026-01-12T07:00:00Z'), monday + 1, 'the next Monday');
  // (summer time: an hour earlier by UTC)
  assert.notEqual(week('2026-07-06T05:59:59Z'), week('2026-07-06T06:00:00Z'));
  assert.equal(week('2026-07-06T06:00:00Z'), week('2026-07-12T23:00:00Z'));
});

/* ================================================================== FIX-PAID 2: the owner's decisions */

/* ------------------------------------------------------------------ an old save's spells are free */

const ST: SchoolId = 'iron_stag';
/** The page's load, as `main.ts` does it: the save written and read back, then its old spellbook settled into the king's tree. */
function reload(m: Meta, ruler: string = ST): Meta {
  const raw: Record<string, string> = {};
  const store = { getItem: (k: string) => raw[k] ?? null, setItem: (k: string, v: string) => void (raw[k] = v) };
  saveMeta(m, store);
  const out = loadMeta(1, store);
  convertOld(out, ruler);
  return out;
}
/** A save as text, whatever order its fields were written in (a load writes a record's fields in its own order). */
const canon = (x: unknown): string => JSON.stringify(x, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v as object).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
/** The points a tree was held to owe under the old rule: every spell past the first two, every rank, Enhancement and passive, free or not. */
function oldSpent(t: KingTree, school: SchoolId): number {
  let n = 0;
  for (const [id, node] of Object.entries(t.nodes)) n += (SCHOOLS[school].spells.indexOf(id as SpellId) >= FREE_PLACES ? 1 : 0) + (node!.r - 1) + (node!.e ? 1 : 0) + (node!.s ? 1 : 0);
  for (const r of Object.values(t.passives)) n += r;
  return n + (t.key ? 1 : 0);
}
/** What a tree gives the player, without the marks of what was free: every spell, its rank, its Enhancement and chosen passive, the
 *  passives, the Key and the slots. */
const holds = (t: KingTree) =>
  JSON.stringify({ nodes: Object.fromEntries(Object.entries(t.nodes).sort().map(([id, n]) => [id, { r: n!.r, e: !!n!.e, s: n!.s ?? '', p: n!.p ?? 0 }])), passives: t.passives, key: t.key ?? '', slots: t.slots });
/** An old save's shell: a king at this level with no army cleared (so its points are its levels' and its marks'), the Mage Tower at its top. */
function oldSave(level: number): Meta {
  const m = newMeta(7);
  m.castle.mageTower = BUILDINGS.mageTower.costs.length;
  m.king = { xp: KING_AT[level], told: level, owned: [ST], quests: true };
  return m;
}
const steel = SCHOOLS[ST].spells;

/** Three old saves of different shapes, each as it lies in storage before this build first loads it. `owed`: the points its tree truly
 *  spent (bought with a point since the tree came), which must still be spent after the load. */
const OLD_SAVES: { name: string; make: () => Meta; owed: number; inDebt: boolean }[] = [
  {
    // (never turned into a tree: the old spellbook knows eight of the school's ten, two at rank 3 and one at rank 2)
    name: 'a save from before the tree: many spells known and two Enhancements earned',
    owed: 0,
    inDebt: false,
    make: () => {
      const m = oldSave(12);
      m.spellbook = { owned: ['heal', 'meteor', 'haste', ...steel.slice(0, 8)], equipped: ['rally', 'shield'], open: 'heal', school: ST, ranks: { rally: 3, bulwark: 3, shield: 2 } };
      return m;
    },
  },
  {
    // (turned under the old rule: its eight known spells and its Enhancement were counted as nine points spent, and it holds seven)
    name: 'a save already turned under the old rule and in debt, at a middling level',
    owed: 0,
    inDebt: true,
    make: () => {
      const m = oldSave(5);
      m.spellbook = { owned: ['heal', 'meteor', 'haste', ...steel], equipped: ['rally', 'shield'], open: 'heal', school: ST, ranks: { rally: 3, shield: 2 } };
      m.king = { ...m.king!, converted: true, bonus: 3, trees: { [ST]: { nodes: Object.fromEntries(steel.map((id) => [id, id === 'rally' ? { r: 1, e: true } : { r: 1 }])), passives: {}, slots: ['rally', 'shield', steel[0]] } } };
      return m;
    },
  },
  {
    // (turned under the old rule with four spells and an Enhancement free, and since then a spell learnt, three ranks and two passive
    // ranks bought with points: six honestly spent. The spell learnt had its moment, `shown`, and the tower has since put it in the old
    // book too, as `grantSpells` does on every load)
    name: 'a save turned under the old rule with points honestly spent since',
    owed: 6,
    inDebt: false,
    make: () => {
      const m = oldSave(14);
      m.spellbook = { owned: ['heal', 'meteor', 'haste', ...steel], equipped: ['rally', 'shield'], open: 'heal', school: ST, ranks: { rally: 3 } };
      const nodes: KingTree['nodes'] = { [steel[0]]: { r: 1 }, shield: { r: 3 }, rally: { r: 2, e: true }, spearThrow: { r: 1 }, warcry: { r: 1, p: 1 }, bulwark: { r: 1 }, pikeWall: { r: 1 } };
      m.king = { ...m.king!, converted: true, bonus: 2, shown: ['pikeWall'], trees: { [ST]: { nodes, passives: { [PASSIVES[ST]![0].id]: 2 }, slots: ['rally', 'shield', 'pikeWall'] } } };
      return m;
    },
  },
];

test('FIX-PAID 2: an old save\'s spells are free: on load no spell, rank, Enhancement or point is lost, nothing is owed, and it happens once', () => {
  for (const save of OLD_SAVES) {
    const stored = save.make();
    const was: KingTree | undefined = stored.king!.trees?.[ST];
    const heldBefore = pointsHeld(stored);
    if (was) assert.equal(oldSpent(was, ST) > heldBefore, save.inDebt, `${save.name}: ${oldSpent(was, ST)} points counted against ${heldBefore} held under the old rule`);
    const m = reload(stored);
    const t = treeOf(m, ST);
    // (everything kept)
    if (was) assert.equal(holds(t), holds(was), `${save.name}: every spell, rank, Enhancement, passive and slot kept`);
    else {
      // (every spell of the school the old book knows: its own, and what the Mage Tower has taught since, `grantSpells` on the load)
      for (const id of stored.spellbook.owned.filter((x) => steel.includes(x))) assert.ok(t.nodes[id], `${save.name}: ${id} is learnt`);
      for (const id of steel) assert.equal(!!t.nodes[id], id === steel[0] || id === steel[1] || m.spellbook.owned.includes(id), `${save.name}: ${id}`);
      for (const [id, r] of Object.entries(stored.spellbook.ranks ?? {})) if (r >= 3 && steel.includes(id as SpellId)) assert.equal(t.nodes[id as SpellId]!.e, true, `${save.name}: ${id} keeps its Enhancement`);
    }
    assert.ok(pointsHeld(m) >= heldBefore, `${save.name}: no point taken (${pointsHeld(m)} held, ${heldBefore} before)`);
    // (nothing owed for what the save brought; what was bought with a point is still spent)
    assert.equal(pointsSpent(t, ST), save.owed, `${save.name}: the points spent are the points bought`);
    assert.ok(pointsHeld(m) - pointsSpent(t, ST) >= 0, `${save.name}: the points to spend are never below nothing`);
    // (and the tree's gates, "Opens at N points spent", stand where they stood: what came free still counts towards them, `pointsIn`)
    if (was) assert.equal(pointsIn(t, ST), oldSpent(was, ST), `${save.name}: no passive row or Key shuts again`);
    assert.equal(pointsFree(m, ST), pointsHeld(m) - save.owed);
    // (a second load changes nothing)
    const again = reload(m);
    assert.equal(canon(again), canon(m), `${save.name}: a second load changes nothing`);
    const third = reload(again);
    assert.equal(canon(third), canon(m), `${save.name}: nor a third`);
    // (the next level's point is one to spend, and is spent)
    const free = pointsFree(m, ST);
    const level = kingLevel(m);
    gainKingXp(m, KING_AT[level + 1] - m.king!.xp);
    assert.equal(kingLevel(m), level + 1);
    assert.equal(pointsFree(m, ST), free + 1, `${save.name}: the next level gives a point to spend`);
    assert.equal(rankBlock(m, ST, 'shield'), null, `${save.name}: and it can be spent`);
    assert.ok(rankUp(m, ST, 'shield'));
    assert.equal(pointsFree(m, ST), free);
  }
});

test('FIX-PAID 2: under the old rule the same saves\' next levels gave nothing: the debt this heals, in numbers', () => {
  // (the second save: nine points counted against seven held; levels 6 and 7 would both have been swallowed)
  const stored = OLD_SAVES[1].make();
  const debt = oldSpent(stored.king!.trees![ST]!, ST) - pointsHeld(stored);
  assert.equal(debt, 2);
  const m = reload(stored);
  assert.equal(pointsFree(m, ST), 7, 'all seven of its points are its to spend now');
  // (the third: eleven counted against fifteen held left four; the six truly bought leave nine)
  const third = OLD_SAVES[2].make();
  assert.equal(pointsHeld(third) - oldSpent(third.king!.trees![ST]!, ST), 4);
  assert.equal(pointsFree(reload(third), ST), 9);
});

test('FIX-PAID 2: a tree bought with points is given nothing by the healing, and a debt nothing explains is forgiven', () => {
  // (a save that never had old spells: every spell learnt on the King page had its moment, and the tower has put them in the old book)
  const honest = oldSave(14);
  honest.spellbook = { owned: ['heal', 'meteor', 'haste', ...steel], equipped: [], school: ST };
  honest.king = { ...honest.king!, converted: true, shown: ['rally', 'spearThrow'], trees: { [ST]: { nodes: { [steel[0]]: { r: 1 }, shield: { r: 2 }, rally: { r: 2, e: true }, spearThrow: { r: 1 } }, passives: {}, slots: [] } } };
  const h = reload(honest);
  assert.equal(pointsSpent(treeOf(h, ST), ST), 5, 'two spells learnt, two ranks and an Enhancement: five points, still spent');
  // (a save in debt whose old book no longer says why: nothing can be marked free, so the debt itself is forgiven)
  const lost = OLD_SAVES[1].make();
  lost.castle.mageTower = 0;
  lost.spellbook = { owned: ['heal', 'meteor', 'haste'], equipped: [], school: ST };
  const before = holds(lost.king!.trees![ST]!);
  const l = reload(lost);
  assert.equal(holds(treeOf(l, ST)), before, 'everything kept');
  assert.equal(pointsHeld(l) - pointsSpent(treeOf(l, ST), ST), 0, 'the debt forgiven: nothing owed');
  gainKingXp(l, KING_AT[kingLevel(l) + 1] - l.king!.xp);
  assert.equal(pointsFree(l, ST), 1, 'and the next level\'s point is one to spend');
  assert.equal(canon(reload(l)), canon(l), 'once');
});

test('FIX-PAID 2: what an old save brought free stays through a respec and cannot be sold back for a point', () => {
  const m = reload(OLD_SAVES[0].make());
  const t = () => treeOf(m, ST);
  const brought = Object.keys(t().nodes).sort();
  m.crowns = 1_000_000;
  // (points bought on top of the free spells come back; the free spells stay)
  assert.ok(rankUp(m, ST, 'rally') && rankUp(m, ST, 'bulwark') && passiveUp(m, ST, PASSIVES[ST]![0].id));
  assert.equal(pointsSpent(t(), ST), 3);
  const held = pointsHeld(m);
  for (const week of ['w1', 'w1']) {
    assert.ok(respec(m, ST, week));
    assert.deepEqual(Object.keys(t().nodes).sort(), brought, 'a reset keeps every spell the save brought');
    assert.equal(t().nodes.rally!.e, true, 'and the Enhancement that came with it');
    assert.equal(pointsFree(m, ST), held, 'every point back');
    assert.ok(rankUp(m, ST, 'rally'));
  }
  // (a rank bought on a free spell goes back for its point; the spell and its free Enhancement do not: no point was paid for them)
  const crowns = m.crowns;
  assert.ok(refund(m, ST, { spell: 'rally' }));
  assert.equal(crowns - m.crowns, refundCost(m));
  assert.equal(refund(m, ST, { spell: 'rally' }), false, 'nothing more to give back');
  assert.deepEqual([t().nodes.rally!.r, t().nodes.rally!.e], [1, true]);
  assert.equal(pointsFree(m, ST), held);
});

/* ------------------------------------------------------------------ Gilded Bones */

const DEATH: SchoolId = 'gilded_necromancer';

test('FIX-PAID 2: Gilded Bones has a line of its own, and what it grows is the dead raised and the wolves called, however the spell is played', () => {
  const bones = PASSIVES[DEATH]!.find((p) => p.id === RISEN_PASSIVE)!;
  assert.equal(bones.name, 'Gilded Bones');
  assert.match(passiveWords(bones), /dead you raise.*wolves you call.*5% stronger a rank/);
  for (const school of SCHOOL_IDS) for (const p of PASSIVES[school]!.filter((x) => x.kind === 'ward' && x.id !== RISEN_PASSIVE)) assert.equal(passiveWords(p), 'heals and shields 5% stronger a rank', p.name);
  // (bought on the page, carried to the fight: each spell of the school, plain and with each of its three passives)
  const m = flush();
  for (const id of SCHOOLS[DEATH].spells) if (!treeOf(m, DEATH).nodes[id]) learn(m, DEATH, id);
  for (const id of SCHOOLS[DEATH].spells) while (pointsSpent(treeOf(m, DEATH), DEATH) < bones.need && rankUp(m, DEATH, id));
  const none = kingFxOf(m, DEATH);
  for (let r = 1; r <= PASSIVE_RANKS; r++) assert.ok(passiveUp(m, DEATH, bones.id));
  const full = kingFxOf(m, DEATH);
  assert.equal(Math.round(full.mods.ward * 100), 15);
  const raisers = new Set<string>();
  for (const id of SCHOOLS[DEATH].spells) {
    for (const n of [0, 1, 2, 3] as const) {
      if (n && !SPELL_PASSIVES[id]) continue;
      const pass = n ? { [id]: n as PassiveN } : {};
      const was = raised(id, { ...none, pass });
      const now = raised(id, { ...full, pass });
      assert.equal(now.length, was.length, `${id}:${n} raises as many`);
      was.forEach((w, i) => {
        raisers.add(id);
        assert.ok(Math.abs(now[i].hp / w.hp - 1.15) < 0.01, `${id}:${n}: its ${w.def} has ${now[i].hp} health with three ranks, ${w.hp} with none`);
        assert.ok(Math.abs(now[i].atk / w.atk - 1.15) < 1e-9, `${id}:${n}: its ${w.def} strikes 15% harder`);
      });
    }
  }
  assert.deepEqual([...raisers].sort(), ['armyOfDead', 'raisedead', 'wolves'], 'the spells that raise or call');
  // (Resurrect is not its to grow: a hero rises with the share of health its card says)
  const up = (fx: KingFx) => {
    const b = still(fx);
    assert.ok(castSpell(b, 'resurrect', 4, 10));
    return b.units.find((x) => x.u === 4 && x.v === 10)!.hp;
  };
  assert.equal(up(full), up(none), 'Resurrect lifts a hero with the same health');
});

/* ------------------------------------------------------------------ the free third cast */

test('FIX-PAID 2: the free third spell asks for no mana in hand: with an empty bar it is cast, and the casts before and after it are not', () => {
  for (const school of SCHOOL_IDS) {
    const k = KEYS[school]!.find((x) => x.mods.thirdFree)!;
    assert.ok(k, `${school} has the Key Passive`);
    const fx: KingFx = { ranks: {}, enh: {}, mods: { ...noMods(), thirdFree: true } };
    const paid = SCHOOLS[school].spells.filter((id) => !SPELLS[id].basic && SPELLS[id].cost > 0 && measure(id, { ranks: {}, enh: {}, mods: noMods() }).cast).slice(0, 3);
    const basic = SCHOOLS[school].spells.find((id) => SPELLS[id].basic)!;
    assert.equal(paid.length, 3);
    const b = still(fx);
    const fresh = (id: SpellId) => void (b.spells.ready[id] = 0);
    // (the first two are paid for: refused a hair short, cast with the mana, which is taken)
    for (const id of paid.slice(0, 2)) {
      fresh(id);
      b.spells.mana = SPELLS[id].cost - 0.01;
      assert.equal(costOf(b, id), SPELLS[id].cost);
      assert.equal(canAfford(b, id), false, `${k.name}: ${id} needs its mana`);
      assert.equal(castSpell(b, id, ...TILE(id)), false);
      b.spells.mana = SPELLS[id].cost;
      assert.ok(castSpell(b, id, ...TILE(id)));
      assert.equal(b.spells.mana, 0);
      // (a Basic between them is not counted, and with nothing to pay for it is cast as ever)
      fresh(basic);
      b.spells.mana = SPELLS[basic].cost;
      castSpell(b, basic, 3, 6);
      b.spells.mana = 0;
    }
    // (the third: free, and so castable from an empty bar; every paid spell reads as free on its button)
    for (const id of paid) {
      fresh(id);
      assert.equal(costOf(b, id), 0, `${k.name}: ${id} would cost nothing`);
      assert.ok(canAfford(b, id), `${k.name}: ${id} can be cast with no mana`);
    }
    assert.ok(costOf(b, basic) === SPELLS[basic].cost, 'a Basic is never the free one');
    assert.ok(castSpell(b, paid[2], ...TILE(paid[2])), `${k.name}: the third paid spell is cast from an empty bar`);
    assert.equal(b.spells.mana, 0, 'and takes nothing');
    // (the fourth is paid for again)
    fresh(paid[0]);
    assert.equal(costOf(b, paid[0]), SPELLS[paid[0]].cost);
    assert.equal(canAfford(b, paid[0]), false);
    assert.equal(castSpell(b, paid[0], ...TILE(paid[0])), false, `${k.name}: the fourth needs its mana`);
    // (without the Key Passive nothing is ever free)
    const plain = still({ ranks: {}, enh: {}, mods: noMods() });
    for (let i = 0; i < 4; i++) {
      plain.spells.ready[paid[0]] = 0;
      plain.spells.mana = 0;
      assert.equal(canAfford(plain, paid[0]), false);
      plain.spells.mana = MANA_MAX;
      assert.ok(castSpell(plain, paid[0], ...TILE(paid[0])));
      assert.equal(MANA_MAX - plain.spells.mana, SPELLS[paid[0]].cost);
    }
  }
});

/* ------------------------------------------------------------------ the respec's price */

test('FIX-PAID 2: a respec costs the lesser of the whole reset\'s price and the Point backs for what is spent, and charges what it says', () => {
  for (const level of [FREE_RESPEC_BELOW, 12, 20, KING_CAP]) {
    for (const want of [0, 1, 3, 9, 10, 11, 25]) {
      const school: SchoolId = 'sun_viper';
      const m = crowned(level);
      m.king!.bonus = 99;
      // (the week's free reset used, so the next has a price)
      rankUp(m, school, SCHOOLS[school].spells[0]);
      assert.ok(respec(m, school, WEEK));
      const order = [...SCHOOLS[school].spells, ...SCHOOLS[school].spells];
      for (const id of order) while (pointsSpent(treeOf(m, school), school) < want && (learn(m, school, id) || rankUp(m, school, id) || enhance(m, school, id)));
      for (const p of PASSIVES[school]!) while (pointsSpent(treeOf(m, school), school) < want && passiveUp(m, school, p.id));
      const spent = pointsSpent(treeOf(m, school), school);
      if (spent < want) continue;
      const what = `level ${level}, ${spent} spent`;
      const cost = respecCost(m, WEEK, school);
      const whole = 10 * refundCost(m);
      assert.equal(cost, Math.min(whole, spent * refundCost(m)), `${what}: the lesser of the two prices`);
      // (giving the same points back one press at a time, on a copy of the save: never cheaper than the reset)
      const copy = structuredClone(m);
      const t = treeOf(copy, school);
      let presses = 0;
      for (let guard = 0; guard < 200 && pointsSpent(t, school) > 0; guard++) {
        const before = copy.crowns;
        const done: boolean = (!!t.key && refund(copy, school, { key: true })) || Object.keys(t.passives).some((pid) => refund(copy, school, { passive: pid })) || [...SCHOOLS[school].spells].reverse().some((id) => refund(copy, school, { spell: id }));
        assert.ok(done, `${what}: a point can be given back`);
        assert.equal(before - copy.crowns, refundCost(m));
        presses++;
      }
      assert.equal(presses, spent, `${what}: a press a point`);
      assert.ok(cost <= m.crowns - copy.crowns, `${what}: the reset (${cost}) is never dearer than its Point backs (${m.crowns - copy.crowns})`);
      // (and the reset takes exactly what it said)
      const crowns = m.crowns;
      const held = pointsHeld(m);
      assert.ok(respec(m, school, WEEK));
      assert.equal(crowns - m.crowns, cost, `${what}: the crowns named`);
      assert.equal(pointsFree(m, school), held);
      // (too poor by a crown: nothing happens)
      if (cost > 0) {
        const poor = crowned(level, 0);
        poor.king = structuredClone(copy.king);
        poor.king!.trees = structuredClone(copy.king!.trees);
        rankUp(poor, school, SCHOOLS[school].spells[0]);
        poor.king!.freeWeek = WEEK;
        poor.crowns = respecCost(poor, WEEK, school) - 1;
        assert.equal(respec(poor, school, WEEK), false);
      }
    }
  }
  // (the numbers of round one's example: king level 12, three points spent: 720 crowns, where it was 2,400)
  const m = crowned(12);
  m.king!.freeWeek = WEEK;
  const school: SchoolId = 'iron_stag';
  for (let i = 0; i < 3; i++) assert.ok(rankUp(m, school, 'shield'));
  assert.equal(respecCost(m, WEEK, school), 720);
});

/* ------------------------------------------------------------------ a shield never takes the place of a larger one */

/** Every way the king lays a shield: each spell plain and by each of its three passives, with and without its Enhancement. */
const SHIELD_CASTS: { id: SpellId; fx: KingFx; what: string }[] = SPELL_IDS.flatMap((id) =>
  ([0, 1, 2, 3] as const).filter((n) => !n || SPELL_PASSIVES[id]).flatMap((n) => [false, true].map((enh) => ({ id, fx: { ...fxOf(id, 1, enh), pass: n ? { [id]: n as PassiveN } : {} }, what: `${id}${n ? `:${n}` : ''}${enh ? ' enhanced' : ''}` }))),
);

test('FIX-PAID 2: a shield of the king\'s never takes the place of a larger one, and still takes the place of a smaller or a spent one', () => {
  // (the heroes standing as the cast is made; the arena is built the same each time, so a hero has the same id in each)
  const heroesOf = (b: Battle) => b.units.filter((x) => x.side === 'hero' && x.alive && !defOf(x).summon);
  const BIG = 1_000_000;
  let layers = 0;
  for (const c of SHIELD_CASTS) {
    // (what the cast lays on a hero with no shield)
    const bare0 = still(c.fx);
    const stood = heroesOf(bare0);
    if (!castSpell(bare0, c.id, ...TILE(c.id))) continue;
    const laid = new Map(stood.map((x) => [x.id, x.shield?.hp ?? 0]));
    if (![...laid.values()].some((n) => n > 0)) continue;
    layers++;
    // (under a larger shield with time left: kept whole, with its own time)
    const big = still(c.fx);
    const bigs = heroesOf(big);
    for (const x of bigs) x.shield = { hp: BIG, until: big.t + 60_000 };
    assert.ok(castSpell(big, c.id, ...TILE(c.id)), c.what);
    for (const x of bigs) assert.deepEqual(x.shield, { hp: BIG, until: big.t + 60_000 }, `${c.what}: the larger shield stays`);
    // (under a smaller one: the new shield is laid as on a bare hero)
    const small = still(c.fx);
    const smalls = heroesOf(small);
    for (const x of smalls) x.shield = { hp: 1, until: small.t + 60_000 };
    assert.ok(castSpell(small, c.id, ...TILE(c.id)));
    for (const x of smalls) assert.equal(x.shield!.hp, laid.get(x.id) || 1, `${c.what}: the smaller shield gives way`);
    // (under a larger one whose time is up: it is gone, so the new one is laid)
    const spent = still(c.fx);
    const spents = heroesOf(spent);
    for (const x of spents) x.shield = { hp: BIG, until: spent.t };
    assert.ok(castSpell(spent, c.id, ...TILE(c.id)));
    for (const x of spents) if (laid.get(x.id)) assert.equal(x.shield!.hp, laid.get(x.id), `${c.what}: a spent shield gives way`);
  }
  assert.ok(layers >= 10, `the casts that lay a shield were found (${layers})`);
  // (Stand Fast, the Iron Stag's Decree, the same)
  for (const worn of [BIG, 1]) {
    const b = still({ ranks: {}, enh: {}, mods: noMods() });
    armDecree(b, 'standFast');
    b.spells.decree!.fill = DECREE_FULL;
    for (const x of heroesOf(b)) x.shield = { hp: worn, until: b.t + 60_000 };
    assert.ok(castDecree(b));
    for (const x of heroesOf(b)) assert.equal(x.shield!.hp, worn === BIG ? BIG : Math.round(x.maxHp * 0.4), `Stand Fast over a shield of ${worn}`);
  }
});
