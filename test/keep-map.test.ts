// KEEP-MAP: the Castle tab's map (docs/design/keep-map.md): plots, the wall, the streets, the camera, and old castles laid onto the map.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadMeta, newMeta } from '../src/sim/meta';
import { siteTop, type SiteId } from '../src/sim/castle';
import {
  KEEP_STAGES, MAP_SITES, PLOT_IDS, castleRank, castleTopRank, SIDES, innerOf, lookOf, keepLookOf, outerOf, placeSite, plotOf, plotOpen, readKeep, settleKeep, sitesToPlace, siteStands,
  wallRings, type KeepMap, type PlotId, ART_STAND_IN } from '../src/sim/keepMap';
import {
  KEEP_BOX, WORLD, clampCam, ART_LEVELS, FULL_FROM, artLevel, groundTiles, homeCam, hitAt, inBox, inPoly, keepPaths, mapFps, mapRes, plotBox, route, wallPieces, wallPolygon, walkersFor, zoomLimits,
  type Pt,
} from '../src/keepMapRules';

/** A castle with these sites built (level 1), as a save would hold it. */
function castleWith(sites: readonly SiteId[]) {
  const m = newMeta(1);
  for (const id of sites) {
    if (id === 'chapel') {
      m.chapel = true;
      m.castle.chapel = 1;
    } else m.castle[id] = 1;
  }
  return m;
}

test('an old castle is laid onto the map: every standing building once, the near ring first, nothing else changed', () => {
  for (let mask = 0; mask < 1 << MAP_SITES.length; mask++) {
    const sites = MAP_SITES.filter((_, i) => mask & (1 << i));
    const m = castleWith(sites);
    const before = JSON.stringify({ castle: m.castle, crowns: m.crowns, chapel: m.chapel, works: m.works });
    settleKeep(m);
    const k = m.keep!;
    for (const id of MAP_SITES) assert.equal(!!plotOf(k, id), sites.includes(id), `${id} placed iff it stands (mask ${mask})`);
    assert.equal(Object.keys(k.plots).length, sites.length);
    for (const p of PLOT_IDS) if (p.endsWith('2') && k.plots[p]) assert.ok(k.plots[innerOf(p.slice(0, -1) as never)], `${p} only after its inner plot`);
    // (five or fewer buildings fill the near ring only)
    if (sites.length <= 5) assert.ok(Object.keys(k.plots).every((p) => p.endsWith('1')), `mask ${mask} stays in the near ring`);
    assert.equal(JSON.stringify({ castle: m.castle, crowns: m.crowns, chapel: m.chapel, works: m.works }), before, 'the castle reads the same');
    assert.equal(settleKeep(m), false, 'settling again changes nothing');
  }
});

test('a building going up has a plot; the builders at an unbuilt site place it', () => {
  const m = newMeta(1);
  m.works = { id: 'stable', level: 1, doneAt: 99 };
  settleKeep(m);
  assert.equal(plotOf(m.keep!, 'stable'), 'N1', 'the Stable goes to the first free near plot (its own far plot is locked)');
  assert.ok(siteStands(m, 'stable'));
});

test('a save from before the map carries its castle over on load, and the map survives a save and load', () => {
  const old = castleWith(['treasury', 'barracks', 'chapel', 'mageTower', 'library', 'armoury', 'stable']) as unknown as Record<string, unknown>;
  delete old.keep;
  const back = loadMeta(1, { getItem: () => JSON.stringify(old) });
  assert.equal(back.castle.treasury, 1);
  assert.equal(back.castle.mageTower, 1);
  const placed = Object.values(back.keep!.plots).sort();
  assert.deepEqual(placed, ['armoury', 'barracks', 'chapel', 'library', 'mageTower', 'stable', 'treasury']);
  assert.equal(back.keep!.plots.N1, 'chapel');
  assert.equal(back.keep!.plots.N2, 'mageTower', 'the Mage Tower behind the Chapel, its own plot');
  // (a player's own choice is kept as it was)
  back.keep!.plots = { SW1: 'treasury', SW2: 'mageTower', N1: 'chapel', NE1: 'barracks', NW1: 'library', SE1: 'armoury', SE2: 'stable' };
  const again = loadMeta(1, { getItem: () => JSON.stringify(back) });
  assert.deepEqual(again.keep!.plots, back.keep!.plots);
});

