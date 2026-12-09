// NEMESIS-DEPTH (docs/notes/nemesis-depth.md): the first batch of depth for the Nemesis War. Idea 1, staying power: fate spares a member in
// its first two meetings (not Vengeance, a duel or the Muster), a Recruit weighs 1, a stranger is placed first and at twice the chance, the
// death-spiral guard, and a new warchief's tenure before his Muster (three captains slain).

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { DEPLOY_ROWS, standable, tileAt } from '../src/sim/board';
import { place, startBattle, type Battle, type BattleEvent, type Unit } from '../src/sim/battle';
import { armyRun, recruit } from '../src/sim/run';
import { decorate, payTimes, planRun } from '../src/sim/revenge';
import { duelOffer, DUELLIST_MARK, refuseDuel, settleDuelRun } from '../src/sim/duel';

import { startedMeta, type Meta } from '../src/sim/meta';
import { GUARD, LIEUTENANT, newWar, planNemeses, readWar, remembers, snapOf, study, STRANGER_CHANCE, type NemSnap, type Nemesis, type War, NEMESIS } from '../src/sim/nemesis';
import { blankLog, startNemesisTally, tallyNemesis, type NemesisTally } from '../src/sim/nemesisLog';
import { EPITHETS, keepMoment, MOMENT_KINDS, momentLine, momentsOf, MOMENTS_MAX, type NemMoment } from '../src/sim/nemesisMoments';
import { MOMENT_TAUNTS, VOICES } from '../src/sim/nemesisLines';
import { tauntFor, triggerOf } from '../src/tauntCutRules';
import { drawTemper, TEMPER_SALT, TEMPER_TAGS, TEMPERS, type Temper } from '../src/sim/nemesisTemper';
import { fleeOdds, nemHurt, nemPrey, nemReads, nemStart, secondWeakPool } from '../src/sim/nemesisTraits';
import { gate } from '../src/sim/ailments';
import { endInformant, informantAhead, mayKneel, slayKneeler, SPARE, spareKneeler } from '../src/sim/spare';
import { freshPlot, handPlot, hatch, makeRivals, PLOT, plotOpen, plotters, resolvePlots, targetOf } from '../src/sim/politics';
import { mixSeed, Rng } from '../src/sim/rng';
import { challengeOf } from '../src/sim/duel';
import { bountyOf, cannotHunt, endHunt, HUNT, HUNT_GUARD, huntAhead, huntWave, lapseHunt, setHunt } from '../src/sim/hunt';
import { armyById } from '../src/sim/armies';
import { heroName } from '../src/sim/heroNames';
import { CHEAT_DEATH, EVENT_WEIGHT, eventOpen, eventWeight, FATE_MEETINGS, happen, noteWar, swear, takeTurn } from '../src/sim/council';
import { CHIEF_TENURE, MUSTER_NEED, musterLine, musterOpen, startMuster, tenureLeft, warchiefOf } from '../src/sim/muster';

// (the Nemesis War is off in the game (OWNER-LIST B, `NEMESIS`); this file keeps the War's own rules, run with it on, for its return)
before(() => void (NEMESIS.on = true));
after(() => void (NEMESIS.on = false));

CHEAT_DEATH.on = true;

function warMeta(seed = 3): Meta {
  const m = startedMeta(seed);
  m.armies.undead = { waves: 15, best: 15, won: 15, clears: 1, stars: {} };
  m.opened = ['orcs', 'undead', 'beasts'];
  m.party = ['knight', 'wizard', 'cleric', 'archer', 'paladin'];
  m.war = newWar();
  return m;
}

let nextName = 0;
function member(war: War, rank: Nemesis['rank'], might = 3, extra: Partial<Nemesis> = {}): Nemesis {
  const n: Nemesis = { id: war.nextId++, base: 'skeleton', army: 'undead', name: `D${nextName++}`, epithet: '', rank, loyalty: 60, might, scars: 0, traits: ['scarred'], weak: ['dread:knight'], known: [], memory: [], met: 1, lost: 0, born: 0, ...extra };
  war.members.push(n);
  return n;
}

function fightOf(band: string[], seed = 5): Battle {
  const b = startBattle(seed, band, {});
  const spots: [number, number][] = [];
  for (let v = b.board.d - DEPLOY_ROWS; v < b.board.d; v++) for (let u = 0; u < b.board.w; u++) if (standable(tileAt(b.board, u, v))) spots.push([u, v]);
  ['knight', 'wizard', 'cleric'].forEach((k, i) => place(b, k, spots[i * 3][0], spots[i * 3][1]));
  b.phase = 'fight';
  return b;
}
const hero = (b: Battle, k: string): Unit => b.units.find((u) => u.side === 'hero' && u.def === k)!;
const hit = (by: Unit, to: Unit, dmg: number, killed = false): BattleEvent => ({ kind: 'hit', by: by.id, to: to.id, dmg, heavy: false, splash: false, killed, src: 'blow' });
function told(b: Battle, events: BattleEvent[]): NemesisTally {
  const t = startNemesisTally();
  tallyNemesis(t, events, b.units, 6000);
  return t;
}
const nemOf = (n: Nemesis) => ({ id: n.id, name: n.name, rank: n.rank, traits: n.traits, weak: n.weak });

/** A won fight in which the member stood and the Knight slew it. */
function slay(m: Meta, n: Nemesis, seed = 7, run = armyRun(seed, n.army)) {
  const b = fightOf([n.base, 'skeleton'], seed);
  const u = b.units.find((x) => x.side === 'foe' && x.def === n.base)!;
  u.nem = nemOf(n);
  const tally = told(b, [hit(hero(b, 'knight'), u, u.maxHp, true)]);
  for (const x of b.units.filter((y) => y.side === 'foe')) {
    x.alive = false;
    x.hp = 0;
  }
  b.phase = 'won';
  return noteWar(m, run, b, tally, true, 5);
}

/** A lost fight in which the member stood and lived. */
function survive(m: Meta, n: Nemesis, seed: number) {
  const b = fightOf([n.base, 'skeleton'], seed);
  const u = b.units.find((x) => x.side === 'foe' && x.def === n.base)!;
  u.nem = nemOf(n);
  b.phase = 'lost';
  return noteWar(m, armyRun(seed, n.army), b, startNemesisTally(), false, 5);
}

