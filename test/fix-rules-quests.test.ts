// FIX-RULES (quests): a clear asked for a certain way is held to every wave of the clear (`clearLog.ts`, `logWave`, `wholeMet`), a
// streak that asks an amount a day counts the day only when the amount is met, and the Chain of Eleven counts any army's boss. With the
// old shapes: a run saved before the record was kept, a run under way when the game updates, a quest under way in an old save.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLEAR_LOG_MAX, readClearLog, type WaveFacts } from '../src/sim/clearLog';
import { startedMeta, type Meta } from '../src/sim/meta';
import { QUESTS, questById, type Cond, type Goal } from '../src/sim/questData';
import { goalGain, handIn, isDone, logWave, noteQuests, readQuest, readQuests, takeQuest, tickQuests, wholeMet, type QuestFight } from '../src/sim/quests';
import { walkOn } from '../src/sim/road';
import { armyRun, catalogueRun, type Run } from '../src/sim/run';
import { settleRun } from '../src/sim/modes';
import { siteBenefit } from '../src/castleTab';
import { SCENES } from '../src/sim/sceneScripts';
import { TUTORIALS } from '../src/tutorialRules';
import { D, DEPLOY_ROWS, standable, tileAt } from '../src/sim/board';
import { place, startBattle, type Battle } from '../src/sim/battle';

const fight = (over: Partial<QuestFight>): QuestFight => ({ won: true, waves: 1, boss: false, heroes: ['knight', 'archer', 'wizard'], flawless: true, kills: [], dailyCleared: false, mode: 'army', army: 'beasts', tier: 1, spells: [], ults: [], ...over });
/** A run of `n` waves, each as `wave(i)` says (from 1), the last one clearing it: the settled fight of its last wave, the record on it. */
function clearOf(n: number, wave: (i: number) => Partial<QuestFight> = () => ({}), run: Run = {} as Run): QuestFight {
  let f = fight({});
  for (let i = 1; i <= n; i++) f = logWave(run, fight({ stage: i, ...(i === n ? { cleared: true, boss: true } : {}), ...wave(i) }));
  return f;
}
const goalOf = (id: string): Goal => questById(id)!.goal;
/** A save with one quest up and read. */
function withQuest(id: string, day = 20260101): Meta {
  const m = startedMeta(11);
  m.quests = { active: [], offers: [{ id, giver: questById(id)!.giver, day }], done: [], day };
  assert.ok(takeQuest(m, id, day) && readQuest(m, id, day), id);
  return m;
}

test('a flawless clear fails if a hero fell, or a life raised one, in any wave of it', () => {
  const g = goalOf('harvestClear'); // (Clear the Beast Packs on Hard with no hero falling)
  assert.equal(goalGain(g, clearOf(15)), 1, 'fifteen clean waves');
  for (const at of [1, 7, 14, 15]) assert.equal(goalGain(g, clearOf(15, (i) => (i === at ? { flawless: false } : {}))), 0, `a fall in wave ${at}`);
  // (`flawless` is false for a hero a life raised: `questFightOf` reads `lifeRises`; the record keeps that)
  const run = {} as Run;
  clearOf(15, (i) => (i === 3 ? { flawless: false } : {}), run);
  assert.equal(run.clearLog!.length, 15);
  assert.equal(run.clearLog![2].fl, false);
});

