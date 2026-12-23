// DUCHESS-EIDOLON, stage 3 (docs/notes/duchess-eidolon.md; the words docs/design/duchess-script.md): "What the Goat Carries": opened by the six bound, its five deeds each
// counted and each possible for any save, the Old Road (Duchess walks, never fights, must reach the top), and her coming in.
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, startBattle, stepBattle, type Battle } from '../src/sim/battle';
import { CLIMB, climbed } from '../src/sim/climb';
import { applyRules, joinGuest, rulesWords } from '../src/sim/questRules';
import { SEVENTH } from '../src/sim/seventh';
import { condMet, goalGain, logWave, type QuestFight } from '../src/sim/quests';
import { readClearLog } from '../src/sim/clearLog';
import { activeChain, beginChain, bindChain, currentPart, hallPlaque, lastStepOf, noteChains, offeredChain, partNeed, partText, piecesOf, readyToBind, trialDue, trialOf } from '../src/sim/eidolonChains';
import { chainById, CHAINS, readChainState } from '../src/sim/eidolonChainData';
import { BOWS, DUCHESS_CHAIN, placeWords, ROAD_LOST, ROAD_LOST_AGAIN, ROAD_WORDS, roadLost } from '../src/sim/duchessChain';
import { castOf, questBattleById } from '../src/sim/questBattles';
import { EIDOLON_IDS } from '../src/sim/eidolons';
import { bindEidolon, boundOf, chosenOf } from '../src/sim/warHorn';
import { newMeta, type Meta } from '../src/sim/meta';
import { readFileSync } from 'node:fs';
import { settleRun } from '../src/sim/modes';
import { armyRun, finish, startStage, summon } from '../src/sim/run';
import { startQuestBattle } from '../src/sim/questRun';
import { fight as begin } from '../src/sim/battle';
import { autoDeploy, pickSquad } from '../src/sim/autoplay';
import { bindingCard, battleCard, prologueCard } from '../src/eidolonCineRules';
import { foundCards, topCard } from '../src/duchessCards';
import { chainPartView } from '../src/questCompleteRules';
import { ruleLines } from '../src/sim/questGoto';
import type { QuestDef } from '../src/sim/questData';

const seventh = (t: TestContext) => {
  SEVENTH.on = true;
  t.after(() => void (SEVENTH.on = true));
};
/** A save with the six bound, however they came (Vaelkhar by the Long Road, say). */
const six = (heroes = ['knight', 'archer', 'cleric']): Meta => {
  const m = newMeta(4);
  m.unlocked = [...heroes];
  m.castle = { ...m.castle, shrine: 1 } as Meta['castle'];
  for (const id of EIDOLON_IDS) bindEidolon(m, id);
  return m;
};
const F = (o: Partial<QuestFight> = {}): QuestFight => ({ won: true, waves: 1, boss: false, heroes: ['knight', 'archer'], flawless: true, kills: [], dailyCleared: false, mode: 'army', stage: 1, standing: ['knight', 'archer'], fell: [], lives: 10, ...o });

test('hers opens when the six are bound, whichever way, and not before; with the switch off it is nowhere', (t) => {
  SEVENTH.on = false;
  const m = six();
  assert.equal(offeredChain(m), undefined, 'off');
  seventh(t);
  assert.equal(offeredChain(m), DUCHESS_CHAIN);
  assert.deepEqual(hallPlaque(m), { kind: 'offer', title: 'A light in the stable', line: 'Nobody has lit it · tap to go and see' });
  const five = six();
  five.eidolons!.bound = five.eidolons!.bound!.slice(0, 5);
  assert.notEqual(offeredChain(five)?.id, 'duchess');
});

