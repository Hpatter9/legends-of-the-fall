// DUCHESS-EIDOLON, stage 4 (docs/notes/duchess-eidolon.md): Duchess day to day: her four looks and the line said of each, the tap, the hero she goes to, the one she stands beside,
// and what has been hung on her. All of it behind her switch: off, everything is as it was.
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bareBoard } from './bare';
import { decodeSave, encodeSave, packSave } from '../src/saveCode';
import { startStage } from '../src/sim/run';
import { startQuestBattle } from '../src/sim/questRun';
import { addUnit, startBattle, stepBattle, type Battle } from '../src/sim/battle';
import { COSTUMES_ANEW, costumesAnew, DUCHESS_MEND, duchessLook, fallenForGood, goatMend, LOOK_LINES, lookLineDue, lookTold, onTheField, worstHurt } from '../src/sim/duchessDay';
import { EIDOLON_IDS } from '../src/sim/eidolons';
import { fightLives } from '../src/sim/lives';
import { loadMeta, newMeta, saveMeta } from '../src/sim/meta';
import { GREAT, SEVENTH } from '../src/sim/seventh';
import { UNITS } from '../src/sim/units';
import { fightSheets } from '../src/render/fightSheetRules';
import { oweFound, nextNotice, readNotices, dropNotice, type Notice } from '../src/noticeRules';
import { bindEidolon } from '../src/sim/warHorn';
import { ACHIEVEMENTS } from '../src/sim/achievements';
import { COME_MS, COME_STEP_MS, DUCHESS_COSMETICS, goatFrame, hopLift, nearOf, newGoat, stepGoat, tapGoat, tapNudgeGoat, wornCostume } from '../src/render/duchessRules';

const seventh = (t: TestContext) => {
  SEVENTH.on = true;
  t.after(() => void (SEVENTH.on = true));
};
const boundTo = (n: number) => {
  const m = newMeta(3);
  for (const id of EIDOLON_IDS.slice(0, n)) bindEidolon(m, id);
  return m;
};

test('her look grows at two, four and six bound, never for her own binding, and is the first while her switch is off', (t) => {
  SEVENTH.on = false;
  assert.equal(duchessLook(boundTo(6)), 1);
  assert.equal(lookLineDue(boundTo(6)), undefined);
  seventh(t);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((n) => duchessLook(boundTo(n))), [1, 1, 2, 2, 3, 3, 4]);
  const m = boundTo(1);
  bindEidolon(m, 'duchess');
  assert.equal(duchessLook(m), 1);
});

test('each new look is told of once; a save that comes with six bound hears only of the last', (t) => {
  seventh(t);
  const m = boundTo(2);
  assert.equal(lookLineDue(m), LOOK_LINES[2]);
  lookTold(m);
  assert.equal(lookLineDue(m), undefined);
  for (const id of EIDOLON_IDS) bindEidolon(m, id);
  assert.equal(lookLineDue(m), LOOK_LINES[4]);
  lookTold(m);
  assert.equal(lookLineDue(m), undefined);
  const kept = new Map<string, string>();
  const was = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) } });
  t.after(() => Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: was }));
  saveMeta(m);
  assert.equal(loadMeta(1).duchessLook, 4, 'kept in the save');
});

test('tapped, she comes nearer and never hops; a hammering finger is one call; called again she stays; off, she hops as before', (t) => {
  SEVENTH.on = false;
  const old = newGoat(10);
  assert.ok(tapGoat(old, 100) && old.mode === 'hop' && hopLift(old, 300) > 0);
  seventh(t);
  const g = newGoat(10);
  assert.ok(tapGoat(g, 1000));
  assert.equal(tapGoat(g, 1100), false);
  for (let at = 1000; at < 1000 + COME_MS; at += 50) assert.equal(hopLift(g, at), 0);
  assert.equal(nearOf(g, 1000), 0);
  assert.equal(nearOf(g, 1000 + COME_STEP_MS), 1);
  assert.ok(goatFrame(g, 1000 + COME_STEP_MS * 0.5) >= 3);
  assert.ok(tapGoat(g, 1000 + COME_STEP_MS + 2000), 'called again');
  assert.equal(nearOf(g, 1000 + COME_STEP_MS + 2000), 1, 'and still there');
  stepGoat(g, 16, 1000 + COME_STEP_MS + 2000 + COME_MS, { min: 0, max: 20, friends: [] }, () => 0.5);
  assert.equal(g.mode, 'graze');
  g.mode = 'nest';
  assert.deepEqual(tapNudgeGoat(g, 50000), { hopped: true, nudgedFromNest: true }, 'and what is in the hay is found as before');
});