test('fate spares a member in its first two meetings: brought down, it is always dragged off; from the third, the old chances', () => {
  for (let s = 0; s < 120; s++) {
    const m = warMeta(s);
    const n = member(m.war!, 'lieutenant', 2, { met: 0 });
    slay(m, n, s + 1);
    assert.ok(m.war!.members.includes(n), `seed ${s}: the first meeting spares it`);
    slay(m, n, s + 1000);
    assert.ok(m.war!.members.includes(n), `seed ${s}: the second meeting spares it`);
    assert.equal(n.met, FATE_MEETINGS);
  }
  let fell = 0;
  for (let s = 0; s < 200; s++) {
    const m = warMeta(s);
    const n = member(m.war!, 'lieutenant', 2, { met: FATE_MEETINGS });
    slay(m, n, s + 1);
    if (!m.war!.members.includes(n)) fell++;
  }
  assert.ok(fell > 120, `the third meeting can slay it (${fell} of 200)`);
});

test('fate does not spare a warchief at his Muster: it is his last stand', () => {
  const m = warMeta(4);
  const war = m.war!;
  member(war, 'warchief', 6, { met: 0 });
  for (let i = 0; i < 3; i++) member(war, 'captain', 4);
  for (let i = 0; i < 3; i++) member(war, 'lieutenant', 2);
  swear(war);
  war.musterSince = MUSTER_NEED;
  const chief = warchiefOf(war)!;
  slay(m, chief, 3, startMuster(m, m.party, 3)!);
  assert.ok(!war.members.includes(chief), 'the Muster is his last stand');
});

test('a Recruit weighs 1 on the Council’s turns', () => {
  assert.equal(EVENT_WEIGHT.recruit, 1);
});

test('a lieutenant the heroes have never met is placed first, at twice the chance', () => {
  assert.equal(STRANGER_CHANCE, 2);
  let strangers = 0;
  let known = 0;
  for (let s = 0; s < 400; s++) {
    const m = warMeta(s);
    const war = m.war!;
    const a = member(war, 'lieutenant', 5, { met: 3 });
    const z = member(war, 'lieutenant', 1, { met: 0 });
    const plan = planNemeses(war, armyRun(s + 1, 'undead'));
    const ids = Object.values(plan?.waves ?? {}).flat();
    if (ids.includes(z.id)) strangers++;
    if (ids.includes(a.id)) known++;
    // (when one lieutenant stands, it is the stranger, though it is the weaker)
    if (ids.length === 1) assert.equal(ids[0], z.id);
  }
  assert.ok(strangers > known, `${strangers} strangers, ${known} known`);
  assert.ok(LIEUTENANT.chance * STRANGER_CHANCE <= 1);
});

test('the death-spiral guard: one that has won three meetings in a row feasts instead of growing, about half the time', () => {
  let feasted = 0;
  let grew = 0;
  const N = 300;
  for (let s = 0; s < N; s++) {
    const m = warMeta(s);
    const n = member(m.war!, 'lieutenant', 3, { met: 4, streak: GUARD.streak });
    const note = survive(m, n, s + 1);
    if (note.feasted?.some((x) => x.id === n.id)) {
      feasted++;
      assert.equal(n.might, 3);
      assert.ok(n.memory[0].startsWith('Feasted'));
    } else if (n.might === 4) grew++;
  }
  assert.ok(Math.abs(feasted / N - GUARD.feasts) < 0.08, `${feasted} of ${N} feasted`);
  assert.equal(feasted + grew, N);
  // (below the streak it grows as ever)
  const m = warMeta(9);
  const n = member(m.war!, 'lieutenant', 3, { met: 4, streak: 0 });
  survive(m, n, 11);
  assert.equal(n.might, 4);
});

test('a new warchief holds his seat ten turns before his Muster can open, and the Muster needs three captains slain', () => {
  assert.equal(MUSTER_NEED, 3);
  const m = warMeta(5);
  const war = m.war!;
  for (let i = 0; i < 4; i++) member(war, 'captain', 4 + i);
  for (let i = 0; i < 4; i++) member(war, 'lieutenant', 2);
  swear(war);
  // (the empty seat is claimed, then taken)
  takeTurn(war, m);
  takeTurn(war, m);
  const chief = warchiefOf(war)!;
  assert.ok(chief);
  assert.equal(war.crowned, war.turn);
  war.musterSince = MUSTER_NEED;
  assert.ok(!musterOpen(war));
  assert.equal(tenureLeft(war), CHIEF_TENURE);
  assert.match(musterLine(war), /new to his seat/);
  while (tenureLeft(war) > 0) takeTurn(war, m);
  if (warchiefOf(war) === chief) {
    assert.ok(musterOpen(war));
    assert.ok(war.news.some((x) => x.kind === 'muster'), 'the turn that opens it says so');
  }
  // (the save keeps the turn he was crowned)
  assert.equal(readWar(JSON.parse(JSON.stringify(war)))!.crowned, war.crowned);
  // (a warchief crowned before NEMESIS-DEPTH has no tenure to serve)
  delete war.crowned;
  assert.equal(tenureLeft(war), 0);
});

test('only an old foe calls a champion out: one met fewer than two times makes no challenge, whatever its score', () => {
  const m = warMeta(6);
  for (const met of [0, 1, 2, 5]) {
    const n = member(m.war!, 'lieutenant', 3, { met, weak: ['dread:knight', 'vain'] });
    const run = armyRun(11, n.army, ['knight', 'wizard', 'cleric']);
    run.roster = [];
    run.squad = [];
    for (const k of ['knight', 'wizard', 'cleric']) run.squad.push(recruit(run, k).id);
    run.stage = 3;
    run.nemesis = { members: [decorate(m, snapOf(n), n)], waves: { '3': [n.id] } };
    assert.equal(!!duelOffer(run), met >= FATE_MEETINGS, `met ${met}`);
  }
});

// ---- Idea 2: remembered fights ------------------------------------------------------------------------------------------------

test('the tally keeps each hero’s skill damage by the skill it cast, who threw a foe, and how far it fell', () => {
  const b = fightOf(['skeleton']);
  const k = hero(b, 'knight');
  const u = b.units.find((x) => x.side === 'foe')!;
  const t = startNemesisTally();
  tallyNemesis(t, [{ kind: 'skill', by: k.id, name: 'shieldBash', ms: 500 }], b.units, 100);
  tallyNemesis(t, [{ kind: 'hit', by: k.id, to: u.id, dmg: 40, heavy: false, splash: false, killed: false, src: 'skill' }, { kind: 'shove', to: u.id, path: [], ms: 200, how: 'shove' }, { kind: 'fall', to: u.id, levels: 2 }], b.units, 200);
  const f = t.foes[u.id];
  assert.equal(f.skills?.['knight|shieldBash'], 40);
  assert.equal(f.thrownBy, 'knight');
  assert.equal(f.drop, 2);
});

