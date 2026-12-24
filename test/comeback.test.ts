// "How to come back stronger" after a real defeat (docs/notes/ux-fixes.md): pointers drawn from the save itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comebackTips, partyLevel, type ComebackTip } from '../src/sim/comeback';
import { newMeta, startedMeta, type Meta } from '../src/sim/meta';
import { armyById } from '../src/sim/armies';
import { armyChallenge } from '../src/sim/armyChallenge';
import { powerText } from '../src/sim/power';
import { xpFor } from '../src/sim/levels';
import { roleOf } from '../src/sim/suggest';

const ids = (tips: ComebackTip[]) => tips.map((t) => t.id);
/** A save past the pick with every hero of the party at `level`, no crowns, nothing in the stash and every talent point spent (none earned at level 1). */
const save = (level = 1): Meta => {
  const m = startedMeta(7);
  m.ranked = {};
  for (const k of m.party) m.xp[k] = xpFor(level);
  return m;
};

test('a fight beyond the party: train first, by the War Room\'s own word and sum, and the camp\'s own next fight', () => {
  const m = save(1);
  m.armies.orcs = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } };
  const { strength, target, label } = armyChallenge(m, armyById('undead')!, 0);
  assert.equal(label, 'Overmatched');
  const tips = comebackTips(m, { army: 'undead', tier: 0, party: m.party, next: { army: 'orcs', tier: 0 } });
  assert.equal(tips[0].text, `Train your heroes: the Undead Legion is Overmatched for your party, strength ${powerText(strength)} against ${powerText(target)}.`);
  assert.deepEqual(tips[0].go, { to: 'heroes' });
  const easier = tips.find((t) => t.id === 'easier');
  assert.match(easier!.text, /^Fight the Orc Warband first/);
  assert.deepEqual(easier!.go, { to: 'armies', army: 'orcs' });
  assert.ok(tips.length >= 2 && tips.length <= 4);
});

test('the loss and the War Room are of one mind of every fight: told to train only where the War Room says Stretch or Overmatched', () => {
  const seen = new Set<string>();
  for (const level of [1, 6, 10, 14, 18, 25, 40]) {
    const m = save(level);
    for (const army of ['orcs', 'undead', 'beasts', 'golems']) for (const tier of [0, 1, 2]) {
      const { label } = armyChallenge(m, armyById(army)!, tier);
      seen.add(label);
      const train = comebackTips(m, { army, tier, party: m.party }, 12).find((t) => t.id === 'train');
      assert.equal(!!train, label === 'Stretch' || label === 'Overmatched', `${army} ${tier} at ${level}: ${label}`);
      if (train) assert.ok(train.text.includes(label), train.text);
      assert.ok(!/meant for level/.test(train?.text ?? ''));
    }
  }
  assert.equal(seen.size, 4, 'every word was met');
});

test('a party at the army\'s level is not told to train', () => {
  const m = save(10);
  const tips = comebackTips(m, { army: 'undead', tier: 0, party: m.party });
  assert.ok(!ids(tips).includes('train'));
  assert.equal(partyLevel(m, m.party), 10);
});

test('a harder tier beyond the party, with no other fight pointed to: back a tier', () => {
  const m = save(1);
  const tips = comebackTips(m, { army: 'orcs', tier: 2, party: m.party });
  assert.deepEqual(ids(tips).slice(0, 2), ['train', 'easier']);
  assert.match(tips[1].text, /^Go back to Hard/);
});

test('earned strength not taken is pointed out: a rank and talent points', () => {
  const m = save(12);
  const [a] = m.party;
  m.shards[a] = 1;
  const tips = comebackTips(m, { army: 'orcs', party: m.party }, 10);
  const rank = tips.find((t) => t.id === 'rank');
  assert.deepEqual(rank?.go, { to: 'heroes', hero: a, tab: 'progression' });
  assert.ok(ids(tips).includes('talents'), 'level 12 has talent points to spend');
});

