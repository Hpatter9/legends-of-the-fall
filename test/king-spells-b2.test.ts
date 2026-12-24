// KING-SPELLS batch 2 (docs/notes/king-spells-b2.md): the Schools of the Crown (its Decrees are gone: DECREES-GONE, `decrees-gone.test.ts`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
// (the battle first: the spells and the sim's other modules read each other as they load)
import '../src/sim/battle';
import { SPELLS, SPELL_IDS } from '../src/sim/spells';
import { firstSpells, schoolOf, SCHOOLS, SCHOOL_IDS, SHARED_SCHOOL } from '../src/sim/schools';
import { PAID_RULERS, RULERS } from '../src/rulerRules';

test('every ruler leads a school, every school spell is a real spell, and every spell but one has a school', () => {
  // (each free ruler leads a school of their own; COSMETICS: each ruler bought in the Shop leads a free ruler's school, the same spells, so
  //  buying one changes the look alone)
  assert.deepEqual([...SCHOOL_IDS].sort(), RULERS.filter((r) => !PAID_RULERS[r.id]).map((r) => r.id).sort());
  for (const r of RULERS.filter((x) => PAID_RULERS[x.id])) {
    assert.ok(SHARED_SCHOOL[r.id] && SCHOOL_IDS.includes(SHARED_SCHOOL[r.id]), r.id);
    assert.equal(schoolOf(r.id), SCHOOLS[SHARED_SCHOOL[r.id]], r.id);
  }
  for (const id of SCHOOL_IDS) {
    const s = SCHOOLS[id];
    assert.ok(s.spells.length >= 3 && s.spells.every((x) => x in SPELLS), id);
    assert.equal(firstSpells(s).length, 2);
  }
  const homeless = SPELL_IDS.filter((x) => !SCHOOL_IDS.some((id) => SCHOOLS[id].spells.includes(x)));
  assert.deepEqual(homeless, []);
});
