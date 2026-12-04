// VAELKHAR-HEART (`docs/notes/vaelkhar-heart.md`): the Heart he wants back. Held in a run (settled, or saved in a slot) it is noted in the save;
// his binding with it held takes it back and gives the horn a gift (since EIDOLON-RIDERS his strike a tenth harder; it was his drain 25%
// becoming 30%); without it nothing changes; the save keeps it, and an old save that held or returned it loads and plays on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, startBattle, stepBattle, type Battle } from '../src/sim/battle';
import { armEidolon } from '../src/sim/eidolons';
import { orderEidolon } from '../src/sim/orders';
import { readEidolons } from '../src/sim/warHorn';
import { loadMeta, startedMeta, type Meta } from '../src/sim/meta';
import { armyRun, startStage } from '../src/sim/run';
import { fightRelics, relicEffects } from '../src/sim/relics';
import { settleRun } from '../src/sim/modes';
import { recordOf } from '../src/sim/armies';
import { chainById } from '../src/sim/eidolonChainData';
import { beginChain, bindChain, readyToBind } from '../src/sim/eidolonChains';
import { HEART_GIFT, heartGift, heartHeld, heartReturned, noteHeart, noteSavedHeart, returnHeart, withHeart } from '../src/sim/vaelkharHeart';
import { FIXED_PACKS } from '../src/sim/starter';
import { bindEidolon } from '../src/sim/warHorn';

/** A save with every other Eidolon bound, the Calamity cleared and Vaelkhar's chain ready to bind. */
function ready(): Meta {
  const m = startedMeta(7);
  m.unlocked = [...FIXED_PACKS[0].heroes];
  m.party = [...m.unlocked];
  for (const id of ['orcs', 'beasts', 'wildwood', 'labyrinth', 'infernal']) m.armies[id] = { ...recordOf(m, id), clears: 1 };
  m.calamity = { best: 30, clears: 1 };
  for (const e of ['askel', 'nivra', 'aurelan', 'voltara', 'gorm']) bindEidolon(m, e);
  assert.ok(beginChain(m, 'vaelkhar'));
  m.quests!.chains = { ...m.quests!.chains, vaelkhar: { part: 5, progress: 0, trialWon: true } };
  m.quests!.pieces = ['blackScale', 'unansweredLetter', 'crownTine'];
  assert.equal(readyToBind(m)?.id, 'vaelkhar');
  return m;
}

test('the Heart is noted from a settled run, or from a saved slot, and only once', () => {
  const m = ready();
  assert.equal(heartHeld(m), false);
  assert.equal(noteHeart(m, ['maneThread']), false);
  assert.equal(noteHeart(m, ['maneThread', 'dragonHeart']), true);
  assert.ok(heartHeld(m));
  assert.equal(noteHeart(m, ['dragonHeart']), false, 'already noted');
  // (a settled fight of a run holding it)
  const n = ready();
  const run = armyRun(5, 'orcs', n.party, n.castle);
  run.relics = ['dragonHeart'];
  settleRun(n, run, { won: false, stage: 1, stars: 0 });
  assert.ok(heartHeld(n));
  // (a run saved in a slot: the tower's)
  const s = ready();
  const slots: Record<string, string> = { 'legends.tower': JSON.stringify({ relics: ['oathRing', 'dragonHeart'] }), 'legends.run': 'not json' };
  assert.equal(noteSavedHeart(s, { getItem: (k) => slots[k] ?? null }), true);
  assert.ok(heartHeld(s));
  const none = ready();
  assert.equal(noteSavedHeart(none, { getItem: () => null }), false);
  assert.equal(heartHeld(none), false);
});

test("binding Vaelkhar with the Heart held returns it: the gift is the horn's, once; without it, nothing", () => {
  const m = ready();
  noteHeart(m, ['dragonHeart']);
  const c = chainById('vaelkhar')!;
  const beats = withHeart(c.binding!);
  assert.equal(beats.length, c.binding!.length + 2);
  assert.equal(beats.at(-1)!.beat, 'bound');
  assert.ok(beats.every((b, i) => i === 0 || b.at >= beats[i - 1].at), 'beats in order');
  assert.ok(beats.some((b) => b.who === 'eidolon' && /heart/.test(b.text ?? '')));
  assert.equal(heartGift(m), 0, 'before the binding');
  assert.ok(bindChain(m, 'vaelkhar'));
  assert.ok(heartReturned(m) && !heartHeld(m));
  assert.equal(heartGift(m), HEART_GIFT);
  assert.equal(returnHeart(m), false, 'once');
  assert.equal(noteHeart(m, ['dragonHeart']), false, 'a return is never undone');
  // (no Heart: bound as before, no gift)
  const plain = ready();
  assert.ok(bindChain(plain, 'vaelkhar'));
  assert.equal(heartGift(plain), 0);
  assert.equal(plain.eidolons!.heart, undefined);
});

