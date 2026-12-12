// COUNCIL-SORT (docs/notes/council-sort.md): the War Council's "Sort by": each sort's order, ties to the game's order, filter then sort,
// the army sort only with an army ahead, and the kept choice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COUNCIL_SORTS, councilRows, sortCouncil, sortOf, sortsFor, SORT_WORDS } from '../src/councilSortRules';
import { type RosterRow } from '../src/heroFilterRules';
import { classOf, matchOf } from '../src/sim/armyWeakness';
import { ALL_HEROES } from '../src/sim/units';
import { parseSettings } from '../src/settings';

const row = (kind: string, over: Partial<RosterRow> = {}): RosterRow => ({ kind, named: true, owned: true, name: kind, text: kind, cls: 'front', role: 'front', traits: [], level: 1, rank: 0, shards: 0, power: 0, joined: 0, inParty: false, ready: false, mythic: false, base: 0, ...over });
const kinds = (rows: readonly RosterRow[]) => rows.map((r) => r.kind);

const rows = [
  row('a', { base: 0, name: 'Cora', cls: 'caster', level: 5, rank: 1, shards: 4, power: 300 }),
  row('b', { base: 1, name: 'Abel', cls: 'front', level: 9, rank: 2, shards: 0, power: 500 }),
  row('c', { base: 2, name: 'Bram', cls: 'caster', level: 9, rank: 1, shards: 9, power: 900 }),
  row('d', { base: 3, name: 'Dane', cls: 'front', level: 2, rank: 0, shards: 0, power: 100 }),
];

test('Power is the default and the order the Council always had: strongest first', () => {
  assert.equal(sortOf(undefined, undefined), 'power');
  assert.deepEqual(kinds(sortCouncil(rows, 'power')), ['c', 'b', 'a', 'd']);
});

test('Level, Rank and Name are HEROES-FILTER\'s own sorts; a tie keeps the game\'s order', () => {
  // (b and c both level 9: b comes first in the game's order)
  assert.deepEqual(kinds(sortCouncil(rows, 'level')), ['b', 'c', 'a', 'd']);
  // (rank 2 first; a and c both rank 1, c has more shards)
  assert.deepEqual(kinds(sortCouncil(rows, 'rank')), ['b', 'c', 'a', 'd']);
  assert.deepEqual(kinds(sortCouncil(rows, 'name')), ['b', 'c', 'a', 'd']);
  assert.deepEqual(kinds(sortCouncil([row('x', { base: 0, name: 'Same' }), row('y', { base: 1, name: 'Same' })], 'name')), ['x', 'y'], 'stable');
});

test('Class groups by the cards\' class order, strongest first in each', () => {
  // (Guardians (front) before Mages (caster); within each, power)
  assert.deepEqual(kinds(sortCouncil(rows, 'class')), ['b', 'd', 'c', 'a']);
});

test('Best against this army: weak-to first, resisted last, strongest first within; only with an army ahead', () => {
  const weak = ALL_HEROES.filter((k) => matchOf('orcs', k) === 'weak').slice(0, 2);
  const resist = ALL_HEROES.filter((k) => matchOf('orcs', k) === 'resist').slice(0, 1);
  const plain = ALL_HEROES.filter((k) => classOf(k) && !matchOf('orcs', k)).slice(0, 1);
  assert.equal(weak.length, 2);
  assert.equal(resist.length, 1);
  assert.equal(plain.length, 1);
  const army = [
    row(resist[0], { base: 0, power: 9000 }),
    row(plain[0], { base: 1, power: 500 }),
    row(weak[0], { base: 2, power: 100 }),
    row(weak[1], { base: 3, power: 700 }),
  ];
  assert.deepEqual(kinds(sortCouncil(army, 'army', 'orcs')), [weak[1], weak[0], plain[0], resist[0]]);
  assert.ok(sortsFor('orcs').includes('army'));
  assert.ok(!sortsFor(undefined).includes('army'), 'no army ahead, no army sort');
  assert.equal(sortOf('army', undefined), 'power', 'kept, but not offered now: Power');
  assert.deepEqual(kinds(sortCouncil(army, 'army', undefined)), kinds(sortCouncil(army, 'power')));
});

test('filter, then sort: the role chosen and the search keep only their heroes, in the sort\'s order', () => {
  const r = [row('a', { base: 0, role: 'back', power: 1, name: 'Ash', text: 'ash' }), row('b', { base: 1, role: 'front', power: 5, name: 'Ash Two', text: 'ash two' }), row('c', { base: 2, role: 'back', power: 9, name: 'Bo', text: 'bo' })];
  assert.deepEqual(kinds(councilRows(r, 'power', 'back', '')), ['c', 'a']);
  assert.deepEqual(kinds(councilRows(r, 'name', undefined, 'ash')), ['a', 'b']);
  assert.deepEqual(kinds(councilRows(r, 'power', 'back', 'ash')), ['a']);
});

test('the choice is kept in the settings, and a missing or odd one is Power', () => {
  assert.equal(parseSettings(JSON.stringify({ councilSort: 'level' })).councilSort, 'level');
  assert.equal(parseSettings(JSON.stringify({})).councilSort, undefined);
  assert.equal(parseSettings(JSON.stringify({ councilSort: '<b>x</b>' })).councilSort, undefined);
  assert.equal(sortOf('level', undefined), 'level');
  assert.equal(sortOf('sideways', 'orcs'), 'power');
  for (const s of COUNCIL_SORTS) assert.ok(SORT_WORDS[s].name && SORT_WORDS[s].short && SORT_WORDS[s].line);
});

test('the Council reads it: the button between the chips and the search, a standard card, a pick from page one, kept', () => {
  const src = readFileSync('src/party.ts', 'utf8');
  assert.match(src, /\$\('plRoles'\)\.after\(sortBtn\);/);
  assert.match(src, /ornateMenu\(\{ id: 'ptSortCard'/);
  assert.match(src, /setSetting\('councilSort', s\);\s*this\.page = 0;/);
  assert.match(src, /this\.sort = sortOf\(settings\(\)\.councilSort, this\.army\);/);
  assert.match(src, /return councilRows\(this\.rows\(\), this\.sort,/);
});
