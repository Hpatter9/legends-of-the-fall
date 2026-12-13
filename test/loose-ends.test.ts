// LOOSE-ENDS (docs/notes/loose-ends.md): the fixes from NEW-PLAYER-REVIEW 2. The rules each fix rests on: the army's name with "The" once,
// a building's tap over a hero strolling past it, the plates' names, Build or Upgrade, the Spells tree's edge arrows, the Odds' count of
// the roster, the War Room's keep and its opening frame, the codex's ladders, the Boon achievement, and the dead words gone.
import { ROAD_BOONS } from '../src/sim/roadSave';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { theArmy } from '../src/sim/trialRules';
import { ARMIES } from '../src/sim/armies';
import { HALL_BOX, KEEP_BOX, hitAt, plotBox, tapWinner } from '../src/keepMapRules';
import { buildVerb, plateText } from '../src/keepBuildRules';
import { panHints, PAN_SLACK } from '../src/treePanRules';
import { fromStonesWords } from '../src/summonOdds';
import { FRAME_INSET, KEEP_AT, KEEP_TAP, campAt, clampCam, frameCam, homeCam, homeZoom, onKeep, tapAt, zoomLimits } from '../src/warTableRules';
import { COLLECTIONS, ladderOf } from '../src/sim/codex';
import { BOON_ACHIEVEMENTS, boonsFound, checkAchievements, shownAchievements } from '../src/sim/achievements';
import { RUN_EVENTS } from '../src/sim/events';
import { newMeta, startedMeta } from '../src/sim/meta';
import { newRun } from '../src/sim/run';
import { dailyPrizeWords } from '../src/dailyView';
import { PLOT_IDS } from '../src/sim/keepMap';

