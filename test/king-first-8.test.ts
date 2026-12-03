// KING-FIRST 8, the king's presence (docs/notes/king-first-8.md; the design, docs/design/king-first.md section 7): the king on a dais behind
// the heroes' rows (looks only), the camp's king badge, and the king's moments (a level risen, a spell learnt the first time).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KING_BACK, kingFrame, kingShown, kingSpot, POSE_MS, poseOf, type FieldState } from '../src/kingFieldRules';
import { kingBadge } from '../src/kingBadgeRules';
import { learnMoment, levelMoment } from '../src/kingMomentRules';
import { isDeployTile } from '../src/sim/battle';
import { readKing } from '../src/sim/king';
import { RULERS } from '../src/rulerRules';
import { RULER_HEADS } from '../src/rulerHeads';
import { existsSync } from 'node:fs';

test('the dais stands in the middle of the near edge, behind the last of the heroes\' rows and off the board', () => {
  for (const [w, d] of [[8, 11], [10, 13]]) {
    const s = kingSpot(w, d);
    assert.equal(s.u, (w - 1) / 2);
    assert.ok(s.v > d - 1 && s.v >= d - 1 + KING_BACK - 1e-9, 'behind the last row');
    assert.ok(isDeployTile(d - 1, d), 'the last row is the heroes\'');
  }
});

test('the king is shown through the deploy and the fight of an ordinary battle, and the march; not in a duel, the Last Stand or the camp', () => {
  const base: FieldState = { phase: 'deploy', duel: false, stand: false, home: false, marching: false, on: true };
  assert.equal(kingShown(base), true);
  assert.equal(kingShown({ ...base, phase: 'fight' }), true);
  assert.equal(kingShown({ ...base, phase: 'won' }), true);
  // (COMBAT-KING, the owner's ask: a lost wave keeps the king on the field, on its knees under the loss card)
  assert.equal(kingShown({ ...base, phase: 'lost' }), true);
  for (const k of ['duel', 'stand', 'home'] as const) assert.equal(kingShown({ ...base, [k]: true }), false, k);
  // (KING-DISC, the owner's ask: the king's disc follows the heroes as they march to the next spot)
  assert.equal(kingShown({ ...base, marching: true }), true, 'the march');
  assert.equal(kingShown({ ...base, on: false }), false, 'Settings\' switch');
});

test('a spell cast has the king cast, the Decree too, then the king stands at ease; reduced motion holds one frame', () => {
  assert.equal(poseOf([{ kind: 'hit' }]), null);
  assert.equal(poseOf([{ kind: 'spell' }]), 'cast');
  assert.equal(poseOf([{ kind: 'spell' }, { kind: 'decree' }]), 'command');
  const pose = { kind: 'cast' as const, at: 1000 };
  assert.deepEqual(kingFrame(1000, pose, false), { action: 'cast', col: 0 });
  assert.equal(kingFrame(1000 + 540, pose, false).col, 3);
  assert.equal(kingFrame(1000 + POSE_MS, pose, false).action, 'idle');
  assert.equal(kingFrame(5000, null, false).action, 'idle');
  // (still: the idle frame never moves, and a cast is one frame)
  assert.equal(kingFrame(0, null, true).col, kingFrame(99999, null, true).col);
  assert.equal(kingFrame(1200, pose, true).col, kingFrame(1700, pose, true).col);
});

test('the camp\'s badge: the level, the points to spend and its spoken words', () => {
  assert.deepEqual(kingBadge('Iron Stag', 11, 3), { level: 11, points: 3, label: 'Iron Stag, king level 11, 3 skill points to spend. Open the King page' });
  assert.equal(kingBadge('Sun Viper', 2, 1).label, 'Sun Viper, king level 2, 1 skill point to spend. Open the King page');
  assert.deepEqual(kingBadge('Ash Empress', 5, 0), { level: 5, points: 0, label: 'Ash Empress, king level 5. Open the King page' });
  // (every ruler has a head for it)
  for (const r of RULERS) assert.ok(RULER_HEADS[r.id], r.id);
  for (const r of RULERS) assert.ok(existsSync(`src/art/rulers/${r.id}-head.webp`), r.id);
});

test('a level risen is a moment; one or more at once', () => {
  assert.equal(levelMoment(4, 4), null);
  assert.deepEqual(levelMoment(4, 5), { kind: 'level', title: 'King level 5', line: 'A skill point to spend on the King page' });
  assert.equal(levelMoment(4, 7)!.line, '3 skill points to spend on the King page');
});

test('a spell learnt has its moment the first time only, kept on the king\'s record through a save', () => {
  const k: { shown?: string[] } = {};
  const m = learnMoment(k, 'rally', 'Rally');
  assert.deepEqual(m, { kind: 'learn', title: 'Rally learnt', line: 'Put it in a battle slot to cast it in the fight', spell: 'rally' });
  assert.equal(learnMoment(k, 'rally', 'Rally'), null, 'learnt again after a respec: quiet');
  assert.equal(learnMoment(k, 'shield', 'Shield', true)!.line, 'In a battle slot: cast it in your next fight', 'learnt straight into an empty slot');
  const back = readKing(JSON.parse(JSON.stringify({ xp: 10, shown: k.shown })));
  assert.deepEqual(back!.shown, ['rally', 'shield']);
  assert.equal(readKing({ xp: 10, shown: 'rally' })!.shown, undefined, 'a broken record is dropped');
  assert.deepEqual(readKing({ xp: 10, shown: ['rally', 'rally', 3] })!.shown, ['rally']);
});