test('the five deeds: each counts what its paper says and nothing else', () => {
  const [ring, shoe, letter, sword, crown] = DUCHESS_CHAIN.parts.map((p) => p.goal);
  // (the ring: a hero who has fallen in the run is on the field: up again in this fight, or back from a wave before)
  assert.equal(goalGain(ring, F()), 0);
  assert.equal(goalGain(ring, F({ fell: ['archer'], standing: ['knight', 'archer'], flawless: false })), 1);
  assert.equal(goalGain(ring, F({ fell: ['archer'], standing: ['knight'], flawless: false })), 0, 'fallen and still down');
  const log = [{ s: 1, h: ['knight', 'archer'], fl: false, fe: ['archer'] }, { s: 2, h: ['knight', 'archer'], fl: true }];
  assert.equal(goalGain(ring, F({ stage: 2, log })), 1, 'fell a wave ago');
  assert.equal(goalGain(ring, F({ stage: 2, log, heroes: ['knight'] })), 0, 'and is not on the field');
  assert.equal(goalGain(ring, F({ stage: 2, log, won: false })), 0);
  assert.equal(goalGain(ring, F({ mode: 'daily', fell: ['archer'] })), 0, 'an army wave');
  // (the shoe)
  const clear = { cleared: true, stage: 15, boss: true };
  assert.equal(goalGain(shoe, F({ ...clear, lives: 5 })), 1);
  assert.equal(goalGain(shoe, F({ ...clear, lives: 0 })), 1);
  assert.equal(goalGain(shoe, F({ ...clear, lives: 6 })), 0);
  assert.equal(goalGain(shoe, F({ lives: 1 })), 0, 'a whole army');
  // (the letter)
  const all = [1, 2, 15].map((s) => ({ s, h: s === 2 ? ['knight', 'cleric'] : ['knight', 'archer'], fl: true }));
  assert.equal(goalGain(letter, F({ ...clear, log: all })), 1);
  assert.equal(goalGain(letter, F({ ...clear, log: all, standing: ['archer'] })), 0, 'the one who was there throughout has fallen');
  assert.equal(goalGain(letter, F({ ...clear, log: [...all, { s: 9, h: ['cleric'], fl: true }] })), 0);
  // (the sword)
  assert.equal(goalGain(sword, F({ standing: ['knight'] })), 1);
  assert.equal(goalGain(sword, F({ heroes: ['knight'], standing: ['knight'] })), 1, 'one hero sent alone is one left standing');
  assert.equal(goalGain(sword, F()), 0);
  assert.equal(goalGain(crown, F()), 1);
  for (const g of [ring, shoe, letter, sword]) assert.ok(ruleLines({ goal: g } as QuestDef).length > 0, 'its rule is told beside the fight');
});

test('who fell is kept in the run’s record, read back safely, and other riders read as before', () => {
  const run = armyRun(3, 'orcs', ['knight', 'archer']);
  const f = logWave(run, F({ fell: ['archer', 'archer'], flawless: false }));
  assert.deepEqual(f.log?.[0].fe, ['archer']);
  assert.deepEqual(readClearLog(JSON.parse(JSON.stringify(run.clearLog)))?.[0].fe, ['archer']);
  logWave(run, F({ stage: 2 }));
  assert.equal(run.clearLog![1].fe, undefined, 'none fell: left out');
  assert.equal(readClearLog([{ s: 1, h: ['knight'], fl: true, fe: [3] }]), undefined);
  assert.ok(condMet({}, F()));
});

test('the crown counts different heroes, each once, and never asks for more than the save has', (t) => {
  seventh(t);
  const m = six(['knight', 'archer', 'cleric']);
  assert.ok(beginChain(m, 'duchess'));
  const st = m.quests!.chains!.duchess;
  st.part = 4;
  const crown = DUCHESS_CHAIN.parts[4];
  assert.equal(partNeed(m, crown), 3);
  assert.equal(partText(m, crown), 'Win army waves with 3 different heroes');
  noteChains(m, F());
  noteChains(m, F());
  assert.equal(st.progress, 2, 'the same two');
  assert.deepEqual(readChainState({ chains: JSON.parse(JSON.stringify(m.quests!.chains)) }).chains?.duchess.roll, ['knight', 'archer']);
  const got = noteChains(m, F({ heroes: ['cleric'] }));
  assert.equal(got[0]?.piece.id, 'goatCrown');
  assert.equal(st.roll, undefined);
  m.unlocked = Array.from({ length: 30 }, (_, i) => `h${i}`);
  assert.equal(partNeed(m, crown), 15);
});