test('an army is "The" once: "The Labyrinth", never "The The Labyrinth"', () => {
  assert.equal(theArmy('Labyrinth'), 'The Labyrinth');
  assert.equal(theArmy('The Labyrinth'), 'The Labyrinth');
  assert.equal(theArmy('Orc Warband'), 'The Orc Warband');
  for (const a of ARMIES) assert.doesNotMatch(theArmy(a.name), /^The [Tt]he /, a.id);
  // (every page that writes "The" before an army's name asks theArmy)
  for (const f of ['src/trialView.ts', 'src/main.ts']) assert.doesNotMatch(readFileSync(f, 'utf8'), /`The \$\{(army|host)\.name\}/, f);
});

test('the Castle map: a building, the Hall or the keep wins a tap over a hero strolling past; a hero wins over an empty plot', () => {
  const plot = PLOT_IDS[0];
  assert.equal(tapWinner({ kind: 'plot', plot }, true, true), 'piece');
  assert.equal(tapWinner({ kind: 'hall' }, false, true), 'piece');
  assert.equal(tapWinner({ kind: 'keep' }, false, true), 'piece');
  assert.equal(tapWinner({ kind: 'plot', plot }, false, true), 'hero');
  assert.equal(tapWinner(null, false, true), 'hero');
  assert.equal(tapWinner({ kind: 'plot', plot }, false, false), 'piece');
  assert.equal(tapWinner(null, false, false), null);
  // (the hit boxes it reads: the middle of each answers for its own piece)
  assert.deepEqual(hitAt([HALL_BOX.x + HALL_BOX.w / 2, HALL_BOX.y + HALL_BOX.h / 2]), { kind: 'hall' });
  assert.deepEqual(hitAt([KEEP_BOX.x + KEEP_BOX.w / 2, KEEP_BOX.y + KEEP_BOX.h / 2]), { kind: 'keep' });
  const b = plotBox(plot);
  assert.deepEqual(hitAt([b.x + b.w / 2, b.y + b.h / 2]), { kind: 'plot', plot });
});

test('every building\'s plate names it, at every zoom; a standing building\'s button says Upgrade', () => {
  assert.equal(plateText('Library', 1, 5), 'Library 1/5');
  assert.equal(plateText('Mage Tower', 2, 7, '4:12'), 'Mage Tower ⚒ 4:12');
  assert.deepEqual(buildVerb(false), { go: 'Build', going: 'Building' });
  assert.deepEqual(buildVerb(true), { go: 'Upgrade', going: 'Upgrading' });
  // (the names went on the plate itself: no name drawn only when zoomed in)
  assert.doesNotMatch(readFileSync('src/keepMapView.ts', 'utf8'), /if \(cam\.s >= 0\.7\) \{\s*g\.font = '11px Georgia, serif';/);
});

test('the Spells tree\'s edge arrows show where more of the tree lies past an edge', () => {
  assert.deepEqual(panHints(0, 600, 380), { left: false, right: true });
  assert.deepEqual(panHints(220, 600, 380), { left: true, right: false });
  assert.deepEqual(panHints(100, 600, 380), { left: true, right: true });
  assert.deepEqual(panHints(0, 380, 380), { left: false, right: false });
  // (a snap that lands a pixel or two short of an edge counts as there)
  assert.deepEqual(panHints(PAN_SLACK - 1, 600, 380), { left: false, right: true });
  assert.deepEqual(panHints(220 - PAN_SLACK + 1, 600, 380), { left: true, right: false });
});

test('the Odds set the heroes from stones against the whole roster the other counts use', () => {
  assert.equal(fromStonesWords(55, 70), '55 of the 70 heroes; the other 15 join on a milestone');
  assert.equal(fromStonesWords(70, 70), 'all 70 heroes');
});

test('the War Room: a tap anywhere on the keep\'s picture opens the Castle; no camp stands in its box', () => {
  // (the keep's towers, well above the plinth's foot: out of the old reach)
  for (const dy of [-240, -200, -150, -100, -40, 0, 20]) assert.deepEqual(tapAt([KEEP_AT[0], KEEP_AT[1] + dy], homeZoom(393, 852), []), { kind: 'keep' }, `${dy}`);
  assert.ok(onKeep([KEEP_AT[0] + KEEP_TAP.half - 1, KEEP_AT[1] - 100]));
  assert.ok(!onKeep([KEEP_AT[0], KEEP_AT[1] - KEEP_TAP.up - 5]));
  const camps = ARMIES.map((_, i) => campAt(i));
  for (const [i, c] of camps.entries()) {
    assert.ok(!onKeep(c), `camp ${i}'s foot is clear of the keep`);
    assert.deepEqual(tapAt([c[0], c[1] - 30], homeZoom(393, 852), camps), { kind: 'camp', i }, `camp ${i} still answers for itself`);
  }
});

test('the War Room opens framed on the armies beaten and the next one, the keep between', () => {
  const [vw, vh] = [393, 852];
  const camps = ARMIES.map((_, i) => campAt(i));
  // (nothing beaten: the home view, as before)
  assert.deepEqual(frameCam(vw, vh, camps[0], []), homeCam(vw, vh, camps[0]));
  const beaten = camps.slice(0, 3);
  const cam = frameCam(vw, vh, camps[3], beaten);
  const { min } = zoomLimits(vw, vh);
  assert.ok(cam.s >= min - 1e-9 && cam.s <= homeZoom(vw, vh) + 1e-9, 'between the whole table and the home zoom');
  assert.deepEqual(cam, clampCam(cam, vw, vh), 'inside the table');
  // (each camp's foot, and the keep, on the screen between the page's title and its Back)
  const toScreen = ([x, y]: readonly [number, number]) => [(x - cam.x) * cam.s + vw / 2, (y - cam.y) * cam.s + vh / 2];
  for (const p of [...beaten, camps[3], KEEP_AT]) {
    const [sx, sy] = toScreen(p);
    assert.ok(sx >= 0 && sx <= vw, `x ${sx}`);
    assert.ok(sy >= FRAME_INSET.top - 1 && sy <= vh - FRAME_INSET.bottom + 1, `y ${sy}`);
  }
});

