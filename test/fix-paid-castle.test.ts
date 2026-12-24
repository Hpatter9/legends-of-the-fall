// FIX-PAID, the castle (docs/notes/fix-paid-castle.md): everything a player pays crowns for in the Castle is held to what a real run
// gets from it. Nothing here compares a constant with a string made from the same constant: each building's level is read off a run
// the sim itself starts (an army run, the Long Road, a quest battle, and the Daily, which is fought with no castle), a fight it makes,
// a chest it opens, a book it studies. Every loop walks the catalogue (`BUILDINGS`, `ROOM_BUILDINGS`, `ROOMS`, `GATES`), so a level, a
// building or a room added later is checked too, and a new room with no proof below fails by name.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UNITS } from '../src/sim/units';
import {
  BUILDINGS, BUILDING_IDS, GATE_BUILDING_IDS, ROOM_BUILDING_IDS, buildMs, chapelLevel, heroBoost, manaRate, moveRate, newCastle, settleWorks, siteCosts, siteLevel, siteName,
  siteTop, startSite, towerMana, worksLeft, xpRate, type BuildingId, type Castle, type SiteId, type WorksMeta,
} from '../src/sim/castle';
import { GATES, featureOpen } from '../src/sim/castleGates';
import { ROOMS, roomOpen, roomShown, roomsOf, type RoomId } from '../src/sim/rooms';
import { RITES } from '../src/sim/chapelRooms';
import { armyRun, startStage, type Run } from '../src/sim/run';
import { ARMIES } from '../src/sim/armies';
import { startDaily } from '../src/sim/modes';
import { startRoad } from '../src/sim/road';
import { startQuestBattle } from '../src/sim/questRun';
import { QUEST_BATTLES } from '../src/sim/questBattles';
import { blankQuests } from '../src/sim/quests';
import { loadMeta, saveMeta, startedMeta, type Meta } from '../src/sim/meta';
import { MOVE_EVEN, STABLE_EVEN, TICK_MS, canPlace, fight, place, stepBattle, stepTo, type Battle, type Unit } from '../src/sim/battle';
import { MANA_PER_SEC, MANA_START } from '../src/sim/spells';
import { deployTiles } from '../src/sim/autoplay';
import { tileAt } from '../src/sim/board';
import { ALL_HEROES, HEROES } from '../src/sim/units';
import { fightXp, xpFor } from '../src/sim/levels';
import { BOOKS, STUDY, type BookDef } from '../src/sim/bookData';
import { STUDY_CUT, crossOk, grantBook, queueStudy, startStudy, studentCap, studyLength, whyNotRead } from '../src/sim/books';
import { chestRelics, relicShelf, reliquaryShards } from '../src/sim/keptCollection';
import { openChest } from '../src/sim/armyStars';
import { stockOf } from '../src/sim/stall';
import { SCHOOLS, SCHOOL_IDS } from '../src/sim/schools';
import { TOWER_ROW } from '../src/sim/spellSources';
import { learnBlock } from '../src/sim/kingTree';
import { knownClues, WEAKNESS } from '../src/sim/weakness';
import { standingVigil, withVigil } from '../src/sim/march';
import { CALLINGS, retire, seats, whyNotRetire } from '../src/sim/legacy';
import { HERO_KINDS_OF_CALLING } from '../src/sim/legacyData';
import { REVIVE_MS } from '../src/sim/lives';
import { buildRows } from '../src/keepBuildRules';
import { DAILY_BARE, dailyNote, keepPills, siteBenefit } from '../src/castleTab';
import { effectText } from '../src/render/castleSpots';

/* ------------------------------------------------------------------ the measures */

const DAY = 20261221;
const only = (id: BuildingId, level: number): Castle => ({ ...newCastle(), [id]: level });
const metaWith = (castle: Castle, seed = 7): Meta => {
  const m = startedMeta(seed);
  m.castle = { ...castle };
  return m;
};

/** A run of each kind, started by the sim's own function with the castle given. */
const MODES: Record<'army' | 'road' | 'quest' | 'daily', (c: Castle) => Run> = {
  army: (c) => armyRun(7, ARMIES[0].id, [...HEROES], c),
  road: (c) => startRoad([...HEROES], c, 7, 0),
  quest: (c) => {
    const m = metaWith(c);
    for (const qb of QUEST_BATTLES) {
      m.quests = { ...blankQuests(), won: [qb.id] };
      const run = startQuestBattle(m, qb.id, m.party);
      if (run) return run;
    }
    throw new Error('no quest battle the starting five can fight');
  },
  daily: (c) => startDaily(metaWith(c), DAY),
};
/** The modes a castle's fight bonuses are promised in; the Daily is the one the cards now except. */
const WITH_CASTLE = ['army', 'road', 'quest'] as const;