const field = (): { b: Battle; ids: number[] } => {
  const b = startBattle(9);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  const ids = ['knight', 'archer', 'cleric'].map((k, i) => addUnit(b, k, i + 1, b.board.d - 1, {}).id);
  addUnit(b, 'orcWarlord', 6, 0, {}).busyUntil = 1e9;
  return { b, ids };
};

test('she goes to the hero worst hurt, by its share of health, and mends a tenth of it', () => {
  const { b, ids } = field();
  const [k, a] = ids.map((id) => b.units.find((u) => u.id === id)!);
  assert.equal(worstHurt(b), undefined, 'nobody hurt: she is not sent, and her once is kept');
  k.hp = Math.round(k.maxHp * 0.5);
  a.hp = Math.round(a.maxHp * 0.3);
  assert.equal(worstHurt(b), a);
  const was = a.hp;
  assert.equal(goatMend(b, a.id), a);
  assert.equal(a.hp - was, Math.round(a.maxHp * DUCHESS_MEND));
  assert.ok(stepBattle(b).some((e) => e.kind === 'heal' && e.to === a.id), 'the page shows it');
  // (it fell while she was on her way: the next one)
  a.hp = 0;
  a.alive = false;
  assert.equal(goatMend(b, a.id), k);
  k.hp = k.maxHp - 1;
  goatMend(b, k.id);
  assert.equal(k.hp, k.maxHp, 'never past whole');
  b.phase = 'won';
  assert.equal(goatMend(b, k.id), undefined);
});

test('she stands beside a hero no life will raise, and not beside one that will be up again', () => {
  const { b, ids } = field();
  const k = b.units.find((u) => u.id === ids[0])!;
  assert.equal(fallenForGood(b), undefined);
  k.hp = 0;
  k.alive = false;
  k.diedAt = b.t;
  b.lives = fightLives(3);
  assert.equal(fallenForGood(b), undefined);
  b.lives.left = 0;
  assert.equal(fallenForGood(b), k);
  b.lives = undefined;
  assert.equal(fallenForGood(b), k, 'a fight with no lives');
});

test('the three earned hats: the same ids and the same ways to earn them, in other words while her switch is on', (t) => {
  SEVENTH.on = false;
  const read = () => DUCHESS_COSMETICS.map((c) => c.name);
  const off = read();
  assert.ok(off.includes('Tiny Tin Crown') && off.includes('Wizard Hat') && off.includes('Archery Quiver'));
  const texts = () => ACHIEVEMENTS.filter((a) => a.id.startsWith('duchess')).map((a) => `${a.name} ${a.text}`).join(' ');
  assert.match(texts(), /Tin Crown.*Wizard Hat.*Archery Quiver/);
  seventh(t);
  const on = read();
  assert.ok(on.includes('Garland of Thyme') && on.includes('Mourning Ribbon') && on.includes('Iron Bell'));
  assert.doesNotMatch(texts(), /Tin|Wizard|Quiver|Lucky/);
  const by = (id: string) => DUCHESS_COSMETICS.find((c) => c.id === id)!;
  assert.ok(by('crown').unlocked({ duchessTaps: 5 }) && by('wizard').unlocked({ duchessLucky: true }) && by('quiver').unlocked({ duchessHay: true }));
  assert.ok(!by('crown').unlocked({ duchessTaps: 4 }) && !by('wizard').unlocked({}) && !by('quiver').unlocked({}));
});

test('one who owns any of her bought costumes is told once that they are being made anew; they stay owned, and are not worn meanwhile', (t) => {
  const m: { costumesTold?: true } = {};
  assert.equal(costumesAnew(m, () => false), undefined, 'none owned: nothing is said');
  assert.equal(m.costumesTold, undefined);
  assert.equal(costumesAnew(m, (e) => e === 'duchess_lantern'), COSTUMES_ANEW);
  assert.equal(costumesAnew(m, () => true), undefined, 'once');
  // (the mark outlives a save and a load)
  const kept = new Map<string, string>();
  const was = globalThis.localStorage;
  const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
  const meta = newMeta(1);
  meta.costumesTold = true;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store });
  t.after(() => Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: was }));
  saveMeta(meta);
  assert.equal(loadMeta(1).costumesTold, true);
  assert.equal(wornCostume('regalia'), 'none');
  assert.equal(wornCostume('quiver', { duchessHay: true }), 'quiver', 'what was earned is worn as ever');
  SEVENTH.on = false;
  t.after(() => void (SEVENTH.on = true));
  assert.equal(costumesAnew({}, () => true), undefined);
});

