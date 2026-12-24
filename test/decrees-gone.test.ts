// DECREES-GONE (docs/notes/decrees-gone.md; the owner: "Remove the decree spell."): no ruler has a Decree, nothing in the game names one, the
// king's spare mana goes back to his bar in every fight, and a save from before loads with everything it had earned.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { bareBoard } from './bare';
import { startBattle } from '../src/sim/battle';
import { castSpell, fillMana, MANA_MAX, SPELLS } from '../src/sim/spells';
import { SCHOOL_IDS, SCHOOLS } from '../src/sim/schools';
import { armyRun } from '../src/sim/run';
import { loadRun } from '../src/sim/run';
import { loadMeta, newMeta } from '../src/sim/meta';
import { KEPT_IDS, keptRule, ranksOf } from '../src/sim/keptRelics';
import { loadoutOf } from '../src/sim/keptCollection';
import { TUTORIALS } from '../src/tutorialRules';
import { replayLog } from '../src/sim/orders';

/** The store a load reads. */
const store = (o: Record<string, unknown>) => ({ getItem: (k: string) => (k in o ? JSON.stringify(o[k]) : null), setItem: () => undefined, removeItem: () => undefined }) as unknown as Storage;

test('nothing a player can read names a Decree: no source file does, but the past updates, the notes on old balance and the Tyrant\'s ability', () => {
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.(ts|css|html|js)$/.test(e.name) ? [`${dir}/${e.name}`] : []));
  const left = walk('src').filter((f) => f !== 'src/updates.ts').flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => /decree/i.test(l.replace("'Iron Decree'", '').replace(/\/\/.*$/, '').replace(/^\s*(\/?\*).*$/, ''))).map((l) => `${f}: ${l.trim().slice(0, 90)}`));
  assert.deepEqual(left, []);
  assert.ok(!existsSync('src/sim/decrees.ts'));
  for (const id of SCHOOL_IDS) assert.ok(!('decree' in SCHOOLS[id]), id);
  for (const id of KEPT_IDS) for (let r = 1; r <= ranksOf(id); r++) assert.ok(!/Decree/.test(keptRule(id, r)), id);
  assert.ok(!TUTORIALS.some((t) => t.id === 'decree'));
});

test('mana that will not fit is kept behind the bar, and a cast draws it back in', () => {
  const b = startBattle(3);
  bareBoard(b);
  b.phase = 'fight';
  b.spells.mana = MANA_MAX;
  for (let i = 0; i < 60; i++) fillMana(b);
  const kept = b.spells.spill!;
  assert.ok(Math.abs(kept - 3) < 1e-6, `six seconds' mana kept (${kept})`);
  assert.ok(castSpell(b, 'meteor', 3, 3));
  fillMana(b);
  assert.ok(Math.abs(b.spells.mana - Math.min(MANA_MAX, MANA_MAX - SPELLS.meteor.cost + kept + 0.05)) < 1e-6);
});

test('a save from before loads whole: its read tutorials, its Horn and its Crown, and a run saved with a Decree on its fight', () => {
  const m = newMeta(5);
  const raw = { ...m, crowns: 321, tutorials: ['pause', 'decree'], castle: { ...m.castle, armoury: 1 }, reliquary: { ranks: { heraldHorn: 3, firstCrown: 1 }, shards: { heraldHorn: 2 }, set: ['heraldHorn', 'firstCrown'], pulls: 4, draws: 4, seen: { heraldHorn: 3, firstCrown: 1 } } };
  const back = loadMeta(5, store({ 'legends.meta': raw }));
  assert.equal(back.crowns, 321);
  assert.deepEqual(back.tutorials, ['pause', 'decree']);
  assert.deepEqual(loadoutOf(back), [{ id: 'heraldHorn', rank: 3 }, { id: 'firstCrown', rank: 1 }]);
  const run = armyRun(7, 'orcs', ['knight', 'archer']);
  run.stage = 3;
  const was = { ...run, spells: { decree: { id: 'standFast', fill: 8, used: false } }, decree: { id: 'standFast', fill: 8, used: false } };
  const got = loadRun(store({ 'legends.run': was }));
  assert.ok(got, 'the run is read');
  assert.equal(got!.stage, 3);
  // (and a log kept with a Decree in it plays on without one)
  const b = startBattle(3);
  b.phase = 'fight';
  assert.doesNotThrow(() => replayLog(b, [{ t: b.t, kind: 'decree' } as never]));
});
