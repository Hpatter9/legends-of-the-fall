// FIX-SAVES (docs/notes/fix-saves.md): saves written by older versions of the game, made by those versions' own code out of the git
// history (`tools/fix-saves/old-saves.mjs`, test/fixtures/fix-saves/<version>.json: a new keep, a keep past the starter pick with some
// progress, the old starting five's keep, and a run at wave 1). Each loads today as the keep it was, is settled once, and loading it
// again, or loading it half-way through its settling, pays nothing a second time and loses nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { loadMeta, saveMeta, type Meta } from '../src/sim/meta';
import { loadRun, loadSlot } from '../src/sim/run';
import { ALL_HEROES } from '../src/sim/units';
import { loadAsPage, store } from './fixSavesLib';

const DIR = 'test/fixtures/fix-saves';
interface Old {
  version: string;
  fresh?: Record<string, unknown>;
  picked?: Record<string, unknown>;
  started?: Record<string, unknown>;
  run?: Record<string, unknown>;
}
const olds = readdirSync(DIR)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')) as Old)
  .sort((a, b) => Number(a.version.split('.')[1]) - Number(b.version.split('.')[1]));

/** What of a keep must never be paid twice or lost between two loads. */
const worth = (m: Meta) => ({
  crowns: m.crowns,
  stones: m.stones,
  unlocked: [...m.unlocked].sort(),
  shards: m.shards,
  xp: m.xp,
  stash: m.stash.length,
  caches: m.caches ?? 0,
  ores: m.ores ?? null,
  tomes: m.tomes ?? null,
  castle: m.castle,
  king: m.king?.xp ?? 0,
  relics: m.reliquary?.ranks ?? null,
  achievements: [...m.achievements].sort(),
  claimed: [...(m.claimed ?? [])].sort(),
  armies: m.armies,
  keep: m.keep ?? null,
  spells: m.spellbook,
  // (the king's level and what it owns; a count of nought is written or left out, which is the same thing)
  kings: { ...(m.king ?? {}), bonus: m.king?.bonus ?? 0 },
  talents: m.talents ?? null,
  opened: m.opened,
  quests: m.quests ?? null,
  hall: m.hallSets ?? null,
});

test('there are old saves to load, from the game’s first weeks to today', () => {
  assert.ok(olds.length >= 20, `${olds.length} versions`);
  assert.ok(Number(olds[0].version.split('.')[1]) < 60 && Number(olds[olds.length - 1].version.split('.')[1]) >= 791);
});

for (const old of olds)
  for (const which of ['fresh', 'picked', 'started'] as const) {
    const save = old[which];
    if (!save) continue;
    test(`${old.version}'s ${which} keep loads as itself, is settled once, and a second load changes nothing`, () => {
      const text = JSON.stringify(save);
      const first = loadAsPage(text, old.run ? { 'legends.run': JSON.stringify(old.run) } : {});
      assert.equal(first.unreadable, false, 'read as a keep');
      // (nothing it had is gone: every hero still in the game, its crowns at least, its XP and shards for those heroes)
      for (const k of (save.unlocked as string[]) ?? []) if (ALL_HEROES.includes(k)) assert.ok(first.m.unlocked.includes(k), `${k} kept`);
      assert.ok(first.m.crowns >= (save.crowns as number), `crowns ${first.m.crowns} from ${String(save.crowns)}`);
      if (typeof save.stones === 'number') assert.ok((first.m.stones ?? 0) >= save.stones, 'stones');
      for (const [k, n] of Object.entries((save.xp as Record<string, number>) ?? {})) if (ALL_HEROES.includes(k)) assert.ok((first.m.xp[k] ?? 0) >= n, `${k}'s XP`);
      for (const [k, n] of Object.entries((save.shards as Record<string, number>) ?? {})) if (ALL_HEROES.includes(k) && n > 0) assert.ok((first.m.shards[k] ?? 0) >= n, `${k}'s shards`);
      // (the page's told-once notes, shown and dropped as the page does, then saved)
      const told = (m: Meta) => {
        for (const k of ['lecternPaid', 'stoneGift', 'gearGone', 'assaultGone', 'standGone', 'calamityGone', 'trialGone'] as const) delete (m as unknown as Record<string, unknown>)[k];
      };
      told(first.m);
      saveMeta(first.m, first.s);
      const after = worth(first.m);
      // (a second load, and a third: the same keep)
      let textNow = first.s.data.get('legends.meta')!;
      for (let i = 0; i < 2; i++) {
        const again = loadAsPage(textNow, Object.fromEntries([...first.s.data].filter(([k]) => k !== 'legends.meta')));
        assert.equal(again.unreadable, false);
        told(again.m);
        assert.deepEqual(worth(again.m), after, `load ${i + 2}`);
        saveMeta(again.m, again.s);
        textNow = again.s.data.get('legends.meta')!;
      }
      // (half-way: the page closed after the keep was read and first saved, before any note was shown or dropped: the next load pays the
      // same, once)
      const half = store({ 'legends.meta': text, ...(old.run ? { 'legends.run': JSON.stringify(old.run) } : {}) });
      saveMeta(loadMeta(99, half), half);
      const resumed = loadAsPage(half.data.get('legends.meta')!, Object.fromEntries([...half.data].filter(([k]) => k !== 'legends.meta')));
      told(resumed.m);
      assert.deepEqual(worth(resumed.m), after, 'a load cut short, then carried on');
    });
  }

