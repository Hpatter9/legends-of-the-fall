// TRIAL-GONE (docs/notes/trial-gone.md): the Weekly Trial is gone. A save from its time loads cleanly and is settled once: a reward tier its
// week's best had reached and was never paid is paid, and its record and laurels dropped; a trial run left in the run slot is ended. Nothing
// of it crashes a load, however damaged, and any other run in the slot is left alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { loadMeta, saveMeta, startedMeta } from '../src/sim/meta';
import { OLD_TRIAL_TIERS, RUN_SLOT_KEY, settleTrialMeta, settleTrialSlot, trialGoneLine } from '../src/sim/trialGone';
import { RUN_KEY } from '../src/sim/run';
import { TUTORIALS } from '../src/tutorialRules';
import { PB_ICONS } from '../src/paintedButton';

/** A storage holding the given keys, with removal. */
const store = (init: Record<string, string>) => {
  const kept = new Map(Object.entries(init));
  return { kept, getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
};

/** A save as the Trial left it: this week's best of `best` waves with `paid` tiers paid, and `laurels` full clears. */
function oldSave(best: number, paid: number[], laurels = 2): Record<string, unknown> {
  const m = startedMeta(5) as unknown as Record<string, unknown>;
  m.trial = { cur: { week: 2900, best, paid, days: [20261214] }, laurels, seen: 2900 };
  return m;
}

test('an old save loads with its trial record dropped, a tier reached and never paid paid once', () => {
  const raw = oldSave(5, [3]);
  const crowns = raw.crowns as number;
  const stones = (raw.stones as number) ?? 0;
  const m = loadMeta(1, store({ 'legends.meta': JSON.stringify(raw) }));
  assert.ok(!('trial' in m), 'the record is gone');
  const five = OLD_TRIAL_TIERS.find((t) => t.waves === 5)!;
  assert.equal(m.crowns, crowns + five.crowns, 'the five-wave tier was reached and never paid: paid; the three-wave one was paid: not again');
  assert.equal(m.stones, stones + five.stones);
  assert.deepEqual(m.trialGone, { crowns: five.crowns, stones: five.stones, tiers: 1, laurels: 2 });
  // (saved and loaded again: nothing more is paid)
  delete m.trialGone;
  const s = store({});
  saveMeta(m, s);
  const again = loadMeta(1, s);
  assert.equal(again.crowns, m.crowns);
  assert.equal(again.trialGone, undefined);
});

test('a week fully paid pays nothing more; a save with no record is left alone', () => {
  const raw = oldSave(7, [3, 5, 7]);
  const before = raw.crowns as number;
  const g = settleTrialMeta(raw as never)!;
  assert.deepEqual(g, { crowns: 0, stones: 0, tiers: 0, laurels: 2 });
  assert.equal(raw.crowns, before);
  assert.ok(!('trial' in raw));
  const plain = startedMeta(5) as unknown as Record<string, unknown>;
  assert.equal(settleTrialMeta(plain as never), undefined);
  assert.equal(loadMeta(1, store({ 'legends.meta': JSON.stringify(plain) })).trialGone, undefined);
});

test('a full clear never paid pays every tier; a damaged record pays nothing and still goes', () => {
  const raw = oldSave(7, [], 0);
  const g = settleTrialMeta(raw as never)!;
  assert.equal(g.tiers, OLD_TRIAL_TIERS.length);
  assert.equal(g.crowns, OLD_TRIAL_TIERS.reduce((n, t) => n + t.crowns, 0));
  assert.equal(g.stones, OLD_TRIAL_TIERS.reduce((n, t) => n + t.stones, 0));
  for (const bad of [null, 7, 'x', { cur: 'x' }, { cur: { best: 'all', paid: 'none' }, laurels: -3 }]) {
    const m = { crowns: 10, trial: bad } as Record<string, unknown>;
    const got = settleTrialMeta(m as never)!;
    assert.deepEqual(got, { crowns: 0, stones: 0, tiers: 0, laurels: 0 }, JSON.stringify(bad));
    assert.equal(m.crowns, 10);
    assert.ok(!('trial' in m));
  }
  // (a damaged save still loads)
  const m = loadMeta(1, store({ 'legends.meta': JSON.stringify({ ...startedMeta(5), trial: { cur: { week: 'x' } } }) }));
  assert.ok(!('trial' in m));
});

test('a trial run left in the run slot is ended and the slot emptied; any other run stays', () => {
  assert.equal(RUN_SLOT_KEY, RUN_KEY, 'the trial ran in the ordinary slot');
  const trialRun = JSON.stringify({ seed: 3, gold: 9, stage: 4, roster: [], squad: [], mode: { kind: 'trial', week: 2900 } });
  const s = store({ [RUN_SLOT_KEY]: trialRun });
  const g = settleTrialSlot(s, { crowns: 80, stones: 1, tiers: 1, laurels: 0 })!;
  assert.equal(g.ended, true);
  assert.equal(g.crowns, 80, 'what the record paid is kept');
  assert.ok(!s.kept.has(RUN_SLOT_KEY));
  for (const other of [JSON.stringify({ seed: 3, gold: 9, stage: 4, roster: [], mode: { kind: 'army', army: 'orcs' } }), 'not json', 'null']) {
    const t = store({ [RUN_SLOT_KEY]: other });
    assert.equal(settleTrialSlot(t), undefined, other);
    assert.equal(t.kept.get(RUN_SLOT_KEY), other, 'left as it was');
  }
  assert.equal(settleTrialSlot(store({})), undefined);
});

test('the notice names what was paid, a run ended and the laurels retired', () => {
  assert.equal(trialGoneLine({ crowns: 80, stones: 1, tiers: 1, laurels: 0 }), 'The Weekly Trial has been retired: 80 crowns and 1 summoning stone paid for a reward you had earned');
  assert.equal(
    trialGoneLine({ crowns: 0, stones: 0, tiers: 0, laurels: 3, ended: true }),
    'The Weekly Trial has been retired: a trial under way was ended; your 3 Trial Laurels retired with it',
  );
  assert.equal(trialGoneLine({ crowns: 0, stones: 0, tiers: 0, laurels: 0 }), 'The Weekly Trial has been retired');
});

test('nothing of the Trial is left in the game: its modules, card, tutorial and medallion', () => {
  for (const f of ['src/sim/trial.ts', 'src/sim/trialRules.ts', 'src/sim/trialSave.ts', 'src/trialView.ts', 'src/trialCard.css', 'src/trialClock.ts', 'src/art/ui/buttons/trial.webp'])
    assert.ok(!existsSync(f), f);
  assert.ok(!TUTORIALS.some((t) => (t.id as string) === 'weeklyTrial'));
  assert.ok(!(Object.values(PB_ICONS).flat() as string[]).includes('trial'));
});
