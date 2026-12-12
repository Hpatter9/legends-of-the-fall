// KEPT-RELICS 5: the named legends stay in the codex as story with the gear gone (the owner's wish): every legend's name and all four of its
// verses, none waiting on renown or a source; a legend of a hidden mode waits with the mode (FIRST-HOUR 2), unless a save was given it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEGEND_LIST } from '../src/sim/equipBases';
import { HIDDEN_MODE_LEGENDS, sourcelessLegends, setModesHidden } from '../src/sim/hiddenModes';
import { LONG_ROAD } from '../src/sim/roadSave';
import { codexLegends, readLegends } from '../src/sim/legends';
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
  // (STAND-GONE: and none with no source left; LONG-ROAD 2: Gravesong has one again, the Long Road's sixth waystone, so it is told)
  assert.deepEqual(told.map((l) => l.id), LEGEND_LIST.filter((l) => !HIDDEN_MODE_LEGENDS.includes(l.id) && !sourcelessLegends().includes(l.id)).map((l) => l.id), 'every legend but the hidden mode\'s and the sourceless');
  assert.ok(told.some((l) => l.id === 'gravesong'));
  for (const l of told) assert.deepEqual(l.verses, LEGEND_LIST.find((x) => x.id === l.id)!.legend!.verses, `${l.id}: every verse`);
  assert.ok(told.every((l) => l.name && !/[·(]/.test(l.name)), 'its name alone, no slot or power');
  // (a legend a save was given while the gear was kept stays told, even one with no source left)
  const found = startedMeta(2);
  found.legends = readLegends({ gravesong: 12 });
  assert.ok(codexLegends(found).some((l) => l.id === 'gravesong'));
  // (with the Calamity back every legend with a source is told)
  setModesHidden(false);
  assert.deepEqual(sourcelessLegends(), []);
  assert.equal(codexLegends(m).length, 21);
  // (with the road off Gravesong has no source again: told only to a save that found it)
  LONG_ROAD.on = false;
  assert.deepEqual(sourcelessLegends(), ['gravesong']);
  assert.equal(codexLegends(m).length, 20);
  assert.ok(codexLegends(found).some((l) => l.id === 'gravesong'));
  LONG_ROAD.on = true;
  setModesHidden(true);
});
