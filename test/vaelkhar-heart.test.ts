// VAELKHAR-HEART (`docs/notes/vaelkhar-heart.md`): the Heart he wants back. Held in a run (settled, or saved in a slot) it is noted in the save;
// his binding with it held took it back and gave the horn a gift (since EIDOLON-RIDERS his strike a tenth harder; it was his drain 25%
// becoming 30%; CALAMITY-GONE: his chain went with the Calamity, so a save that bound him keeps what it had); the save keeps it, and an
// old save that held or returned it loads and plays on.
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
import { HEART_GIFT, heartGift, heartHeld, noteHeart, noteSavedHeart } from '../src/sim/vaelkharHeart';
import { FIXED_PACKS } from '../src/sim/starter';
import { bindEidolon } from '../src/sim/warHorn';

/** A save with every other Eidolon bound. (CALAMITY-GONE: Vaelkhar's chain opened with the Calamity cleared, and went with it; a save
 *  that had bound him keeps him, as `boundVaelkhar` makes one.) */
function ready(): Meta {
  const m = startedMeta(7);
  m.unlocked = [...FIXED_PACKS[0].heroes];
  m.party = [...m.unlocked];
  for (const id of ['orcs', 'beasts', 'wildwood', 'labyrinth', 'infernal']) m.armies[id] = { ...recordOf(m, id), clears: 1 };
  for (const e of ['askel', 'nivra', 'aurelan', 'voltara', 'gorm']) bindEidolon(m, e);
  return m;
}
/** The same, with Vaelkhar bound, as an older save kept him. */
function boundVaelkhar(): Meta {
  const m = ready();
  bindEidolon(m, 'vaelkhar');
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
  // (a run saved in a slot: a quest run's)
  const s = ready();
  const slots: Record<string, string> = { 'legends.questRun': JSON.stringify({ relics: ['oathRing', 'dragonHeart'] }), 'legends.run': 'not json' };
  assert.equal(noteSavedHeart(s, { getItem: (k) => slots[k] ?? null }), true);
  assert.ok(heartHeld(s));
  const none = ready();
  assert.equal(noteSavedHeart(none, { getItem: () => null }), false);
  assert.equal(heartHeld(none), false);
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
  const m = boundVaelkhar();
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