test('the gift in a fight: his strike falls a tenth harder once the Heart is returned (EIDOLON-RIDERS: he drains no more)', () => {
  const took = (gift: number): number => {
    const b: Battle = startBattle(3);
    bareBoard(b);
    b.units = [];
    b.phase = 'fight';
    b.kits = {};
    addUnit(b, 'knight', 3, 9);
    const boss = addUnit(b, 'orcWarlord', 4, 1);
    assert.ok(armEidolon(b, 'vaelkhar', { gift }));
    assert.ok(orderEidolon(b, 'vaelkhar'));
    // (EIDOLON-EPIC 3: his strike is two hits, the drag and the spit on the tick after)
    stepBattle(b);
    stepBattle(b);
    return (boss.maxHp - boss.hp) / boss.maxHp;
  };
  const base = took(0);
  const gift = took(HEART_GIFT);
  assert.ok(Math.abs(gift / base - (1 + HEART_GIFT)) < 0.01, `${base} -> ${gift}`);
});

test('the save keeps the Heart (junk dropped)', () => {
  assert.equal(readEidolons({ horn: 0, heart: 'held' })?.heart, 'held');
  assert.equal(readEidolons({ horn: 0, heart: 'returned' })?.heart, 'returned');
  assert.equal(readEidolons({ horn: 0, heart: 'lost' })?.heart, undefined);
  assert.equal(readEidolons({ horn: 0 })?.heart, undefined);
});

test('an old save that equipped the Heart (from before EIDOLON-RIDERS: a run holding it, and the Heart returned) loads and plays on', () => {
  // (the save as an older build wrote it: Vaelkhar bound and chosen, the Heart returned, and a run slot whose relics hold the Heart)
  const m = ready();
  assert.ok(bindChain(m, 'vaelkhar'));
  noteHeart(m, ['dragonHeart']);
  m.eidolons!.heart = 'returned';
  const run = armyRun(5, 'orcs', m.party, m.castle);
  run.relics = ['oathRing', 'dragonHeart'];
  const store: Record<string, string> = { 'legends.meta': JSON.stringify(m), 'legends.run': JSON.stringify(run) };
  const got = { getItem: (k: string) => store[k] ?? null };
  const loaded = loadMeta(7, got);
  assert.equal(loaded.eidolons?.heart, 'returned', 'the return is kept');
  assert.ok(loaded.eidolons?.bound?.includes('vaelkhar'));
  assert.equal(heartGift(loaded), HEART_GIFT, 'and the gift with it');
  assert.equal(noteSavedHeart(loaded, got), false, 'a slot holding it never undoes the return');
  // (the saved run, holding the Heart as a relic, starts its fight with the relic's own effect, and his call answers with the gift)
  const saved = JSON.parse(store['legends.run']) as typeof run;
  const b = startStage(saved);
  assert.ok(fightRelics(relicEffects(saved.relics)).relics, 'the relic still reads');
  b.phase = 'fight';
  const boss = b.units.find((u) => u.side === 'foe')!;
  const was = boss.hp;
  assert.ok(armEidolon(b, 'vaelkhar', { gift: heartGift(loaded) }));
  assert.ok(orderEidolon(b, 'vaelkhar'));
  for (let i = 0; i < 3; i++) stepBattle(b);
  assert.ok(boss.hp < was || !boss.alive, 'his strike lands');
  // (a save that only held it, never bound with it, keeps it held and no gift)
  const held = ready();
  noteHeart(held, ['dragonHeart']);
  const h = loadMeta(7, { getItem: (k) => (k === 'legends.meta' ? JSON.stringify(held) : null) });
  assert.ok(heartHeld(h));
  assert.equal(heartGift(h), 0);
});
