// NO-BONDS (docs/notes/no-bonds.md): the owner, "remove the relations thing. it's kind of pointless for now". The hero bonds and rivalries
// are off behind one switch (`BONDS` in `src/sim/bonds.ts`): nothing shows, nothing is earned, no fight is changed by them, and a save's bond
// fields are kept as they are. (`test/bonds.test.ts` keeps the system's own rules, run with the switch on, for its return.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readyBattle } from './helpers';
import { fight, stepBattle, type Battle } from '../src/sim/battle';
import { BONDS, bondLines, bondSnapshot, levelOf, noteBonds, partnersOf, placedPairs, settleSparring, startBonds, startSparring, type BondMeta } from '../src/sim/bonds';
import { bondScenesDue } from '../src/sim/bondScenes';
import { roomOpen, roomsOf, roomsOpenedAt } from '../src/sim/rooms';
import { newCastle } from '../src/sim/castle';
import { loadMeta, newMeta, saveMeta, startedMeta } from '../src/sim/meta';
import { sceneList } from '../src/sim/sceneRules';
import { SCENES } from '../src/sim/sceneScripts';
import { avengersOf, addGrudge } from '../src/sim/revenge';
import { newWar, type Nemesis } from '../src/sim/nemesis';
import { perkFor, retire } from '../src/sim/legacy';
import { xpFor } from '../src/sim/levels';

/** A save with bonds from before: the knight and the peasant Sworn, the knight and the tyrant rivals, a pair sparring. */
const bonded = (): BondMeta & { sparring?: { a: string; b: string; doneAt: number }; unlocked: string[] } => ({
  bonds: { 'knight|peasant': 300, 'knight|wizard': 45 },
  bondSettled: [],
  bondScenes: [],
  sparring: { a: 'knight', b: 'wizard', doneAt: 10 },
  unlocked: ['knight', 'peasant', 'wizard', 'tyrant'],
});

test('the switch is off in the game', () => {
  assert.equal(BONDS.on, false);
});

test('nothing is earned: no point for a won wave, no Sparring Yard, the bond fields left as they were', () => {
  const m = bonded();
  const b = readyBattle(3);
  const note = noteBonds(m, b, true);
  assert.deepEqual(note, { ups: [], settled: [] });
  assert.deepEqual(m.bonds, { 'knight|peasant': 300, 'knight|wizard': 45 }, 'no points added');
  assert.equal(startSparring({ ...m, sparring: undefined }, 'knight', 'peasant', 0, true), false, 'no pair set sparring');
  assert.equal(settleSparring(m, 1e12), null, 'a pair left sparring in an old save is not paid');
  assert.deepEqual(m.sparring, { a: 'knight', b: 'wizard', doneAt: 10 }, 'and is left as it is');
});