test('there is one of her: in a fight she is on the field for, the goat at the page’s edge stays away from the moment it is set up', () => {
  const set = (id: string) => {
    const m = newMeta(3);
    m.unlocked = ['knight', 'peasant', 'archer', 'cleric', 'wizard'];
    m.quests = { active: [], offers: [], done: [], won: [id] };
    const run = startQuestBattle(m, id, m.unlocked);
    assert.ok(run, id);
    return startStage(run!);
  };
  // (before the fight begins, when she has not yet joined it)
  assert.ok(onTheField(set('oldRoad')) && onTheField(set('hayInspection')));
  assert.ok(!onTheField(set('kennelFires')));
  const b = startBattle(5, ['knight']);
  assert.ok(!onTheField(b));
  assert.ok(onTheField({ ...b, duchess: true } as Battle));
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /this\.goat\.newFight\(\);\n[^\n]*\n\s*if \(onTheField\(this\.b\)\) this\.goat\.stayAway\(\);/);
  assert.match(main, /this\.goat\.out \|\| onTheField\(b\)/);
});

test('her chain goes out in a save code and comes back as it was: the heroes counted for the crown, the road lost, her bound and chosen', async () => {
  const m = newMeta(3);
  for (const id of [...EIDOLON_IDS, 'duchess']) bindEidolon(m, id);
  m.eidolons!.chosen = 'duchess';
  m.quests = { active: [], offers: [], done: [], pieces: ['goatRing', 'goatShoe', 'goatLetter', 'goatSword', 'goatCrown'], chains: { duchess: { part: 5, progress: 0, lost: 2, trialWon: true, bound: true } } };
  const half = newMeta(4);
  for (const id of EIDOLON_IDS) bindEidolon(half, id);
  half.quests = { active: [], offers: [], done: [], pieces: ['goatRing', 'goatShoe', 'goatLetter', 'goatSword'], chains: { duchess: { part: 4, progress: 3, roll: ['knight', 'archer', 'cleric'] } } };
  for (const keep of [m, half]) {
    const store = new Map<string, string>();
    const s = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    saveMeta(keep, s);
    const got = await decodeSave(await encodeSave(packSave(s, [...store.keys()])));
    assert.ok('pack' in got);
    store.clear();
    for (const [k, v] of Object.entries((got as { pack: { keys: Record<string, string> } }).pack.keys)) store.set(k, v);
    const back = loadMeta(keep.seed, s);
    assert.deepEqual(back.eidolons, keep.eidolons);
    assert.deepEqual(back.quests?.chains, keep.quests?.chains);
    assert.deepEqual(back.quests?.pieces, keep.quests?.pieces);
  }
});

test('she is drawn small on the board until she has come in, in her own story; after it, great. Looks alone', (t) => {
  t.after(() => void (GREAT.shown = false));
  const { sheet: small, hp, atk, def, moveMs, atkMs } = UNITS.duchess;
  assert.equal(small, UNITS.guestDuchess.sheet);
  assert.equal(UNITS.duchess.scale, UNITS.guestDuchess.scale);
  GREAT.shown = true;
  assert.equal(UNITS.duchess.sheet, 'duchess_beast');
  assert.deepEqual([UNITS.duchess.hp, UNITS.duchess.atk, UNITS.duchess.def, UNITS.duchess.moveMs, UNITS.duchess.atkMs], [hp, atk, def, moveMs, atkMs]);
  // (on the Old Road she is small to the end, and each fight has the sheet she is drawn in)
  assert.equal(UNITS.guestDuchess.sheet, small);
  const m = newMeta(3);
  m.unlocked = ['knight', 'peasant', 'archer', 'cleric', 'wizard'];
  m.quests = { active: [], offers: [], done: [], won: ['hayInspection'] };
  const run = startQuestBattle(m, 'hayInspection', m.unlocked)!;
  assert.ok(fightSheets(run).includes('duchess_beast'));
  GREAT.shown = false;
  assert.ok(fightSheets(run).includes(small));
  // (the page asks the save, at its start and as each fight is made)
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /GREAT\.shown = !!this\.meta && boundOf\(this\.meta\)\.includes\('duchess'\);/);
  assert.match(main, /private newBattle\(\): void \{\n\s*this\.herForm\(\);/);
});

test('a piece found under an auto-replay is owed: once each, in order, kept on the device, and shown by the notices, which wait for the camp with no card up', () => {
  const q: Notice[] = [];
  oweFound(q, [{ chain: 'duchess', part: 0 }]);
  oweFound(q, [{ chain: 'duchess', part: 0 }, { chain: 'duchess', part: 1 }]);
  assert.deepEqual(q, [{ kind: 'found', chain: 'duchess', part: 0 }, { kind: 'found', chain: 'duchess', part: 1 }]);
  assert.deepEqual(readNotices({ getItem: () => JSON.stringify([...q, { kind: 'found', chain: 3 }]) }), q);
  const first = nextNotice(q)!;
  assert.deepEqual(first, q[0]);
  assert.deepEqual(dropNotice(q, first), [q[1]]);
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /else if \(pieces\.length\) this\.notices\.owe\(\(q\) => oweFound\(q, pieces\)\);/);
});
