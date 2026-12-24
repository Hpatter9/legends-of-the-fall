// CASTLE-GATES (docs/notes/castle-gates.md): each feature opens only once its building stands on the Castle map. The rule, the order and
// the stars, the Castle open after the first battle, the shut card's words, the relics before the Reliquary (crowns for a chest's shards,
// a first clear's banked and paid as it is built), the other gates in the sim (the Hall's bonus, the Eidolons' chains), the settle of an old
// save, and the seal's and the flourish's rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { campGate, castleUp, featureOpen, gateOf, gateOffered, GATE_ORDER, GATES, gateWords, nextGate, openAllGates, settleGates, settleNote, siteOffer, usedFeatures } from '../src/sim/castleGates';
import { loadMeta, newMeta, startedMeta, type Meta } from '../src/sim/meta';
import { buildMs, siteCosts, startSite, settleWorks } from '../src/sim/castle';
import { FIXED_SITES, MAP_SITES, PLOT_IDS, settleKeep, sitesToPlace } from '../src/sim/keepMap';
import { openChest } from '../src/sim/armyStars';
import { buyChest } from '../src/sim/chestShop';
import { ARMY_RELIC, loadoutOf, payOwed, rankOf, reliquaryOf } from '../src/sim/keptCollection';
import { offeredChain } from '../src/sim/eidolonChains';
import { hallBonus } from '../src/sim/hall';
import { recordOf } from '../src/sim/armies';
import { stockOf } from '../src/sim/stall';
import { caravanStock } from '../src/sim/traders';
import { armyRelicWords } from '../src/relicLookRules';
import { AT_START, sealLine, tallyKept } from '../src/relicSealRules';
import { inspectPaused } from '../src/heroLiveRules';
import { buildRows } from '../src/keepBuildRules';
import { FIXED_AT, hitAt, SANCTUM_BOX, HALL_BOX } from '../src/keepMapRules';

/** A save just past its guided first run: no building, no star. */
function fresh(): Meta {
  const m = newMeta(5);
  delete m.starter;
  m.unlocked = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
  m.party = [...m.unlocked];
  m.firstSteps = { done: [], ran: true };
  return m;
}
/** Win stars: the first army's Normal waves (each wave's best stars), so `totalStars` counts them. */
function stars(m: Meta, n: number): void {
  const rec = (m.armies.orcs ??= { ...recordOf(m, 'orcs') });
  rec.met = { 0: (1 << Math.min(3, n)) - 1 };
  if (n > 3) (m.armies.undead ??= { ...recordOf(m, 'undead') }).met = { 0: (1 << Math.min(3, n - 3)) - 1 };
  if (n > 6) (m.armies.beasts ??= { ...recordOf(m, 'beasts') }).met = { 0: (1 << Math.min(3, n - 6)) - 1 };
}

test('one rule: a feature is open only while its building stands, each feature its own building', () => {
  const m = fresh();
  assert.deepEqual(GATE_ORDER, ['summoning', 'heroes', 'spells', 'relics', 'eidolons'], 'the owner’s order');
  for (const f of GATE_ORDER) assert.equal(featureOpen(m, f), false, `${f} shut on a new save`);
  assert.deepEqual(GATES.map((g) => g.site), ['sanctum', 'heroHall', 'mageTower', 'armoury', 'shrine']);
  for (const f of GATE_ORDER) {
    (m.castle as Record<string, number>)[gateOf(f).site] = 1;
    assert.equal(featureOpen(m, f), true, `${f} opens with the ${gateOf(f).name}`);
  }
  assert.equal(nextGate(m), undefined);
  // (the tools' and tests' started save is a save as every table was measured: everything open)
  const s = startedMeta(1);
  for (const f of GATE_ORDER) assert.ok(featureOpen(s, f), f);
});

