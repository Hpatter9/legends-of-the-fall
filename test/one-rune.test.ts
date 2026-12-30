// ONE-RUNE (docs/notes/one-rune.md): a hero carries one rune, given by a tap on the rune and a tap on the hero. The limit is the run's own, so
// a run begun before it keeps its three.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ONE_RUNE, allRunes, autoRunes, dropRune, mergeAll, mergesReady, newRunes, readRunes, setRune, slotsOf, socketsOf, type Rune, type RuneState } from '../src/sim/runes';
import { chosenWords, dropOf, gaveWords, giveMark, heroTapped, layMarks, socketBlock, tapOf } from '../src/runeFloatRules';
import { newRun } from '../src/sim/run';
import { heroName } from '../src/sim/heroNames';

type Spec = [Rune['kind'], Rune['lv']];
const state = (bag: Spec[], worn: Record<string, Spec[]> = {}, slots: number | undefined = 1): RuneState => {
  const s: RuneState = { bag: [], worn: {}, next: 1, ...(slots ? { slots } : {}) };
  const mk = ([kind, lv]: Spec): Rune => ({ id: s.next++, kind, lv });
  s.bag = bag.map(mk);
  for (const [k, l] of Object.entries(worn)) s.worn[k] = l.map(mk);
  return s;
};
const said = (s: RuneState) => ({ bag: s.bag.map((r) => r.kind + r.lv).sort(), worn: Object.fromEntries(Object.entries(s.worn).map(([k, l]) => [k, l.map((r) => r.kind + r.lv).join()])) });

test('a new run gives a hero one rune; a run begun before keeps three, through a save and back', () => {
  assert.ok(ONE_RUNE.on);
  assert.equal(slotsOf(newRunes()), 1);
  assert.equal(slotsOf(newRun(5).runes!), 1);
  const now = readRunes(JSON.parse(JSON.stringify(state([], { knight: [['ember', 1]] }))))!;
  assert.equal(slotsOf(now), 1);
  assert.equal(socketsOf(now, 'knight').length, 1);
  const old = readRunes(JSON.parse(JSON.stringify(state([], { knight: [['ember', 1], ['hawk', 1], ['gale', 2]] }, undefined))))!;
  assert.equal(slotsOf(old), 3);
  assert.equal(old.worn.knight.length, 3);
  // (a damaged save never gives a hero more than its run allows, nor another limit)
  assert.equal(readRunes({ bag: [], worn: { knight: state([], { k: [['ember', 1], ['hawk', 1]] }).worn.k }, next: 9, slots: 1 })!.worn.knight.length, 1);
  assert.equal(slotsOf(readRunes({ bag: [], worn: {}, next: 1, slots: 50 })!), 3);
  ONE_RUNE.on = false;
  assert.equal(slotsOf(newRunes()), 3);
  ONE_RUNE.on = true;
});

test('a rune given to a hero that has one sends the old one back; from another hero the two trade; its twin merges', () => {
  const s = state([['ember', 1], ['hawk', 2]], { knight: [['bulwark', 1]], archer: [['hawk', 2]] });
  assert.equal(dropRune(s, 1, { kind: 'knight' }), 'set');
  assert.deepEqual(said(s), { bag: ['bulwark1', 'hawk2'], worn: { knight: 'ember1', archer: 'hawk2' } });
  assert.equal(dropRune(s, 1, { kind: 'archer' }), 'set');
  assert.deepEqual(said(s), { bag: ['bulwark1', 'hawk2'], worn: { knight: 'hawk2', archer: 'ember1' } });
  assert.equal(dropRune(s, 2, { kind: 'knight' }), 'merged');
  assert.deepEqual(said(s), { bag: ['bulwark1'], worn: { knight: 'hawk3', archer: 'ember1' } });
  // (nothing is ever lost, whatever is given to whom)
  const t = state([['ember', 1], ['gale', 1], ['hawk', 1]], { knight: [['bulwark', 1]], wizard: [['arcana', 1]] });
  for (const id of [1, 2, 3, 4, 5, 1, 4]) for (const k of ['knight', 'wizard', 'archer']) {
    setRune(t, k, id);
    assert.equal(allRunes(t).length, 5);
    assert.ok(Object.values(t.worn).every((l) => l.length === 1));
  }
});

test('Auto merge never takes a hero\'s only rune for a merge, but merges the bag\'s into it', () => {
  const s = state([], { knight: [['ember', 2]], archer: [['ember', 2]] });
  assert.equal(mergesReady(s), 0);
  assert.deepEqual(mergeAll(s), []);
  const t = state([['ember', 2]], { knight: [['ember', 2]] });
  assert.equal(mergesReady(t), 1);
  mergeAll(t);
  assert.deepEqual(said(t), { bag: [], worn: { knight: 'ember3' } });
});

