// KING-FIRST 7 (docs/notes/king-first-7.md; the owner-approved design, docs/design/king-first.md section 8): each of the five kings won by
// play is won by a short quest, opened by its army's first clear: three quest battles of that army's troops, told by the king, the last paying
// the king. A save from before keeps every king whose army it had cleared, and may play the quest as story for its other reward.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMeta, startedMeta, type Meta } from '../src/sim/meta';
import { armyById, landsOf } from '../src/sim/armies';
import { chooseKing, KING_MILESTONES, KING_QUESTS, kingsOwned, kingSummons, QUEST_KING_NAMES, settleKings, winKing } from '../src/sim/kingsOwned';
import { handIn, refreshOffers } from '../src/sim/quests';
import { takeRead } from './questHelp';
import { questById } from '../src/sim/questData';
import { questBattleById } from '../src/sim/questBattles';
import { rewardWords } from '../src/sim/rewardWords';
import { rewardRows } from '../src/questCompleteRules';

const DAY = 20261210;
const clear = (m: Meta, army: string) => (m.armies[army] = { best: 15, won: 15, clears: 1, stars: {} } as never);
/** Take a part, win its battle and hand it in. */
function play(m: Meta, id: string, day: number): void {
  refreshOffers(m, day);
  assert.ok(m.quests!.offers.some((o) => o.id === id), `${id} is on the board`);
  assert.ok(takeRead(m, id, day), id);
  m.quests!.active.find((a) => a.id === id)!.progress = 1;
  assert.ok(handIn(m, id, day), id);
}

test('five kings, each a quest of three parts: battles of its own army\'s troops on its lands, the last paying the king', () => {
  assert.deepEqual(Object.keys(KING_QUESTS).sort(), ['frost_witch', 'gilded_necromancer', 'moon_oracle', 'rose_duchess', 'storm_corsair']);
  for (const [king, ids] of Object.entries(KING_QUESTS)) {
    const army = armyById(KING_MILESTONES[king].army)!;
    assert.equal(ids.length, 3, king);
    ids.forEach((id, i) => {
      const q = questById(id)!;
      assert.ok(q, id);
      assert.deepEqual(q.needs, { kind: 'army', army: army.id }, `${id}: opened by its army's clear`);
      assert.equal(q.after, i ? ids[i - 1] : undefined, `${id}: the parts follow one another`);
      assert.equal(q.goal.kind, 'battle', id);
      const qb = questBattleById((q.goal as { battle: string }).battle)!;
      assert.ok(qb, `${id}: its battle`);
      assert.equal(qb.like.army, army.id, `${qb.id}: the army's own strength`);
      assert.ok(landsOf(army).includes(qb.land), `${qb.id}: on the army's lands`);
      assert.deepEqual(qb.cast, [], `${qb.id}: the party is the player's own`);
      const troops = new Set(army.waves.flatMap((w) => w.foes));
      for (const w of qb.waves) for (const f of w.foes) assert.ok(troops.has(f), `${qb.id}: ${f} marches with ${army.id}`);
      // (a little stronger each time, and the king's own words on every part)
      assert.ok(i === 0 || qb.like.wave > questBattleById((questById(ids[i - 1])!.goal as { battle: string }).battle)!.like.wave, qb.id);
      assert.ok(q.offer.length && q.done.length && q.going, id);
    });
    assert.deepEqual(questById(ids[2])!.reward.king?.id, king, `${king}: the last part pays the king`);
    assert.ok(QUEST_KING_NAMES[king], king);
  }
});

test('a new save: the army\'s clear puts the quest on the board, its parts follow one another, and the last wins the king', () => {
  const m = newMeta(5);
  chooseKing(m, 'sun_viper');
  m.unlocked = ['knight', 'samurai', 'archer'];
  refreshOffers(m, DAY);
  assert.ok(!m.quests!.offers.some((o) => o.id === 'kqNecro1'), 'not before the clear');
  clear(m, 'undead');
  assert.deepEqual(settleKings(m), [], 'the clear wins no quested king');
  play(m, 'kqNecro1', DAY + 1);
  assert.ok(!kingsOwned(m).includes('gilded_necromancer'));
  play(m, 'kqNecro2', DAY + 2);
  // (the last part's card names the king; the words say so too)
  const last = questById('kqNecro3')!;
  assert.deepEqual(rewardRows(last.reward, m.unlocked, [], true).map((r) => r.kind), ['king']);
  assert.equal(rewardWords(last.reward, m), 'The Gilded Necromancer joins your banner');
  const crowns = m.crowns;
  play(m, 'kqNecro3', DAY + 3);
  assert.ok(kingsOwned(m).includes('gilded_necromancer'));
  assert.equal(m.crowns, crowns, 'the king, not the crowns');
});

test('a save from before: every king whose army it had cleared is had at once, quietly; the quest stays as story and pays its other reward', () => {
  const m = startedMeta(6);
  delete m.king!.quests;
  m.king!.owned = ['iron_stag', 'ash_empress', 'sun_viper'];
  clear(m, 'undead');
  clear(m, 'wildwood');
  assert.deepEqual(settleKings(m), [], 'nothing told');
  assert.ok(kingsOwned(m).includes('gilded_necromancer') && kingsOwned(m).includes('frost_witch'));
  assert.equal(m.king!.quests, true);
  // (the story is still there to play, for its other reward)
  const last = questById('kqNecro3')!;
  assert.match(rewardWords(last.reward, m), /^900 crowns · a gold chest$/);
  play(m, 'kqNecro1', DAY);
  play(m, 'kqNecro2', DAY + 1);
  const crowns = m.crowns;
  const stash = m.stash.length;
  play(m, 'kqNecro3', DAY + 2);
  assert.equal(m.crowns - crowns, 900);
  assert.equal(m.stash.length - stash, 1);
  // (and a clear after the settle opens a quest, not a king)
  clear(m, 'labyrinth');
  assert.deepEqual(settleKings(m), []);
  assert.ok(!kingsOwned(m).includes('rose_duchess'));
});

test('a king is never paid to a save still choosing its first, nor twice', () => {
  const m = newMeta(7);
  assert.equal(winKing(m, 'frost_witch'), false);
  chooseKing(m, 'iron_stag');
  assert.equal(winKing(m, 'frost_witch'), true);
  assert.equal(winKing(m, 'frost_witch'), false);
  assert.deepEqual(kingsOwned(m), ['iron_stag', 'frost_witch']);
});

test('an army\'s first clear sends its king\'s summons, told once the save has chosen, and never for a king had or an army with none', () => {
  const m = newMeta(8);
  assert.equal(kingSummons(m, 'wildwood'), null, 'still choosing');
  chooseKing(m, 'ash_empress');
  assert.equal(kingSummons(m, 'wildwood'), 'frost_witch');
  assert.equal(kingSummons(m, 'orcs'), null);
  assert.equal(kingSummons(m, 'beasts'), null, 'the starting kings join, no summons');
  winKing(m, 'frost_witch');
  assert.equal(kingSummons(m, 'wildwood'), null);
});