test('a damaged map is read safely: unknown plots and sites dropped, a site named twice kept once, a stranded far plot dropped', () => {
  const k = readKeep({ plots: { N1: 'chapel', N2: 'chapel', NE1: 'castleOfGlass', Q9: 'library', SW2: 'smithy', SE1: 'treasury' } });
  assert.deepEqual(k.plots, { N1: 'chapel', SE1: 'treasury' });
  assert.deepEqual(readKeep(null).plots, {});
  assert.deepEqual(readKeep({ plots: 'x' }).plots, {});
});

test('a far plot opens once its near plot has a building; a plot takes one building, a building one plot', () => {
  const k: KeepMap = { plots: {} };
  for (const s of SIDES) {
    assert.ok(plotOpen(k, innerOf(s)));
    assert.ok(!plotOpen(k, outerOf(s)));
  }
  assert.ok(!placeSite(k, 'N2', 'library'), 'locked');
  assert.ok(placeSite(k, 'N1', 'library'));
  assert.ok(!placeSite(k, 'N1', 'chapel'), 'taken');
  assert.ok(!placeSite(k, 'NE1', 'library'), 'the Library stands already');
  assert.ok(placeSite(k, 'N2', 'chapel'));
});

test("the build list (once a plot's card) offers every building not yet raised, the Chapel first", () => {
  const m = castleWith(['treasury']);
  settleKeep(m);
  const offer = sitesToPlace(m);
  assert.equal(offer[0], 'chapel');
  assert.ok(!offer.includes('treasury'));
  // (KEPT-RELICS 4: no Smithy with the gear gone)
  assert.ok(!offer.includes('smithy'));
  // (WATCHTOWER-GONE: nor a Watchtower)
  assert.ok(!offer.includes('watchtower'));
  // (CASTLE-GATES: the Eidolon Shrine among them)
  assert.equal(offer.length, 8);
  assert.ok(offer.includes('shrine'));
});

test('KEEP-MAP 3: a building shows one look a level, and the keep six stages by the castle rank', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map((l) => lookOf(l, 7)), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual([0, 1, 2, 3, 9].map((l) => lookOf(l, 3)), [0, 0, 1, 2, 2]);
  for (const id of MAP_SITES) assert.equal(lookOf(siteTop(id), siteTop(id)), siteTop(id) - 1);
  const most = MAP_SITES.reduce((n, id) => n + siteTop(id), 0);
  assert.equal(most, 44, 'forty-four looks in all, one a level (the Smithy\'s three went with the gear, KEPT-RELICS 5, and the Watchtower\'s three after them, WATCHTOWER-GONE; the Eidolon Shrine\'s one came with CASTLE-GATES)');
  assert.equal(castleTopRank(), most);
  assert.deepEqual([0, 7, 8, 14, 15, 21, 22, 29, 30, 36, 37, 43, 44].map((r) => keepLookOf(r, most)), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5]);
});

test('KEPT-RELICS 5: a castle built to its top reaches the keep\'s top stage, the Smithy counted nowhere', () => {
  assert.ok(!MAP_SITES.includes('smithy'));
  const m = newMeta(4);
  for (const id of MAP_SITES) {
    if (id === 'chapel') m.castle.chapel = siteTop('chapel');
    else m.castle[id] = siteTop(id);
  }
  assert.equal(castleRank(m), castleTopRank());
  assert.equal(keepLookOf(castleRank(m), castleTopRank()), KEEP_STAGES - 1);
  // (an old Smithy's levels add nothing)
  m.castle.smithy = 3;
  m.castle.watchtower = 3;
  assert.equal(castleRank(m), castleTopRank());
});