/** A hero put on the first free tile of a run's fight. */
function placed(b: Battle, kind = 'paladin', tag = 99): Unit {
  for (const [u, v] of deployTiles(b.board)) if (canPlace(b, kind, u, v, tag) && place(b, kind, u, v, tag)) return b.units.find((x) => x.tag === tag)!;
  throw new Error(`nowhere to place the ${kind}`);
}

/** What a run and its first fight hold: the purse, a hero's health and blows, the king's mana as the fight starts and how fast it fills. */
function read(run: Run): { gold: number; hp: number; power: number; mana: number; rate: number; move: number } {
  const b = startStage(run);
  const u = placed(b);
  return { gold: run.gold, hp: u.maxHp, power: u.power ?? 1, mana: b.spells.mana, rate: b.spells.rate, move: b.heroMove ?? 1 };
}

/** The time a hero takes to walk `steps` tiles back and forth between two plain, level tiles of a run's own fight, acting on the tick
 *  as a fighter does (`stepBattle` lets it act on the first tick at or past `busyUntil`). */
function walkMs(castle: Castle, kind: string, steps = 150): number {
  const b = startStage(armyRun(7, ARMIES[0].id, [...HEROES], castle));
  const plain = (u: number, v: number): boolean => {
    const t = tileAt(b.board, u, v);
    return !!t && !t.ground && !t.trap && canPlace(b, kind, u, v, 1);
  };
  const spot = deployTiles(b.board).find(([u, v]) => plain(u, v) && plain(u + 1, v) && tileAt(b.board, u, v)!.h === tileAt(b.board, u + 1, v)!.h);
  if (!spot) throw new Error('no two plain tiles side by side');
  const [u0, v0] = spot;
  place(b, kind, u0, v0, 1);
  const me = b.units.find((x) => x.tag === 1)!;
  for (let n = 0; n < steps; n++) {
    const to = me.u === u0 ? u0 + 1 : u0;
    stepTo(b, me, v0 * b.board.w + to, []);
    b.t = Math.ceil(me.busyUntil / TICK_MS) * TICK_MS;
  }
  return b.t;
}

/* ------------------------------------------------------------------ paying and building */

const SITES: readonly SiteId[] = [...BUILDING_IDS, ...ROOM_BUILDING_IDS, ...GATE_BUILDING_IDS, 'chapel'];
const levelOf = (m: WorksMeta, id: SiteId): number => (id === 'chapel' ? chapelLevel(m) : siteLevel(m.castle, id));

test('every level of every building is paid for once, its price exactly, takes its time, and stands only then', () => {
  for (const id of SITES) {
    const costs = siteCosts(id);
    const total = costs.reduce((n, c) => n + c, 0);
    const m: WorksMeta = { crowns: total, castle: newCastle() };
    let now = 1_000_000;
    for (let level = 1; level <= costs.length; level++) {
      const cost = costs[level - 1];
      const before = m.crowns;
      // (a crown short: nothing is taken and nothing starts)
      m.crowns = cost - 1;
      if (cost > 0) assert.equal(startSite(m, id, now), false, `${id} ${level}: started a crown short`);
      assert.equal(m.crowns, cost - 1, `${id} ${level}: crowns taken though it did not start`);
      assert.equal(m.works, undefined);
      m.crowns = before;
      assert.equal(startSite(m, id, now), true, `${id} ${level}`);
      assert.equal(m.crowns, before - cost, `${id} ${level}: the price is ${cost}`);
      assert.ok(m.crowns >= 0, `${id} ${level}: the purse went below nothing`);
      assert.equal(levelOf(m, id), level - 1, `${id} ${level}: it stands before its time`);
      assert.equal(worksLeft(m, now), buildMs(id, level), `${id} ${level}: the time on the card is the time it takes`);
      // (a second tap, on it or on anything else, takes nothing while the builders are busy)
      const paid = m.crowns;
      m.crowns = 1e9;
      for (const other of SITES) assert.equal(startSite(m, other, now), false, `${id} ${level}: ${other} started over it`);
      assert.equal(m.crowns, 1e9, `${id} ${level}: charged twice`);
      m.crowns = paid;
      if (buildMs(id, level) > 0) {
        assert.equal(settleWorks(m, now + buildMs(id, level) - 1), null, `${id} ${level}: done a moment early`);
        assert.equal(levelOf(m, id), level - 1);
      }
      now += buildMs(id, level);
      assert.equal(settleWorks(m, now), id, `${id} ${level}: not done on time`);
      assert.equal(levelOf(m, id), level, `${id} ${level}: the level did not rise`);
      assert.equal(m.works, undefined);
      // (settling again raises nothing more)
      assert.equal(settleWorks(m, now + 1e9), null);
      assert.equal(levelOf(m, id), level);
    }
    assert.equal(m.crowns, 0, `${id}: all its levels cost ${total}`);
    m.crowns = 1e9;
    assert.equal(startSite(m, id, now), false, `${id}: a level past the top`);
    assert.equal(m.crowns, 1e9, `${id}: charged at the top`);
  }
});