test('every rider of a clear is asked of every wave: how many fought, who, the spells, the ultimates, the levels', () => {
  const all = (c: Cond, wave: (i: number) => Partial<QuestFight>): number => goalGain({ kind: 'clearArmy', n: 1, ...c }, clearOf(15, wave));
  const bad = (over: Partial<QuestFight>) => (i: number) => (i === 4 ? over : {});
  // (exactly three, at most three: a fourth hero in wave 4 spoils it)
  assert.equal(all({ exactly: 3 }, () => ({})), 1);
  assert.equal(all({ exactly: 3 }, bad({ heroes: ['knight', 'archer', 'wizard', 'cleric'] })), 0);
  assert.equal(all({ exactly: 3 }, bad({ heroes: ['knight', 'archer'] })), 0);
  assert.equal(all({ most: 3 }, bad({ heroes: ['knight', 'archer'] })), 1);
  assert.equal(all({ most: 3 }, bad({ heroes: ['knight', 'archer', 'wizard', 'cleric'] })), 0);
  // (no spell, only some spells, no ultimate)
  assert.equal(all({ noSpells: true }, bad({ spells: ['heal'] })), 0);
  assert.equal(all({ noSpells: true }, () => ({})), 1);
  assert.equal(all({ spellsOnly: ['heal'] }, () => ({ spells: ['heal', 'heal'] })), 1);
  assert.equal(all({ spellsOnly: ['heal'] }, (i) => ({ spells: i === 4 ? ['heal', 'meteor'] : ['heal'] })), 0);
  assert.equal(all({ noUlts: true }, bad({ ults: ['knight'] })), 0);
  // (a hero who must be there, heroes who must not, only a trait)
  assert.equal(all({ with: { heroes: ['wizard'] } }, () => ({})), 1);
  assert.equal(all({ with: { heroes: ['wizard'] } }, bad({ heroes: ['knight', 'archer'] })), 0);
  assert.equal(all({ without: ['cleric'] }, bad({ heroes: ['knight', 'cleric'] })), 0);
  assert.equal(all({ all: ['knight', 'archer'] }, bad({ heroes: ['knight', 'wizard'] })), 0);
  assert.equal(all({ only: { heroes: ['knight', 'archer', 'wizard'] } }, bad({ heroes: ['knight', 'cleric'] })), 0);
  // (a level cap, and the best hero sitting out)
  assert.equal(all({ levelCap: 20 }, () => ({ levels: { knight: 20, archer: 5, wizard: 1 } })), 1);
  assert.equal(all({ levelCap: 20 }, (i) => ({ levels: { knight: i === 4 ? 21 : 20 } })), 0);
  assert.equal(all({ benchBest: true }, () => ({ best: 'cleric' })), 1);
  assert.equal(all({ benchBest: true }, (i) => ({ best: i === 4 ? 'knight' : 'cleric' })), 0);
  // (the riders of one fight stay the last fight's: its time, a hero left low)
  assert.equal(all({ quick: 60 }, (i) => ({ secs: i === 15 ? 50 : 300 })), 1);
});

test('the quests on the board that ask a clear a certain way are held to the whole of it', () => {
  // (each: a clean clear counts, and the same clear with its rider broken in wave 2 does not)
  const cases: [string, Partial<QuestFight>, Partial<QuestFight>][] = [
    ['glassBloom', { army: 'wildwood' }, { flawless: false }],
    ['winterSpring', { army: 'beasts', tier: 2 }, { flawless: false }],
    ['choirCoda', { army: 'golems', hearts: 0 }, { flawless: false }],
    ['hardNewsForge', { army: 'golems', hearts: 0 }, { flawless: false }],
    ['edmundVerdict', { tier: 2, heroes: ['tyrant', 'knight'], hearts: 0 }, { heroes: ['knight'] }],
    ['provThinLine', {}, { heroes: ['knight', 'archer', 'wizard', 'cleric'] }],
    ['provIronDiscipline', { army: 'labyrinth', hearts: 0 }, { spells: ['meteor'] }],
    ['provIronDiscipline', { army: 'labyrinth', hearts: 0 }, { heroes: ['knight', 'archer', 'wizard', 'cleric', 'peasant'] }],
  ];
  for (const [id, base, spoil] of cases) {
    const g = goalOf(id);
    assert.equal(g.kind, 'clearArmy', id);
    assert.equal(goalGain(g, clearOf(15, () => base)), 1, `${id}: clean`);
    assert.equal(goalGain(g, clearOf(15, (i) => (i === 2 ? { ...base, ...spoil } : base))), 0, `${id}: spoilt in wave 2`);
  }
  // (the wedding's procession: the Labyrinth cleared with no spell in any wave)
  const proc = goalOf('weddingProcession');
  assert.equal(goalGain(proc, clearOf(15, (i) => ({ army: 'labyrinth', tier: 0, ...(i === 9 ? { spells: ['heal'] } : {}) }))), 0);
  // (a clear with no rider counts as it did, record or none)
  assert.equal(goalGain({ kind: 'clearArmy', n: 1, army: 'beasts' }, clearOf(15, (i) => (i === 2 ? { flawless: false, spells: ['heal'] } : {}))), 1);
});