test('the Castle opens after the first battle; the gates are offered by their stars, the Sanctum free and at once; the old buildings wait for six', () => {
  const m = fresh();
  m.firstSteps = { done: [], ran: false };
  assert.equal(castleUp(m), false, 'shut during the guided first run');
  assert.equal(siteOffer(m, 'sanctum'), 'After your first battle');
  m.firstSteps.ran = true;
  assert.equal(castleUp(m), true);
  assert.equal(gateOffered(m, 'summoning'), true);
  assert.deepEqual([siteCosts('sanctum')[0], buildMs('sanctum', 1)], [0, 0], 'the first is free and stands at once');
  assert.equal(gateOffered(m, 'heroes'), false);
  assert.match(siteOffer(m, 'heroHall')!, /^Opens at 3 stars · 0\/3$/);
  assert.match(siteOffer(m, 'treasury')!, /^Opens at 6 stars · 0\/6$/, 'an old building waits for the castle’s old stars');
  stars(m, 3);
  assert.equal(gateOffered(m, 'heroes'), true);
  assert.equal(gateOffered(m, 'spells'), true, 'the Mage Tower at three stars');
  assert.equal(gateOffered(m, 'relics'), false);
  stars(m, 5);
  assert.equal(gateOffered(m, 'relics'), false, 'stars come in threes: the Reliquary at six');
  stars(m, 6);
  assert.equal(gateOffered(m, 'relics'), true);
  assert.equal(gateOffered(m, 'eidolons'), false);
  stars(m, 8);
  assert.equal(gateOffered(m, 'eidolons'), false);
  stars(m, 9);
  assert.equal(gateOffered(m, 'eidolons'), true);
  assert.equal(siteOffer(m, 'treasury'), null);
  // (FIRST-HOUR-3: the gates as stars come, in threes: 0 / 3 / 3 / 6 / 9; none asks fewer than the one before; the Mage Tower and the
  // Reliquary keep their own first prices)
  assert.deepEqual(GATES.map((g) => g.stars), [0, 3, 3, 6, 9]);
  for (let i = 1; i < GATES.length; i++) assert.ok(GATES[i].stars >= GATES[i - 1].stars, `${GATES[i].name} after ${GATES[i - 1].name}`);
  assert.deepEqual(GATES.map((g) => siteCosts(g.site)[0]), [0, 50, 80, 60, 400]);
});

test('the build list greys a building not yet offered, with its stars; the Sanctum, built, raises the summoning', () => {
  const m = fresh();
  const rows = buildRows(m, { open: true, waits: '' }, (id) => siteOffer(m, id));
  const row = (id: string) => rows.find((r) => r.id === id)!;
  assert.equal(row('mageTower').state, 'locked');
  assert.match(row('mageTower').reason, /3 stars/);
  assert.equal(row('shrine').state, 'locked');
  assert.ok(!rows.some((r) => r.id === 'sanctum' || r.id === 'heroHall'), 'the two fixed sites are never a plot’s');
  assert.ok(startSite(m, 'sanctum', 1000));
  assert.equal(settleWorks(m, 1000), 'sanctum');
  assert.ok(featureOpen(m, 'summoning'));
});

test('the map: ten plots for nine buildings (the Shrine among them, one plot spare since the Watchtower went), the Sanctum and the Hall on fixed spots either side of the keep', () => {
  assert.equal(MAP_SITES.length, PLOT_IDS.length - 1);
  assert.ok(MAP_SITES.includes('shrine'));
  for (const id of FIXED_SITES) assert.ok(!MAP_SITES.includes(id), id);
  assert.deepEqual(FIXED_AT.sanctum.at[1], FIXED_AT.heroHall.at[1]);
  assert.equal(FIXED_AT.sanctum.at[0] + FIXED_AT.heroHall.at[0], 2 * 512, 'mirrored across the keep');
  assert.deepEqual(hitAt([SANCTUM_BOX.x + SANCTUM_BOX.w / 2, SANCTUM_BOX.y + SANCTUM_BOX.h / 2]), { kind: 'sanctum' });
  assert.deepEqual(hitAt([HALL_BOX.x + HALL_BOX.w / 2, HALL_BOX.y + HALL_BOX.h / 2]), { kind: 'hall' });
  const m = fresh();
  m.castle.shrine = 1;
  settleKeep(m);
  assert.ok(Object.values(m.keep!.plots).includes('shrine'), 'the Shrine is laid on a plot');
  assert.ok(!sitesToPlace(m).includes('shrine'));
});