/** Every map a player can make: each side empty, its near plot built, or both. */
function everyMap(): KeepMap[] {
  const out: KeepMap[] = [];
  for (let n = 0; n < 3 ** SIDES.length; n++) {
    const k: KeepMap = { plots: {} };
    let x = n;
    let i = 0;
    for (const s of SIDES) {
      const r = x % 3;
      x = Math.floor(x / 3);
      if (r >= 1) k.plots[innerOf(s)] = MAP_SITES[i++];
      if (r === 2) k.plots[outerOf(s)] = MAP_SITES[i++];
    }
    out.push(k);
  }
  return out;
}

test('the wall moves out side by side, and holds the keep and every building', () => {
  const maps = everyMap();
  assert.equal(maps.length, 243);
  for (const k of maps) {
    const r = wallRings(k);
    // (WATCHTOWER-GONE: with every building raised one plot is left over, and the wall is out all the way round it: a finished castle has no gap)
    const whole = MAP_SITES.every((id) => Object.values(k.plots).includes(id));
    if (whole) assert.deepEqual(Object.values(r), [2, 2, 2, 2, 2, 2]);
    else for (const s of SIDES) assert.equal(r[s], k.plots[outerOf(s)] ? 2 : k.plots[innerOf(s)] ? 1 : 0);
    assert.equal(r.S, Math.min(r.SE, r.SW));
    const poly = wallPolygon(r);
    for (const p of PLOT_IDS) {
      if (!k.plots[p]) continue;
      const b = plotBox(p);
      for (const c of [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]] as Pt[]) assert.ok(inPoly(c, poly), `${p} inside the wall`);
    }
    for (const c of [[KEEP_BOX.x, KEEP_BOX.y], [KEEP_BOX.x + KEEP_BOX.w, KEEP_BOX.y + KEEP_BOX.h]] as Pt[]) assert.ok(inPoly(c, poly));
    // (an open plot that is still empty lies outside: building on it is what pushes the wall out)
    for (const p of PLOT_IDS) if (!whole && !k.plots[p] && plotOpen(k, p)) {
      const b = plotBox(p);
      assert.ok(!inPoly([b.x + b.w / 2, b.y + b.h / 2], poly), `${p} empty and outside`);
    }
    // (the runs and the spurs join up into the outline)
    const pieces = wallPieces(r);
    assert.equal(pieces.filter((x) => x.kind === 'run').length, 6);
    assert.ok(poly.every((p) => pieces.some((x) => Math.hypot(x.a[0] - p[0], x.a[1] - p[1]) < 1 || Math.hypot(x.b[0] - p[0], x.b[1] - p[1]) < 1)));
  }
});

test('every street stays inside the wall and off the buildings, and every spot can be walked to from the keep', () => {
  for (const k of everyMap()) {
    const poly = wallPolygon(wallRings(k));
    const g = keepPaths(k);
    for (const [a, b] of g.edges) {
      const [p, q] = [g.pts[a], g.pts[b]];
      for (let t = 0; t <= 1; t += 0.05) {
        const x: Pt = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        assert.ok(inPoly(x, poly), `${g.names[a]}-${g.names[b]} inside the wall (${JSON.stringify(k.plots)})`);
        assert.ok(!inBox(x, KEEP_BOX, -2), `${g.names[a]}-${g.names[b]} off the keep`);
        for (const pl of PLOT_IDS) if (k.plots[pl]) assert.ok(!inBox(x, plotBox(pl), -4), `${g.names[a]}-${g.names[b]} off ${pl} (${JSON.stringify(k.plots)})`);
      }
    }
    const door = g.names.indexOf('door');
    for (const s of g.spots) assert.ok(route(g, door, s).length > 0, `${g.names[s]} reachable`);
    // (every building has a door on the streets)
    for (const pl of PLOT_IDS) if (k.plots[pl]) assert.ok(g.names.includes(`d-${pl}`), `${pl}'s door`);
  }
});

