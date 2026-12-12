// QUIET-NOTICES (docs/notes/quiet-notices.md): one card for spells unlocked, and the notices owed held until the main menus.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dropNotice, mayShowNotice, nextNotice, NOTICE_KEY, oweBuilt, oweGate, oweSpells, readNotices, spellsWords, tierLabel, tiersOf, writeNotices, type Notice } from '../src/noticeRules';
import { grantSpells, TOWER_SPELLS } from '../src/sim/spellSources';
import { startedMeta } from '../src/sim/meta';
import type { SpellId } from '../src/sim/spells';

const atTier = (t: number): SpellId[] => (Object.keys(TOWER_SPELLS) as SpellId[]).filter((id) => TOWER_SPELLS[id] === t);

/** A storage in memory, as the page's localStorage. */
const memory = (): Storage => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k), clear: () => m.clear(), key: () => null, get length() { return m.size; } };
};

test('a notice shows only on the main menus, with no card and no coach over them', () => {
  assert.equal(mayShowNotice({ menus: true, cardUp: false, coachUp: false }), true);
  // (in a run: the march, the deploy, the fight, the result card)
  assert.equal(mayShowNotice({ menus: false, cardUp: false, coachUp: false }), false);
  assert.equal(mayShowNotice({ menus: true, cardUp: true, coachUp: false }), false);
  assert.equal(mayShowNotice({ menus: true, cardUp: false, coachUp: true }), false);
});

test('a Mage Tower level that teaches a tier of spells owes one card, not one a spell', () => {
  const m = startedMeta(3);
  m.castle.mageTower = 2;
  const learnt = grantSpells(m);
  assert.ok(learnt.length > 1, 'the tower teaches several at once');
  const q: Notice[] = [];
  oweBuilt(q, 'mageTower', 2, learnt.length > 0);
  oweSpells(q, learnt);
  assert.equal(q.length, 1);
  const n = q[0];
  assert.equal(n.kind, 'spells');
  if (n.kind !== 'spells') return;
  assert.deepEqual(n.tiers.map((t) => t.tier), [...new Set(learnt.map((id) => TOWER_SPELLS[id]!))].sort((a, b) => a - b));
  assert.equal(n.tiers.flatMap((t) => t.spells).length, learnt.length);
  assert.equal(spellsWords(n).count, learnt.length);
  assert.match(spellsWords(n).title, /^New spell tiers? unlocked$/);
});

test('one spell alone gets the same single card', () => {
  const q = oweSpells([], [atTier(3)[0]]);
  assert.equal(q.length, 1);
  assert.equal(spellsWords(q[0] as Extract<Notice, { kind: 'spells' }>).count, 1);
  assert.equal(spellsWords(q[0] as Extract<Notice, { kind: 'spells' }>).title, 'New spell tier unlocked');
});

test('spells owed again are merged into the one card, its tiers listed', () => {
  const q: Notice[] = [];
  oweSpells(q, atTier(2));
  oweBuilt(q, 'treasury', 3);
  oweSpells(q, atTier(3));
  oweSpells(q, atTier(3)); // (owed twice: still once)
  const spells = q.filter((n) => n.kind === 'spells');
  assert.equal(spells.length, 1);
  const n = spells[0] as Extract<Notice, { kind: 'spells' }>;
  assert.deepEqual(n.tiers.map((t) => t.tier), [2, 3]);
  assert.equal(n.tiers[1].spells.length, atTier(3).length);
  assert.equal(spellsWords(n).title, 'New spell tiers unlocked');
  assert.equal(tierLabel(n.tiers[0]), 'Tier 2 · Mage Tower level 2');
  assert.deepEqual(tiersOf(atTier(4)).map((t) => t.tier), [4]);
});

test('a building finished twice owes one card at its newest level; a gate once; a tower level with spells none of its own', () => {
  const q: Notice[] = [];
  oweBuilt(q, 'treasury', 2);
  oweBuilt(q, 'treasury', 3);
  oweGate(q, 'relics');
  oweGate(q, 'relics');
  oweBuilt(q, 'mageTower', 4, true);
  oweBuilt(q, 'mageTower', 9, false);
  assert.deepEqual(q, [{ kind: 'built', site: 'treasury', level: 3 }, { kind: 'gate', feature: 'relics' }, { kind: 'built', site: 'mageTower', level: 9 }]);
});

test('owed notices are shown one at a time: a gate first, then the spells, then the buildings', () => {
  let q: Notice[] = [];
  oweBuilt(q, 'treasury', 2);
  oweSpells(q, atTier(2));
  oweGate(q, 'spells');
  const seen: string[] = [];
  for (let n = nextNotice(q); n; n = nextNotice(q)) {
    seen.push(n.kind);
    q = dropNotice(q, n);
  }
  assert.deepEqual(seen, ['gate', 'spells', 'built']);
});

test('what is owed is kept on the device, so closing the app in a run loses nothing; a missing or broken key is an empty queue', () => {
  const s = memory();
  assert.deepEqual(readNotices(s), []);
  assert.deepEqual(readNotices(undefined), []);
  const q: Notice[] = [];
  oweSpells(q, atTier(2));
  oweBuilt(q, 'barracks', 4);
  writeNotices(s, q);
  assert.deepEqual(readNotices(s), q);
  s.setItem(NOTICE_KEY, '{not json');
  assert.deepEqual(readNotices(s), []);
  s.setItem(NOTICE_KEY, JSON.stringify([{ kind: 'built', site: 'treasury', level: 2 }, { kind: 'nonsense' }, null, { kind: 'spells', tiers: 'x' }]));
  assert.deepEqual(readNotices(s), [{ kind: 'built', site: 'treasury', level: 2 }]);
  writeNotices(s, []);
  assert.equal(s.getItem(NOTICE_KEY), null);
});

test('the page owes the cards and never puts them up itself: no toast a spell, no built card or gate card straight from a build', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  const built = main.slice(main.indexOf('onBuilt: (site) =>'), main.indexOf('this.bindCoach();'));
  assert.ok(!/showBuilt\(|gateBuilt\(|toastSpells/.test(built), 'onBuilt only owes');
  assert.match(built, /this\.notices\.owe\(/);
  assert.ok(!/toastSpells/.test(main) && !/toastSpells/.test(readFileSync('src/achievementsView.ts', 'utf8')));
  // (the camp's opening shows what was owed, and the coach waits for a notice due)
  assert.match(main, /onOpened: \(\) => \{\n(\s*\/\/.*\n)*\s*this\.notices\.pump\(\);/);
  assert.match(main, /clear: !over && !h\.covered && !gacha && !this\.notices\.due/);
  // (the card is the standard ornate menu)
  assert.match(readFileSync('src/spellTierCard.ts', 'utf8'), /ornateMenu\(\{ id: 'spellTier'/);
});
