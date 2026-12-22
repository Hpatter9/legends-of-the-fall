// FIX-LATE-GAME, part 4 (docs/notes/fix-late-game-play.md): the late game played. What a player a year in meets: a fight that stands
// still, a waystone whose crowns are past counting, a reward named and not given, and the rules that hold at the cap and far up the road.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addUnit, fight, startBattle, stepBattle, TIME_LIMIT_MS, type Battle, type BattleEvent } from '../src/sim/battle';
import { standable, tileAt } from '../src/sim/board';
import { bareBoard } from './bare';
import { fadeMirages, LIVES, TIMEOUT_LIVES } from '../src/sim/lives';
import { ARMIES, armyStars, replayOf, settleWave, tierCrowns, totalStars, waveCrowns } from '../src/sim/armies';
import { settleArmyRun } from '../src/sim/armyStars';
import { afterFight, AUTO_COUNTS, AUTO_TICKETS, spendTicket, startAuto, ticketsLeft } from '../src/sim/autoReplay';
import { gainKingXp, KING_AT, KING_CAP, kingLevel } from '../src/sim/king';
import { gainXp, levelOfKind, MAX_LEVEL, progressOf, xpFor } from '../src/sim/levels';
import { settleDaily, startDaily } from '../src/sim/modes';
import { armyRun, finish } from '../src/sim/run';
import { lapOf, passWaystone, roadArmy, roadBudget, roadStrength, fullWarband, startRoad, STRETCH, waystoneReward, WAYSTONE_CROWNS_MAX, WAYSTONES } from '../src/sim/road';
import { BOON_PICKS, offerBoons, ROAD_BOON_IDS } from '../src/sim/roadBoons';
import { TIERS } from '../src/sim/tiers';
import { giveShards, toCollect } from '../src/sim/unlock';
import { SHARD_CAP, OVERFLOW_CROWNS } from '../src/sim/awakenRules';
import { endStage, oathLine, rewardWords, roadStarts, roadSub, waystoneLines } from '../src/roadRules';
import { armysOwn, focusStage, homeRoadCam, markLine, roadTap, shownLegs, stageAt } from '../src/roadMapRules';
import { maxedMeta, reread, LATE_PARTY } from '../tools/fix-late-game/play-save';
import { readyBattle } from './helpers';

/** A fight with lives in which nobody can win or die by itself (as `ten-lives.test.ts` holds one). */
function held(seed: number, lives: number | undefined): Battle {
  const b = readyBattle(seed, 'skeletons', lives !== undefined ? { lives } : {});
  fight(b);
  for (const f of b.units.filter((u) => u.side === 'foe')) {
    f.maxHp = f.hp = 1e9;
    f.busyUntil = 1e12;
  }
  return b;
}
function run(b: Battle, ms: number): BattleEvent[] {
  const out: BattleEvent[] = [];
  for (let t = 0; t < ms && b.phase === 'fight'; t += 100) out.push(...stepBattle(b));
  return out;
}
/** Two decoys on free tiles of the far rows. */
function withDecoys(b: Battle): number[] {
  const ids: number[] = [];
  for (let u = 0; u < b.board.w && ids.length < 2; u++) {
    if (b.units.some((x) => x.alive && x.u === u && x.v === 4)) continue;
    const d = addUnit(b, 'decoy', u, 4);
    d.hp = d.maxHp = 1e6;
    d.busyUntil = 1e12;
    ids.push(d.id);
  }
  return ids;
}

test('the clock run out with lives left: the decoys still standing fade, so they cannot wall the last foe in for ever', () => {
  const b = held(47, LIVES);
  const ids = withDecoys(b);
  assert.equal(ids.length, 2);
  // (inside the clock a decoy stands as it always did)
  b.t = TIME_LIMIT_MS - 1000;
  run(b, 900);
  for (const id of ids) assert.equal(b.units.find((u) => u.id === id)!.alive, true, 'not before the clock runs out');
  const events = run(b, 100);
  assert.equal(b.phase, 'fight');
  assert.equal(b.lives!.left, LIVES - TIMEOUT_LIVES);
  for (const id of ids) {
    const d = b.units.find((u) => u.id === id)!;
    assert.equal(d.alive, false);
    assert.equal(d.diedAt, TIME_LIMIT_MS);
  }
  assert.deepEqual(events.filter((e) => e.kind === 'fade').map((e) => (e as { to: number }).to).sort(), [...ids].sort());
  // (the heroes are not mirages: none of them went)
  assert.equal(b.units.filter((u) => u.side === 'hero' && u.def !== 'decoy' && u.alive).length, 5);
  // (and nothing but a decoy fades)
  const c = held(48, LIVES);
  assert.equal(fadeMirages(c, []), 0);
  assert.equal(c.units.filter((u) => u.alive).length, c.units.length);
});