for (const old of olds) {
  if (!old.run) continue;
  test(`${old.version}'s run at wave 1 is carried on or quietly dropped, never taken for damage`, () => {
    const s = store({ 'legends.run': JSON.stringify(old.run) });
    let damaged = false;
    const r = loadRun(s, () => (damaged = true));
    assert.equal(damaged, false);
    if (r) {
      assert.ok(Array.isArray(r.roster) && typeof r.gold === 'number');
      // (and what it holds goes back into the storage and loads again)
      const again = store({ 'legends.run': JSON.stringify(r) });
      assert.ok(loadRun(again), 'loads a second time');
    }
    for (const kind of ['quest', 'muster', 'road'] as const) assert.equal(loadSlot(kind, s), null);
  });
}

// A keep that holds everything the game has since retired, all at once: the Assault, the Last Stand (its record, its achievements, a run in
// its slot), the Calamity (its record, titles, a run in its slot, its hints), the Weekly Trial (a tier reached and not paid, a trial run in
// the run slot), the old tower climb in its slot, and a Drill Yard. Each is paid back once.
function everything(): { text: string; slots: Record<string, string> } {
  const m = JSON.parse(readFileSync('test/fixtures/save-0613-assault.json', 'utf8')) as Record<string, unknown>;
  m.stand = 34;
  m.standAct = 2;
  m.achievements = ['firstWin', 'tower1', 'tower20', 'stage20'];
  m.claimed = ['firstWin', 'tower1'];
  m.calamity = { best: 6, clears: 2, ascension: 1 };
  m.calTitles = ['riftwalker'];
  m.opened = ['castle', 'calamity', 'tower'];
  m.trial = { cur: { week: 2900, best: 5, paid: [3], days: [20261214] }, laurels: 2, seen: 2900 };
  return {
    text: JSON.stringify(m),
    slots: {
      'legends.stand': JSON.stringify({ v: 1, seed: 99, wave: 14, best: 14, armies: ['orcs'] }),
      'legends.calamity': JSON.stringify({ v: 1, seed: 777, stage: 30, mode: { kind: 'calamity', ascension: 2 }, tower: { act: 4, bosses: 3, ores: [{ trait: 'blade', n: 2 }] } }),
      'legends.tower': JSON.stringify({ mode: { kind: 'tower' }, stage: 4 }),
      'legends.run': JSON.stringify({ seed: 5, roster: [], gold: 10, stage: 3, mode: { kind: 'trial', week: 2900 } }),
      'lotf-cal-hint': '1',
    },
  };
}

test('a keep holding everything since retired is paid back for each once, however many times and however brokenly it is loaded', () => {
  const { text, slots } = everything();
  const before = (JSON.parse(text) as { crowns: number }).crowns;
  const first = loadAsPage(text, slots);
  assert.equal(first.unreadable, false);
  assert.ok(first.m.crowns > before, 'paid back');
  for (const k of ['legends.stand', 'legends.calamity', 'legends.tower', 'legends.run', 'lotf-cal-hint']) assert.equal(first.s.data.has(k), false, `${k} emptied`);
  const paid = worth(first.m);
  const rest = () => Object.fromEntries([...first.s.data].filter(([k]) => k !== 'legends.meta'));
  // (loaded again with the notes still on it, as a page closed before it said them would leave it)
  const again = loadAsPage(first.s.data.get('legends.meta')!, rest());
  assert.deepEqual(worth(again.m), paid, 'a second load, the notes unsaid');
  // (and with the notes said and dropped)
  for (const k of ['lecternPaid', 'stoneGift', 'gearGone', 'assaultGone', 'standGone', 'calamityGone', 'trialGone']) delete (again.m as unknown as Record<string, unknown>)[k];
  saveMeta(again.m, again.s);
  assert.deepEqual(worth(loadAsPage(again.s.data.get('legends.meta')!, rest()).m), paid, 'a third load, the notes said');
  // (half-way: the keep read and saved, the page closed before the slots were settled: the slots are settled by the next load, once)
  const half = store({ 'legends.meta': text, ...slots });
  saveMeta(loadMeta(99, half), half);
  const resumed = loadAsPage(half.data.get('legends.meta')!, Object.fromEntries([...half.data].filter(([k]) => k !== 'legends.meta')));
  assert.deepEqual(worth(resumed.m), paid, 'a load cut short between the keep and its slots');
});
