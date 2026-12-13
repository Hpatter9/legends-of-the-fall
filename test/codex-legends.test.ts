// KEPT-RELICS 5: the named legends stay in the codex as story with the gear gone (the owner's wish): every legend's name and all four of its
// verses, none waiting on renown or a source; a legend with no source left (the old endless mode's, and since CALAMITY-GONE the old spire's
// and the Calamity's) is told only to a save that was given it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEGEND_LIST } from '../src/sim/equipBases';
import { LONG_ROAD } from '../src/sim/roadSave';
import { codexLegends, readLegends, SOURCELESS_LEGENDS, sourcelessLegends } from '../src/sim/legends';
import { startedMeta } from '../src/sim/meta';

test('21 legends, each with its name and a story of four verses', () => {
  assert.equal(LEGEND_LIST.length, 21);
  assert.equal(new Set(LEGEND_LIST.map((l) => l.name)).size, 21);
  for (const l of LEGEND_LIST) {
    assert.equal(l.legend!.verses.length, 4, l.id);
    for (const v of l.legend!.verses) assert.ok(v.length > 10, `${l.id}: a verse`);
  }
});

test('the codex tells every legend shown with all its verses, a fresh save as much as one that found them', () => {
  const m = startedMeta(1);
  const told = codexLegends(m);
  // (STAND-GONE: and none with no source left; CALAMITY-GONE: the old spire's and the Calamity's; LONG-ROAD 2: Gravesong has one again,
  //  the Long Road's sixth waystone, so it is told)
  assert.deepEqual(told.map((l) => l.id), LEGEND_LIST.filter((l) => !sourcelessLegends().includes(l.id)).map((l) => l.id), 'every legend but the sourceless');
  assert.ok(told.some((l) => l.id === 'gravesong'));
  for (const l of told) assert.deepEqual(l.verses, LEGEND_LIST.find((x) => x.id === l.id)!.legend!.verses, `${l.id}: every verse`);
  assert.ok(told.every((l) => l.name && !/[·(]/.test(l.name)), 'its name alone, no slot or power');
  // (a legend a save was given while the gear was kept stays told, even one with no source left)
  const found = startedMeta(2);
  found.legends = readLegends({ gravesong: 12 });
  assert.ok(codexLegends(found).some((l) => l.id === 'gravesong'));
  assert.deepEqual(SOURCELESS_LEGENDS, ['helmSevenWinters', 'ferrymansCoat', 'wyrmhideVaelkhar', 'unwrittenBook', 'sevenLeagueBoots', 'ashwalkerSabatons']);
  // (LONG-ROAD 4: the Calamity's six have a waystone each while the road is on, so every legend is told)
  assert.deepEqual(sourcelessLegends(), []);
  assert.equal(codexLegends(m).length, 21);
  // (with the road off Gravesong and the six have no source again: told only to a save that found one)
  LONG_ROAD.on = false;
  assert.deepEqual(sourcelessLegends(), ['gravesong', ...SOURCELESS_LEGENDS]);
  assert.equal(codexLegends(m).length, 20 - SOURCELESS_LEGENDS.length);
  assert.ok(codexLegends(found).some((l) => l.id === 'gravesong'));
  LONG_ROAD.on = true;
});