test('a tap finds the keep, or the plot under the finger', () => {
  assert.deepEqual(hitAt([KEEP_BOX.x + 80, KEEP_BOX.y + 60]), { kind: 'keep' });
  for (const p of PLOT_IDS) {
    const b = plotBox(p);
    assert.deepEqual(hitAt([b.x + b.w / 2, b.y + b.h / 2]), { kind: 'plot', plot: p as PlotId });
  }
  assert.equal(hitAt([10, 10]), null);
});

test('the camera keeps the world in view and its zoom within limits; the map runs within COOL-RUN', () => {
  for (const [vw, vh] of [[393, 640], [360, 560], [412, 700]]) {
    const { min, max } = zoomLimits(vw, vh);
    assert.ok(min * WORLD.w >= vw - 0.01 && min * WORLD.h >= vh - 0.01, 'zoomed out, the world still fills the view');
    const home = homeCam(vw, vh);
    assert.equal(home.s, min);
    const far = clampCam({ x: -500, y: 9000, s: 99 }, vw, vh);
    assert.equal(far.s, max);
    assert.ok(far.x - vw / 2 / far.s >= 0 && far.y + vh / 2 / far.s <= WORLD.h + 0.01);
  }
  assert.equal(mapFps(true, false), 60);
  assert.equal(mapFps(false, false), 30);
  assert.equal(mapFps(true, true), 30);
  assert.equal(mapRes(3, false), 2);
  assert.equal(mapRes(3, true), 1.5);
  assert.equal(mapRes(1, false), 1);
  assert.equal(walkersFor(false), 16);
  assert.equal(walkersFor(true), 8);
});

// (KEEP-MAP 2: the rendered castle)
import { existsSync } from 'node:fs';
import { KEEP_ART, KEEP_FX, KEEP_OUTSKIRTS } from '../src/keepMapArtData';
import { CORNERS, WALK, OUTSKIRT_BELT, edgeDist, outskirtsShown } from '../src/keepMapRules';

test('the rendered castle has every piece the map can show, by day and by night, and every file is there', () => {
  const sets = Object.keys(KEEP_ART).some((k) => k.endsWith('-dusk')) ? ['', '-dusk'] : [''];
  const need = ['ground', 'town', 'tower', 'gate', 'plot-empty', 'plot-works', ...[0, 1, 2, 3, 4, 5].map((k) => `keep-${k}`)];
  // (CASTLE-GATES: a new building wears its stand-in's look until its own render lands)
  for (const id of MAP_SITES) for (let k = 0; k < siteTop(id); k++) need.push(`b-${ART_STAND_IN[id] ?? id}-${k}`);
  for (let k = 0; k < 12; k++) need.push(`out-${k}`);
  for (const side of WALK) for (const r of [0, 1, 2]) need.push(`run-${side}-${r}`);
  for (const a of CORNERS) for (const r of [0, 1]) need.push(`spur-${a}-${r}${r + 1}`);
  for (const sfx of sets)
    for (const n of need) {
      const box = KEEP_ART[n + sfx];
      assert.ok(box, `${n + sfx} rendered`);
      assert.ok(box[2] > 2 && box[3] > 2, `${n + sfx} has a picture, not an empty strip`);
      assert.ok(existsSync(`src/art/keep-map/${n + sfx}.webp`), `${n + sfx}.webp is there`);
    }
  // (the wall's runs stand where the game's wall is: each run's box holds its two corners)
  for (const [i, side] of WALK.entries())
    for (const r of [0, 1, 2]) {
      const [x, y, w, h] = KEEP_ART[`run-${side}-${r}`];
      const R = [[150, 165], [320, 345], [485, 570]][r];
      for (const a of [CORNERS[i], CORNERS[i] + 60]) {
        const cx = 512 + R[0] * Math.cos((a * Math.PI) / 180);
        const cy = 800 - R[1] * Math.sin((a * Math.PI) / 180);
        assert.ok(cx >= x - 4 && cx <= x + w + 4 && cy >= y - 40 && cy <= y + h + 4, `run-${side}-${r} reaches its corner ${a}`);
      }
    }
  for (const list of Object.values(KEEP_FX))
    // (RAVENS 4: the Rookery's circling ravens are life too)
    for (const [kind, u, v] of list) assert.ok(['flag', 'smoke', 'fire', 'wheel', 'ravens'].includes(kind) && u > -50 && u < 1100 && v > -50 && v < 1600);
});