test('the whole chain, from the straw to the fire', (t) => {
  seventh(t);
  const m = six();
  const before = chosenOf(m);
  beginChain(m, 'duchess');
  const clear = { cleared: true, stage: 15, boss: true };
  for (let i = 0; i < 5; i++) noteChains(m, F({ fell: ['archer'] }));
  noteChains(m, F({ ...clear, lives: 2 }));
  noteChains(m, F({ ...clear, log: [{ s: 1, h: ['knight'], fl: true }] }));
  for (let i = 0; i < 3; i++) noteChains(m, F({ standing: ['knight'] }));
  assert.equal(currentPart(m)?.index, 4);
  noteChains(m, F({ heroes: ['knight', 'archer', 'cleric'] }));
  assert.equal(piecesOf(m, DUCHESS_CHAIN).length, 5);
  assert.equal(trialDue(m)?.trial.id, 'oldRoad');
  assert.equal(readyToBind(m), undefined);
  noteChains(m, F({ mode: undefined, battle: 'oldRoad' }));
  assert.equal(readyToBind(m), DUCHESS_CHAIN);
  assert.equal(chosenOf(m), before);
  assert.ok(bindChain(m, 'duchess'));
  assert.equal(chosenOf(m), 'duchess');
  assert.equal(boundOf(m).length, 7);
  assert.equal(activeChain(m), undefined);
  assert.equal(offeredChain(m), undefined);
});

test('the Old Road is no fight against her: no Eidolon to beat, anyone may go, and it is won by reaching the top', () => {
  assert.equal(trialOf(DUCHESS_CHAIN), undefined);
  assert.equal(lastStepOf(DUCHESS_CHAIN)?.boss, undefined);
  const qb = questBattleById('oldRoad')!;
  assert.deepEqual(castOf({ unlocked: [] }, qb), []);
  assert.deepEqual(rulesWords(qb.rules, () => 'Duchess'), ['Duchess must reach the top']);
  assert.ok(qb.waves.length === 3 && qb.waves[2].boss);
});

const hill = (): { b: Battle; her: () => Battle['units'][number] } => {
  const b = startBattle(5);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  b.kits = {};
  applyRules(b, { protect: { kind: 'guestDuchess' }, climb: { hp: 1.5 } });
  addUnit(b, 'knight', 2, b.board.d - 1, {});
  addUnit(b, 'archer', 4, b.board.d - 1, {});
  joinGuest(b);
  return { b, her: () => b.units.find((x) => x.id === b.guard)! };
};

test('on the road: her health is set by the heroes’, she walks and never strikes, and the wave is won at the top with foes still standing', () => {
  const { b, her } = hill();
  const mean = b.units.filter((x) => x.def !== 'guestDuchess').reduce((a, x) => a + x.maxHp, 0) / 2;
  assert.equal(her().maxHp, Math.round(mean * 1.5));
  const foe = addUnit(b, 'orcWarlord', 7, 5, {});
  foe.busyUntil = 1e9;
  foe.maxHp = foe.hp = 1e7;
  const out = [];
  for (let i = 0; i < 1200 && b.phase === 'fight'; i++) {
    b.units.filter((x) => x.side === 'hero' && x.id !== b.guard).forEach((x) => (x.busyUntil = 1e9));
    out.push(...stepBattle(b));
  }
  assert.equal(b.phase, 'won');
  assert.ok(climbed(b) && foe.alive);
  assert.ok(!out.some((e) => e.kind === 'hit' && e.by === b.guard), 'she strikes nobody');
  const beats = out.flatMap((e) => (e.kind === 'climb' ? [e.what] : []));
  assert.equal(new Set(beats).size, beats.length, 'each told once');
  assert.ok(beats[0] === 'out' && beats.includes('half') && beats.includes('top'));
  for (const w of beats) assert.ok(ROAD_WORDS[w]);
});

test('badly hurt she stops once, gets some of it back and goes on; if she falls the wave is lost', () => {
  const { b, her } = hill();
  const foe = addUnit(b, 'orcWarlord', 7, 0, {});
  foe.busyUntil = 1e9;
  her().hp = Math.round(her().maxHp * 0.2);
  stepBattle(b);
  const at = her().v;
  for (let i = 0; i < (CLIMB.REST_MS - 200) / 100; i++) stepBattle(b);
  assert.equal(her().v, at, 'she has stopped');
  const beats: string[] = [];
  for (let i = 0; i < 8; i++) for (const e of stepBattle(b)) if (e.kind === 'climb') beats.push(e.what);
  assert.ok(beats.includes('on') && her().hp > her().maxHp * 0.4 && her().v < at);
  her().hp = 0;
  her().alive = false;
  stepBattle(b);
  assert.equal(b.phase, 'lost');
});

test('the walk is the same every time', () => {
  const walk = () => {
    const { b, her } = hill();
    const foe = addUnit(b, 'orcWarlord', 0, 0, {});
    foe.busyUntil = 1e9;
    const path: number[][] = [];
    for (let i = 0; i < 80; i++) {
      stepBattle(b);
      path.push([her().u, her().v]);
    }
    return path;
  };
  assert.deepEqual(walk(), walk());
});