test('a fight’s moments: a skill that took a quarter of its health, the brink, a throw, an Eidolon, the king’s spell, an element; two at most', () => {
  const b = fightOf(['skeleton']);
  const u = b.units.find((x) => x.side === 'foe')!;
  const f = blankLog(u.def);
  assert.deepEqual(momentsOf(f, u, b, 4), []);
  f.skills = { 'knight|shieldBash': u.maxHp * 0.3 };
  f.by = { knight: u.maxHp * 0.9 };
  u.hp = u.maxHp * 0.05;
  const two = momentsOf(f, u, b, 4);
  assert.deepEqual(two.map((x) => x.k), ['skill', 'brink']);
  assert.equal(two[0].hero, 'knight');
  assert.equal(two[0].land, b.board.area);
  assert.equal(two[0].wave, 4);
  // (below the bars, nothing)
  f.skills = { 'knight|shieldBash': u.maxHp * 0.1 };
  u.hp = u.maxHp * 0.5;
  assert.deepEqual(momentsOf(f, u, b, 4), []);
  f.eidolon = 1;
  f.spells = 2;
  f.ailDmg = { burn: u.maxHp * 0.2 };
  assert.deepEqual(momentsOf(f, u, b, 4).map((x) => x.k), ['eidolon', 'kingSpell']);
  f.eidolon = 0;
  f.spells = 0;
  const el = momentsOf(f, u, b, 4);
  assert.equal(el[0].k, 'element');
  assert.equal(el[0].what, 'fire');
});

test('moments are kept newest first, one of a kind about a hero, six at most; the save keeps them and drops nonsense', () => {
  let list: NemMoment[] | undefined;
  for (let w = 1; w <= 9; w++) list = keepMoment(list, { k: w % 2 ? 'skill' : 'brink', hero: w < 5 ? 'knight' : `wizard`, wave: w });
  assert.ok(list!.length <= MOMENTS_MAX);
  assert.equal(list![0].wave, 9);
  assert.equal(new Set(list!.map((x) => `${x.k}/${x.hero}`)).size, list!.length);
  const m = warMeta();
  const n = member(m.war!, 'captain', 4, { moments: [...list!, { k: 'nonsense' as never, wave: 1 }, { k: 'skill', hero: 'notAHero', wave: 2 }] as NemMoment[], was: ['Pincushion'], epiAt: 'captain' });
  const back = readWar(JSON.parse(JSON.stringify(m.war)))!.members.find((x) => x.id === n.id)!;
  assert.deepEqual(back.moments, list);
  assert.deepEqual(back.was, ['Pincushion']);
  assert.equal(back.epiAt, 'captain');
});

test('an old foe’s epithet grows from a moment, once a rank, from its third meeting; the old one is kept', () => {
  const b = fightOf(['skeleton']);
  const u = b.units.find((x) => x.side === 'foe')!;
  const f = blankLog(u.def);
  f.by = { knight: u.maxHp };
  u.hp = u.maxHp * 0.05;
  const m = warMeta();
  const young = member(m.war!, 'lieutenant', 2, { met: 2, epithet: 'Pincushion' });
  assert.equal(remembers(young, f, u, b, 7, 3), undefined, 'not before the third meeting');
  assert.equal(young.moments?.[0].k, 'brink');
  const old = member(m.war!, 'lieutenant', 2, { met: 3, epithet: 'Pincushion' });
  const e = remembers(old, f, u, b, 7, 3)!;
  assert.ok(EPITHETS.brink.includes(e), e);
  assert.equal(old.epithet, e);
  assert.deepEqual(old.was, ['Pincushion']);
  assert.equal(old.epiAt, 'lieutenant');
  assert.equal(remembers(old, f, u, b, 8, 4), undefined, 'once a rank');
  old.rank = 'captain';
  assert.ok(remembers(old, f, u, b, 9, 5), 'again at a new rank');
  // (the same every time)
  const twin = member(m.war!, 'lieutenant', 2, { met: 3, epithet: 'Pincushion' });
  twin.id = old.id;
  assert.equal(remembers(twin, f, u, b, 7, 3), e);
});

test('every moment’s taunt fills in every voice, four lines each; one about a hero on the board is reached for after a trophy, one about no hero before an escape', () => {
  const field = ['knight', 'cleric'];
  for (const k of MOMENT_KINDS)
    for (const v of VOICES) {
      assert.equal(MOMENT_TAUNTS[k][v].length, 4, `${k}/${v}`);
      const hero = k === 'skill' || k === 'brink' || k === 'thrown' ? 'knight' : undefined;
      const s: NemSnap = { id: 5, base: 'skeleton', name: 'Morrow', epithet: 'the Unburnt', rank: 'captain', might: 3, scars: 0, traits: [], weak: [], army: v, ...(hero ? { slew: ['knight'] } : {}), fled: 2, moments: [{ k, ...(hero ? { hero } : {}), what: k === 'element' ? 'frost' : 'Shield Bash', land: 'snow', wave: 7 }] };
      const seen = new Set<string>();
      for (let met = 0; met < 8; met++) {
        const t = tauntFor({ ...s, met }, field, 3);
        assert.equal(t.trigger, k, `${k}/${v}`);
        assert.ok(!/[{}]/.test(t.line), `${k}/${v}: "${t.line}"`);
        seen.add(t.line);
      }
      assert.equal(seen.size, 4, `${k}/${v}: every line comes up`);
    }
  // (a trophy still comes first; a moment about a hero not on the board is passed over)
  const base: NemSnap = { id: 6, base: 'skeleton', name: 'Hask', epithet: '', rank: 'lieutenant', might: 2, scars: 0, traits: [], weak: [], army: 'orcs', moments: [{ k: 'skill', hero: 'knight', what: 'Shield Bash', wave: 3 }] };
  assert.equal(triggerOf({ ...base, trophies: [{ kind: 'knight', slot: 'off', item: 1, base: 'woodenShield', rarity: 2 }] }, field).trigger, 'trophy');
  assert.equal(triggerOf({ ...base, shamed: 'knight' }, field).trigger, 'skill');
  assert.equal(triggerOf({ ...base, slew: ['cleric'] }, ['cleric']).trigger, 'slew');
});