test('the Long Road: a stretch cleared with the heroes its army is weak to is held to every stage; walking on starts the record again', () => {
  const g = goalOf('roadKnowTheEnemy'); // (three heroes of a class the stretch's army is weak to)
  const run = { mode: { kind: 'road', leg: 1 } } as unknown as Run;
  const stretch = (weakAt: (i: number) => number): QuestFight => clearOf(10, (i) => ({ mode: 'road', army: undefined, weak: weakAt(i) }), run);
  assert.equal(goalGain(g, stretch(() => 3)), 1);
  walkOn(run);
  assert.equal(run.clearLog, undefined, 'the next stretch has its own record');
  assert.equal(goalGain(g, stretch((i) => (i === 10 ? 3 : 0))), 0, 'the right heroes only at the last stage');
  walkOn(run);
  // (a stretch's falls are forgotten with it: the next one is judged by its own stages)
  assert.equal(goalGain(g, stretch(() => 3)), 1);
});

test('a run saved before the record was kept is judged by its last wave, as it always was; a run under way at the update too', () => {
  const g = goalOf('harvestClear');
  const last = fight({ stage: 15, cleared: true, boss: true });
  // (no record at all: the old rule, so nothing under way is lost)
  assert.equal(goalGain(g, last), 1);
  assert.equal(goalGain(g, fight({ stage: 15, cleared: true, boss: true, flawless: false })), 0);
  assert.ok(wholeMet(g as Cond, last));
  // (a run at wave 9 when the game updates: its next waves begin no record, since a record that began at wave 9 would say nothing of 1 to 8)
  const run = {} as Run;
  for (let i = 9; i <= 15; i++) {
    const f = logWave(run, fight({ stage: i, flawless: i !== 12, ...(i === 15 ? { cleared: true, boss: true } : {}) }));
    assert.equal(f.log, undefined);
    if (i === 15) assert.equal(goalGain(g, f), 1, 'the last wave alone, as before');
  }
  assert.equal(run.clearLog, undefined);
  // (the run after it, begun at wave 1, is held to the whole clear)
  assert.equal(goalGain(g, clearOf(15, (i) => (i === 12 ? { flawless: false } : {}))), 0);
  // (the daily and a quest battle keep no record: no clear goal reads them)
  for (const mode of ['daily', undefined] as const) assert.equal(logWave({} as Run, fight({ stage: 1, mode })).log, undefined);
});

test('a wave noted twice is kept once, and a fall in either telling stands', () => {
  const run = {} as Run;
  logWave(run, fight({ stage: 1, flawless: false }));
  logWave(run, fight({ stage: 1, flawless: true }));
  assert.equal(run.clearLog!.length, 1);
  assert.equal(run.clearLog![0].fl, false);
  // (and the record never grows past its most)
  for (let i = 2; i < CLEAR_LOG_MAX + 20; i++) logWave(run, fight({ stage: i }));
  assert.equal(run.clearLog!.length, CLEAR_LOG_MAX);
});

test("a saved run's record is read safely: a sane one kept, an odd one dropped (and the run judged by its last wave)", () => {
  const good: WaveFacts[] = [{ s: 1, h: ['knight'], fl: true }, { s: 2, h: ['knight', 'archer'], fl: false, sp: ['heal'], ul: 2, lv: 30, bi: true, wk: 1 }];
  assert.deepEqual(readClearLog(JSON.parse(JSON.stringify(good))), good);
  for (const odd of [null, 'x', {}, [], [{ s: 2, h: ['knight'], fl: true }], [{ s: 1, h: 'knight', fl: true }], [{ s: 1, h: ['knight'] }], [{ s: 1, h: [3], fl: true }], [{ s: 1, h: [], fl: true, ul: -1 }], [{ s: 1, h: [], fl: true, sp: 'heal' }], Array.from({ length: CLEAR_LOG_MAX + 1 }, (_, i) => ({ s: i + 1, h: [], fl: true }))]) assert.equal(readClearLog(odd), undefined, JSON.stringify(odd).slice(0, 60));
  // (through the run's own loader)
  const base = { seed: 1, gold: 0, stage: 3, summons: 0, roster: [], nextId: 1, squad: [], over: false, best: 3, pool: [], relicBook: 99 };
  const kept = catalogueRun({ ...base, clearLog: JSON.parse(JSON.stringify(good)) } as unknown as Run);
  assert.deepEqual(kept.clearLog, good);
  const dropped = catalogueRun({ ...base, clearLog: [{ s: 4, h: ['knight'], fl: true }] } as unknown as Run);
  assert.equal(dropped.clearLog, undefined);
  const none = catalogueRun({ ...base } as unknown as Run);
  assert.equal(none.clearLog, undefined, 'an old run gains none on load');
});