test('as a run of its own: she stands with the party and the dead are grey', () => {
  const m = six(['knight', 'archer', 'cleric', 'samurai', 'wizard']);
  m.party = [...m.unlocked];
  m.quests = { active: [], offers: [], done: [], won: ['oldRoad'] };
  const run = startQuestBattle(m, 'oldRoad', [])!;
  assert.ok(run);
  while (summon(run));
  run.squad = pickSquad(run, m, []).slice(0, 5).map((h) => h.id);
  const b = startStage(run);
  assert.ok(b.units.filter((x) => x.side === 'foe').every((x) => x.ashen));
  autoDeploy(b, run, m);
  begin(b);
  assert.equal(b.units.filter((x) => x.id === b.guard).length, 1);
  assert.equal(typeof b.climb?.top, 'number');
  assert.ok(b.climb!.top < b.climb!.from - 3, 'there is a road to walk');
});

test('the cards: given by no one, she is never quoted, nothing is bound, and the name is kept until the end', (t) => {
  seventh(t);
  const c = chainById('duchess')!;
  const cards = [prologueCard(c), ...c.parts.flatMap((p, i) => foundCards(c, i, p.text)), battleCard('oldRoad')!, topCard(), bindingCard(c)];
  assert.equal(cards.length, 10, 'the crown’s telling is long: two cards');
  c.parts.forEach((p, i) => assert.deepEqual(foundCards(c, i, p.text).flatMap((k) => k.lines), [...p.found!, ...p.whose!], 'nothing left out'));
  for (const k of cards) {
    const all = [k.eyebrow, k.title, k.sub ?? '', ...k.lines, k.deed ?? ''].join(' | ');
    assert.doesNotMatch(all, /Duchess: “|“Mehh|asks you to bind|is bound|will test you/, k.title);
    assert.doesNotMatch(all, /\bgod\b|undefined/i);
  }
  c.parts.forEach((_, i) => {
    const v = chainPartView(c, i)!;
    assert.ok(v.story?.plain && !v.story.said.length && v.story.told.length);
  });
  assert.doesNotMatch(placeWords(6, undefined, false).words + placeWords(1, undefined, false).words, /Duchess|goat/);
  assert.equal(placeWords(6, 2, false).words, '2 of 5 things found in the hay.');
  assert.equal(new Set([1, 2, 4, 6].map((n) => placeWords(n, undefined, false).words)).size, 4);
  assert.deepEqual(Object.keys(BOWS).sort(), CHAINS.map((x) => x.eidolon).sort());
});

test('the Old Road lost: counted when it is lost for good, kept in the save, and told in other words after the first time', (t) => {
  seventh(t);
  const m = six(['knight', 'archer', 'cleric', 'samurai', 'wizard']);
  m.party = [...m.unlocked];
  beginChain(m, 'duchess');
  m.quests!.chains!.duchess.part = 5;
  const lose = () => {
    const run = startQuestBattle(m, 'oldRoad', [])!;
    while (summon(run));
    run.squad = pickSquad(run, m, []).slice(0, 5).map((h) => h.id);
    const b = startStage(run);
    autoDeploy(b, run, m);
    begin(b);
    const her = b.units.find((x) => x.id === b.guard)!;
    her.hp = 0;
    her.alive = false;
    stepBattle(b);
    assert.equal(b.phase, 'lost');
    finish(run, false, 0);
    settleRun(m, run, { won: false, stage: 1, stars: 0, battle: b });
    return m.quests!.chains!.duchess.lost!;
  };
  assert.deepEqual(roadLost(lose()), { card: ROAD_LOST[0], camp: ROAD_LOST[1] });
  assert.deepEqual(roadLost(lose()), { card: ROAD_LOST_AGAIN });
  assert.equal(readChainState({ chains: JSON.parse(JSON.stringify(m.quests!.chains)) }).chains?.duchess.lost, 2);
  const lines = JSON.parse(readFileSync('docs/lines/new-lines.json', 'utf8'));
  const json = lines.duchess_road;
  const shoe = DUCHESS_CHAIN.parts[1];
  assert.deepEqual(lines.duchess_shoe, { deed: shoe.text, hint: shoe.hint });
  assert.equal(foundCards(DUCHESS_CHAIN, 1, shoe.text)[0].hint, shoe.hint, 'and it is on its paper');
  assert.deepEqual(json, { lost: [...ROAD_LOST], lost_again: ROAD_LOST_AGAIN });
});