test('nothing shows: no snapshot, no Bonds chip, no hero page rows, no toast lines, no bond scene, every pair a stranger', () => {
  const m = bonded();
  assert.deepEqual(bondSnapshot(m), {}, 'a run takes no snapshot');
  assert.deepEqual(placedPairs({ 'knight|peasant': 3, 'knight|tyrant': -1 }, ['knight', 'peasant', 'tyrant']), [], 'no Bonds chip, even from a run saved with a snapshot');
  assert.deepEqual(partnersOf(m, 'knight'), [], 'no Bonds rows on the hero page');
  assert.deepEqual(bondLines({ ups: [{ key: 'knight|peasant', from: 2, to: 3 }], settled: ['knight|tyrant'] }, (k) => k), [], 'no toast lines');
  assert.equal(levelOf(m, 'knight|peasant'), 0);
  assert.deepEqual(bondScenesDue(m, () => false), [], 'no bond scene comes due');
  // (the Scenes list: an unseen bond or Vengeance scene is not listed; one seen before stays)
  const meta = startedMeta(4);
  const listed = sceneList(meta).map((r) => r.id);
  assert.ok(!listed.some((id) => SCENES[id]?.family === 'bond'), 'no unseen bond scene listed');
  const seen = Object.keys(SCENES).find((id) => SCENES[id].family === 'bond')!;
  meta.scenes = [...(meta.scenes ?? []), seen];
  assert.ok(sceneList(meta).some((r) => r.id === seen && r.seen), 'a seen one stays to watch again');
  // (the page's places that showed them read the same rules)
  const page = readFileSync('src/main.ts', 'utf8');
  assert.match(page, /const pairs = placedPairs\(this\.run\.bonds/);
  assert.match(page, /bondLines\(settled\.bonds/);
  assert.match(page, /const snap = bondSnapshot\(this\.meta\);\s*if \(Object\.keys\(snap\)\.length\) run\.bonds = snap;/);
  assert.match(readFileSync('src/menuHeroes.ts', 'utf8'), /const partners = partnersOf\(meta, kind\);\s*if \(partners\.length\)/);
});

test('the Barracks\' Sparring Yard is gone: not among its rooms, never open, no toast at its level; the other rooms as they were', () => {
  const c = newCastle();
  c.barracks = 7;
  assert.equal(roomOpen(c, 'sparringYard'), false);
  assert.deepEqual(roomsOf('barracks'), []);
  assert.deepEqual(roomsOpenedAt('barracks', 3), []);
  c.chapel = 3;
  assert.equal(roomOpen(c, 'lastRites'), true);
  assert.ok(roomsOf('library').length >= 3);
  // (the card asks the same question)
  assert.match(readFileSync('src/home.ts', 'utf8'), /if \(id === 'barracks' && roomOpen\(m\.castle, 'sparringYard'\)\)/);
});

test('fights are unaffected: a fight with a bonds snapshot plays exactly as one without', () => {
  const play = (snap: Record<string, number> | undefined): string => {
    const b = readyBattle(6, 'skeletons', snap ? { bonds: snap } : {});
    const hs = b.units.filter((u) => u.side === 'hero');
    hs[0].def = 'knight';
    hs[1].def = 'peasant';
    // (a rival beside them too)
    if (hs[2]) hs[2].def = 'tyrant';
    fight(b);
    assert.equal(b.bonds, undefined, 'no pair in the fight');
    let n = 0;
    while (b.phase === 'fight' && n++ < 3000) stepBattle(b);
    return JSON.stringify([b.phase, b.t, b.units.map((u) => [u.def, u.u, u.v, Math.round(u.hp), u.alive, u.bondAtk ?? 1, u.bondCd ?? 1, u.bondGuard ?? 0, u.bondFury ?? 1])]);
  };
  assert.equal(play({ 'knight|peasant': 4, 'knight|tyrant': -1, 'peasant|tyrant': -1 }), play(undefined));
  // (and startBonds on a fight already begun does nothing)
  const b: Battle = readyBattle(2);
  startBonds(b, { 'knight|peasant': 5 });
  assert.equal(b.bonds, undefined);
});

test('no Avenger (a slain hero\'s Sworn partner), no bonded mentor\'s double', () => {
  const m = startedMeta(3);
  m.war = newWar();
  const n: Nemesis = { id: 1, name: 'R', base: 'orcWarrior', army: 'orcs', rank: 'captain', level: 3, traits: [], weak: [], scars: 0, kills: [], met: 0, loyalty: 50 } as unknown as Nemesis;
  m.war.members.push(n);
  addGrudge(m, 'knight', n.id);
  m.bonds = { 'knight|peasant': 300 };
  assert.deepEqual(avengersOf(m, n.id), {}, 'no Avenger');
  const lm = startedMeta(5);
  lm.xp.knight = xpFor(60);
  lm.xp.peasant = xpFor(10);
  lm.unlocked = [...new Set([...lm.unlocked, 'knight', 'peasant'])];
  lm.castle.hall = 1;
  if (retire(lm, 'knight', 1)) {
    lm.bonds = { 'knight|peasant': 300 };
    const p = perkFor(lm, 'peasant');
    if (p) assert.equal(p.bonded, false, 'the mentor\'s partner is not bonded');
  }
});

test('a save keeps its bond fields as they are, and loads with bonds off without them showing', () => {
  const m = newMeta(9);
  m.bonds = { 'knight|peasant': 150 };
  m.bondSettled = ['knight|tyrant'];
  m.bondScenes = ['x'];
  m.sparring = { a: 'knight', b: 'wizard', doneAt: 5 };
  const s: Record<string, string> = {};
  saveMeta(m, { setItem: (k: string, v: string) => void (s[k] = v) } as never);
  const back = loadMeta(9, { getItem: (k: string) => s[k] ?? null } as never);
  assert.deepEqual(back.bonds, { 'knight|peasant': 150 });
  assert.deepEqual(back.bondSettled, ['knight|tyrant']);
  assert.deepEqual(back.bondScenes, ['x']);
  assert.deepEqual(back.sparring, { a: 'knight', b: 'wizard', doneAt: 5 });
  assert.deepEqual(partnersOf(back, 'knight'), []);
});