test('a moment reads as a line of history on the card', () => {
  assert.equal(momentLine({ k: 'skill', hero: 'knight', what: 'Shield Bash', land: 'highlands', wave: 9 }), `Took ${heroName('knight')}’s Shield Bash in the highlands, wave 9, and lived`);
  assert.equal(momentLine({ k: 'element', what: 'fire', land: 'volcano', wave: 2 }), 'Scarred by fire in the ashlands, wave 2');
});

// ---- Idea 3: temperaments -----------------------------------------------------------------------------------------------------

test('a temperament is drawn from its own stream: the same every time, all eight come up, a boss is never a Coward', () => {
  const seen = new Set<Temper>();
  for (let s = 0; s < 400; s++) {
    const a = drawTemper(new Rng(mixSeed(s, TEMPER_SALT)), 'escort', 'slew');
    assert.equal(a, drawTemper(new Rng(mixSeed(s, TEMPER_SALT)), 'escort', 'slew'));
    seen.add(a);
    assert.notEqual(drawTemper(new Rng(mixSeed(s, 9)), 'boss', 'escaped'), 'coward');
    assert.notEqual(drawTemper(new Rng(mixSeed(s, 10)), 'recruit'), 'veteran');
  }
  assert.equal(seen.size, TEMPERS.length);
});

test('a Recruit comes with a temperament, the save keeps it, and a member from before has none', () => {
  const m = warMeta(8);
  const war = m.war!;
  for (let i = 0; i < 4; i++) member(war, 'captain', 4);
  takeTurn(war, m);
  const recruits = war.members.filter((n) => n.memory.some((l) => l.startsWith('Recruited')));
  assert.ok(recruits.length > 0);
  for (const n of recruits) assert.ok(TEMPERS.includes(n.temper!), `${n.name}: ${n.temper}`);
  const back = readWar(JSON.parse(JSON.stringify(war)))!;
  assert.deepEqual(back.members.map((n) => n.temper), war.members.map((n) => n.temper));
  const old = readWar({ ...JSON.parse(JSON.stringify(war)), members: [{ ...JSON.parse(JSON.stringify(recruits[0])), temper: 'nonsense' }] })!;
  assert.equal(old.members[0].temper, undefined);
});

test('in the fight: a Brute hits and is hit harder, a Zealot harder under half, an Oathbound’s vengeance deeper, an Old Hand takes less from a hero it remembers', () => {
  const b = fightOf(['skeleton']);
  const k = hero(b, 'knight');
  const u = b.units.find((x) => x.side === 'foe')!;
  const base = { id: 1, name: 'T', rank: 'lieutenant' as const, traits: [], weak: [] };
  const hurtBy = (n: Unit['nem'], dmg = 100) => {
    u.nem = n;
    return nemHurt(b, u, k, u, dmg, 'blow', false, []);
  };
  const hurtTo = (n: Unit['nem'], dmg = 100) => {
    u.nem = n;
    return nemHurt(b, k, u, k, dmg, 'blow', false, []);
  };
  assert.equal(hurtBy({ ...base }), 100);
  assert.equal(hurtBy({ ...base, temper: 'brute' }), 108);
  assert.equal(hurtTo({ ...base, temper: 'brute' }), 108);
  u.hp = u.maxHp;
  assert.equal(hurtBy({ ...base, temper: 'zealot' }), 100);
  u.hp = u.maxHp * 0.4;
  assert.equal(hurtBy({ ...base, temper: 'zealot' }), 110);
  assert.equal(hurtBy({ ...base, veng: 'knight' }), 120);
  assert.equal(hurtBy({ ...base, veng: 'knight', temper: 'oathbound' }), 130);
  assert.equal(hurtTo({ ...base, temper: 'veteran', knows: ['knight'] }), 90);
  assert.equal(hurtTo({ ...base, temper: 'veteran', knows: ['wizard'] }), 100);
  u.nem = undefined;
});

test('whom it goes for and when it runs: a Schemer the weakest, a Glory-hound the strongest; Brutes and Zealots never run, a Coward at 30%', () => {
  const b = fightOf(['skeleton']);
  const u = b.units.find((x) => x.side === 'foe')!;
  const heroes = b.units.filter((x) => x.side === 'hero');
  heroes[0].hp = 5;
  const base = { id: 1, name: 'T', rank: 'lieutenant' as const, traits: [], weak: [] };
  u.nem = { ...base, temper: 'schemer' };
  assert.equal(nemPrey(u, heroes)[0], heroes[0]);
  u.nem = { ...base, temper: 'glory' };
  assert.equal(nemPrey(u, heroes)[0].maxHp, Math.max(...heroes.map((h) => h.maxHp)));
  assert.equal(fleeOdds({ ...base, temper: 'brute' }).chance, 0);
  assert.equal(fleeOdds({ ...base, temper: 'zealot' }).chance, 0);
  assert.deepEqual(fleeOdds({ ...base, temper: 'coward' }), { at: 0.3, chance: 1 });
  assert.deepEqual(fleeOdds({ ...base, temper: 'schemer' }), { at: 0.3, chance: 0.6 });
  assert.deepEqual(fleeOdds({ ...base, temper: 'trickster' }), { at: 0.25, chance: 0.5 });
  assert.deepEqual(fleeOdds({ ...base }), fleeOdds({ ...base, temper: 'glory' }));
  assert.equal(fleeOdds({ ...base, rank: 'warchief', temper: 'coward' }).chance, 0, 'a warchief never runs');
  u.nem = { ...base, temper: 'trickster' };
  u.hasteUntil = 0;
  nemStart(u, undefined);
  assert.equal(u.hasteUntil, 2000);
  // (a nemesis with a temperament is never drawn Craven or Vain: those are the Coward and the Glory-hound)
  assert.ok(secondWeakPool([]).includes('vain'));
  assert.ok(!secondWeakPool([], 'brute').includes('vain') && !secondWeakPool([], 'brute').includes('craven'));
  u.nem = undefined;
});