test('a build goes on across a save and a load: paid once, the same moment it stands, the level raised once', () => {
  const store = (() => {
    const kept = new Map<string, string>();
    return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  })();
  for (const id of SITES) {
    for (let level = 1; level <= siteTop(id); level++) {
      const m = startedMeta(3);
      // (a save in play: its buildings stand, no stand-in for the gates)
      delete m.gatesOpen;
      for (const g of GATES) (m.castle as Record<string, number>)[g.site] = Math.max(1, m.castle[g.site as BuildingId] ?? 0);
      if (id === 'chapel') {
        m.chapel = level > 1;
        if (level > 1) m.castle.chapel = level - 1;
      } else (m.castle as Record<string, number>)[id] = level - 1;
      m.crowns = siteCosts(id)[level - 1] + 5;
      const now = 5_000_000;
      assert.equal(startSite(m, id, now), true, `${id} ${level}`);
      saveMeta(m, store);
      const back = loadMeta(3, store);
      assert.equal(back.crowns, 5, `${id} ${level}: the price is not taken again, nor given back, by a load`);
      assert.deepEqual(back.works, { id, level, doneAt: now + buildMs(id, level) }, `${id} ${level}: the works come back as they were`);
      assert.equal(levelOf(back, id), level - 1, `${id} ${level}: a load does not finish it`);
      // (the game shut for a year: it stands on the next look, once)
      assert.equal(settleWorks(back, now + 365 * 24 * 3600_000), id);
      assert.equal(levelOf(back, id), level);
      saveMeta(back, store);
      const again = loadMeta(3, store);
      assert.equal(again.works, undefined);
      assert.equal(levelOf(again, id), level, `${id} ${level}: the level is kept`);
      assert.equal(again.crowns, 5);
    }
  }
});

test('a clock set back never holds the builders longer than the level takes', () => {
  for (const id of SITES) {
    const level = siteTop(id);
    const m: WorksMeta = { crowns: 1e6, castle: newCastle() };
    if (id === 'chapel') m.castle.chapel = level - 1;
    else (m.castle as Record<string, number>)[id] = level - 1;
    const paidAt = 9_000_000_000;
    assert.equal(startSite(m, id, paidAt), true);
    // (the device's clock goes back thirty days: the wait is the level's own time from now, not thirty days and that)
    const back = paidAt - 30 * 24 * 3600_000;
    assert.equal(settleWorks(m, back), buildMs(id, level) === 0 ? id : null);
    if (buildMs(id, level) === 0) continue;
    assert.equal(worksLeft(m, back), buildMs(id, level), `${id}: held ${worksLeft(m, back)} ms`);
    assert.equal(settleWorks(m, back + buildMs(id, level)), id);
    assert.equal(levelOf(m, id), level);
  }
});

test('the build list shows each building\'s first price and time as the builders take them', () => {
  const m = startedMeta(5);
  delete m.gatesOpen;
  m.crowns = 0;
  const rows = buildRows(m, { open: true, waits: '' });
  assert.ok(rows.length > 0, 'a new castle has buildings to raise');
  for (const r of rows) {
    const w: WorksMeta = { crowns: r.cost, castle: newCastle() };
    assert.equal(startSite(w, r.id, 0), true, `${r.id}: the listed price buys it`);
    assert.equal(w.crowns, 0, `${r.id}: the listed price is the price`);
    assert.equal(worksLeft(w, 0), r.ms, `${r.id}: the listed time is the time`);
  }
});

/* ------------------------------------------------------------------ the six buildings, level by level */

