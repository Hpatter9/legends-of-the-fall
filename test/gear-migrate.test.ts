// SEVEN-SLOT GEAR's save move (docs/notes/gear-runes-design.md, section 10), kept with the gear gone (KEPT-RELICS 5): a save from before
// seven slots is still moved over once as it loads, before its gear is paid back (`gearGone.ts`), so the pay-back counts every piece,
// the gift of a whole old set's fourth piece included. (The gear's own rules and their tests went with it; these are the move's.)

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadMeta, saveMeta, startedMeta, type Meta } from '../src/sim/meta';
import { EQUIP_BASES, EQUIP_SLOTS, type EquipSlot, type Equipment, type NewEquipment } from '../src/sim/equipment';
import { OLD_BASES } from '../src/sim/equipBases';
import { SET_OF_BASE } from '../src/sim/gearSets';
import { GEAR_V, migrateGear } from '../src/sim/gearMigrate';

const memory = () => {
  const box: Record<string, string> = {};
  return { setItem: (k: string, v: string) => void (box[k] = v), getItem: (k: string) => box[k] ?? null };
};
/** A save as 0.331.0 wrote it: the old three slots and no gear version. */
function oldSave(seed: number, pieces: (NewEquipment & { wear?: number })[], worn: Record<string, Record<string, number>>): Meta {
  const m = startedMeta(seed);
  delete m.gearV;
  m.equipment = pieces.map((p, i) => ({ id: i + 1, base: p.base, rarity: p.rarity, level: p.level, ...(p.wear ? { wear: p.wear } : {}) }));
  m.nextItem = pieces.length + 1;
  m.equipped = worn as Meta['equipped'];
  return m;
}
const reload = (m: Meta): Meta => {
  const s = memory();
  saveMeta(m, s);
  return loadMeta(m.seed, s);
};
/** The piece a kind wore in a slot, as the save keeps it. */
const wornIn = (m: Meta, kind: string, slot: EquipSlot): Equipment | undefined => m.equipment?.find((x) => x.id === m.equipped?.[kind]?.[slot]);

test('an old save moves over: weapon to the right hand, armour to the torso, a trinket to its base\'s slot; nothing is lost', () => {
  const m = oldSave(
    3,
    [
      { base: 'runedBlade', rarity: 3, level: 5 },
      { base: 'chainMail', rarity: 2, level: 3, wear: 7 },
      { base: 'circlet', rarity: 1, level: 1 },
      { base: 'bootsOfHaste', rarity: 2, level: 2 },
      { base: 'ironRing', rarity: 4, level: 6, wear: 2.5 },
      { base: 'claymore', rarity: 1, level: 1 },
    ],
    { knight: { weapon: 1, armour: 2, trinket: 3 }, samurai: { trinket: 4 }, archer: { trinket: 5 } },
  );
  const before = m.equipment!.map((x) => x.id);
  const back = reload(m);
  assert.equal(back.gearV, GEAR_V);
  assert.deepEqual(back.equipment!.map((x) => x.id), before, 'every piece is still owned');
  assert.equal(wornIn(back, 'knight', 'main')!.base, 'runedBlade');
  assert.equal(wornIn(back, 'knight', 'torso')!.base, 'chainMail');
  assert.equal(wornIn(back, 'knight', 'head')!.base, 'circlet');
  assert.equal(wornIn(back, 'samurai', 'feet')!.base, 'bootsOfHaste');
  assert.equal(wornIn(back, 'archer', 'acc')!.base, 'ironRing');
  // (Hester's welcome: everything mended, once, and noted)
  assert.ok(back.equipment!.every((x) => !x.wear));
  assert.equal(back.gearNote?.mended, true);
  // (a second load moves nothing and mends nothing)
  back.equipment![0].wear = 3;
  const again = reload(back);
  assert.equal(again.equipment![0].wear, 3);
  assert.deepEqual(again.equipped, back.equipped);
});

