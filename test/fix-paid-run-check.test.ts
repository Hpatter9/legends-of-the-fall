// FIX-PAID: a look at the run in hand (after a raven is sent, for an achievement) is not a settled fight. The page handed the run to
// `settleRun` as a lost fight: between two waves that wrote a lost, empty wave into the run's record, so a clear asked for with no hero
// falling was spoilt by a raven; after a run's end it counted the end again. `checkRun` checks the achievements and changes nothing else.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startedMeta } from '../src/sim/meta';
import { checkRun, settleRun } from '../src/sim/modes';
import { goalGain, logWave, type QuestFight } from '../src/sim/quests';
import { armyRun } from '../src/sim/run';
import { ARMIES } from '../src/sim/armies';

const fight = (over: Partial<QuestFight>): QuestFight => ({ won: true, waves: 1, boss: false, heroes: ['knight', 'archer', 'wizard'], flawless: true, kills: [], dailyCleared: false, mode: 'army', army: ARMIES[0].id, tier: 1, spells: [], ults: [], ...over });

test('a look at the run between two waves leaves the run, its record and the quests as they were', () => {
  const m = startedMeta(7);
  const run = armyRun(11, ARMIES[0].id);
  logWave(run, fight({ stage: 1 }));
  run.stage = 2;
  const before = JSON.stringify({ run, quests: m.quests, rest: m.rest, war: m.war });
  for (let i = 0; i < 5; i++) checkRun(m, run);
  assert.equal(JSON.stringify({ run, quests: m.quests, rest: m.rest, war: m.war }), before);
  // (and the next wave, fought clean, still reads as clean)
  const next = logWave(run, fight({ stage: 2 }));
  assert.ok(next.log!.every((w) => w.fl), 'no wave of the record is marked with a fall');
});

test('the old way did spoil it: a lost fight settled with no battle marks the wave ahead as one with a fall', () => {
  // (this is what `settleRun` does when it is handed a run to look at; it holds the reason the page must not ask it)
  const m = startedMeta(7);
  const run = armyRun(11, ARMIES[0].id);
  logWave(run, fight({ stage: 1 }));
  run.stage = 2;
  settleRun(m, run, { won: false, stage: run.stage, stars: 0 });
  const next = logWave(run, fight({ stage: 2 }));
  assert.equal(next.log![1].fl, false);
  assert.equal(goalGain({ kind: 'clearArmy', n: 1, flawless: true } as never, { ...next, cleared: true } as QuestFight), 0);
});

test('the page looks at the run with checkRun after a raven, and settles a run only where a fight ends', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  assert.equal(main.match(/settleRun\(this\.meta/g)?.length, 1, 'one settle: the fight\'s end');
  assert.ok(main.includes('toastAchievements(checkRun(this.meta, this.run))'));
});