test('a fight without lives is as it was: the clock run out is the wave lost, the decoys untouched', () => {
  const b = held(47, undefined);
  const ids = withDecoys(b);
  b.t = TIME_LIMIT_MS - 100;
  const events = run(b, 100);
  assert.equal(b.phase, 'lost');
  assert.equal(events.filter((e) => e.kind === 'fade').length, 0);
  for (const id of ids) assert.equal(b.units.find((u) => u.id === id)!.alive, true);
});

test('a waystone past the table pays crowns a number can hold, however far up the road', () => {
  // (every waystone a party can reach pays what it did: a quarter more than the last)
  const last = WAYSTONES[WAYSTONES.length - 1].crowns;
  for (const n of [21, 25, 30, 36, 50, 66]) assert.equal(waystoneReward(n).crowns, Math.round(last * 1.25 ** (n - WAYSTONES.length)), `waystone ${n}`);
  assert.ok(waystoneReward(66).crowns < WAYSTONE_CROWNS_MAX);
  for (const n of [67, 100, 138, 500, 3151, 5000, 1e6]) {
    const r = waystoneReward(n);
    assert.equal(r.crowns, WAYSTONE_CROWNS_MAX, `waystone ${n}`);
    assert.equal(r.stones, 25);
    assert.ok(!/∞|NaN|e\+/.test(rewardWords(r)), rewardWords(r));
  }
  assert.equal(rewardWords(waystoneReward(5000)), '25 ravens · 1,000,000,000 crowns · the title Long Road: waystone 5000');
  // (a save that passes it keeps crowns the save can write and read back)
  const m = maxedMeta(3, { road: { paid: 4999, best: 49990 } });
  const before = m.crowns;
  const pay = passWaystone(m, 5000);
  assert.equal(pay.paid, true);
  assert.equal(m.crowns, before + WAYSTONE_CROWNS_MAX);
  assert.ok(Number.isSafeInteger(m.crowns));
  assert.equal(reread(m).crowns, m.crowns, 'the save reads back');
  assert.equal(passWaystone(m, 5000).paid, false, 'once, ever');
  assert.equal(waystoneLines(passWaystone(m, 5000))[0], 'Already claimed: a waystone pays once.');
});

test('a waystone\'s shards on a save with every hero collected go to a hero owned, and the card says what they were', () => {
  const m = maxedMeta(5);
  assert.equal(toCollect(m).length, 0);
  // (every hero at its cap: crowns, as a pull's are)
  const c0 = m.crowns;
  const full = passWaystone(m, 2);
  assert.equal(full.reward.shards, 1);
  assert.equal(full.oaths, 0);
  assert.equal(full.oathCrowns, OVERFLOW_CROWNS);
  assert.equal(m.crowns, c0 + full.reward.crowns + OVERFLOW_CROWNS);
  const lines = waystoneLines(full);
  assert.equal(lines[0], 'Reward: 10 ravens · 340 crowns', 'no "plea from a hero" when none is left to plead');
  assert.match(lines[1], /has nothing left to learn: 40 crowns instead$/);
  // (a hero short of its cap takes them as rank shards: the one with the fewest)
  const n = maxedMeta(5);
  n.shards.archer = 4;
  n.shards.knight = 9;
  const pay = passWaystone(n, 2);
  assert.equal(pay.shardKind, 'archer');
  assert.deepEqual([pay.oaths, pay.oathCrowns], [1, 0]);
  assert.equal(n.shards.archer, 5);
  assert.equal(oathLine(pay), '1 renewed oath from Archer');
  // (and both: what the cap leaves over is crowns)
  const o = maxedMeta(5);
  o.shards.archer = SHARD_CAP - 1;
  o.longRoad = { best: 90, paid: 9 };
  const both = passWaystone(o, 10);
  assert.deepEqual([both.reward.shards, both.oaths, both.oathCrowns], [2, 1, OVERFLOW_CROWNS]);
  assert.equal(oathLine(both), '1 renewed oath from Archer · 40 crowns for the rest');
  // (a save with a hero still to join is as it was: pleas for that hero)
  const p = maxedMeta(5);
  p.unlocked = p.unlocked.filter((k) => k !== 'paladin');
  const pleas = passWaystone(p, 2);
  assert.equal(pleas.oaths, undefined);
  assert.equal(pleas.shardKind, 'paladin');
  assert.equal(waystoneLines(pleas)[0], 'Reward: 10 ravens · 340 crowns · 1 plea from a hero');
});

