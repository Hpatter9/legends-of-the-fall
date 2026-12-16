// KEEP-LEAN (docs/notes/keep-lean.md): which of the large kept sheets a fight keeps (`leanKeep`, `predictKept` in render/texReadyRules.ts).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/sim/battle';
import { KEEP_RECENT, leanKeep, leanSheet, predictKept, type KeptNeeds } from '../src/render/texReadyRules';
import { KEPT_NEEDS } from '../src/render/keptNeedsData';
import { ALL_HEROES } from '../src/sim/units';
import { SPELLS } from '../src/sim/spells';
import { SPELL_SESSIONS } from '../src/render/spellLooks';
import { BFX_CORE } from '../src/render/blenderFxData';

const IDS = ['spell-sheet-a-toolkit', 'spell-sheet-f-martial', 'spell-sheet-u-ultimate', 'bfx-px-1', 'bfx-px-91', 'bfx-soft-0', 'aura-atlas', 'painted-magic', 'king:sheet'];

test('only the spell atlases and the core Blender atlases are lean; the rest are always kept', () => {
  assert.deepEqual(IDS.filter(leanSheet), ['spell-sheet-a-toolkit', 'spell-sheet-f-martial', 'spell-sheet-u-ultimate', 'bfx-px-1', 'bfx-px-91']);
  assert.deepEqual(leanKeep(IDS, new Set(), new Map(), 5).keep, ['bfx-soft-0', 'aura-atlas', 'painted-magic', 'king:sheet']);
});

test('a predicted sheet is kept and the others let go', () => {
  const { keep, drop } = leanKeep(IDS, new Set(['spell-sheet-f-martial', 'bfx-px-1']), new Map(), 5);
  assert.ok(keep.includes('spell-sheet-f-martial') && keep.includes('bfx-px-1'));
  assert.deepEqual(drop, ['spell-sheet-a-toolkit', 'spell-sheet-u-ultimate', 'bfx-px-91']);
});

test('a sheet drawn in this fight or the one before is kept, and let go after', () => {
  assert.equal(KEEP_RECENT, 2);
  const used = new Map([['bfx-px-91', 4]]);
  assert.ok(leanKeep(IDS, new Set(), used, 4).keep.includes('bfx-px-91'));
  assert.ok(leanKeep(IDS, new Set(), used, 5).keep.includes('bfx-px-91'));
  assert.ok(leanKeep(IDS, new Set(), used, 6).drop.includes('bfx-px-91'));
});

test('the prediction reads the heroes (field and bench), the spells and the army', () => {
  const needs: KeptNeeds = { always: ['bfx-px-1'], hero: { knight: ['spell-sheet-f-martial'], cleric: ['spell-sheet-c-healers'] }, spell: { comet: ['bfx-px-91'] }, army: { yokai: ['spell-sheet-g-spells'] } };
  assert.deepEqual([...predictKept(needs, { heroes: ['knight'], spells: [], army: 'orcs' })].sort(), ['bfx-px-1', 'spell-sheet-f-martial']);
  assert.deepEqual([...predictKept(needs, { heroes: ['knight', 'cleric', 'nobody'], spells: ['comet', 'heal'], army: 'yokai' })].sort(), ['bfx-px-1', 'bfx-px-91', 'spell-sheet-c-healers', 'spell-sheet-f-martial', 'spell-sheet-g-spells']);
});

test('the recorded data names only sheets there are, and real heroes and spells', () => {
  const sheets = new Set([...Object.keys(SPELL_SESSIONS).map((s) => `spell-sheet-${s}`), ...BFX_CORE.map((a) => `bfx-px-${a}`)]);
  const all = [...KEPT_NEEDS.always, ...Object.values(KEPT_NEEDS.hero).flat(), ...Object.values(KEPT_NEEDS.spell).flat(), ...Object.values(KEPT_NEEDS.army).flat()];
  for (const id of all) assert.ok(leanSheet(id) && sheets.has(id), id);
  for (const s of Object.keys(KEPT_NEEDS.spell)) assert.ok(s in SPELLS, s);
  for (const h of Object.keys(KEPT_NEEDS.hero)) assert.ok(ALL_HEROES.includes(h), h);
  // (the point of it: a starter party's fight keeps far fewer than the whole set of fourteen)
  const starter = predictKept(KEPT_NEEDS, { heroes: ['knight', 'archer', 'wizard'], spells: ['heal', 'meteor'], army: 'orcs' });
  assert.ok(starter.size <= 6, `${[...starter]}`);
});