test('a shut feature is never a dead end: its card names the building, what it opens and how to raise it', () => {
  const m = fresh();
  const w = gateWords(m, 'spells');
  assert.equal(w.eyebrow, 'Not yet built');
  assert.equal(w.title, 'Mage Tower');
  assert.match(w.line, /spells/);
  assert.match(w.how, /^The Mage Tower can be built at 3 stars · 0\/3 stars$/);
  stars(m, 3);
  assert.equal(gateWords(m, 'spells').how, 'Build the Mage Tower in the Castle.');
  m.works = { id: 'mageTower', level: 1, doneAt: 9e12 };
  assert.equal(gateWords(m, 'spells').how, 'The Mage Tower is being built in the Castle.');
  // (the page: every gated tab opens the card; the card is the standard ornate menu with "To the Castle")
  const home = readFileSync('src/home.ts', 'utf8');
  assert.match(home, /const TAB_GATE: Partial<Record<Tab, GateFeature>> = \{ recruit: 'summoning', heroes: 'heroes', spells: 'spells' \}/);
  assert.match(home, /if \(gate && !featureOpen\(this\.meta, gate\)\) return this\.shutCard\(gate\);/);
  const card = readFileSync('src/gateCard.ts', 'utf8');
  assert.match(card, /ornateMenu\(\{ id: 'gateShut'/);
  assert.match(card, /label: 'To the Castle'/);
});

test('relics before the Reliquary: a chest pays crowns in their place and never names a relic; a first clear’s are banked and paid as it is built', () => {
  const m = fresh();
  m.stash.push({ army: 'orcs', at: 3, tier: 0, seed: 991, first: true });
  const before = m.crowns;
  const loot = openChest(m, 0)!;
  assert.ok(!loot.items.some((it) => it.type === 'relic'), 'no relic line');
  assert.ok(!loot.items.some((it) => /relic|shard/i.test(it.text)), 'no word of relics or shards');
  assert.ok(m.crowns > before);
  assert.equal(m.reliquary?.shards?.[ARMY_RELIC.orcs] ?? 0, 0, 'no shards given');
  assert.deepEqual(m.relicOwed, [{ id: ARMY_RELIC.orcs, n: 6 }], 'the first clear’s own relic banked');
  // (the shop's chests likewise)
  m.crowns = 10000;
  const bought = buyChest(m, 'bronze', 20261210);
  assert.ok(bought && !bought.items.some((it) => it.type === 'relic'));
  // (no relic on Hester's shelf, nor a trader's, and the king carries none)
  assert.deepEqual(stockOf(m, 20261210).relics, [], 'no Relic shelf');
  assert.ok(!caravanStock(m, 20261210).some((w) => w.type === 'relic'));
  assert.equal(loadoutOf(m), undefined);
  // (the Reliquary built: the banked shards paid, the starters carried)
  m.castle.armoury = 1;
  const paid = payOwed(m);
  assert.equal(paid.length, 1);
  assert.equal(rankOf(m, ARMY_RELIC.orcs), 1, 'the Whetstone unlocked by the banked shards');
  assert.equal(m.relicOwed, undefined);
  assert.equal(loadoutOf(m)!.length, 3);
  // (from now on a chest pays relic shards)
  m.stash.push({ army: 'orcs', at: 5, tier: 0, seed: 77 });
  assert.ok(openChest(m, 0)!.items.some((it) => it.type === 'relic' && /^\d+ relic shards · /.test(it.text)), 'the line says relic first');
  assert.equal(reliquaryOf(m).set.length, 3);
});

test('the other gates in the sim: the Hall lends nothing before it stands; no Eidolon is sought before the Shrine', () => {
  const m = startedMeta(2);
  delete m.gatesOpen;
  openAllGates(m);
  delete m.gatesOpen;
  for (const g of GATES) (m.castle as Record<string, number>)[g.site] = 1;
  m.armies.orcs = { ...recordOf(m, 'orcs'), clears: 1, won: 10, best: 10 };
  for (const k of m.unlocked) m.shards[k] = 6;
  const lent = hallBonus(m);
  assert.ok(Object.values(lent).some((v) => v > 0), 'the Hall lends with its building');
  m.castle.heroHall = 0;
  assert.ok(Object.values(hallBonus(m)).every((v) => v === 0), 'nothing without it');
  assert.ok(offeredChain(m), 'a chain on offer with the Shrine');
  m.castle.shrine = 0;
  assert.equal(offeredChain(m), undefined, 'none without it');
});

test('the king’s spells in a fight: none before the Mage Tower, and no spell step calls for one', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /spells: \(\) => \((?:this\.fall \? \(this\.run\.stage > 1 \? \[FALL_SPELL\] : \[\]\) : )featureOpen\(this\.meta, 'spells'\) \? kingCastList\(this\.meta, settings\(\)\.ruler\) : \[\]\)/);
  assert.match(main, /spellReady: b\.phase === 'fight' && featureOpen\(this\.meta, 'spells'\)/);
});