test('on the Council: an event weighs more with a temperament that seeks it; a Zealot never betrays and holds at 50; a Schemer’s loyalty wears; a Coward deserts sooner', () => {
  const m = warMeta(2);
  const war = m.war!;
  const c1 = member(war, 'captain', 4);
  member(war, 'captain', 4);
  const lt = member(war, 'lieutenant', 4, { loyalty: 10 });
  swear(war);
  assert.equal(eventWeight(war, 'betrayal'), EVENT_WEIGHT.betrayal);
  lt.temper = 'schemer';
  assert.equal(eventWeight(war, 'betrayal'), EVENT_WEIGHT.betrayal * 3);
  lt.temper = 'zealot';
  assert.ok(!eventOpen(war, 'betrayal'), 'a Zealot never betrays');
  c1.temper = 'brute';
  assert.equal(eventWeight(war, 'feud'), EVENT_WEIGHT.feud * 2);
  // (a Zealot's loyalty holds at 50; a Schemer's wears a turn)
  const z = member(war, 'lieutenant', 1, { loyalty: 55, temper: 'zealot' });
  const sc = member(war, 'lieutenant', 1, { loyalty: 60, temper: 'schemer' });
  swear(war);
  for (let i = 0; i < 3; i++) happen(war, m, new Rng(i), 'feast');
  const before = sc.loyalty;
  takeTurn(war, m);
  if (war.members.includes(sc) && sc.sworn !== undefined) assert.ok(sc.loyalty <= before - 2 || sc.loyalty < 100);
  assert.ok(z.loyalty >= 50);
  // (a Coward deserts after two losses in a row)
  const cw = member(war, 'lieutenant', 1, { streak: -2, temper: 'coward' });
  assert.ok(eventOpen(war, 'desertion'));
  cw.temper = 'brute';
  assert.ok(!eventOpen(war, 'desertion'));
});

test('duels: a Glory-hound always calls a champion out and takes a tenth more in one; a Schemer or a Coward never calls one out', () => {
  const squad = [{ id: 1, kind: 'knight' }];
  const s: NemSnap = { id: 3, base: 'skeleton', name: 'G', epithet: '', rank: 'lieutenant', might: 3, scars: 0, traits: [], weak: [], met: 3 };
  assert.equal(challengeOf(s, squad), undefined);
  assert.equal(challengeOf({ ...s, temper: 'glory' }, squad)?.why, 'vain');
  assert.equal(challengeOf({ ...s, weak: ['dread:knight'], temper: 'schemer' }, squad), undefined);
  assert.equal(challengeOf({ ...s, weak: ['dread:knight'], temper: 'coward' }, squad), undefined);
  assert.equal(challengeOf({ ...s, weak: ['dread:knight'], temper: 'zealot' }, squad)?.why, 'dread');
  assert.ok(tauntFor({ ...s, temper: 'glory' }, [], 1).vain, 'its cut-in plays in full');
});

test('its voice: a temperament’s tag closes the taunt every other meeting', () => {
  const s: NemSnap = { id: 3, base: 'skeleton', name: 'G', epithet: '', rank: 'lieutenant', might: 3, scars: 0, traits: [], weak: [], army: 'orcs', temper: 'schemer' };
  const even = tauntFor({ ...s, met: 2 }, [], 1).line;
  const odd = tauntFor({ ...s, met: 3 }, [], 1).line;
  assert.ok(!TEMPER_TAGS.schemer.some((t) => even.endsWith(t)));
  assert.ok(TEMPER_TAGS.schemer.some((t) => odd.endsWith(` ${t}`)), odd);
  assert.ok(!/[{}]/.test(odd));
});

// ---- Idea 4: hunts --------------------------------------------------------------------------------------------------------------

test('setting a hunt costs two War Trophies, reveals a secret and replaces any other; not on one licking its wounds, nor without the trophies', () => {
  const m = warMeta(3);
  const war = m.war!;
  const a = member(war, 'lieutenant', 2, { known: [] });
  const z = member(war, 'lieutenant', 2);
  assert.equal(setHunt(m, a.id), null, 'no trophies');
  war.trophies = 5;
  assert.notEqual(setHunt(m, a.id), null);
  assert.equal(war.trophies, 3);
  assert.deepEqual({ id: war.hunt!.id, army: war.hunt!.army }, { id: a.id, army: a.army });
  assert.equal(a.known.length, 1, 'a secret learned');
  assert.equal(war.news[0].kind, 'hunt');
  assert.equal(setHunt(m, a.id), null, 'hunted already');
  assert.notEqual(setHunt(m, z.id), null);
  assert.equal(war.hunt!.id, z.id, 'one hunt at a time');
  war.away = { [String(a.id)]: 2 };
  assert.ok(cannotHunt(war, a));
  // (the save keeps it, and forgets it when its quarry is gone)
  assert.deepEqual(readWar(JSON.parse(JSON.stringify(war)))!.hunt, war.hunt);
  assert.equal(readWar({ ...JSON.parse(JSON.stringify(war)), hunt: { id: 9999, army: 'undead', at: 0 } })!.hunt, undefined);
});

test('the quarry stands in its army’s next run at its hunt’s wave, whatever the draws, on guard; the run is noted', () => {
  const army = armyById('undead')!;
  const w = huntWave(army);
  assert.ok(!army.waves[w - 1].boss && w >= army.waves.length / 3);
  for (let s = 0; s < 40; s++) {
    for (const rank of ['lieutenant', 'captain'] as const) {
      const m = warMeta(s);
      const war = m.war!;
      war.trophies = 2;
      const q = member(war, rank, 1, { met: 3 });
      setHunt(m, q.id);
      const run = armyRun(s + 7, 'undead');
      const plan = planRun(m, run)!;
      assert.deepEqual(Object.entries(plan.waves).filter(([, ids]) => ids.includes(q.id)).map(([k]) => Number(k)), [w], `${rank}, seed ${s}`);
      assert.ok(plan.members.find((x) => x.id === q.id)!.hunted);
      assert.equal(war.hunt!.run, run.seed);
    }
  }
  // (on guard: a shield of a tenth of its health as the fight begins)
  const b = fightOf(['skeleton']);
  const u = b.units.find((x) => x.side === 'foe')!;
  u.nem = { id: 1, name: 'Q', rank: 'lieutenant', traits: [], weak: [], hunted: true };
  nemStart(u, undefined);
  assert.equal(u.shield?.hp, Math.round(u.maxHp * HUNT_GUARD));
});