test('KEEP-MAP 3: the outskirts show in a belt just outside the wall, and give way as the wall takes them in', () => {
  const spots = KEEP_OUTSKIRTS;
  assert.ok(spots.length > 100, 'a good many places for the outskirts');
  const small = wallPolygon(wallRings({ plots: {} }));
  const big = wallPolygon(wallRings({ plots: Object.fromEntries(PLOT_IDS.map((p, i) => [p, MAP_SITES[i]])) as KeepMap['plots'] }));
  const a = outskirtsShown(spots, small);
  const b = outskirtsShown(spots, big);
  assert.ok(a.length > 10 && b.length > 10, 'some at every size');
  for (const s of [...a, ...b]) assert.ok(s[2] >= 0 && s[2] < 12);
  for (const s of a) assert.ok(!inPoly([s[0], s[1]], small) && edgeDist([s[0], s[1]], small) >= OUTSKIRT_BELT.near);
  // (the castle grown: the cottages that stood outside the old wall are inside the new one, and others stand outside it)
  assert.ok(a.filter((s) => inPoly([s[0], s[1]], big)).length > a.length / 2);
  assert.ok(b.every((s) => !a.includes(s)));
  // (none stands on a plot)
  for (const s of [...a, ...b]) for (const p of PLOT_IDS) assert.ok(!inBox([s[0], s[1]], plotBox(p)), `outskirt on ${p}`);
});

test("KEEP-MAP 4: a plot's list offers every building not yet raised, the tappable first, the rest greyed with their reason", async () => {
  const { buildRows, greyed } = await import('../src/keepBuildRules');
  const open = { open: true, waits: '' };
  const m = castleWith(['treasury', 'barracks']);
  settleKeep(m);
  m.crowns = 10_000;
  const rows = buildRows(m, open);
  assert.deepEqual(rows.map((r) => r.id).sort(), sitesToPlace(m).sort(), 'the buildings not yet raised, and only those');
  assert.ok(!rows.some((r) => r.id === 'treasury' || r.id === 'barracks'));
  // (CASTLE-GATES: the buildings that open a feature first, in the gates' own order (FIRST-HOUR-3: the next gate, the one the camp calls
  //  for, heads the list), then the Chapel first of the rest while it is unbuilt)
  assert.deepEqual(rows.slice(0, 3).map((r) => r.id), ['mageTower', 'armoury', 'shrine']);
  assert.equal(rows[3].id, 'chapel', 'the Chapel first of the rest while it is unbuilt');
  assert.ok(rows.every((r) => r.state === 'ready' && r.reason === '' && r.cost > 0 && r.ms > 0));
  // (short of crowns: still tappable, to read its card, with what it lacks)
  m.crowns = 0;
  for (const r of buildRows(m, open)) assert.ok(r.state === 'poor' && !greyed(r.state) && /crowns short/.test(r.reason));
  // (the Chapel waiting for its stars: greyed, with the gate's words, and after the tappable rows)
  m.crowns = 10_000;
  const shut = buildRows(m, { open: false, waits: 'The Chapel can be raised at 10 stars' });
  const chapel = shut.find((r) => r.id === 'chapel')!;
  assert.equal(chapel.state, 'locked');
  assert.equal(chapel.reason, 'The Chapel can be raised at 10 stars');
  assert.equal(shut[shut.length - 1].id, 'chapel');
  // (the builders busy elsewhere: every row greyed, saying where they are)
  m.works = { id: 'treasury', level: 2, doneAt: 1 };
  for (const r of buildRows(m, open)) assert.ok(r.state === 'busy' && greyed(r.state) && /Treasury/.test(r.reason), r.id);
  // (every building raised: nothing to list)
  const full = castleWith(MAP_SITES);
  settleKeep(full);
  assert.deepEqual(buildRows({ ...full, crowns: 0 }, open), []);
});

