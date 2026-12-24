// KING-SPELLS batch 5 (docs/notes/king-spells-b5.md): the schools' fourteen spells' own painted art: their emblems as icons and as each spell's authored art. Their sounds still borrow a first spell's (`SPELL_SOUND`).
// (What each looks like on the board is `test/king-deeds.test.ts`: BATTLE-FX step C repainted them, and their sheets left the download.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../src/sim/battle';
import { SPELL_IDS } from '../src/sim/spells';
import { SPELL_LOOK, SPELL_SOUND } from '../src/sim/spellSounds';
import { ABILITY_LOOKS, abilitySource } from '../src/render/abilityLooks';
import { SPELL_SIGNATURES } from '../src/render/spellSignatures';

// (KING-FIRST 1's sixteen borrow their looks until their art lands, `SPELL_LOOK`; this batch is about the fourteen and the first 35)
const NEW = (Object.keys(SPELL_SOUND) as (keyof typeof SPELL_SOUND)[]).filter((id) => !(id in SPELL_LOOK));
const LOOKED = SPELL_IDS.filter((id) => !(id in SPELL_LOOK));
const KING_ICONS = JSON.parse(readFileSync('src/art/fx/kings/icons.json', 'utf8')) as string[];

test('each has its own round emblem as its icon and as its authored art, and no first spell lost its own', () => {
  assert.equal(NEW.length, 14);
  assert.deepEqual([...KING_ICONS].sort(), [...NEW].sort());
  for (const id of NEW) {
    const row = ABILITY_LOOKS[`spell:${id}`];
    assert.ok(row && row.atlas === 9 && row.motif.length > 10, id);
    assert.equal(SPELL_SIGNATURES[id].cast[0].art, `spell:${id}`);
  }
  const sources = LOOKED.map((id) => abilitySource(`spell:${id}`));
  assert.equal(new Set(sources).size, LOOKED.length, 'thirty-five spells, thirty-five paintings');
});