test('a quest under way in an old save counts on, is done once and is paid once', () => {
  // (Red Harvest IV, read before the update, its run begun after it: a clean clear completes it; a second clear adds nothing; one pay)
  const m = withQuest('harvestClear');
  const crowns = m.crowns;
  assert.deepEqual(noteQuests(m, clearOf(15, (i) => (i === 5 ? { flawless: false } : {}))), [], 'a spoilt clear');
  assert.equal(m.quests!.active[0].progress, 0);
  assert.deepEqual(noteQuests(m, clearOf(15)), ['harvestClear']);
  assert.deepEqual(noteQuests(m, clearOf(15)), [], 'done already');
  assert.ok(handIn(m, 'harvestClear', 20260102));
  assert.ok(m.crowns > crowns);
  const after = m.crowns;
  assert.equal(handIn(m, 'harvestClear', 20260102), false, 'never twice');
  assert.equal(m.crowns, after);
  // (a quest done before the update stays done through a save and a load: its count is not asked again)
  const d = withQuest('harvestClear');
  d.quests!.active[0].progress = 1;
  const back = readQuests(JSON.parse(JSON.stringify(d.quests)))!;
  assert.ok(isDone(back.active[0]));
});

test('a streak that asks an amount a day counts the day only when the amount is met', () => {
  const q = questById('knockingCellar')!;
  assert.equal(q.streak, 3);
  assert.equal(q.goal.n, 80);
  const m = withQuest('knockingCellar');
  const a = () => m.quests!.active[0];
  const day = (date: number, ...kills: number[]) => kills.forEach((k) => noteQuests(m, fight({ mode: 'daily', army: undefined, tier: 0, kills: Array.from({ length: k }, () => 'orcGrunt') }), date));
  day(20260101, 30, 49);
  assert.equal(a().progress, 0, '79 is not 80');
  assert.equal(a().dayGot, 79);
  day(20260101, 1);
  assert.equal(a().progress, 1, 'the 80th foe makes the day');
  assert.equal(a().dayGot, undefined);
  day(20260101, 200);
  assert.equal(a().progress, 1, 'a day counts once');
  // (the next day short: the streak stands until the day is missed, `tickQuests`, and what the short day had is not carried over)
  day(20260102, 79);
  assert.equal(a().progress, 1);
  day(20260103, 1);
  assert.equal(a().dayGot, 1, 'a new day starts from nothing');
  tickQuests(m, 20260104);
  assert.equal(a().progress, 0, 'a day missed breaks the streak');
  day(20260104, 80);
  day(20260105, 80);
  assert.equal(a().progress, 2);
  day(20260106, 40, 40);
  assert.ok(isDone(a()));
  // (the day under way is kept through a save and a load; an old save's streak, with no day under way, reads as it did)
  const n = withQuest('knockingCellar');
  noteQuests(n, fight({ mode: 'daily', army: undefined, tier: 0, kills: Array.from({ length: 50 }, () => 'orcGrunt') }), 20260101);
  const back = readQuests(JSON.parse(JSON.stringify(n.quests)))!.active[0];
  assert.equal(back.dayOn, 20260101);
  assert.equal(back.dayGot, 50);
  const old = readQuests({ active: [{ id: 'knockingCellar', progress: 2, took: 20260101, v: 1, streakDay: 20260102 }], offers: [], done: [], board: ['knockingCellar'] })!.active[0];
  assert.deepEqual({ p: old.progress, d: old.streakDay, on: old.dayOn }, { p: 2, d: 20260102, on: undefined }, 'two days won under the old count are kept');
});

test('a streak of one a day counts as it did: every "n days running" paper is one count a day', () => {
  for (const q of QUESTS) {
    if (!q.streak) continue;
    // (the amount a day is the goal's own count; only the Cellar asks more than one)
    assert.ok(q.goal.n === 1 || q.id === 'knockingCellar', `${q.id}: ${q.goal.n} a day`);
  }
  const m = withQuest('musterDaily');
  for (const date of [20260101, 20260102, 20260103]) noteQuests(m, fight({ mode: 'daily', dailyCleared: true }), date);
  assert.ok(isDone(m.quests!.active[0]), 'three dailies on three days');
  // (an old save two days into it keeps its two days)
  const old = readQuests({ active: [{ id: 'musterDaily', progress: 2, took: 20260101, v: 1, streakDay: 20260102 }], offers: [], done: [], board: ['musterDaily'] })!;
  assert.equal(old.active[0].progress, 2);
});