test('no level of any building changes nothing: each moves a run, a fight, a chest or a book', () => {
  const book = (rarity: BookDef['rarity']): BookDef => BOOKS.find((b) => b.rarity === rarity)!;
  /** Everything a level could move, measured. */
  const all = (id: BuildingId, level: number): string => {
    const c = only(id, level);
    const m = metaWith(c);
    delete m.gatesOpen;
    const b = startStage(MODES.army(c));
    const u = placed(b);
    b.phase = 'won';
    return JSON.stringify({
      runs: WITH_CASTLE.map((k) => read(MODES[k](c))),
      walk: walkMs(c, 'knight', 60),
      xp: fightXp(b, xpRate(c))[u.def],
      study: (Object.keys(STUDY) as BookDef['rarity'][]).map((r) => studyLength(book(r), c.library)),
      students: studentCap(c.library),
      rooms: ROOMS.filter((r) => roomOpen(c, r.id)).map((r) => r.id),
      shards: chestRelics(1, 'gold', 0, c.armoury)?.n,
      shelf: relicShelf(1, DAY, c.armoury).length,
      relics: featureOpen(m, 'relics'),
      spells: SCHOOL_IDS.map((s) => SCHOOLS[s].spells.filter((_, i) => TOWER_ROW[i] <= c.mageTower).length),
    });
  };
  for (const id of BUILDING_IDS) {
    for (let level = 1; level <= BUILDINGS[id].costs.length; level++) {
      assert.notEqual(all(id, level), all(id, level - 1), `${BUILDINGS[id].name} level ${level} (${BUILDINGS[id].costs[level - 1]} crowns) changes nothing`);
    }
  }
});

test('the Treasury: each level is its gold in the purse of an army run, the Long Road and a quest battle', () => {
  for (const k of WITH_CASTLE) {
    const base = MODES[k](newCastle()).gold;
    for (let level = 1; level <= BUILDINGS.treasury.costs.length; level++) {
      const got = MODES[k](only('treasury', level)).gold - base;
      assert.equal(effectText('treasury', level), `+${got} starting gold`, `${k}, level ${level}`);
      assert.equal(siteBenefit('treasury', level), `+${got} starting gold`);
    }
  }
});

test('the Barracks and the Reliquary: each level is its share of a hero\'s health and blows in every fight but the Daily\'s', () => {
  for (const k of WITH_CASTLE) {
    const base = read(MODES[k](newCastle()));
    for (let level = 1; level <= BUILDINGS.barracks.costs.length; level++) {
      const got = read(MODES[k](only('barracks', level)));
      const pct = Math.round((got.hp / base.hp - 1) * 100);
      assert.equal(effectText('barracks', level), `+${pct}% hp for every hero`, `${k}, level ${level}: ${base.hp} to ${got.hp}`);
      assert.equal(siteBenefit('barracks', level), `+${pct}% hero health`);
      assert.equal(got.power, base.power, 'health only');
    }
    for (let level = 1; level <= BUILDINGS.armoury.costs.length; level++) {
      const got = read(MODES[k](only('armoury', level)));
      const pct = Math.round((got.power / base.power - 1) * 100);
      assert.ok(effectText('armoury', level).startsWith(`+${pct}% attack for every hero`), `${k}, level ${level}: ${effectText('armoury', level)}`);
      assert.equal(siteBenefit('armoury', level), `+${pct}% hero attack`);
      assert.equal(got.hp, base.hp, 'blows only');
    }
  }
});

test('the Reliquary\'s blows land: a knight\'s first blow in a real fight is heavier by its share', () => {
  // (the multiplier is read above; here the fight is fought until the knight's first blow lands, so a multiplier nothing reads would show)
  const firstBlow = (level: number): number => {
    const b = startStage(armyRun(7, ARMIES[0].id, [...HEROES], only('armoury', level)));
    const u = placed(b, 'knight', 1);
    fight(b);
    for (let i = 0; i < 600 && !(u.dealt ?? 0); i++) stepBattle(b);
    return u.dealt ?? 0;
  };
  const top = BUILDINGS.armoury.costs.length;
  const plain = firstBlow(0);
  assert.ok(plain > 0, 'the knight struck');
  // (a blow is its attack less the foe's armour, so more attack is more than its share of the wound: heavier is what is held here)
  let last = plain;
  for (let level = 1; level <= top; level++) {
    const got = firstBlow(level);
    assert.ok(got >= last && got > plain, `Reliquary ${level}: a first blow of ${got} against ${last} a level below`);
    last = got;
  }
});