test('KEEP-MAP 4: each open plot shows its "+", a far plot stays shut until its near one is built, and says why', async () => {
  const { PLOT_MARK_R, markPulse, plotLook, shutWords } = await import('../src/keepBuildRules');
  const m = castleWith(['library']);
  settleKeep(m);
  const k = m.keep!;
  const toRaise = sitesToPlace(m).length;
  for (const p of PLOT_IDS) {
    const look = plotLook(k, p, toRaise);
    if (k.plots[p]) assert.equal(look, 'built', p);
    else if (p.endsWith('1')) assert.equal(look, 'open', `${p}: a near plot is always open`);
    else assert.equal(look, p === 'NW2' ? 'open' : 'shut', `${p}: a far plot opens once its near one is built`);
    assert.equal(look === 'open' || look === 'built', plotOpen(k, p), p);
  }
  // (a shut plot names the near plot to build on first)
  assert.match(shutWords('SE2'), /near plot of the south-east side first \(SE1\)/);
  // (nothing left to raise: no "+" anywhere)
  for (const p of PLOT_IDS) assert.notEqual(plotLook(k, p, 0), 'open');
  // (the "+" is a finger's size at every zoom, 44 px across at least even at the low of its pulse; still with motion reduced)
  for (let t = 0; t < 5000; t += 37) assert.ok(2 * PLOT_MARK_R * markPulse(t, false) >= 44);
  assert.equal(markPulse(1234, true), 1);
  assert.ok(new Set([0, 300, 600, 900].map((t) => markPulse(t, false).toFixed(3))).size > 1, 'it pulses');
});

test('KEEP-MAP 4: a building goes on the plot tapped for it, near or far, and the wall moves out to take it in', () => {
  const m = castleWith(['library']);
  settleKeep(m);
  const k = m.keep!;
  // (the Treasury's own plot is NE1, but the player tapped SE1: it stands there)
  assert.ok(placeSite(k, 'SE1', 'treasury'));
  assert.equal(plotOf(k, 'treasury'), 'SE1');
  // (a far plot once its near one stands: the Barracks out by the wall on the north-west)
  assert.ok(placeSite(k, 'NW2', 'barracks'));
  assert.equal(wallRings(k).NW, 2);
  // (a far plot still shut takes nothing)
  assert.ok(!placeSite(k, 'N2', 'armoury'));
  // (settling the castle keeps each where it was put)
  m.castle.treasury = 1;
  m.castle.barracks = 1;
  settleKeep(m);
  assert.equal(k.plots.SE1, 'treasury');
  assert.equal(k.plots.NW2, 'barracks');
});

test('KEEP-MAP 4: the tapped plot glides into the strip above the list', async () => {
  const { camFor } = await import('../src/keepBuildRules');
  // (a point of the world sits at screen height sy once the camera stands where camFor puts it)
  for (const [s, sy, vh] of [[0.8, 120, 640], [1, 200, 700], [0.5, 90, 560]]) {
    const c = camFor(300, 500, s, sy, vh);
    assert.ok(Math.abs((500 - c.y) * s + vh / 2 - sy) < 1e-9);
    assert.equal(c.x, 300);
    assert.equal(c.s, s);
  }
});