test('the Chain of Eleven counts a boss of any army on Hard, with no ultimate fired', () => {
  const q = questById('keysLast')!;
  assert.match(q.text, /4 bosses of any army on Hard/);
  const g = q.goal as Goal & Cond;
  assert.equal(g.boss, undefined);
  const boss = (over: Partial<QuestFight>): number => goalGain(g, fight({ boss: true, army: 'yokai', bosses: ['oniKing'], ...over }));
  assert.equal(boss({}), 1);
  assert.equal(boss({ army: 'wildwood', bosses: ['forestBoss2'] }), 1, 'a mid-boss is a boss');
  assert.equal(boss({ tier: 0 }), 0, 'on Hard');
  assert.equal(boss({ ults: ['knight'] }), 0, 'no ultimate');
  assert.equal(boss({ boss: false }), 0);
  assert.equal(boss({ mode: 'road' }), 0, 'an army');
  // (an old save three bosses in keeps its three, and the fourth can now be any)
  const m = withQuest('keysLast');
  m.quests!.active[0].progress = 3;
  const back = readQuests(JSON.parse(JSON.stringify(m.quests)))!;
  m.quests = back;
  assert.deepEqual(noteQuests(m, fight({ boss: true, army: 'golems', bosses: ['forgeTitan'] })), ['keysLast']);
});

/** A settled battle of these heroes (as `quests.test.ts` makes one): won, `fell` of them down. */
function battle(kinds: string[], fell = 0): Battle {
  const b = startBattle(4, 'orcs');
  const spots: [number, number][] = [];
  for (let v = D - DEPLOY_ROWS; v < D; v++) for (let u = 0; u < b.board.w; u++) if (standable(tileAt(b.board, u, v))) spots.push([u, v]);
  kinds.forEach((k, i) => assert.ok(place(b, k, ...spots[(i * 3) % spots.length], i + 1), `place ${k}`));
  b.units.filter((u) => u.side === 'hero').slice(0, fell).forEach((u) => (u.alive = false));
  b.units.filter((u) => u.side === 'foe').forEach((u) => (u.alive = false));
  b.phase = 'won';
  return b;
}

test("the game's own settle writes the record: an army run's waves from its first, a fall kept, a run under way at the update given none", () => {
  const m = startedMeta(21);
  const run = armyRun(5, 'orcs');
  settleRun(m, run, { won: true, stage: 1, stars: 3, battle: battle(['knight', 'archer']) });
  settleRun(m, run, { won: true, stage: 2, stars: 2, battle: battle(['knight', 'archer', 'wizard'], 1) });
  assert.deepEqual(run.clearLog!.map((e) => [e.s, e.h.length, e.fl]), [[1, 2, true], [2, 3, false]]);
  // (a hero a life raised stands at the end, and fell all the same)
  const risen = battle(['knight', 'archer']);
  risen.units.find((u) => u.side === 'hero')!.lifeRises = 1;
  settleRun(m, run, { won: true, stage: 3, stars: 2, battle: risen });
  assert.equal(run.clearLog![2].fl, false);
  // (the record goes through a save and a load with the run)
  const back = catalogueRun(JSON.parse(JSON.stringify(run)) as Run);
  assert.deepEqual(back.clearLog, run.clearLog);
  // (a run already at wave 6 when the game updates: settled on, it keeps no record)
  const old = armyRun(6, 'orcs');
  old.stage = 6;
  settleRun(m, old, { won: true, stage: 6, stars: 3, battle: battle(['knight']) });
  assert.equal(old.clearLog, undefined);
});

test("the Chapel's and the Reliquary's words tell what the buildings are now", () => {
  // (the Mage Tower opens the spells; the Chapel gives its rooms, from level 2)
  for (const level of [0, 1, 2, 3]) assert.ok(!/spell/i.test(siteBenefit('chapel', level)), siteBenefit('chapel', level));
  const tip = TUTORIALS.find((t) => t.id === 'chapel')!;
  assert.ok(!/spell|chooses/i.test(tip.lines.join(' ')) && /Vigil shields/.test(tip.lines.join(' ')));
  // (the Reliquary's build scene: no word of the Armoury it stood in for, its id kept)
  const scene = SCENES['castle:armoury'];
  const words = [scene.title, scene.blurb, ...scene.shots.flatMap((sh) => [sh.caption ?? '', ...(sh.lines ?? []).map((l) => l.text)])].join(' ');
  assert.ok(/Reliquary/.test(words) && /dragonfire glass/.test(words));
  assert.ok(!/armoury|halberd|claymore|\bpeg\b/i.test(words), words);
});
