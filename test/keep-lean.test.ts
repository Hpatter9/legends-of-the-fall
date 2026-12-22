// KEEP-LEAN (docs/notes/keep-lean.md): which of the large kept sheets a fight keeps (`leanKeep`, `predictKept` in render/texReadyRules.ts).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/sim/battle';
import { KEEP_RECENT, LEAN_SHEETS, LET_GO_MS, LET_GO_PER_FRAME, fighterSheetUrl, leanKeep, leanSheet, mayLetGo, predictKept, staleSheet, type KeptNeeds } from '../src/render/texReadyRules';
import { KEPT_NEEDS } from '../src/render/keptNeedsData';
import { ALL_HEROES } from '../src/sim/units';
import { SPELLS } from '../src/sim/spells';
import { SPELL_SESSIONS } from '../src/render/spellLooks';
import { ROYAL_ROWS } from '../src/render/royalPaintRules';
import { BFX_CORE } from '../src/render/blenderFxData';

const IDS = ['spell-sheet-a-toolkit', 'spell-sheet-f-martial', 'spell-sheet-u-ultimate', 'bfx-px-1', 'royal-steel', 'bfx-soft-0', 'aura-atlas', 'painted-magic', 'king:sheet'];

test('only the large spell atlases and the painted sheets are lean; the small ones and the rest are always kept', () => {
  assert.deepEqual(IDS.filter(leanSheet), ['spell-sheet-a-toolkit', 'spell-sheet-f-martial', 'royal-steel']);
  assert.deepEqual(leanKeep(IDS, new Set(), new Map(), 5).keep, ['spell-sheet-u-ultimate', 'bfx-px-1', 'bfx-soft-0', 'aura-atlas', 'painted-magic', 'king:sheet']);
  // (every lean sheet is one there is)
  for (const id of LEAN_SHEETS) assert.ok(Object.keys(SPELL_SESSIONS).some((s) => id === `spell-sheet-${s}`) || Object.keys(ROYAL_ROWS).some((s) => id === `royal-${s}`), id);
});

test('a predicted sheet is kept and the others let go', () => {
  const { keep, drop } = leanKeep(IDS, new Set(['spell-sheet-f-martial']), new Map(), 5);
  assert.ok(keep.includes('spell-sheet-f-martial'));
  assert.deepEqual(drop, ['spell-sheet-a-toolkit', 'royal-steel']);
});

test('a sheet drawn in this fight or the one before is kept, and let go after', () => {
  assert.equal(KEEP_RECENT, 2);
  const used = new Map([['royal-steel', 4]]);
  assert.ok(leanKeep(IDS, new Set(), used, 4).keep.includes('royal-steel'));
  assert.ok(leanKeep(IDS, new Set(), used, 5).keep.includes('royal-steel'));
  assert.ok(leanKeep(IDS, new Set(), used, 6).drop.includes('royal-steel'));
});

test('the prediction reads the heroes (field and bench), the spells and the army', () => {
  const needs: KeptNeeds = { always: ['bfx-px-1'], hero: { knight: ['spell-sheet-f-martial'], cleric: ['spell-sheet-c-healers'] }, spell: { comet: ['royal-steel'] }, army: { yokai: ['spell-sheet-g-spells'] } };
  assert.deepEqual([...predictKept(needs, { heroes: ['knight'], spells: [], army: 'orcs' })].sort(), ['bfx-px-1', 'spell-sheet-f-martial']);
  assert.deepEqual([...predictKept(needs, { heroes: ['knight', 'cleric', 'nobody'], spells: ['comet', 'heal'], army: 'yokai' })].sort(), ['bfx-px-1', 'royal-steel', 'spell-sheet-c-healers', 'spell-sheet-f-martial', 'spell-sheet-g-spells']);
});

test('the recorded data names only sheets there are, and real heroes and spells', () => {
  const sheets = new Set([...Object.keys(SPELL_SESSIONS).map((s) => `spell-sheet-${s}`), ...BFX_CORE.map((a) => `bfx-px-${a}`), ...Object.keys(ROYAL_ROWS).map((s) => `royal-${s}`)]);
  const all = [...KEPT_NEEDS.always, ...Object.values(KEPT_NEEDS.hero).flat(), ...Object.values(KEPT_NEEDS.spell).flat(), ...Object.values(KEPT_NEEDS.army).flat()];
  for (const id of all) assert.ok(sheets.has(id), id);
  for (const s of Object.keys(KEPT_NEEDS.spell)) assert.ok(s in SPELLS, s);
  for (const h of Object.keys(KEPT_NEEDS.hero)) assert.ok(ALL_HEROES.includes(h), h);
  // (the point of it: a starter party's fight keeps few of the seven lean sheets)
  const starter = predictKept(KEPT_NEEDS, { heroes: ['knight', 'archer', 'wizard'], spells: ['heal', 'meteor'], army: 'orcs' });
  assert.ok([...starter].filter(leanSheet).length <= 2, `${[...starter]}`);
});

test('a past fighter\'s sheet goes off the card only once it has gone undrawn for a moment', () => {
  assert.equal(LET_GO_MS, 3000);
  assert.equal(staleSheet(-1, 10_000), true);
  assert.equal(staleSheet(9_000, 10_000), false);
  assert.equal(staleSheet(6_000, 10_000), true);
});

test('sheets go off the card only between fights: on the board\'s quiet frames, or off the board', () => {
  assert.equal(mayLetGo(true, true, true), false);
  assert.equal(mayLetGo(false, true, false), false);
  assert.equal(mayLetGo(false, true, true), true);
  assert.equal(mayLetGo(false, false, false), true);
  assert.ok(LET_GO_PER_FRAME >= 1 && LET_GO_PER_FRAME <= 4);
});

test('a fighter\'s sheet is known by its file', () => {
  assert.equal(fighterSheetUrl('http://localhost:8000/art/units/hires/werewolf_red-AB12CD34.webp'), true);
  assert.equal(fighterSheetUrl('art/units/hero_res_knight.webp'), true);
  assert.equal(fighterSheetUrl('http://localhost:8000/art/fx/aura/atlas.webp'), false);
  assert.equal(fighterSheetUrl(''), false);
});
