import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadMeta, saveMeta, startedMeta } from '../src/sim/meta';
import { openChest, peekChest, sumLoot } from '../src/sim/armyStars';
import { grantSpells, KINGS_OWN, MILESTONE_SPELLS, rollScroll, sourceMet, spellLock, TOWER_ROW, TOWER_SPELLS } from '../src/sim/spellSources';
import { SCHOOLS, STARTING_SCHOOLS } from '../src/sim/schools';
import { SPELL_IDS, STARTER_SPELLS, type SpellId } from '../src/sim/spells';

const store = () => {
  const raw: Record<string, string> = {};
  return { raw, getItem: (k: string) => raw[k] ?? null, setItem: (k: string, v: string) => void (raw[k] = v) };
};
const clear = (m: ReturnType<typeof startedMeta>, army: string) => (m.armies[army] = { best: 1, won: 1, clears: 1, stars: {} });

// (KING-FIRST 1, docs/notes/king-first-1.md: the owner-approved King First design. The three starting schools' ten each unlock a row at a time
// with the Mage Tower's seven levels; their first two are their king's own; the other schools' spells keep their old levels; Meteor Shower,
// Earthquake and Bulwark left the milestones for their schools' rows. These tests were changed to match.)
test('every spell past the starting three comes from the Mage Tower, a milestone or its king, and from one only', () => {
  for (const id of SPELL_IDS) {
    if (STARTER_SPELLS.includes(id)) continue;
    const sources = [TOWER_SPELLS[id] !== undefined, MILESTONE_SPELLS[id] !== undefined, KINGS_OWN.has(id)].filter(Boolean).length;
    assert.equal(sources, 1, id);
  }
  // (a starting school's row by place: none for the first two, then the tower's levels 1, 1, 2, 3, 4, 5, 6 and 7)
  for (const k of STARTING_SCHOOLS)
    SCHOOLS[k].spells.forEach((id, i) => {
      // (the starting three are still known to every save until the King page, phase 3: Heal is Sun's Ward, Meteor Fire's third)
      if (!STARTER_SPELLS.includes(id)) assert.equal(KINGS_OWN.has(id) ? 0 : TOWER_SPELLS[id], TOWER_ROW[i], `${k} ${id}`);
    });
  assert.deepEqual([...TOWER_ROW], [0, 0, 1, 1, 2, 3, 4, 5, 6, 7]);
  for (const [lvl, n] of [[1, 8], [2, 9], [3, 8], [4, 6], [5, 3], [6, 3], [7, 3]] as const) assert.equal(Object.values(TOWER_SPELLS).filter((x) => x === lvl).length, n, `level ${lvl}`);
});

test('the Mage Tower teaches its spells as it rises, and only once; a king\'s own first two are never taught by it', () => {
  const m = startedMeta(1);
  assert.deepEqual(grantSpells(m), []);
  m.castle.mageTower = 1;
  assert.deepEqual(grantSpells(m).sort(), ['cinders', 'gale', 'icewall', 'rally', 'snare', 'spearThrow', 'venom', 'viperStrike']);
  assert.deepEqual(grantSpells(m), [], 'once');
  m.castle.mageTower = 7;
  const all = grantSpells(m);
  for (const id of ['dawn', 'unbroken', 'starfall', 'quake', 'bulwark'] as SpellId[]) assert.ok(all.includes(id), id);
  for (const id of KINGS_OWN) assert.equal(m.spellbook.owned.includes(id), false, id);
  assert.equal(sourceMet(m, 'shieldBash'), false);
});

test('the grand spells left of the milestones are earned by them', () => {
  const m = startedMeta(2);
  clear(m, 'undead');
  assert.deepEqual(grantSpells(m), ['resurrect']);
  clear(m, 'golems');
  clear(m, 'beasts');
  assert.deepEqual(grantSpells(m).sort(), ['wolves']);
  assert.deepEqual(Object.keys(MILESTONE_SPELLS).sort(), ['deepfreeze', 'resurrect', 'wolves']);
});

test('a save loads with the spells it bought before, and learns what it has already earned', () => {
  const s = store();
  const m = startedMeta(3);
  m.spellbook.owned.push('starfall');
  m.castle.mageTower = 2;
  saveMeta(m, s);
  const back = loadMeta(1, s);
  for (const id of ['starfall', 'rally', 'hex', 'warcry'] as SpellId[]) assert.ok(back.spellbook.owned.includes(id), id);
  assert.equal(back.spellbook.owned.includes('pikeWall'), false);
});

test('the spellbook says where an unknown spell comes from', () => {
  const m = startedMeta(4);
  assert.match(spellLock(m, 'unbroken')!.line, /Mage Tower at level 7/);
  assert.match(spellLock(m, 'resurrect')!.line, /clear the Undead Legion/);
  assert.match(spellLock(m, 'ember')!.line, /Known from the start to the Fire king/);
  assert.equal(spellLock(m, 'heal'), null);
  assert.ok(spellLock(m, 'rally')!.rank < spellLock(m, 'resurrect')!.rank, 'the tower first');
});

test('a gold chest may hold a scroll of a spell not known; it is the same each time and teaches the spell when opened', () => {
  const m = startedMeta(5);
  assert.equal(rollScroll(m, 1, 'silver'), null);
  assert.equal(rollScroll(m, 1, 'bronze'), null);
  let seed = 0;
  while (!rollScroll(m, seed, 'gold')) seed++;
  const id = rollScroll(m, seed, 'gold')!;
  assert.equal(rollScroll(m, seed, 'gold'), id, 'the same chest, the same scroll');
  assert.equal(m.spellbook.owned.includes(id), false);
  m.stash = [{ army: 'orcs', at: 10, tier: 0, seed }];
  const peek = peekChest(m, 0)!;
  assert.equal(m.spellbook.owned.includes(id), false, 'a peek teaches nothing');
  const loot = openChest(m, 0)!;
  assert.deepEqual(loot.items, peek.items);
  assert.ok(m.spellbook.owned.includes(id));
  assert.deepEqual(sumLoot([loot]).spells.map((it) => it.spell), [id]);
  // (a save that knows every spell finds no scroll)
  m.spellbook.owned = [...SPELL_IDS];
  assert.equal(rollScroll(m, seed, 'gold'), null);
});

test('scrolls turn up in a fair share of gold chests and more of Mythic ones', () => {
  const m = startedMeta(6);
  const share = (kind: string) => Array.from({ length: 400 }, (_, i) => rollScroll(m, i, kind)).filter(Boolean).length / 400;
  const gold = share('gold');
  const mythic = share('mythic');
  assert.ok(gold > 0.2 && gold < 0.4, String(gold));
  assert.ok(mythic > gold, String(mythic));
});