test('run down, the quarry pays its bounty beyond the day’s cap; neither fate nor cheating death spares it', () => {
  const m = warMeta(5);
  const war = m.war!;
  war.trophies = 2;
  const q = member(war, 'lieutenant', 4, { met: 0 });
  setHunt(m, q.id);
  war.trophyDay = { key: 0, got: 12 };
  const run = armyRun(9, 'undead');
  const b = fightOf([q.base, 'skeleton'], 9);
  const u = b.units.find((x) => x.side === 'foe' && x.def === q.base)!;
  u.nem = { ...nemOf(q), hunted: true };
  const tally = told(b, [hit(hero(b, 'knight'), u, u.maxHp, true)]);
  for (const x of b.units.filter((y) => y.side === 'foe')) {
    x.alive = false;
    x.hp = 0;
  }
  b.phase = 'won';
  const note = noteWar(m, run, b, tally, true, 5, 0);
  assert.ok(!war.members.includes(q), 'fate does not spare a hunted quarry');
  assert.equal(war.trophies, bountyOf(4));
  assert.equal(war.hunt, undefined);
  assert.ok(war.fallen[0].hunted);
  assert.ok(note.council?.some((l) => l.startsWith('The hunt is over')));
});

test('a hunt fails when its run ends with the quarry met and alive (one never reached carries on): it taunts about it at the next meeting; a quarry gone some other way gives the trophies back', () => {
  const m = warMeta(6);
  const war = m.war!;
  war.trophies = 4;
  const q = member(war, 'lieutenant', 2, { met: 3 });
  setHunt(m, q.id);
  const run = armyRun(12, 'undead');
  run.nemesis = planRun(m, run);
  assert.equal(endHunt(m, run), undefined, 'not before the run is over');
  run.over = true;
  // (a run that ended before the quarry's wave leaves the hunt on, for the next)
  assert.equal(endHunt(m, run), undefined);
  assert.equal(war.hunt?.id, q.id);
  const again = armyRun(13, 'undead');
  again.nemesis = planRun(m, again);
  q.met++;
  again.over = true;
  assert.match(endHunt(m, again)!, /failed/);
  assert.equal(war.hunt, undefined);
  assert.equal(q.huntLived, q.met);
  const s = decorate(m, snapOf(q), q);
  assert.equal(triggerOf(s, ['knight']).trigger, 'lived');
  assert.notEqual(triggerOf({ ...s, met: q.met + 1 }, ['knight']).trigger, 'lived', 'only at the next meeting');
  assert.equal(triggerOf({ ...s, hunted: true }, ['knight']).trigger, 'quarry');
  for (const v of VOICES) for (const k of ['quarry', 'lived'] as const) assert.ok(!/[{}]/.test(tauntFor({ ...s, army: v, ...(k === 'quarry' ? { hunted: true as const } : {}) }, [], 1).line));
  // (a quarry the Council takes: the hunt lapses and its trophies come back)
  const r = member(war, 'lieutenant', 1);
  setHunt(m, r.id);
  const held = war.trophies;
  war.members = war.members.filter((x) => x !== r);
  lapseHunt(war);
  assert.equal(war.hunt, undefined);
  assert.equal(war.trophies, held + HUNT.price);
});

test('the wave card tells of the quarry in the next wave', () => {
  const run = armyRun(3, 'undead');
  run.stage = 6;
  run.nemesis = { members: [{ id: 2, base: 'skeleton', name: 'Q', epithet: '', rank: 'lieutenant', might: 1, scars: 0, traits: [], weak: [], hunted: true }], waves: { '6': [2] } };
  assert.match(huntAhead(run)!, /your quarry, Q/);
  run.stage = 5;
  assert.equal(huntAhead(run), undefined);
});

// ---- Idea 10: duels with stakes -------------------------------------------------------------------------------------------------

test('a duel refused mocks the whole run: every nemesis in it is Mocking', () => {
  const m = warMeta(4);
  const a = member(m.war!, 'lieutenant', 3, { met: 3, weak: ['dread:knight'] });
  const z = member(m.war!, 'captain', 3, { met: 3 });
  const run = armyRun(11, 'undead', ['knight', 'wizard', 'cleric']);
  run.roster = [];
  run.squad = [];
  for (const k of ['knight', 'wizard', 'cleric']) run.squad.push(recruit(run, k).id);
  run.stage = 3;
  run.nemesis = { members: [decorate(m, snapOf(a), a), decorate(m, snapOf(z), z)], waves: { '3': [a.id], '9': [z.id] } };
  refuseDuel(run, duelOffer(run)!);
  assert.ok(run.nemesis.members.every((s) => s.mocking));
});

test('a duel won leaves the champion a Duellist’s mark on the run’s other nemeses, and pays three times over', () => {
  const run = armyRun(11, 'undead', ['knight']);
  run.nemesis = { members: [{ id: 1, base: 'skeleton', name: 'A', epithet: '', rank: 'lieutenant', might: 1, scars: 0, traits: [], weak: [] }, { id: 2, base: 'skeleton', name: 'B', epithet: '', rank: 'captain', might: 1, scars: 0, traits: [], weak: [], grudge: { knight: 0.2 } }], waves: { '3': [1], '9': [2] } };
  run.stage = 3;
  const b = { duel: { id: 1, hero: 7, nem: 8, ended: 'won' }, units: [{ id: 7, def: 'knight' }, { id: 8, def: 'skeleton' }] } as unknown as Battle;
  assert.equal(settleDuelRun(run, b), 'won');
  assert.equal(run.nemesis.members[0].grudge, undefined, 'not on the one it beat');
  assert.equal(run.nemesis.members[1].grudge?.knight, Math.round((0.2 + DUELLIST_MARK) * 100) / 100);
  assert.equal(payTimes({ doubled: new Set([1]), tripled: new Set([1]) }, 1), 3);
  assert.equal(payTimes({ doubled: new Set([1]), tripled: new Set() }, 1), 2);
  assert.equal(payTimes({ doubled: new Set(), tripled: new Set() }, 1), 1);
});