test('crowns, chests and the castle: each pointed at its screen', () => {
  const m = save(30);
  m.crowns = 5000;
  m.stash = [{ army: 'orcs', at: 3, tier: 0, seed: 1 }];
  m.opened = ['castle'];
  const tips = comebackTips(m, { army: 'orcs', party: m.party }, 12);
  const go = Object.fromEntries(tips.map((t) => [t.id, t.go?.to]));
  assert.equal(go.chests, 'chests');
  assert.equal(go.castle, 'castle');
  assert.equal(go.summon, 'recruit');
  // (the builders busy: no castle pointer)
  m.works = { id: 'treasury', doneAt: 1 } as Meta['works'];
  assert.ok(!ids(comebackTips(m, { army: 'orcs', party: m.party }, 12)).includes('castle'));
});

test('a party with nobody at the front is told to bring a sturdy hero', () => {
  const m = save(30);
  const backs = m.unlocked.filter((k) => roleOf(k) !== 'front');
  m.party = backs.slice(0, 5);
  const tips = comebackTips(m, { army: 'orcs', party: m.party }, 12);
  assert.deepEqual(tips.find((t) => t.id === 'front')?.go, { to: 'party' });
});

test('there are always two to four pointers, the same for the same save', () => {
  const m = save(40);
  const a = comebackTips(m, { party: m.party });
  assert.ok(a.length >= 2 && a.length <= 4);
  assert.deepEqual(a, comebackTips(m, { party: m.party }));
  const many = save(1);
  many.crowns = 5000;
  many.stash = [{ army: 'orcs', at: 3, tier: 0, seed: 1 }];
  assert.ok(comebackTips(many, { army: 'golems', party: many.party }).length <= 4);
  for (const t of [...a, ...comebackTips(many, { army: 'golems', party: many.party })]) assert.ok(t.text.length < 140, `short: ${t.text}`);
});

test('summoning stones waiting: the summon pointer names them, crowns or not', () => {
  const m = save(30);
  m.crowns = 0;
  m.stones = 4;
  const tip = comebackTips(m, { army: 'orcs', party: m.party }, 12).find((t) => t.id === 'summon');
  assert.ok(tip?.text.includes('4 ravens'));
  assert.equal(tip?.go?.to, 'recruit');
  m.stones = 0;
  assert.ok(!comebackTips(m, { army: 'orcs', party: m.party }, 12).some((t) => t.id === 'summon'), 'nothing to spend, no pointer');
});

test('after a lost Daily the pointers are about the day\'s five, the day that suits, and the fight the player\'s own heroes grow in', () => {
  const m = newMeta(1);
  const at = (date: number, runes: number, shut?: string[]) => comebackTips(m, { party: m.party, shut, daily: { date, runes, grow: 'orcs' } });
  // (23 December 2026, Night of Spirits, a hard one: the next kind one is The Wild Hunt, on Friday)
  const tips = at(20261223, 6);
  assert.deepEqual(tips.map((t) => t.id), ['runes', 'merge', 'day', 'own']);
  assert.match(tips[0].text, /^6 runes lay unused/);
  assert.match(tips[2].text, /A kinder Daily, The Wild Hunt, comes on Friday\. Another try today is practice, with no reward/);
  assert.deepEqual(tips[3].go, { to: 'armies', army: 'orcs' });
  assert.match(tips[3].text, /To raise your own band, fight the Orc Warband/);
  assert.deepEqual(at(20261223, 0).map((t) => t.id), ['merge', 'king', 'day', 'own']);
  assert.deepEqual(at(20261223, 0, ['spells']).map((t) => t.id), ['merge', 'day', 'own'], 'a king with no spell yet casts none');
  assert.match(at(20261224, 1).find((t) => t.id === 'day')!.text, /comes tomorrow/);
  assert.match(at(20261225, 1).find((t) => t.id === 'day')!.text, /^Another try today is practice/, 'a kind day is not called hard');
  assert.match(at(20261231, 1).find((t) => t.id === 'day')!.text, /Way of the Blade, comes tomorrow/, 'over the New Year');
  for (const t of [...at(20261223, 6), ...at(20261224, 0)]) assert.ok(t.text.length < 140, t.text);
});