test('a codex tab opens on its own entries: only a collection\'s own tab carries its reward ladder, under its entries', () => {
  for (const c of COLLECTIONS) assert.equal(ladderOf(c), c);
  for (const t of ['scenes', 'terrain', 'legends', 'combos']) assert.equal(ladderOf(t), null);
  const view = readFileSync('src/codexView.ts', 'utf8');
  assert.match(view, /body\.append\(tabs, grid, foot\)/);
});

test('Boon Hoarder is neither shown nor earned while no run can find a Boon; one already earned stays', () => {
  assert.deepEqual(BOON_ACHIEVEMENTS, ['relics5']);
  const m = newMeta(1);
  const was = RUN_EVENTS.on;
  const road = ROAD_BOONS.on;
  try {
    // (ROAD-BOONS: the Long Road's mid-bosses find Boons again; with that offer off too, no run can)
    ROAD_BOONS.on = false;
    RUN_EVENTS.on = false;
    assert.equal(boonsFound(), false);
    assert.ok(!shownAchievements(m).some((a) => a.id === 'relics5'));
    const run = newRun(2);
    run.relics = ['a', 'b', 'c', 'd', 'e'];
    const ctx = { won: false, stage: 1, stars: 0, run, meta: startedMeta(1) };
    assert.ok(!checkAchievements(ctx).some((a) => a.id === 'relics5'), 'not earned while hidden');
    RUN_EVENTS.on = true;
    assert.ok(checkAchievements({ ...ctx, meta: startedMeta(1) }).some((a) => a.id === 'relics5'), 'earned with the events on');
    RUN_EVENTS.on = false;
    m.achievements.push('relics5');
    assert.ok(shownAchievements(m).some((a) => a.id === 'relics5'), 'an earned one stays');
    m.achievements = [];
    RUN_EVENTS.on = true;
    assert.equal(boonsFound(), true);
    assert.ok(shownAchievements(m).some((a) => a.id === 'relics5'), 'back with the events');
    RUN_EVENTS.on = false;
    ROAD_BOONS.on = true;
    assert.equal(boonsFound(), true, 'the road finds Boons with the events off');
    assert.ok(shownAchievements(m).some((a) => a.id === 'relics5'), 'back with the road');
  } finally {
    RUN_EVENTS.on = was;
    ROAD_BOONS.on = road;
  }
});

test('the dead words are gone from the pages that showed them', () => {
  const read = (f: string) => readFileSync(f, 'utf8');
  assert.doesNotMatch(read('src/settings.ts'), /armies and gear/);
  assert.doesNotMatch(read('src/saveCode.ts'), /armies and gear/);
  assert.doesNotMatch(read('src/awakenView.ts'), /legendary gear/);
  assert.doesNotMatch(read('src/data/credits.ts'), /nemesis/i);
  assert.doesNotMatch(read('src/sim/questData.ts'), /Keeper of the tavern/);
  assert.doesNotMatch(read('src/sim/eidolonChainData.ts'), /Keeper of the tavern/);
  assert.doesNotMatch(read('src/settings.ts'), /Art from free pixel-art packs \(most from Craftpix, some from DawnLike/);
  assert.doesNotMatch(read('src/hallView.ts'), /but the Calamity/);
  assert.doesNotMatch(dailyPrizeWords(false, false), /gear/);
  // (one name for the trait rule on the War Council)
  assert.doesNotMatch(read('src/index.html'), /✦ Bonds</);
  assert.doesNotMatch(read('src/party.ts'), /'Bonds of battle'/);
});

// ART-WIRE-7c: a plate is never drawn cut at the screen's edge: held whole inside the view while any of it would show.
test('a building\'s plate is held whole inside the view, and left off the screen once all of it would be', async () => {
  const { plateX } = await import('../src/keepBuildRules');
  assert.equal(plateX(200, 60, 393), 200);
  assert.equal(plateX(380, 60, 393), 393 - 3 - 30);
  assert.equal(plateX(10, 60, 393), 3 + 30);
  assert.equal(plateX(-20, 60, 393), 33, 'its building just off the left: the plate still whole on the screen');
  assert.equal(plateX(-40, 60, 393), -40, 'all of it past the edge: left there');
  assert.equal(plateX(430, 60, 393), 430);
});