test('the Reliquary: its shards are in the stash\'s chests and Hester\'s shelf as its card says, level by level', () => {
  const shardsIn = (level: number): number => {
    const m = metaWith(only('armoury', level));
    delete m.gatesOpen;
    m.stash.push({ army: ARMIES[0].id, at: 5, tier: 0, seed: 77 });
    const item = openChest(m, 0)!.items.find((it) => it.type === 'relic');
    return item ? Number(/^(\d+) relic shard/.exec(item.text)![1]) : 0;
  };
  const shelf = (level: number): number => {
    const m = metaWith(only('armoury', level));
    delete m.gatesOpen;
    return stockOf(m, DAY).relics.length;
  };
  assert.equal(shardsIn(0), 0, 'no relic before the Reliquary stands');
  assert.equal(shelf(0), 0, 'no shelf before it stands');
  const base = shardsIn(1);
  assert.ok(base > 0, 'level 1 opens the relics');
  for (let level = 1; level <= BUILDINGS.armoury.costs.length; level++) {
    const more = shardsIn(level) - base;
    assert.equal(more, reliquaryShards(level));
    const text = effectText('armoury', level);
    assert.equal(/\+(\d+) relic shards? in every chest/.exec(text)?.[1], more ? String(more) : undefined, `level ${level}: ${text}`);
    assert.equal(/second Rare bundle/.test(text), shelf(level) > shelf(1), `level ${level}: the shelf holds ${shelf(level)}, the card says "${text}"`);
  }
  // (each step its card names is there: the levels the building's own line lists)
  const steps = [...Array(BUILDINGS.armoury.costs.length).keys()].map((i) => i + 1).filter((l) => shardsIn(l) > shardsIn(l - 1) && l > 1);
  assert.ok(BUILDINGS.armoury.perLevel.includes(`levels ${steps.slice(0, -1).join(', ')} and ${steps.at(-1)}`), BUILDINGS.armoury.perLevel);
});

test('the Mage Tower: the mana fills as fast, and a fight starts with as much, as its card says, in every fight but the Daily\'s', () => {
  for (const k of WITH_CASTLE) {
    for (let level = 1; level <= BUILDINGS.mageTower.costs.length; level++) {
      const c = only('mageTower', level);
      const b = startStage(MODES[k](c));
      placed(b);
      assert.equal(b.spells.mana - MANA_START, towerMana(c), `${k}, level ${level}: the mana a fight starts with`);
      // (two seconds of a real fight: the mana that came, against a fight with no tower)
      const start = b.spells.mana;
      assert.equal(fight(b), true);
      for (let i = 0; i < 20; i++) stepBattle(b);
      const came = b.spells.mana - start;
      const pct = Math.round((came / (MANA_PER_SEC * 2) - 1) * 100);
      const text = effectText('mageTower', level);
      assert.ok(text.startsWith(`mana fills ${pct}% faster`), `${k}, level ${level}: ${came} mana in 2 s, "${text}"`);
      const extra = b.spells.mana - came - MANA_START;
      assert.equal(/each fight starts with (\d+) more mana/.exec(text)?.[1], extra ? String(extra) : undefined, `${k}, level ${level}: ${text}`);
      assert.equal(siteBenefit('mageTower', level), `+${pct}% mana recovery${extra ? `, +${extra} starting mana` : ''}`);
    }
  }
});

test('the Mage Tower: every level opens a row of every school\'s spells', () => {
  for (const s of SCHOOL_IDS) {
    for (let level = 1; level <= BUILDINGS.mageTower.costs.length; level++) {
      const row = SCHOOLS[s].spells.filter((_, i) => TOWER_ROW[i] === level);
      assert.ok(row.length > 0, `${s}: level ${level} teaches nothing`);
      for (const id of row) {
        const m = metaWith(only('mageTower', level - 1));
        m.king = { ...m.king!, xp: 1e12 };
        assert.match(learnBlock(m, s, id) ?? '', new RegExp(`Mage Tower at level ${level}`), `${s} ${id}: open below level ${level}`);
        m.castle.mageTower = level;
        assert.doesNotMatch(learnBlock(m, s, id) ?? '', /Mage Tower/, `${s} ${id}: shut at level ${level}`);
      }
    }
  }
});

test('the Stable: every level is its 4% of the ground every hero covers, counted on the tick a fighter acts on', () => {
  assert.equal(STABLE_EVEN.on, true);
  const top = BUILDINGS.stable.costs.length;
  for (const kind of ALL_HEROES) {
    const plain = walkMs(newCastle(), kind);
    let last = plain;
    for (let level = 1; level <= top; level++) {
      const c = only('stable', level);
      const took = walkMs(c, kind);
      assert.ok(took < last, `${kind}: Stable ${level} walks no faster than ${level - 1} (${took} ms against ${last})`);
      last = took;
      const gain = plain / took;
      assert.ok(Math.abs(gain - moveRate(c)) < 0.01, `${kind}: Stable ${level} walks ${((gain - 1) * 100).toFixed(1)}% faster, its card says ${effectText('stable', level)}`);
      const pct = Math.round((moveRate(c) - 1) * 100);
      assert.equal(effectText('stable', level), `heroes walk ${pct}% faster`);
      assert.equal(siteBenefit('stable', level), `+${pct}% movement speed`);
    }
  }
  // (the foes walk as they did, and a fight with no Stable owes nobody a step)
  const b = startStage(armyRun(7, ARMIES[0].id, [...HEROES], newCastle()));
  placed(b, 'knight', 1);
  fight(b);
  for (let i = 0; i < 60; i++) stepBattle(b);
  assert.ok(b.units.every((u) => u.stepOwed === undefined));
  const fast = startStage(armyRun(7, ARMIES[0].id, [...HEROES], only('stable', top)));
  placed(fast, 'knight', 1);
  fight(fast);
  for (let i = 0; i < 60; i++) stepBattle(fast);
  assert.ok(fast.units.every((u) => u.side === 'hero' || u.stepOwed === undefined), 'the Stable is the heroes\' alone');
});

