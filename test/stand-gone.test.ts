// STAND-GONE (docs/notes/stand-gone.md): the Last Stand is gone. A save from its time loads cleanly and is settled once: a run left in its
// slot is paid as its end paid (crowns a wave, chests into the stash) and the slot emptied; its four achievements are taken off the list,
// an unclaimed one paid first; its best wave and room are dropped. Nothing of it crashes a load, however damaged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadMeta, saveMeta, startedMeta, type Meta } from '../src/sim/meta';
import { GONE_ACHIEVEMENTS, OLD_STAND_KEY, oldWaveCrowns, settleStandMeta, settleStandSlot, standGoneLine } from '../src/sim/standGone';
import { ACHIEVEMENTS, shownAchievements } from '../src/sim/achievements';
import { chestsFor } from '../src/sim/oldClimb';
import { SAVE_KEYS } from '../src/settings';

/** A storage holding the given keys, with removal. */
const store = (init: Record<string, string>) => {
  const kept = new Map(Object.entries(init));
  return { kept, getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
};

/** A save as the Last Stand left it: a best of wave 34, the chapel reached, three of its achievements (Hold the Keep claimed). */
function oldSave(): Record<string, unknown> {
  const m = startedMeta(5) as unknown as Record<string, unknown>;
  m.stand = 34;
  m.standAct = 2;
  m.achievements = ['firstWin', 'tower1', 'tower20', 'stage20'];
  m.claimed = ['firstWin', 'tower1'];
  return m;
}

/** A run saved in the Last Stand's slot at wave 27 (26 cleared, its best 27: short of the save's best of 34). */
const oldRun = (over = false) => JSON.stringify({ v: 1, seed: 4242, wave: 27, best: 27, over, armies: ['orcs', 'undead'], heroes: [{ kind: 'knight' }], relics: ['goldBand'], gold: 310, offer: [] });

test('an old save loads with its Last Stand fields dropped and its four achievements off the list, the unclaimed ones paid once', () => {
  const raw = oldSave();
  const crowns = raw.crowns as number;
  const stones = (raw.stones as number) ?? 0;
  const m = loadMeta(1, store({ 'legends.meta': JSON.stringify(raw) }));
  assert.ok(!('stand' in m) && !('standAct' in m), 'the fields are gone');
  assert.deepEqual(m.achievements, ['firstWin'], 'only what can still be earned stays');
  assert.deepEqual(m.claimed, ['firstWin']);
  const paid = GONE_ACHIEVEMENTS.tower20.crowns + GONE_ACHIEVEMENTS.stage20.crowns;
  assert.equal(m.crowns, crowns + paid, 'Last Stand and Twenty Waves were waiting: paid; Hold the Keep was claimed: not paid again');
  assert.equal(m.stones, stones + GONE_ACHIEVEMENTS.tower20.stones + GONE_ACHIEVEMENTS.stage20.stones);
  assert.deepEqual(m.standGone, { crowns: paid, stones: GONE_ACHIEVEMENTS.tower20.stones + GONE_ACHIEVEMENTS.stage20.stones, badges: 3, waves: 0, chests: 0, best: 34 });
  // (saved and loaded again: nothing more is paid)
  delete m.standGone;
  const s = store({});
  saveMeta(m, s);
  const again = loadMeta(1, s);
  assert.equal(again.crowns, m.crowns);
  assert.equal(again.standGone, undefined);
});

test('the four achievements are gone from the game, and a save from before the claims is not paid for them', () => {
  for (const id of Object.keys(GONE_ACHIEVEMENTS)) assert.ok(!ACHIEVEMENTS.some((a) => a.id === id), id);
  const raw = oldSave();
  delete raw.claimed;
  const before = raw.crowns as number;
  const g = settleStandMeta(raw as never)!;
  assert.equal(g.crowns, 0, 'with no claims kept, every earned one counts as claimed');
  assert.equal(raw.crowns, before);
  assert.equal(shownAchievements(loadMeta(1, store({ 'legends.meta': JSON.stringify(oldSave()) }))).length, shownAchievements(startedMeta(1)).length);
});

test('a run left in the old slot is paid as its end paid, once, and the slot emptied', () => {
  const m = loadMeta(1, store({ 'legends.meta': JSON.stringify(oldSave()) }));
  const s = store({ [OLD_STAND_KEY]: oldRun() });
  const crowns = m.crowns;
  const stash = m.stash.length;
  const g = settleStandSlot(m, s, m.standGone)!;
  let waves = 0;
  for (let w = 1; w <= 26; w++) waves += oldWaveCrowns(w);
  const c = chestsFor(26, 2);
  assert.equal(m.crowns, crowns + waves, 'crowns for each of the 26 waves cleared');
  assert.equal(m.stash.length, stash + c.bronze + c.silver + c.gold);
  const fresh = m.stash.slice(stash);
  assert.ok(fresh.every((x) => x.tower && x.dry), 'its chests open as the Last Stand\'s did: no stones, the run being short of the best of 34');
  assert.ok(fresh.every((x) => x.army === 'orcs' || x.army === 'undead'));
  assert.equal(g.waves, 26);
  assert.equal(g.chests, fresh.length);
  assert.ok(!s.kept.has(OLD_STAND_KEY), 'the slot is emptied');
  assert.match(standGoneLine(g), /^The Last Stand has been retired: \d+ crowns and 5 summoning stones paid for 26 waves of an unfinished run \(\d+ chests to your stash\); 3 achievements retired with it$/);
  assert.equal(standGoneLine({ crowns: 40, stones: 3, badges: 1, waves: 0, chests: 0 }), 'The Last Stand has been retired: 40 crowns and 3 summoning stones paid for its achievements; 1 achievement retired with it');
  // (a second load finds nothing more)
  assert.equal(settleStandSlot(m, s), undefined);
});

test('a run past the best keeps its stones; a run already ended (and paid) is only dropped; damaged slots never throw', () => {
  const m = startedMeta(3) as Meta;
  const best = settleStandSlot(m, store({ [OLD_STAND_KEY]: oldRun() }), { crowns: 0, stones: 0, badges: 0, waves: 0, chests: 0, best: 10 })!;
  assert.ok(best.chests > 0 && m.stash.every((x) => !x.dry), 'past the save\'s best: chests with their stones');
  const crowns = m.crowns;
  const ended = settleStandSlot(m, store({ [OLD_STAND_KEY]: oldRun(true) }))!;
  assert.equal(m.crowns, crowns);
  assert.equal(ended.waves, 0);
  for (const bad of ['{', 'null', '42', '[]', JSON.stringify({ wave: 'x' }), JSON.stringify({ seed: 1, wave: 0 })]) {
    const s = store({ [OLD_STAND_KEY]: bad });
    assert.doesNotThrow(() => settleStandSlot(m, s));
    assert.ok(!s.kept.has(OLD_STAND_KEY), bad);
  }
  assert.equal(m.crowns, crowns, 'nothing paid for a damaged slot');
  assert.doesNotThrow(() => loadMeta(1, store({ 'legends.meta': JSON.stringify({ ...oldSave(), stand: 'x', standAct: {}, achievements: 'no' }) })));
});

test('a save that never saw the Last Stand is untouched, and Start over still wipes the old slot', () => {
  const m = startedMeta(2) as unknown as Record<string, unknown>;
  assert.equal(settleStandMeta(m as never), undefined);
  assert.equal(loadMeta(1, store({ 'legends.meta': JSON.stringify(m) })).standGone, undefined);
  assert.ok(SAVE_KEYS.includes(OLD_STAND_KEY));
});