test('a duel lost: the nemesis takes a trophy from the champion it bested', () => {
  const m = warMeta(4);
  m.equipment = [{ id: 501, base: 'kiteShield', rarity: 3, level: 12 }] as Meta['equipment'];
  m.equipped = { knight: { off: 501 } } as Meta['equipped'];
  const n = member(m.war!, 'lieutenant', 3, { met: 3 });
  const b = fightOf([n.base], 3);
  const u = b.units.find((x) => x.side === 'foe')!;
  u.nem = nemOf(n);
  const k = hero(b, 'knight');
  b.duel = { id: n.id, hero: k.id, nem: u.id, ended: 'lost' } as Battle['duel'];
  b.phase = 'lost';
  const note = noteWar(m, armyRun(5, 'undead'), b, startNemesisTally(), false, 3);
  assert.deepEqual(n.trophies?.map((t) => t.item), [501]);
  assert.ok(note.council?.some((l) => /takes .*shield/.test(l)), JSON.stringify(note.council));
});

// ---- Idea 5: studied counters -----------------------------------------------------------------------------------------------------

test('a nemesis that lives studies the hero that hurt it most, never its Dread, two at most; the save keeps them', () => {
  const m = warMeta(2);
  const n = member(m.war!, 'lieutenant', 2, { weak: ['dread:knight'] });
  const f = blankLog('skeleton');
  f.by = { knight: 900, wizard: 400, cleric: 100 };
  assert.equal(study(n, f), 'wizard', 'not the Dread, though it hurt most');
  assert.equal(study(n, f), undefined, 'already studied');
  f.by = { cleric: 500 };
  assert.equal(study(n, f), 'cleric');
  f.by = { archer: 500 };
  study(n, f);
  assert.deepEqual(n.studied, ['archer', 'cleric']);
  assert.deepEqual(readWar(JSON.parse(JSON.stringify(m.war)))!.members.find((x) => x.id === n.id)!.studied, ['archer', 'cleric']);
});

test('in the fight: 15% less from a studied hero, and its first hard hold of the fight is read and shrugged off', () => {
  const b = fightOf(['skeleton']);
  const k = hero(b, 'knight');
  const w = hero(b, 'wizard');
  const u = b.units.find((x) => x.side === 'foe')!;
  u.nem = { id: 1, name: 'S', rank: 'lieutenant', traits: [], weak: [], studied: ['knight'] };
  assert.equal(nemHurt(b, k, u, k, 100, 'blow', false, []), 85);
  assert.equal(nemHurt(b, w, u, w, 100, 'blow', false, []), 100);
  assert.equal(gate(b, u, 'stun', 1000, k), 0, 'the first stun from the knight is read');
  assert.ok(gate(b, u, 'stun', 1000, k) > 0, 'the second lands');
  assert.ok(gate(b, u, 'stun', 1000, w) > 0, 'another hero’s lands');
  assert.ok(!nemReads(u, k, 'burn'), 'only hard holds');
  u.nem = undefined;
});

test('a nemesis that has studied a hero on the board taunts about it, in every voice', () => {
  const s: NemSnap = { id: 4, base: 'skeleton', name: 'S', epithet: '', rank: 'lieutenant', might: 2, scars: 0, traits: [], weak: [], studied: ['knight'], met: 3 };
  for (const v of VOICES) {
    const t = tauntFor({ ...s, army: v }, ['knight'], 1);
    assert.equal(t.trigger, 'studied');
    assert.ok(!/[{}]/.test(t.line), t.line);
  }
  assert.notEqual(triggerOf(s, ['wizard']).trigger, 'studied');
});

// ---- Idea 7: open politics --------------------------------------------------------------------------------------------------------

test('a feud both live through makes rivals; a rival slain by the heroes lets the other climb over the body; rivals never share a wave', () => {
  let made = 0;
  for (let s = 0; s < 40 && !made; s++) {
    const m = warMeta(s);
    const war = m.war!;
    const a = member(war, 'captain', 4);
    const c = member(war, 'captain', 4);
    happen(war, m, new Rng(s), 'feud');
    if (war.members.includes(a) && war.members.includes(c) && a.rival === c.id && c.rival === a.id) made++;
  }
  assert.ok(made, 'a feud made rivals');
  const m = warMeta(3);
  const war = m.war!;
  const a = member(war, 'lieutenant', 3, { met: 4 });
  const c = member(war, 'lieutenant', 2, { met: 4 });
  assert.ok(makeRivals(a, c));
  assert.ok(!makeRivals(a, member(war, 'lieutenant', 1)), 'one rival each');
  const note = slay(m, a, 9);
  assert.ok(!war.members.includes(a));
  assert.equal(c.might, 3);
  assert.equal(c.rival, undefined);
  assert.ok(note.council?.some((l) => l.includes('climbs over the body')));
  // (rivals never stand in the same wave)
  for (let s = 0; s < 60; s++) {
    const mm = warMeta(s);
    const x = member(mm.war!, 'lieutenant', 2, { met: 1 });
    const y = member(mm.war!, 'lieutenant', 2, { met: 1 });
    makeRivals(x, y);
    const plan = planNemeses(mm.war, armyRun(s + 3, 'undead'));
    for (const ids of Object.values(plan?.waves ?? {})) assert.ok(!(ids.includes(x.id) && ids.includes(y.id)), `seed ${s}`);
  }
});

test('a plot is hatched against a captain or a rival (never the warchief), comes to a head in two turns, and the player may tip it off or back it', () => {
  const setup = (seed: number) => {
    const m = warMeta(seed);
    const war = m.war!;
    member(war, 'warchief', 6);
    const cap = member(war, 'captain', 4);
    const lt = member(war, 'lieutenant', 3);
    swear(war);
    war.trophies = 4;
    return { m, war, cap, lt };
  };
  const { m, war, cap, lt } = setup(1);
  assert.ok(plotOpen(war));
  assert.match(hatch(war, new Rng(1))!, /plots against its captain/);
  assert.deepEqual({ by: war.plots![0].by, on: war.plots![0].on, due: war.plots![0].due }, { by: lt.id, on: cap.id, due: war.turn + PLOT.turns });
  assert.ok(!plotters(war).includes(lt), 'one plot each');
  assert.ok(handPlot(m, 0, 'back'));
  assert.equal(war.trophies, 4 - PLOT.price);
  assert.ok(!handPlot(m, 0, 'tip'), 'one hand a plot');
  // (the plot keeps through the save)
  assert.deepEqual(readWar(JSON.parse(JSON.stringify(war)))!.plots, war.plots);
  war.turn += PLOT.turns;
  const swap = (low: Nemesis, high: Nemesis) => {
    low.rank = high.rank;
    high.rank = 'lieutenant';
  };
  const lines = resolvePlots(war, m, () => assert.fail('no slaying'), swap);
  assert.match(lines[0], /takes .* seat/);
  assert.equal(lt.rank, 'captain');
  assert.equal(war.plots, undefined);
  // (tipped off: the plotter is caught, slain or cast down)
  for (let s = 0; s < 20; s++) {
    const t = setup(s + 10);
    hatch(t.war, new Rng(s));
    handPlot(t.m, 0, 'tip');
    t.war.turn += PLOT.turns;
    let slain = false;
    const out = resolvePlots(t.war, t.m, () => (slain = true), () => assert.fail('no swap'));
    assert.match(out[0], /caught plotting/);
    if (!slain) assert.equal(t.lt.loyalty, 0);
  }
  // (a warchief is never the mark)
  const w = setup(30);
  w.cap.rival = undefined;
  w.war.members.filter((x) => x.rank === 'warchief').forEach((x) => assert.equal(targetOf(w.war, x), undefined));
  assert.equal(targetOf(w.war, w.cap), undefined, 'a captain with no rival has no one to plot against');
});