test('two pieces landing in one slot: the trinket stays worn, the other goes to the stash (never sold), noted', () => {
  const m = oldSave(4, [{ base: 'grimoire', rarity: 2, level: 4 }, { base: 'scryingOrb', rarity: 3, level: 2 }, { base: 'mageRobe', rarity: 1, level: 1 }], { wizard: { weapon: 1, armour: 3, trinket: 2 } });
  const back = reload(m);
  assert.equal(wornIn(back, 'wizard', 'off')!.base, 'scryingOrb');
  assert.equal(wornIn(back, 'wizard', 'torso')!.base, 'mageRobe');
  assert.equal(back.equipment!.length, 3, 'the Grimoire is kept');
  assert.ok(!Object.values(back.equipped!.wizard!).includes(1), 'and is spare');
  assert.deepEqual(back.gearNote?.moved?.wizard, [1]);
});

test('a hero wearing a full old set is given a Common fourth piece of it; two pieces of a set get none', () => {
  const pieces = [{ base: 'frostbrand', rarity: 2 as const, level: 3 }, { base: 'silkenRobe', rarity: 2 as const, level: 3 }, { base: 'sapphireRing', rarity: 1 as const, level: 2 }];
  const back = reload(oldSave(5, pieces, { samurai: { weapon: 1, armour: 2, trinket: 3 } }));
  const worn = EQUIP_SLOTS.map((s) => wornIn(back, 'samurai', s)).filter((x): x is Equipment => !!x);
  assert.equal(worn.length, 4);
  const gift = worn.find((x) => !OLD_BASES.has(x.base))!;
  assert.equal(SET_OF_BASE[gift.base].id, 'frost');
  assert.equal(gift.rarity, 1);
  assert.deepEqual(back.gearNote?.gifted?.samurai, [gift.id]);
  // (a hero with two old pieces of a set gets no gift; Windrunner had only two)
  const n = oldSave(6, [{ base: 'leatherJerkin', rarity: 1, level: 1 }, { base: 'bootsOfHaste', rarity: 1, level: 1 }, { base: 'frostbrand', rarity: 1, level: 1 }], { knight: { armour: 1, trinket: 2 }, samurai: { weapon: 3 } });
  assert.equal(reload(n).equipment!.length, 3);
});

test('every combination of the old three slots moves without losing a piece or wearing one twice', () => {
  const weapons = ['ironSword', 'grimoire', 'huntersBow'];
  const armours = ['chainMail', 'mageRobe'];
  const trinkets = ['luckyCharm', 'scryingOrb', 'circlet', 'bootsOfHaste', 'vialOfVigor', 'scholarScroll'];
  for (const w of [undefined, ...weapons])
    for (const a of [undefined, ...armours])
      for (const t of [undefined, ...trinkets]) {
        const pieces = [w, a, t].filter((x): x is string => !!x).map((base) => ({ base, rarity: 2 as const, level: 2 }));
        const slots: Record<string, number> = {};
        let id = 1;
        if (w) slots.weapon = id++;
        if (a) slots.armour = id++;
        if (t) slots.trinket = id++;
        const back = reload(oldSave(7, pieces, { knight: slots }));
        assert.equal(back.equipment!.length, pieces.length, `${w} ${a} ${t}: nothing lost`);
        const ids = Object.values(back.equipped?.knight ?? {});
        assert.equal(new Set(ids).size, ids.length);
        // (only the left hand can take two: the Grimoire with a left-hand trinket)
        const clash = w === 'grimoire' && t && EQUIP_BASES[t].slot === 'off';
        assert.equal(ids.length, pieces.length - (clash ? 1 : 0), `${w} ${a} ${t}`);
      }
});

test('a fresh save needs no move, and the move never runs twice on the same save', () => {
  const m = startedMeta(9);
  assert.equal(m.gearV, GEAR_V);
  assert.equal(migrateGear(m), false);
});
