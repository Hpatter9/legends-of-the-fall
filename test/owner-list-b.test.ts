// OWNER-LIST B (docs/notes/owner-list-b.md): two systems off "for now", each behind one switch, their code and a save's data kept.
//   - The Nemesis War (`NEMESIS` in src/sim/nemesis.ts): "Get rid of nemesis and don't bring it back for now."
//   - The events between a run's waves (`RUN_EVENTS` in src/sim/events.ts): "The in run events need a revamp, remove for now."
// The systems' own rules are kept by their own tests, run with the switch on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NEMESIS, newWar, openWar, type RunNemesis, type War } from '../src/sim/nemesis';
import { RUN_EVENTS } from '../src/sim/events';
import { planRun } from '../src/sim/revenge';
import { duelOffer } from '../src/sim/duel';
import { endHunt, huntAhead } from '../src/sim/hunt';
import { endInformant, informantAhead } from '../src/sim/spare';
import { councilTurn } from '../src/sim/council';
import { musterOpen } from '../src/sim/muster';
import { armyRun, finish, loadRun, saveRun, startStage } from '../src/sim/run';
import { loadMeta, saveMeta, startedMeta, type Meta } from '../src/sim/meta';
import { settleRun } from '../src/sim/modes';
import { TUTORIALS, dueAtDeploy, dueOnPage, unreadTutorials, tutorialShown } from '../src/tutorialRules';
import { sceneList } from '../src/sim/sceneRules';

/** Both switches on for `f` (the systems as they were), then off again. */
function on<T>(f: () => T): T {
  NEMESIS.on = true;
  RUN_EVENTS.on = true;
  try {
    return f();
  } finally {
    NEMESIS.on = false;
    RUN_EVENTS.on = false;
  }
}

/** A captain of the Undead Legion standing as wave 15's boss, and a lieutenant in wave 5. */
const SNAP: RunNemesis = {
  members: [
    { id: 1, base: 'lichKing', name: 'Morrow', epithet: 'the Unburnt', rank: 'captain', boss: true, might: 4, scars: 0, traits: ['fireproof'], weak: ['dread:knight'] },
    { id: 2, base: 'spearman', name: 'Pell', epithet: 'the Cruel', rank: 'lieutenant', might: 2, scars: 0, traits: ['scarred'], weak: [] },
  ],
  waves: { '15': [1], '5': [2] },
};

/** A started save with the War open and a captain on its Council (as one played before the switch). */
function warSave(): Meta {
  const m = startedMeta(3);
  m.armies.undead = { waves: 15, best: 15, won: 15, clears: 1, stars: {} };
  on(() => openWar(m));
  m.war!.members.push({ id: 1, base: 'lichKing', army: 'undead', name: 'Morrow', epithet: 'the Unburnt', rank: 'captain', boss: true, loyalty: 60, might: 4, scars: 0, traits: ['fireproof'], weak: ['dread:knight'], known: [], memory: [], met: 3, lost: 0, born: 0 });
  m.war!.nextId = 2;
  return m;
}

test('both systems are off in the game', () => {
  assert.equal(NEMESIS.on, false);
  assert.equal(RUN_EVENTS.on, false);
});

test('the War off: no run plans its nemeses, and a wave meets plain foes, even a run saved with its nemeses planned', () => {
  const m = warSave();
  const run = armyRun(5, 'undead', undefined, undefined, 1);
  assert.equal(planRun(m, run), undefined);
  assert.ok(on(() => planRun(m, armyRun(5, 'undead', undefined, undefined, 1))), 'on, the same save plans them');
  // (a run saved before the switch, with its snapshot: its boss is the plain Lich King, its snapshot kept as it was)
  run.stage = 15;
  const plain = startStage(run);
  run.nemesis = structuredClone(SNAP);
  const off = startStage(run);
  const lich = (b: ReturnType<typeof startStage>) => b.units.find((u) => u.def === 'lichKing')!;
  assert.equal(lich(off).nem, undefined);
  assert.equal(lich(off).maxHp, lich(plain).maxHp);
  assert.ok(off.units.every((u) => u.nem === undefined));
  assert.deepEqual(run.nemesis, SNAP);
  assert.equal(on(() => lich(startStage(run)).nem?.id), 1, 'on, Morrow stands');
});

test('the War off: no duel, hunt, Informant, Council turn or Muster is offered', () => {
  const m = warSave();
  const run = armyRun(5, 'undead', undefined, undefined, 1);
  run.nemesis = structuredClone(SNAP);
  run.stage = 5;
  assert.equal(duelOffer(run), undefined);
  assert.equal(huntAhead({ nemesis: { ...SNAP, members: SNAP.members.map((s) => ({ ...s, hunted: true })) }, stage: 5 }), undefined);
  assert.equal(informantAhead(m, run), undefined);
  assert.equal(endHunt(m, { ...run, over: true }), undefined);
  assert.equal(endInformant(m, 'undead', 5), undefined);
  const before = JSON.stringify(m.war);
  assert.equal(councilTurn(m, 'visit', 20000), null);
  assert.equal(JSON.stringify(m.war), before, 'the Council took no turn');
  assert.equal(musterOpen(m.war), false);
});