test('the Stable, the switch off: the old rule, where most heroes gained nothing from a level (what FIX-PAID found)', () => {
  // (and `MOVE_EVEN`, which counts the Stable with everything else that quickens a step)
  STABLE_EVEN.on = MOVE_EVEN.on = false;
  try {
    const same = ALL_HEROES.filter((kind) => walkMs(only('stable', 1), kind, 40) === walkMs(newCastle(), kind, 40));
    assert.ok(same.length > ALL_HEROES.length / 2, `${same.length} of ${ALL_HEROES.length} heroes walked no faster at Stable 1`);
  } finally {
    STABLE_EVEN.on = MOVE_EVEN.on = true;
  }
});

test('the Library: each level is its XP from a fight, its students, and study as much shorter as its card says, to the nearest fight', () => {
  const b = startStage(MODES.army(newCastle()));
  const u = placed(b);
  u.dealt = 4000;
  b.phase = 'won';
  const base = fightXp(b, xpRate(newCastle()))[u.def];
  for (let level = 1; level <= BUILDINGS.library.costs.length; level++) {
    const c = only('library', level);
    const pct = Math.round((fightXp(b, xpRate(c))[u.def] / base - 1) * 100);
    const text = effectText('library', level);
    assert.ok(text.startsWith(`heroes earn ${pct}% more XP from every fight`), `level ${level}: ${base} to ${fightXp(b, xpRate(c))[u.def]}, "${text}"`);
    assert.equal(siteBenefit('library', level), `+${pct}% battle XP`);
    // (the students: as many heroes may read at once as the card says, and not one more)
    const m = metaWith(c);
    m.unlocked = [...ALL_HEROES];
    const said = Number(/(\d+) students at once/.exec(text)![1]);
    let reading = 0;
    for (const kind of ALL_HEROES) {
      const mine = BOOKS.find((x) => whyNotRead({ ...m, books: { [x.id]: 1 } } as Meta, kind, x.id) === null);
      if (!mine) continue;
      grantBook(m, mine.id);
      if (startStudy(m, kind, mine.id)) reading++;
    }
    assert.equal(reading, said, `level ${level}: ${reading} heroes study at once, the card says ${said}`);
    // (study, FIX-PAID 2: to the nearest whole fight, so each level's length is within half a fight of the share the card says, "about";
    // never longer than at the level below)
    const cut = Number(/study about (\d+)% shorter \(whole fights\)/.exec(text)![1]) / 100;
    assert.ok(Math.abs(cut - STUDY_CUT * level) < 1e-9, `level ${level}: the card says ${cut * 100}%`);
    for (const book of BOOKS) {
      const took = studyLength(book, level);
      assert.ok(took <= studyLength(book, level - 1), `${book.id}: longer at level ${level}`);
      assert.ok(Math.abs(took - STUDY[book.rarity] * (1 - cut)) <= 0.5 + 1e-9, `${book.id}: ${took} fights at level ${level} is not the nearest to ${cut * 100}% off ${STUDY[book.rarity]}`);
    }
  }
  // (the fights a book takes at each Library level, 0 to 5, as the game stands: where rounding up gave Common 5, 5, 5, 4, 4, 3, Uncommon
  // 8, 8, 7, 7, 6, 5, Rare 12, 12, 11, 10, 9, 8 and Legendary 20, 19, 17, 16, 14, 12. Level 1 now shortens every book but a Common one.)
  const FIGHTS: Record<BookDef['rarity'], number[]> = {
    common: [5, 5, 4, 4, 3, 3],
    uncommon: [8, 7, 7, 6, 5, 5],
    rare: [12, 11, 10, 9, 8, 7],
    legendary: [20, 18, 17, 15, 14, 12],
  };
  for (const rarity of Object.keys(STUDY) as BookDef['rarity'][]) {
    const book = BOOKS.find((b) => b.rarity === rarity)!;
    const row = FIGHTS[rarity];
    assert.ok(row, `${rarity}: a new kind of book needs its row here`);
    assert.deepEqual(row.map((_, level) => studyLength(book, level)), row, `${rarity}: fights at each Library level`);
  }
  for (const book of BOOKS) assert.ok(studyLength(book, BUILDINGS.library.costs.length) < studyLength(book, 0), `${book.id}: the whole Library cuts nothing off it`);
});

