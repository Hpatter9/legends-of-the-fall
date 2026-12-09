// KEPT-RELICS 4 (docs/notes/kept-relics-4.md): the gear is gone. With its switch off no piece adds anything or is found, and a save that had
// gear is paid back once on load (`gearGone.ts`): its pieces at half again their sell price, their glyphs and mending, the Smithy, relic
// shards for the Legendary and Mythic pieces and the named Legends; its gear fields kept as they were.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadMeta, startedMeta } from '../src/sim/meta';
import { sellPrice, type Equipment } from '../src/sim/equipment';
import { heroStats } from '../src/sim/talents';
import { gearGoneLines, gearRefund, glyphsPaid, LEGEND_SHARDS, SELL_SHARE, settleGearGone, TOP_SHARDS, freePlot } from '../src/sim/gearGone';
import { ROOM_BUILDINGS } from '../src/sim/castle';
import { KEPT } from '../src/sim/keptRelics';
import { rollChest } from '../src/sim/armyStars';
import { armyById } from '../src/sim/armies';
import { reliquaryOf } from '../src/sim/keptCollection';

const piece = (id: number, rarity: Equipment['rarity'], extra: Partial<Equipment> = {}): Equipment => ({ id, base: 'ironSword', rarity, level: 5, ...extra });
const store = (raw: object) => ({ getItem: () => JSON.stringify(raw) });

test('with the gear gone, a worn piece adds nothing, and no chest holds one', () => {
  const m = startedMeta(2);
  const bare = heroStats(m, 'knight');
  m.equipment = [piece(1, 3)];
  m.equipped = { knight: { main: 1 } };
  assert.deepEqual(heroStats(m, 'knight'), bare);
  assert.equal('gear' in rollChest(77, armyById('orcs')!, 10, 0), false);
});

test('the pay-back: half again the sell price, the glyphs, the mending, the Smithy, and Legendary shards for the best pieces and Legends', () => {
  const m = startedMeta(3);
  m.equipment = [piece(1, 1), piece(2, 4, { glyphs: ['a', 'b'], wear: 5 }), piece(3, 5), piece(4, 4)];
  m.legends = { someLegend: 4 };
  m.castle.smithy = 2;
  const g = gearRefund(m);
  assert.equal(g.pieces, 4);
  assert.equal(g.sold, m.equipment.reduce((n, it) => n + Math.round(sellPrice({ ...it, wear: 0 }) * SELL_SHARE), 0));
  assert.equal(g.glyphs, glyphsPaid(m.equipment[1]));
  assert.ok(g.glyphs > 0 && g.repairs > 0);
  assert.equal(g.smithy, ROOM_BUILDINGS.smithy.costs[0] + ROOM_BUILDINGS.smithy.costs[1]);
  assert.equal(g.legends, 1);
  assert.equal(g.shards.reduce((n, s) => n + s.n, 0), TOP_SHARDS * 2 + LEGEND_SHARDS, 'two top pieces and a Legend');
  for (const s of g.shards) assert.equal(KEPT[s.id].rarity, 'legendary');
  assert.equal(g.crowns, g.sold + g.glyphs + g.repairs + g.smithy);
  assert.ok(gearGoneLines(g).length >= 5);
});

test('the pay-back runs once on load: crowns and shards in, the Smithy down and its plot freed, the gear fields untouched', () => {
  const raw = { ...startedMeta(4), crowns: 100, equipment: [piece(1, 4), piece(2, 2)], equipped: { knight: { main: 1 } }, castle: { ...startedMeta(4).castle, smithy: 1, stable: 1 }, keep: { plots: { SW1: 'smithy', SW2: 'stable' } } };
  const m = loadMeta(4, store(raw));
  assert.ok(m.gearPaid);
  assert.ok(m.gearGone && m.gearGone.crowns > 0);
  assert.equal(m.crowns, 100 + m.gearGone.crowns);
  assert.equal(m.castle.smithy ?? 0, 0);
  assert.equal(m.keep!.plots.SW1, 'stable', 'the building behind the Smithy moves in');
  assert.deepEqual(m.equipment!.map((x) => x.id), [1, 2], 'the gear is kept as it was');
  assert.deepEqual(m.equipped, { knight: { main: 1 } });
  const shards = Object.values(reliquaryOf(m).shards).reduce((n, x) => n + (x ?? 0), 0) + Object.keys(reliquaryOf(m).ranks).length;
  assert.ok(shards > 0, 'the Legendary piece paid shards');
  // (never twice)
  assert.equal(settleGearGone(m), undefined);
  const again = loadMeta(4, store(m));
  assert.equal(again.crowns, m.crowns);
});

test('a save with no gear is only marked; nothing is paid', () => {
  const m = startedMeta(5);
  const crowns = m.crowns;
  assert.equal(settleGearGone(m), undefined);
  assert.equal(m.crowns, crowns);
  assert.ok(m.gearPaid);
  // (a plot freed: a lone outer building moves in)
  const k = { plots: { N1: 'smithy' as const, N2: 'mageTower' as const } };
  freePlot(k, 'smithy');
  assert.deepEqual(k.plots, { N1: 'mageTower' });
});