test('an old save loses nothing: each feature it used has its building raised at level 1, laid on the map, told once', () => {
  const raw = {
    seed: 3, crowns: 500, stones: 4, pulls: 12, unlocked: ['knight', 'cleric', 'wizard', 'archer', 'samurai', 'ninja', 'paladin'], party: ['knight'],
    armies: { orcs: { waves: 10, best: 10, won: 10, clears: 1, stars: {}, met: { 0: 7 } } },
    castle: { treasury: 2, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 },
    king: { xp: 900 },
    reliquary: { ranks: { squireSignet: 1 }, shards: {}, set: ['squireSignet'], pulls: 0, draws: 0, seen: { squireSignet: 1 } },
    eidolons: { horn: 10, bound: ['askel'], chosen: 'askel' },
  };
  const m = loadMeta(3, { getItem: (k: string) => (k === 'legends.meta' ? JSON.stringify(raw) : null) });
  for (const f of GATE_ORDER) assert.ok(featureOpen(m, f), `${f} open for the old save`);
  assert.deepEqual(m.gatesNote, ['summoning', 'heroes', 'spells', 'relics', 'eidolons']);
  assert.equal(m.gatesSettled, true);
  assert.ok(Object.values(m.keep!.plots).includes('armoury'));
  assert.ok(Object.values(m.keep!.plots).includes('mageTower'));
  assert.ok(Object.values(m.keep!.plots).includes('shrine'));
  assert.match(settleNote(m.gatesNote!), /^Your castle has grown: the Rookery, .* and the Eidolon Shrine stand ready/);
  // (settled once: a second load raises nothing more)
  assert.deepEqual(settleGates(m), []);
  // (a save that used nothing yet gets nothing: a save mid its first run)
  const fresh0 = { seed: 4, crowns: 0, unlocked: [], firstSteps: { done: [], ran: false } };
  const n = loadMeta(4, { getItem: (k: string) => (k === 'legends.meta' ? JSON.stringify(fresh0) : null) });
  assert.deepEqual(usedFeatures(n), []);
  for (const f of GATE_ORDER) assert.ok(!featureOpen(n, f), f);
  // (a new save is born settled)
  assert.equal(newMeta(1).gatesSettled, true);
  // (the tools' started save has them all)
  const s = startedMeta(1);
  openAllGates(s);
  for (const f of GATE_ORDER) assert.ok(featureOpen(s, f));
});

test('the army’s page names its relic; the seal counts each relic’s acts; the seal’s card holds the fight as the live stats do', () => {
  assert.deepEqual(armyRelicWords('orcs', 0, 3), { id: 'bloodWhetstone', line: 'Relic: 6 Blooded Whetstone shards' });
  assert.match(armyRelicWords('orcs', 3, 3)!.line, /\+ 8 of a Legendary$/);
  const t = tallyKept({}, [{ kind: 'kept', id: 'squireSignet' }, { kind: 'kept', id: 'bloodWhetstone' }, { kind: 'kept', id: 'bloodWhetstone' }] as never);
  assert.deepEqual(t, { squireSignet: 1, bloodWhetstone: 2 });
  assert.equal(sealLine('squireSignet', 1, true), 'Since the start');
  assert.ok(AT_START.has('barracksQuilt'));
  assert.equal(sealLine('bloodWhetstone', 2, true), '×2');
  assert.equal(sealLine('bloodWhetstone', 1, true), 'Once');
  assert.equal(sealLine('phoenixFeather', 0, true), 'Not yet');
  assert.equal(sealLine('phoenixFeather', 0, false), 'Ready');
  assert.equal(inspectPaused('fight', null, false, true), true, 'the seal’s card holds the fight');
  assert.equal(inspectPaused('fight', null, true, true), false, 'aiming has its own pace');
  assert.equal(inspectPaused('deploy', null, false, true), false);
});

test('the camp points to the next building that can be raised, and not while the builders are busy or before its stars', () => {
  const m = fresh();
  assert.deepEqual(campGate(m), { feature: 'summoning', line: 'Raise the Rookery in the Castle' });
  m.castle.sanctum = 1;
  assert.equal(campGate(m), null, 'the Hall waits for its stars');
  stars(m, 3);
  assert.equal(campGate(m)!.feature, 'heroes');
  m.works = { id: 'heroHall', level: 1, doneAt: 9e12 };
  assert.equal(campGate(m), null, 'the builders busy');
  delete m.works;
  for (const g of GATES) (m.castle as Record<string, number>)[g.site] = 1;
  assert.equal(campGate(m), null, 'every gate stands');
  assert.match(readFileSync('src/home.ts', 'utf8'), /const said = info \? \(campGate\(m\) \? campCall\(m\) : null\) : campCall\(m\);/);
});
