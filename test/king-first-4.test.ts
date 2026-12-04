// KING-FIRST 4 (docs/notes/king-first-4.md; the owner-approved design, docs/design/king-first.md sections 8 and 9): the king chosen first, the
// kings owned and won, and the three hero groups of one family.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadMeta, newMeta, saveMeta, startedMeta } from '../src/sim/meta';
import { readKing } from '../src/sim/king';
import { chooseKing, KING_MILESTONES, kingHeld, kingsOwned, kingWay, needsKing, settleKings } from '../src/sim/kingsOwned';
import { STARTING_SCHOOLS } from '../src/sim/schools';
import { CLASS_OF, FIXED_PACKS } from '../src/sim/starter';
import { traitsOf } from '../src/sim/traits';
import { isContent } from '../src/sim/unlockRules';

const clear = (m: { armies: Record<string, unknown> }, army: string) => (m.armies[army] = { best: 15, won: 15, clears: 1, stars: {} });
const store = () => {
  const raw: Record<string, string> = {};
  return { getItem: (k: string) => raw[k] ?? null, setItem: (k: string, v: string) => void (raw[k] = v) };
};

test('a new save chooses its king first: one of the three starting kings, and only those', () => {
  const m = newMeta(1);
  assert.equal(needsKing(m), true);
  assert.deepEqual(kingsOwned(m), []);
  assert.equal(chooseKing(m, 'frost_witch'), false, 'not a starting king');
  assert.equal(chooseKing(m, 'nobody'), false);
  assert.ok(chooseKing(m, 'ash_empress'));
  assert.equal(needsKing(m), false);
  assert.deepEqual(kingsOwned(m), ['ash_empress']);
  assert.ok(kingHeld(m, 'ash_empress') && !kingHeld(m, 'iron_stag'));
  assert.deepEqual([...STARTING_SCHOOLS], ['iron_stag', 'ash_empress', 'sun_viper']);
});

// (KING-FIRST 7, the owner-approved design's section 8: a quested king is won by its quest, not by the clear; the clear opens the quest, held by
// `king-first-7.test.ts`. The two starting kings not chosen still come with the third army)
test('a save still choosing wins no king; once chosen, an army\'s clear wins no quested king, and the third army brings the two starting kings', () => {
  const m = newMeta(2);
  clear(m, 'undead');
  assert.deepEqual(settleKings(m), []);
  assert.deepEqual(kingsOwned(m), []);
  chooseKing(m, 'iron_stag');
  assert.deepEqual(settleKings(m), [], 'the Necromancer is won by his quest');
  clear(m, 'wildwood');
  clear(m, 'yokai');
  assert.deepEqual(settleKings(m), []);
  assert.deepEqual(Object.keys(KING_MILESTONES).sort(), ['ash_empress', 'frost_witch', 'gilded_necromancer', 'iron_stag', 'moon_oracle', 'rose_duchess', 'storm_corsair', 'sun_viper']);
  // (the two starting kings not chosen come with the third army, told once)
  clear(m, 'beasts');
  assert.deepEqual(settleKings(m).sort(), ['ash_empress', 'sun_viper']);
  assert.deepEqual(settleKings(m), [], 'once');
  assert.equal(kingWay('sun_viper', true), 'Clear the Beast Packs to win her service');
  assert.equal(kingWay('rose_duchess', true), 'Clear the Labyrinth, then answer her summons on the quest board');
  assert.equal(kingWay('storm_corsair', false), 'Clear the Ogre Clans, then answer his summons on the quest board');
  assert.equal(kingWay('ember_sovereign', false), null, 'a bought one is not won by play');
});

test('an old save owns the three, the king it rules as and every king it has already won, quietly', () => {
  const m = startedMeta(3);
  delete m.king!.owned;
  clear(m, 'labyrinth');
  assert.deepEqual(settleKings(m, 'storm_corsair'), [], 'nothing told');
  assert.deepEqual(kingsOwned(m).sort(), ['ash_empress', 'iron_stag', 'rose_duchess', 'storm_corsair', 'sun_viper']);
  // (and through a save and a load)
  const s = store();
  saveMeta(m, s);
  assert.deepEqual(loadMeta(1, s).king!.owned, m.king!.owned);
  assert.deepEqual(readKing({ xp: 0, owned: ['iron_stag', 'iron_stag', 'nobody', 7] })!.owned, ['iron_stag']);
});

// (KING-FIRST 7, the owner's call: the groups are the Holy, the Frontier and the Knightly; the Samurai, the Restless Dead and the Yokai before)
test('the three groups: three plain, pullable heroes of one family each, a front, a fighter and a back-liner', () => {
  assert.deepEqual(FIXED_PACKS.map((p) => p.id), ['holy', 'frontier', 'knightly']);
  assert.deepEqual(FIXED_PACKS.map((p) => p.heroes.join()), ['paladin,inquisitor,cleric', 'beastmaster,mercenary,ranger', 'knight,minotaur,banneret']);
  const family = { holy: 'holy', frontier: 'frontier', knightly: 'knightly' } as Record<string, string>;
  const all = new Set<string>();
  for (const p of FIXED_PACKS) {
    assert.equal(new Set(p.heroes).size, 3, p.id);
    for (const k of p.heroes) {
      assert.ok(traitsOf(k).includes(family[p.id]), `${k} is of ${family[p.id]}`);
      assert.equal(isContent(k), false, `${k} is pullable`);
      assert.ok(!all.has(k), `${k} in one group only`);
      all.add(k);
    }
    // (something at the back: a shooter, a caster or a support; the Knightly have none in their family, and fight from the front)
    if (p.id !== 'knightly') assert.ok(p.heroes.some((k) => ['shooter', 'caster', 'support'].includes(CLASS_OF[k])), `${p.id} has a back-liner`);
    assert.ok(p.line.length > 20 && p.chips.length === 3, p.id);
  }
});