test('Auto runes: every hero has one while there are enough, and only runes to spare are merged', () => {
  const heroes = ['knight', 'archer', 'wizard', 'cleric'];
  const s = state([['ember', 1], ['ember', 1], ['hawk', 1], ['hawk', 1]]);
  autoRunes(s, heroes);
  assert.equal(s.bag.length, 0);
  assert.ok(heroes.every((k) => s.worn[k]?.length === 1));
  // (two more: two merges, four heroes still served)
  s.bag.push({ id: 90, kind: 'ember', lv: 1 }, { id: 91, kind: 'hawk', lv: 1 });
  autoRunes(s, heroes);
  assert.ok(heroes.every((k) => s.worn[k]?.length === 1));
  assert.deepEqual(allRunes(s).map((r) => r.lv).sort(), [1, 1, 2, 2]);
  assert.equal(autoRunes(s, heroes), 0, 'asked again, nothing moves');
});

test('a tap chooses a rune, puts it down, or merges twins; a full hero is never refused', () => {
  const s = state([['ember', 1], ['ember', 1], ['gale', 1]], { knight: [['bulwark', 1]], archer: [['ember', 1]] });
  assert.equal(tapOf(s, null, 1), 'choose');
  assert.equal(tapOf(s, 1, 1), 'down');
  assert.equal(tapOf(s, 1, 2), 'merge');
  assert.equal(tapOf(s, 1, 3), 'choose');
  assert.equal(socketBlock(s, 1, 'knight', ['knight', 'archer']), null);
  assert.deepEqual(dropOf(s, 1, { kind: 'knight' }, ['knight', 'archer']), { do: 'set', kind: 'knight' });
  assert.match(socketBlock(s, 1, 'wizard', ['knight'])!, /not on the field/);
  const old = state([['ember', 1]], { knight: [['bulwark', 1], ['gale', 1], ['hawk', 1]] }, undefined);
  assert.match(socketBlock(old, 1, 'knight', ['knight'])!, /three sockets are full/);
});

test('the words and the marks say what a tap will do, and did', () => {
  const s = state([['ember', 1], ['gale', 1]], { knight: [['bulwark', 1]], archer: [['ember', 1]] });
  assert.match(chosenWords(s, 1)!.head, /^Ember I: \+14% attack/);
  assert.equal(chosenWords(s, 1)!.line, 'Tap a hero. Its old rune comes back to you');
  assert.equal(chosenWords(state([['ember', 1]]), 1)!.line, 'Tap a hero to give it');
  assert.match(chosenWords(state([['ember', 1], ['ember', 1]]), 1)!.line, /its match to merge/);
  assert.deepEqual([giveMark(s, 1, 'cleric'), giveMark(s, 1, 'knight').old?.kind, giveMark(s, 1, 'archer').merge], [{}, 'bulwark', 2]);
  assert.equal(gaveWords(s, 1, 'cleric'), `${heroName('cleric')} carries Ember I`);
  assert.equal(gaveWords(s, 1, 'knight'), `${heroName('knight')} carries Ember I. Bulwark I is back with your runes`);
  assert.equal(gaveWords(s, 1, 'archer'), `${heroName('archer')} now carries Ember II`);
  assert.equal(gaveWords(s, 3, 'archer'), `${heroName('archer')} carries Bulwark I, and ${heroName('knight')} Ember I`);
});

test('heroes side by side: the nearest body takes the tap, and no mark lies over another', () => {
  const at = [{ kind: 'knight', x: 100, top: 100, foot: 150 }, { kind: 'cleric', x: 116, top: 116, foot: 166 }, { kind: 'archer', x: 132, top: 100, foot: 150 }];
  for (const h of at) assert.equal(heroTapped(h.x, (h.top + h.foot) / 2, at), h.kind);
  assert.equal(heroTapped(300, 120, at), null);
  for (const w of [360, 393, 412]) {
    const m = layMarks([...at, { x: 8, top: 60, foot: 110 }].map((h) => ({ ...h, w: 52, h: 28 })), w, 40, 500);
    m.forEach((a, i) => {
      assert.ok(a.left >= 0 && a.left + 52 <= w && a.top >= 40 && a.top + 28 <= 500);
      m.forEach((b, j) => assert.ok(i === j || Math.abs(a.left - b.left) >= 52 || Math.abs(a.top - b.top) >= 28, `${w}: ${i} over ${j}`));
    });
  }
});