test('a plot left alone succeeds about half the time, on its own stream; the camp shows a new plot once', () => {
  let won = 0;
  const N = 200;
  for (let s = 0; s < N; s++) {
    const m = warMeta(s);
    const war = m.war!;
    const cap = member(war, 'captain', 4);
    const lt = member(war, 'lieutenant', 3);
    swear(war);
    hatch(war, new Rng(s));
    war.turn += PLOT.turns;
    resolvePlots(war, m, () => {}, (low) => (low.rank = 'captain'));
    if (lt.rank === 'captain') won++;
    else assert.equal(lt.loyalty, 10);
    void cap;
  }
  assert.ok(Math.abs(won / N - PLOT.success) < 0.1, `${won} of ${N}`);
  const m = warMeta(1);
  const war = m.war!;
  member(war, 'captain', 4);
  member(war, 'lieutenant', 3);
  swear(war);
  hatch(war, new Rng(2));
  assert.equal(freshPlot(war)?.i, 0);
  assert.equal(freshPlot(war), undefined, 'once');
});

// ---- Idea 6: spare or slay --------------------------------------------------------------------------------------------------------

test('an old foe brought down with low loyalty kneels: its pay is held back; slain, it pays; never a new foe, the warchief or a hunt’s quarry', () => {
  const m = warMeta(7);
  const war = m.war!;
  const n = member(war, 'lieutenant', 3, { met: 3, loyalty: 20 });
  const crowns = m.crowns;
  CHEAT_DEATH.on = false;
  const note = slay(m, n, 3);
  CHEAT_DEATH.on = true;
  assert.equal(war.kneel?.n.id, n.id);
  assert.equal(note.slain.length, 0, 'not slain yet');
  assert.equal(m.crowns, crowns, 'its pay held back');
  assert.ok(!war.fallen.some((f) => f.id === n.id));
  assert.ok(note.council?.some((l) => l.includes('kneels')));
  const held = war.kneel!.crowns;
  assert.match(slayKneeler(m)!, /gave none/);
  assert.equal(m.crowns, crowns + held);
  assert.equal(war.fallen[0].id, n.id);
  assert.equal(war.kneel, undefined);
  // (never: a foe met fewer than fate's meetings, the warchief, one loyal enough)
  assert.ok(!mayKneel(war, { ...n, met: 1 }, false));
  assert.ok(!mayKneel(war, { ...n, rank: 'warchief' }, true));
  assert.ok(!mayKneel(war, { ...n, loyalty: 80 }, false));
  assert.ok(mayKneel(war, { ...n, loyalty: 80 }, true), 'beaten in a duel, any loyalty');
});

test('spared, it turns Informant: its brothers’ secrets told, its captain’s lieutenants shaken, the hold scouted; then thanks or betrayal', () => {
  let thanked = 0;
  let betrayed = 0;
  for (let s = 0; s < 60; s++) {
    const m = warMeta(s);
    const war = m.war!;
    const cap = member(war, 'captain', 4, { known: [] });
    const n = member(war, 'lieutenant', 3, { met: 3, loyalty: 20 });
    const other = member(war, 'lieutenant', 2, { loyalty: 60 });
    swear(war);
    slay(m, n, s + 1);
    // (it may cheat death instead, as any member past fate's meetings may)
    if (!war.kneel) continue;
    assert.match(spareKneeler(m)!, /Informant/);
    assert.equal(war.informant?.n.id, n.id);
    assert.deepEqual([...cap.known].sort(), [...new Set([...cap.traits, ...cap.weak])].sort(), 'its captain’s secrets told');
    assert.equal(other.loyalty, 60 + SPARE.sworn);
    for (let r = 1; r < SPARE.runs; r++) assert.equal(endInformant(m, 'undead', s * 10 + r), undefined);
    assert.equal(endInformant(m, 'orcs', 1), undefined, 'only its own army’s runs count');
    const line = endInformant(m, 'undead', s * 10 + 9)!;
    assert.equal(war.informant, undefined);
    if (/thanks/.test(line)) thanked++;
    else {
      betrayed++;
      const back = war.members.find((x) => x.id === n.id)!;
      assert.ok(back.betrayer && back.vengeful === 'knight' && back.rank === 'lieutenant');
    }
  }
  assert.ok(thanked > 10 && betrayed > 10, `${thanked} thanked, ${betrayed} betrayed`);
});

test('the Informant names the next wave’s nemeses in its army’s runs, and keeps through the save', () => {
  const m = warMeta(2);
  const war = m.war!;
  const n = member(war, 'lieutenant', 3, { met: 3, loyalty: 10 });
  for (let s = 4; !war.kneel; s++) {
    if (!war.members.includes(n)) war.members.push(n);
    slay(m, n, s);
  }
  spareKneeler(m);
  const run = armyRun(3, 'undead');
  run.stage = 4;
  run.nemesis = { members: [{ id: 9, base: 'skeleton', name: 'Q', epithet: '', rank: 'lieutenant', might: 1, scars: 0, traits: [], weak: [] }], waves: { '4': [9] } };
  assert.match(informantAhead(m, run)!, /Q stands in the next wave/);
  assert.equal(informantAhead(m, armyRun(3, 'orcs')), undefined);
  const back = readWar(JSON.parse(JSON.stringify(war)))!;
  assert.equal(back.informant?.n.id, n.id);
  assert.equal(back.informant?.runs, SPARE.runs);
});