test('an army whose name ends in s owns its boss without a second s', () => {
  assert.equal(armysOwn('Ogre Clans'), "Ogre Clans'");
  assert.equal(armysOwn('Orc Warband'), "Orc Warband's");
  assert.match(markLine({ kind: 'waystone', n: 6 }, 0, 0), /Ogre Clans' last boss/);
  assert.match(markLine({ kind: 'boss', stage: 25 }, 0, 0), /Beast Packs' mid-boss/);
  assert.match(markLine({ kind: 'waystone', n: 1 }, 0, 0), /Orc Warband's last boss/);
  for (let n = 1; n <= ARMIES.length; n++) assert.ok(!/s's /.test(markLine({ kind: 'waystone', n }, 0, 0)), markLine({ kind: 'waystone', n }, 0, 0));
});

test('far up the road the rules hold: the curve, the armies, the Boons run dry, the budget, the map', () => {
  // (the curve rises and stays a real number through every stretch a save could name)
  let was = 0;
  for (const leg of [1, 5, 25, 36, 100, 500, 2000, 5000]) {
    const s = roadStrength(leg, 1);
    assert.ok(Number.isFinite(s) && s > was, `stretch ${leg}: ${s}`);
    was = s;
    const a = roadArmy(leg);
    assert.equal(a.waves.length, STRETCH);
    for (const w of a.waves) assert.ok(w.foes.length >= 1 && w.foes.length <= 30, `stretch ${leg}: ${w.foes.length} foes`);
    assert.ok(lapOf(leg) >= 1);
  }
  // (a start from any waystone hires with a full warband's gold at most)
  for (const n of [5, 36, 500, 5000]) assert.equal(roadBudget(n), fullWarband());
  // (the Boons: three while three are left, then two, one, and no card at all)
  const run = startRoad([...LATE_PARTY], maxedMeta(7).castle, 9, 30);
  run.stage = 5;
  finish(run, true, 3);
  for (const left of [5, 3, 2, 1]) {
    run.relics = ROAD_BOON_IDS.slice(0, ROAD_BOON_IDS.length - left);
    const offer = offerBoons(run)!;
    assert.equal(offer.length, Math.min(BOON_PICKS, left));
    assert.equal(new Set(offer).size, offer.length);
    for (const id of offer) assert.ok(!run.relics.includes(id));
  }
  run.relics = [...ROAD_BOON_IDS];
  assert.equal(offerBoons(run), undefined);
  assert.equal(run.boons, undefined, 'no empty card is laid on the run');
  // (the map and the page's words for a save whose best is stage 5000)
  const m = maxedMeta(7, { road: { paid: 500, best: 5000 } });
  const legs = shownLegs(500, 5000, null);
  assert.equal(legs, 502);
  const cam = homeRoadCam(393, 852, legs, focusStage(500, null));
  assert.ok([cam.x, cam.y, cam.s].every(Number.isFinite));
  assert.deepEqual(roadTap(stageAt(5010, legs), cam.s, legs), { kind: 'waystone', n: 501 });
  assert.equal(markLine({ kind: 'waystone', n: 501 }, 500, 5000), "Waystone 501 · stage 5010 · Ogre Clans' last boss · pays 25 ravens · 1,000,000,000 crowns");
  assert.equal(roadStarts(m, null)[0].title, 'Start from stage 5001');
  assert.match(roadSub(m), /^Best: stage 5000 · waystones claimed: 500 · /);
  // (of the title every tenth waystone gives, the newest alone)
  assert.deepEqual(roadSub(m).match(/Long Road: waystone \d+/g), ['Long Road: waystone 500']);
});

test('at the cap: a level-100 hero, a full hero\'s shards, the king, and a Mythic tier cleared before', () => {
  const m = reread(maxedMeta(9));
  const kind = LATE_PARTY[0];
  assert.equal(levelOfKind(m, kind), MAX_LEVEL);
  // (XP past the top is kept and counts for nothing: no level, no bar)
  assert.deepEqual(gainXp(m, { [kind]: 5_000_000 }), []);
  assert.equal(levelOfKind(m, kind), MAX_LEVEL);
  assert.equal(m.xp[kind], xpFor(MAX_LEVEL) + 5_000_000);
  assert.deepEqual(progressOf(m.xp[kind]), { level: MAX_LEVEL, into: 0, need: 0 });
  // (a full hero's shards are crowns)
  const c0 = m.crowns;
  const g = giveShards(m, kind, 3);
  assert.deepEqual([g.rank, g.crowns, m.shards[kind], m.crowns - c0], [0, 3 * OVERFLOW_CROWNS, SHARD_CAP, 3 * OVERFLOW_CROWNS]);
  // (the king's XP is held at his cap)
  assert.equal(kingLevel(m), KING_CAP);
  assert.deepEqual(gainKingXp(m, 99999), []);
  assert.equal(m.king!.xp, KING_AT[KING_CAP]);
  // (a Mythic tier cleared before: every wave pays its replay share, the clear its replay share, and no star, chest or first clear again)
  const top = TIERS.length - 1;
  const a = ARMIES[ARMIES.length - 1];
  const stars = totalStars(m);
  const stash = m.stash.length;
  const before = m.crowns;
  let paid = 0;
  for (let n = 1; n <= a.waves.length; n++) {
    const pay = settleWave(m, a.id, n, true, 3, top);
    assert.equal(pay.replay, true);
    assert.equal(pay.firstClear, false);
    const wave = replayOf(tierCrowns(waveCrowns(a, n), top));
    assert.equal(pay.crowns, n === a.waves.length ? wave + replayOf(tierCrowns(a.clear, top)) : wave, `wave ${n}`);
    paid += pay.crowns;
  }
  assert.equal(m.crowns - before, paid);
  const run = armyRun(3, a.id, m.party, m.castle, top);
  run.stage = a.waves.length;
  finish(run, true, 3);
  const res = settleArmyRun(m, run)!;
  assert.deepEqual([res.gained, res.firstClear, res.chests], [0, 0, []]);
  assert.equal(m.stash.length, stash);
  assert.equal(totalStars(m), stars);
  assert.deepEqual(armyStars(m, a), { got: 11, max: 11 });
});

test('auto-replay runs its whole count, a ticket a run, and then stops: ten runs, the day\'s ten tickets', () => {
  const m = reread(maxedMeta(11));
  const day = 20271221;
  const most = Math.max(...AUTO_COUNTS);
  assert.equal(most, AUTO_TICKETS);
  const a = startAuto(m, 'golems', TIERS.length - 1, most, day)!;
  assert.ok(a);
  let next: 'wave' | 'run' | 'end' = 'run';
  let fights = 0;
  while (next !== 'end') {
    if (next === 'run') assert.equal(spendTicket(m, day), true, `a ticket for run ${a.run}`);
    for (let w = 1; w <= 15; w++) {
      next = afterFight(a, { won: true, cleared: w === 15, wave: w, crowns: 100, xp: 10 });
      fights++;
      assert.equal(next, w < 15 ? 'wave' : a.ended ? 'end' : 'run');
    }
  }
  assert.deepEqual([a.ended, a.run, a.totals.runs, a.totals.crowns, fights], ['done', most, most, most * 15 * 100, most * 15]);
  assert.equal(ticketsLeft(m, day), 0);
  assert.equal(startAuto(m, 'golems', TIERS.length - 1, 1, day), null, 'no more today');
  assert.equal(spendTicket(m, day), false);
  assert.ok(startAuto(m, 'golems', TIERS.length - 1, most, day + 1), 'and all of them again tomorrow');
  // (a lost fight ends it where it stands, with what was won counted)
  const b = startAuto(m, 'golems', TIERS.length - 1, 3, day + 1)!;
  afterFight(b, { won: true, cleared: false, wave: 1, crowns: 50, xp: 5 });
  assert.equal(afterFight(b, { won: false, cleared: false, wave: 2, crowns: 0, xp: 5 }), 'end');
  assert.deepEqual([b.ended, b.lostAt, b.totals.crowns, b.totals.runs], ['loss', 2, 50, 0]);
});

test('the daily on a save three years on: the day\'s clear pays once, a replay is practice, and a thousand days on record read back', () => {
  const m = maxedMeta(13);
  for (let i = 0; i < 1000; i++) {
    const d = new Date(Date.UTC(2026, 0, 1 + i));
    m.daily[String(d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate())] = { best: 1030, plays: 3, cleared: true, wave: 10, over: true, stars: 3 };
  }
  const back = reread(m);
  assert.equal(Object.keys(back.daily).length, 1000);
  const date = 20290315;
  const first = startDaily(back, date);
  assert.equal(first.mode?.kind === 'daily' && first.mode.practice, false);
  assert.ok(first.mode?.kind === 'daily' && (first.mode.scale ?? 1) > 1 && Number.isFinite(first.mode.scale), 'the foes answer a late save');
  const stash = back.stash.length;
  const crowns = back.crowns;
  const pay = settleDaily(back, { ...first, stage: 10, cleared: true, over: true }, { won: true, stage: 10 });
  assert.deepEqual([pay.counted, pay.cleared, pay.chest], [true, true, true]);
  assert.ok(back.stash.length > stash);
  assert.ok(back.crowns > crowns);
  // (a second play of the date is practice: nothing paid, no record changed)
  const again = startDaily(back, date);
  assert.equal(again.mode?.kind === 'daily' && again.mode.practice, true);
  const then = [back.crowns, back.stash.length, JSON.stringify({ ...back.daily[String(date)], plays: 0 })];
  assert.deepEqual(settleDaily(back, { ...again, stage: 10, cleared: true, over: true }, { won: true, stage: 10 }), { counted: false, crowns: 0, cleared: false, chest: false, bonus: 0 });
  assert.deepEqual([back.crowns, back.stash.length, JSON.stringify({ ...back.daily[String(date)], plays: 0 })], then);
});

test('a road run stopped at stage 210 is said to end at stage 210, not at the tenth wave of its stretch', () => {
  const run = startRoad([...LATE_PARTY], maxedMeta(7).castle, 9, 20);
  run.stage = 10;
  finish(run, false);
  assert.equal(run.over, true);
  assert.equal(endStage(run), 210);
  // (its first stretch, and any other run, are as they were: the furthest it got)
  const first = startRoad([...LATE_PARTY], maxedMeta(7).castle, 9, 0);
  first.stage = 7;
  finish(first, false);
  assert.equal(endStage(first), 7);
  const army = armyRun(3, 'orcs', [...LATE_PARTY]);
  army.stage = 4;
  finish(army, false);
  assert.equal(endStage(army), 4);
});

test('a demon knocked out over the lava flies back in: it is spared lava, but walks with an ordinary jump, and used to stand out there to the end of the fight', () => {
  const b = startBattle(3);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  // (the land beside the road, five tiles deep, that nobody stands on: the demon stands two tiles out in it)
  for (let v = 0; v < b.board.d; v++) for (let u = 0; u < 5; u++) b.board.tiles[v * b.board.w + u].scene = 'lava';
  const hero = addUnit(b, 'knight', 6, 5, {});
  hero.hp = hero.maxHp = 1e6;
  const demon = addUnit(b, 'hellDemon', 2, 5, {});
  demon.hp = demon.maxHp = 1e6;
  let met = 0;
  for (let i = 0; i < 100 && !met; i++) {
    stepBattle(b);
    if (Math.abs(demon.u - hero.u) + Math.abs(demon.v - hero.v) === 1) met = b.t;
  }
  assert.ok(met > 0, 'it came back to the fight within ten seconds');
  assert.equal(standable(tileAt(b.board, hero.u, hero.v)), true, 'and the knight, on foot, never left the road');
});