test('KEEP-MAP 4: the list pages and never scrolls; the glide eases from where the map was to the plot', async () => {
  const { GLIDE_MS, glideAt, listPerPage, pageRows, pagesOf } = await import('../src/keepBuildRules');
  for (const h of [780, 852, 915]) assert.ok(listPerPage(h) >= 4 && listPerPage(h) % 2 === 0, `${h}: two across`);
  const ten = [...Array(10).keys()];
  const per = listPerPage(780);
  const pages = pagesOf(ten.length, per);
  assert.deepEqual([...Array(pages).keys()].flatMap((p) => pageRows(ten, per, p)), ten, 'every row on one page, once');
  assert.ok([...Array(pages).keys()].every((p) => pageRows(ten, per, p).length <= per));
  assert.equal(pagesOf(0, per), 1);
  assert.deepEqual(pageRows(ten, per, 99), pageRows(ten, per, pages - 1), 'a page past the end is the last');
  const from = { x: 0, y: 0, s: 0.5 };
  const to = { x: 100, y: -40, s: 0.8 };
  assert.deepEqual(glideAt(from, to, 0), from);
  assert.deepEqual(glideAt(from, to, GLIDE_MS), to);
  assert.deepEqual(glideAt(from, to, GLIDE_MS * 3), to);
  const half = glideAt(from, to, GLIDE_MS / 2);
  assert.ok(Math.abs(half.x - 50) < 1e-9 && Math.abs(half.s - 0.65) < 1e-9, 'half way at half time');
  let last = -1;
  for (let t = 0; t <= GLIDE_MS; t += 25) {
    const x = glideAt(from, to, t).x;
    assert.ok(x >= last, 'never turns back');
    last = x;
  }
});

test('CASTLE-DETAIL 2: the ground cut into tiles covers the whole picture, each tile overlapping its neighbours, none past the edge', () => {
  const w = 2304;
  const h = 3456;
  const tiles = groundTiles(w, h, 1024, 2);
  assert.equal(tiles.length, 3 * 4);
  for (const [x, y, tw, th] of tiles) {
    assert.ok(x >= 0 && y >= 0 && x + tw <= w && y + th <= h);
    assert.ok(tw <= 1024 + 4 && th <= 1024 + 4);
  }
  // (every pixel inside some tile, and every inner seam inside two)
  for (const [px, py] of [[0, 0], [1023, 1023], [1024, 1024], [w - 1, h - 1], [1500, 3000], [2047, 2048]]) {
    const n = tiles.filter(([x, y, tw, th]) => px >= x && px < x + tw && py >= y && py < y + th).length;
    assert.ok(n >= 1, `${px},${py}`);
  }
  const seam = tiles.filter(([x, y, tw, th]) => 1024 >= x && 1024 < x + tw && 100 >= y && 100 < y + th).length;
  assert.equal(seam, 2);
});

test('CASTLE-DETAIL 2: zoomed out the map draws its two-thirds pictures, close in the full ones; the closest zoom never drawn larger than rendered', () => {
  const res = 2.25;
  // (the home zoom and the closest on a 393 phone, at two device px a CSS px)
  const { min, max } = zoomLimits(393, 852);
  assert.equal(artLevel(2 * min, res), 1);
  assert.equal(artLevel(2 * max, res), 0);
  assert.ok(res >= 2 * max);
  // (the full size from FULL_FROM on; below, two thirds, never drawn more than 1.3 times larger than it holds)
  for (let dp = 0.2; dp <= 2.2; dp += 0.05) {
    const lv = artLevel(dp, res);
    assert.equal(lv, dp >= FULL_FROM ? 0 : 1, `${dp}`);
    assert.ok(dp / (res * ART_LEVELS[lv]) <= 1.3, `${dp}`);
  }
});