test('the War off: a fight is noted nowhere in it, and a save past its gate does not open it; a save’s War round-trips untouched', () => {
  // (a fight settled: the War is as it was)
  const m = warSave();
  const before = JSON.stringify(m.war);
  const run = armyRun(5, 'undead', undefined, undefined, 1);
  const b = startStage(run);
  const fight = { won: true, stage: 1, stars: 3, battle: b, day: 20000 } as Parameters<typeof settleRun>[2];
  settleRun(m, run, fight);
  assert.equal(JSON.stringify(m.war), before);
  assert.equal((fight as { war?: unknown }).war, undefined);
  // (a save past the Undead Legion's first clear, with no War: none is made on load)
  const store: Record<string, string> = {};
  const past = startedMeta(2);
  past.armies.undead = { waves: 15, best: 15, won: 15, clears: 2, stars: {} };
  saveMeta(past, { setItem: (k, v) => void (store[k] = v) });
  assert.equal(loadMeta(1, { getItem: (k) => store[k] ?? null }).war, undefined);
  assert.deepEqual(on(() => loadMeta(1, { getItem: (k) => store[k] ?? null }).war), newWar(), 'on, it opens as before');
  // (a save with its War: read and written back as it was)
  const w = warSave();
  saveMeta(w, { setItem: (k, v) => void (store[k] = v) });
  const back = loadMeta(1, { getItem: (k) => store[k] ?? null });
  assert.deepEqual(back.war, w.war as War);
  // (a run's snapshot too)
  const r = armyRun(5, 'undead', undefined, undefined, 1);
  r.nemesis = structuredClone(SNAP);
  const rs: Record<string, string> = {};
  saveRun(r, { setItem: (k, v) => void (rs[k] = v) });
  assert.deepEqual(loadRun({ getItem: (k) => rs[k] ?? null })?.nemesis, SNAP);
});

test('the War off: its tutorials are neither told nor listed, and its end is not in the Scenes list unseen', () => {
  const war = TUTORIALS.filter((t) => t.war).map((t) => t.id).sort();
  assert.deepEqual(war, ['council', 'duels', 'hunts', 'nemesis', 'spare']);
  for (const t of TUTORIALS) assert.equal(tutorialShown(t), !t.war, t.id);
  const m = warSave();
  m.tutorials = [];
  m.war!.kneel = undefined;
  m.war!.trophies = 5;
  for (const page of ['council'] as const) assert.deepEqual(dueOnPage(m, page), []);
  assert.ok(!dueAtDeploy(m).some((id) => war.includes(id)));
  assert.ok(!unreadTutorials(m).some((id) => war.includes(id)));
  // (FIRST-HOUR-4: to read on the Tutorials page; no page raises it)
  assert.ok(on(() => unreadTutorials(m).includes('council')), 'on, the Council\'s is there to read');
  assert.ok(!sceneList(m).some((r) => r.id === 'warEnd'));
});

test('the events off: a won wave goes straight on to the next, with no card; on, the same waves bring theirs', () => {
  const cards = (seed: number) => {
    const run = armyRun(seed, 'orcs', undefined, undefined, 1);
    const out: (string | undefined)[] = [];
    for (let i = 0; i < 8; i++) {
      finish(run, true);
      out.push(run.event?.kind);
      run.event = undefined;
    }
    return out;
  };
  for (const seed of [1, 2, 3, 4]) {
    assert.ok(cards(seed).every((k) => k === undefined), `seed ${seed}`);
    assert.ok(on(() => cards(seed)).some((k) => k !== undefined), `on, seed ${seed} has its cards`);
  }
});

test('the page: nothing points at the War while it is off', () => {
  const home = readFileSync('src/home.ts', 'utf8');
  assert.match(home, /const war = NEMESIS\.on \? m\.war : undefined;\n {4}this\.camp\.councilSlot\.hidden = !war;/);
  assert.match(home, /openCouncil\(tab\?: [^)]*\): void \{\n {4}if \(!NEMESIS\.on\) return;/);
  assert.match(home, /if \(!NEMESIS\.on\) return;\n {4}if \(!\$\('home'\)/, 'no kneeling or plot card');
  assert.match(readFileSync('src/settings.ts', 'utf8'), /\.\.\.\(NEMESIS\.on \? \[cutRow\(s\.nemesisCut\)\] : \[\]\)/);
  assert.match(readFileSync('src/tutorialView.ts', 'utf8'), /pick\(t\) && tutorialShown\(t\)/);
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /const pair = NEMESIS\.on \? this\.meta\.war\?\.vengeance\?\.\[0\] : undefined;/);
  assert.match(main, /if \(NEMESIS\.on && this\.meta\.war\?\.end\) void this\.queueScene/);
  assert.match(main, /const rn = NEMESIS\.on \? this\.run\.nemesis : undefined;/);
});
