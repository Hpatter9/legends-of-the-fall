// HERO-FIELD 2 (docs/notes/hero-field-2.md): the Hall of Heroes is a building of the castle, a fixed piece on its own ground beside the
// keep that takes no plot, and a tap on it opens the Hall's page. (CASTLE-GATES, the owner's call: it is raised now, and opens the Heroes
// tab; an old save, which had it from the first day, finds it standing.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { loadMeta } from '../src/sim/meta';
import { MAP_SITES, PLOT_IDS, settleKeep, wallRings } from '../src/sim/keepMap';
import { HALL_AT, HALL_BOX, HALL_FOOT, KEEP_BOX, corner, hitAt, inBox, keepPaths, outskirtsShown, plotBox, wallPolygon, type Box } from '../src/keepMapRules';
import { KEEP_ART, KEEP_OUTSKIRTS } from '../src/keepMapArtData';

const overlap = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const centre = (b: Box): [number, number] => [b.x + b.w / 2, b.y + b.h / 2];

/** An old save: a castle from before the keep map (no `keep`), its buildings standing, and no word of the Hall anywhere. */
function oldSave(): ReturnType<typeof loadMeta> {
  const raw = JSON.stringify({ seed: 3, crowns: 500, stones: 4, unlocked: ['knight', 'cleric', 'wizard'], party: ['knight'], opened: ['castle'], castle: { treasury: 3, barracks: 2, armoury: 1, mageTower: 0, stable: 1, library: 2 }, chapel: false });
  return loadMeta(3, { getItem: (k: string) => (k === 'legends.meta' ? raw : null) });
}

test('an old save sees the Hall of Heroes standing beside the keep, and a tap on it opens it', () => {
  const m = oldSave();
  settleKeep(m);
  // (CASTLE-GATES: the old save had it, so it stands, raised on load; not on a plot: the map holds nothing for it)
  assert.equal(m.castle.heroHall, 1, 'it stands for the old save');
  assert.ok(!JSON.stringify(m.keep).includes('heroHall'), 'not a plot’s building');
  assert.equal(PLOT_IDS.length, 10, 'the ten plots are all the player’s');
  assert.equal(MAP_SITES.length, PLOT_IDS.length - 1, 'one plot for every building that can be raised, and one spare (the Watchtower’s, WATCHTOWER-GONE)');
  // (its picture is in the castle's kit, by day and at dusk, and is shipped)
  for (const n of ['heroes-hall', 'heroes-hall-dusk']) {
    assert.ok(KEEP_ART[n], `${n} packed`);
    assert.ok(existsSync(`src/art/keep-map/${n}.webp`), `${n}.webp`);
  }
  // (a tap on it, anywhere on it, opens it; never the keep's card or a plot)
  assert.deepEqual(hitAt(centre(HALL_BOX)), { kind: 'hall' });
  assert.deepEqual(hitAt([HALL_AT[0], HALL_FOOT - 4], 8), { kind: 'hall' });
  assert.deepEqual(hitAt([HALL_AT[0], HALL_BOX.y + 6], 8), { kind: 'hall' });
  // (the tap reaches its page: the map's hook, the Castle's, the home screen's)
  assert.match(readFileSync('src/keepMapView.ts', 'utf8'), /hit\.kind === 'hall'\) return this\.hooks\.hall\(\)/);
  assert.match(readFileSync('src/castle.ts', 'utf8'), /hall: \(\) => \{ hideQuip\(\); this\.onHall\?\.\(\); \}/);
  const home = readFileSync('src/home.ts', 'utf8');
  // (CASTLE-SHOP: the Shop's hook follows the Hall's as the Castle's last; CASTLE-GATES: the Hall's tap opens its page once it stands)
  assert.match(home, /\(\) => this\.tapFixed\('heroHall'\),\n(\s+\/\/[^\n]*\n)?\s+\(\) => this\.openShop\(\),\n\s+\);/, 'the Castle is given the Hall, then the Shop');
  assert.match(home, /if \(featureOpen\(this\.meta, g\.feature\)\) return site === 'heroHall' \? this\.openHall\(\)/);
  assert.match(home, /openHall\(this\.meta, \(\) => saveMeta\(this\.meta\)/, 'its page, saving a claimed set');
});

test('the Hall stands on its own ground: off the keep, every plot, the first ring’s tower, the streets and the outskirts', () => {
  assert.ok(!overlap(HALL_BOX, KEEP_BOX), 'off the keep');
  for (const p of PLOT_IDS) {
    const b = plotBox(p);
    assert.ok(!overlap(HALL_BOX, b), `off ${p}`);
    // (every plot still answers a tap at its middle)
    assert.deepEqual(hitAt(centre(b)), { kind: 'plot', plot: p });
  }
  assert.deepEqual(hitAt(centre(KEEP_BOX)), { kind: 'keep' });
  // (clear of the first ring's east corner tower, which stands while that side's wall is at its first ring)
  assert.ok(HALL_BOX.x - corner(0, 0)[0] >= 36, 'clear of the first ring’s corner tower');
  // (no street, door, garden or idling spot on it, whatever is built and however far the wall has grown)
  const every = Object.fromEntries(PLOT_IDS.map((p, i) => [p, MAP_SITES[i % MAP_SITES.length]]));
  for (const plots of [{}, every, { NE1: 'treasury', SE1: 'barracks' }]) {
    const k = { plots } as never;
    const g = keepPaths(k);
    for (const pt of g.pts) assert.ok(!inBox(pt, HALL_BOX, 4), `${g.names[g.pts.indexOf(pt)]} off the Hall`);
    // (no cottage of the outskirts on it, whichever wall stands)
    for (const s of outskirtsShown(KEEP_OUTSKIRTS, wallPolygon(wallRings(k)))) assert.ok(!inBox([s[0], s[1]], HALL_BOX, 8), `outskirt at ${s[0]},${s[1]}`);
  }
});