test('the Daily is fought with no castle, and the cards that promise "every run" say so', () => {
  const full = newCastle();
  for (const id of BUILDING_IDS) full[id] = BUILDINGS[id].costs.length;
  // (the same fight for every save: `dailyRun` takes no castle. If this ever changes, the words below must go)
  assert.deepEqual(read(MODES.daily(full)), read(MODES.daily(newCastle())));
  assert.match(DAILY_BARE, /Daily/);
  for (const id of BUILDING_IDS) assert.match(dailyNote(id), /Daily/, id);
  // (the Library's XP is paid by the page after any fight, the Daily's too: its note says the other thing)
  assert.match(dailyNote('library'), /counts in the Daily/);
});

test('the keep card\'s pills are what a run gets, at every level of every building together', () => {
  const tops = Math.max(...BUILDING_IDS.map((id) => BUILDINGS[id].costs.length));
  const base = read(MODES.army(newCastle()));
  for (let level = 0; level <= tops; level++) {
    const c = newCastle();
    for (const id of BUILDING_IDS) c[id] = Math.min(level, BUILDINGS[id].costs.length);
    const got = read(MODES.army(c));
    const pills = Object.fromEntries(keepPills(c).map((p) => [p.label, p]));
    const pct = (x: number): number => Math.round((x - 1) * 100);
    assert.equal(pills.Gold.val, `+${got.gold - base.gold}`, `level ${level}`);
    assert.equal(pills.Health.val, `+${pct(got.hp / base.hp)}%`, `level ${level}`);
    assert.equal(pills.Attack.val, `+${pct(got.power / base.power)}%`, `level ${level}`);
    assert.equal(pills.Mana.val, `+${pct(got.rate / base.rate)}%${got.mana > base.mana ? ` · +${got.mana - base.mana}` : ''}`, `level ${level}`);
    assert.equal(pills.Speed.val, `+${pct(got.move / base.move)}%`, `level ${level}`);
    assert.equal(pills.XP.val, `+${pct(xpRate(c))}%`, `level ${level}`);
    for (const p of keepPills(c)) assert.equal(p.active, level > 0, `${p.label} at level ${level}`);
    // (and the rules the pills read are the rules a fight reads)
    assert.equal(heroBoost(c).hp, startStage(MODES.army(c)).heroBoost?.hp ?? 1);
    assert.equal(manaRate(c), got.rate);
  }
});

/* ------------------------------------------------------------------ the rooms */

/** Another branch has this (docs/notes/fix-rules.md): Last Rites. Listed, not proved here. */
const NOT_MINE: readonly RoomId[] = ['lastRites'];

/** Each room's proof: what the game does with the room standing (`true`) and without it (`false`); the two must differ. */
const ROOM_PROOF: Partial<Record<RoomId, (castle: Castle) => unknown>> = {
  readingRoom: (castle) => {
    const m = metaWith(castle);
    const [a, b] = BOOKS.filter((x) => whyNotRead({ ...m, books: { [x.id]: 1 } } as Meta, 'knight', x.id) === null);
    grantBook(m, a.id);
    grantBook(m, b.id);
    assert.equal(startStudy(m, 'knight', a.id), true);
    return queueStudy(m, 'knight', b.id) && m.studyNext?.knight === b.id;
  },
  archive: () => 0, // (set below: it reads a flag, not the castle)
  scriptorium: (castle) => {
    const m = metaWith(castle);
    return BOOKS.some((x) => crossOk(m, 'knight', x));
  },
  vigil: (castle) => {
    // (an army run with no orders chosen, as every march is now: a life raises a hero, and the shield is on it or not)
    const run = armyRun(7, ARMIES[0].id, [...HEROES], castle);
    const orders = withVigil(undefined, { castle });
    if (orders) run.orders = orders;
    const b = startStage(run);
    const u = placed(b, 'knight', 1);
    placed(b, 'archer', 2);
    fight(b);
    u.alive = false;
    u.hp = 0;
    u.diedAt = b.t;
    for (let t = 0; t <= REVIVE_MS && !u.alive; t += TICK_MS) stepBattle(b);
    assert.equal(u.alive, true, 'a life raises the hero');
    return u.shield ? u.shield.hp / u.maxHp : 0;
  },
};
for (const n of [1, 2, 3, 4] as const) {
  ROOM_PROOF[`mentorSeat${n}`] = (castle) => {
    const m = metaWith(castle);
    m.unlocked = [...ALL_HEROES];
    m.party = [...HEROES];
    let seated = 0;
    for (const c of CALLINGS) {
      const kind = HERO_KINDS_OF_CALLING(c).find((k) => !m.party.includes(k))!;
      m.xp[kind] = xpFor(60);
      if (retire(m, kind, 0)) seated++;
      else assert.match(whyNotRetire(m, kind, 0) ?? '', /Lodge/);
    }
    return Math.min(seated, n);
  };
}

test('every room does what its line says once its level stands, and not before', () => {
  for (const r of ROOMS) {
    if (!roomShown(r) || NOT_MINE.includes(r.id)) continue;
    assert.ok(r.level >= 1 && r.level <= siteTop(r.building), `${r.name}: level ${r.level} of the ${siteName(r.building)} cannot be built`);
    const proof = ROOM_PROOF[r.id];
    assert.ok(proof, `the room "${r.name}" (${r.id}) has no proof in test/fix-paid-castle.test.ts: add what it does, measured`);
    const at = (level: number): Castle => ({ ...newCastle(), [r.building]: level });
    if (r.id === 'archive') {
      // (the codex reads the room and passes it on: a boss with one clue found shows all three with the Archive, one without)
      const boss = Object.keys(WEAKNESS)[0];
      const lines = (c: Castle): number => knownClues(boss, { clues: 1, marks: [] }, roomOpen(c, 'archive')).lines.filter(Boolean).length;
      assert.equal(lines(at(r.level - 1)), 1);
      assert.equal(lines(at(r.level)), 3, r.line);
      continue;
    }
    const without = proof(at(r.level - 1));
    const withIt = proof(at(r.level));
    assert.notDeepEqual(withIt, without, `${r.name} (${siteName(r.building)} level ${r.level}, ${siteCosts(r.building)[r.level - 1]} crowns) changes nothing: "${r.line}"`);
    assert.ok(roomsOf(r.building).some((x) => x.id === r.id), `${r.name} is on its building's card`);
  }
});

test('the Vigil: the shield its line promises, in an auto replay\'s run too', () => {
  const chapel2: Castle = { ...newCastle(), chapel: 2 };
  assert.equal(standingVigil({ castle: chapel2 }), 'shielded');
  assert.equal(standingVigil({ castle: { ...newCastle(), chapel: 1 } }), undefined);
  // (the old flag alone is level 1: no Vigil)
  assert.equal(standingVigil({ castle: newCastle(), chapel: true }), undefined);
  // (a run that marched with no orders, as an auto replay's does, keeps the castle's Vigil; chosen orders are left as they are)
  assert.deepEqual(withVigil(undefined, { castle: chapel2 }), { vigil: 'shielded' });
  assert.deepEqual(withVigil({ mod: 'night' }, { castle: chapel2 }), { mod: 'night', vigil: 'shielded' });
  assert.deepEqual(withVigil({ vigil: 'swift' }, { castle: chapel2 }), { vigil: 'swift' });
  assert.equal(withVigil(undefined, { castle: newCastle() }), undefined);
  const share = ROOM_PROOF.vigil!(chapel2) as number;
  const line = ROOMS.find((r) => r.id === 'vigil')!.line;
  assert.equal(/shield of (\d+)% of its health/.exec(line)?.[1], String(Math.round(share * 100)), `${line}: a shield of ${share} of its health`);
  // (the shield is whole points: the share to half a point of the Knight's health, which is 291 since MAP-SENSE and no longer divides evenly)
  assert.ok(Math.abs(share - RITES.SHIELD) <= 0.5 / UNITS.knight.hp, `${share} against ${RITES.SHIELD}`);
});

test('the Mentors\' Lodge: a seat a level, as its card says', () => {
  for (let level = 0; level <= siteTop('hall'); level++) {
    const m = metaWith({ ...newCastle(), hall: level });
    assert.equal(seats(m), level);
    assert.equal(ROOM_PROOF[`mentorSeat${Math.max(1, level) as 1 | 2 | 3 | 4}`]!({ ...newCastle(), hall: level }), level, `level ${level}`);
    if (level > 0) assert.equal(siteBenefit('hall', level), `${level} mentor ${level === 1 ? 'seat' : 'seats'}`);
  }
});

/* ------------------------------------------------------------------ the gates */

test('each building that opens a feature opens it at its first level, and it is shut before', () => {
  for (const g of GATES) {
    const m = startedMeta(9);
    delete m.gatesOpen;
    assert.equal(featureOpen(m, g.feature), false, `${g.name}: open with nothing built`);
    (m.castle as Record<string, number>)[g.site] = 1;
    assert.equal(featureOpen(m, g.feature), true, `${g.name}: built, and ${g.feature} still shut`);
    assert.ok(siteCosts(g.site).length >= 1);
  }
});
