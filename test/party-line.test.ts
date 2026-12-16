// PARTY-LINE (docs/notes/party-line.md): the War Council's list that pages and never scrolls, and the party standing on the bar over
// March to battle (`partyLineRules.ts`): marching in, the flourish, a hero taken out walking off, the ready beat, the trait links and the
// weakness marks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BANNER, bannerFrame, bondsLine, cellOf, clampPage, facesRight, flourishMs, frameOf, LINE, markOf, pageCount, pageOf, pageWith, perPage, raiseAll, readyBeat,
  settled, slotsX, stepActor, swipeTo, syncLine, traitLinks, type Actor,
  dragOffset, dragSettle, moving, layPlates, wholeScale, glowSpot, gridShape, linkLabels, LINK_KEY, poseBob, poseGlow, poseOf, POSES,
} from '../src/partyLineRules';
import { ARMY_MATCH, ARMY_WEAKNESS, matchOf } from '../src/sim/armyWeakness';
import { ALL_HEROES } from '../src/sim/units';
import { traitsOf } from '../src/sim/traits';

const run = (a: Actor, ms: number, width = 393, attack = 5): Actor | null => {
  let x: Actor | null = a;
  for (let t = 0; t < ms && x; t += 50) x = stepActor(x, 50, attack, width);
  return x;
};

test('the places stand past the banner, in order, short of the host', () => {
  for (const w of [360, 393, 412]) {
    const xs = slotsX(5, w);
    assert.equal(xs.length, 5);
    assert.equal(xs[0], LINE.FIRST_X);
    assert.ok(xs[0] > LINE.BANNER_X, 'the line stands behind the banner');
    for (let i = 1; i < 5; i++) assert.ok(xs[i] > xs[i - 1]);
    assert.ok(xs[4] <= w * LINE.LINE_SHARE, `at ${w} the last place is short of the host`);
  }
});

test('a hero picked marches in from the left, flourishes once and settles to its idle', () => {
  const [a] = syncLine([], ['knight'], 5, 393, false);
  assert.equal(a.phase, 'enter');
  assert.ok(a.x < 0, 'it starts off the stage');
  assert.equal(a.to, slotsX(5, 393)[0]);
  assert.equal(frameOf(a, { walk: 8, attack: 5, idle: 4 }, 0).row, 'walk');
  // (walking in, then the attack row once through)
  const walkMs = ((a.to - a.x) / LINE.WALK) * 1000;
  const there = run(a, walkMs + 60)!;
  assert.equal(there.phase, 'flourish');
  assert.equal(there.x, a.to);
  assert.equal(frameOf(there, { walk: 8, attack: 5, idle: 4 }, 0).row, 'attack');
  const settledA = run(there, flourishMs(5) + 60)!;
  assert.equal(settledA.phase, 'idle');
  assert.equal(frameOf(settledA, { walk: 8, attack: 5, idle: 4 }, 0).row, 'idle');
  assert.ok(facesRight(settledA), 'the line faces the host');
});

test('a hero taken out gives a beat where it stands, then walks off to the right and is gone', () => {
  const line = syncLine([], ['knight', 'paladin'], 5, 393, true);
  const after = syncLine(line, ['knight'], 5, 393, false);
  const p = after.find((a) => a.kind === 'paladin')!;
  assert.equal(p.phase, 'salute');
  const leaving = run(p, LINE.SALUTE_MS + 50)!;
  assert.equal(leaving.phase, 'leave');
  assert.ok(leaving.x >= p.x);
  assert.equal(frameOf(leaving, { walk: 8, idle: 4 }, 0).row, 'walk');
  assert.equal(run(leaving, 10_000), null, 'off the stage, it is dropped');
});

test('the others walk along to their new places; one picked again turns back', () => {
  const xs = slotsX(5, 393);
  const line = syncLine([], ['knight', 'paladin', 'wizard'], 5, 393, true);
  const after = syncLine(line, ['knight', 'wizard'], 5, 393, false);
  const w = after.find((a) => a.kind === 'wizard')!;
  assert.equal(w.phase, 'shift');
  assert.equal(w.to, xs[1]);
  assert.ok(!facesRight(w), 'walking left along the line, it faces the way it goes');
  const back = syncLine(after, ['knight', 'wizard', 'paladin'], 5, 393, false);
  assert.equal(back.find((a) => a.kind === 'paladin')!.phase, 'shift');
});

test('with reduced motion nobody walks: each hero is in its place, and one taken out is gone', () => {
  const xs = slotsX(5, 393);
  const line = syncLine([], ['knight', 'archer'], 5, 393, true);
  assert.deepEqual(line.map((a) => [a.phase, a.x]), [['idle', xs[0]], ['idle', xs[1]]]);
  assert.deepEqual(syncLine(line, ['archer'], 5, 393, true).map((a) => [a.kind, a.x]), [['archer', xs[0]]]);
});

test('the ready beat: the last place filled, once the line has settled; every weapon up and held', () => {
  assert.equal(readyBeat(4, 5, 5), true);
  assert.equal(readyBeat(5, 5, 5), false, 'opening on a full party is no beat');
  assert.equal(readyBeat(3, 4, 5), false);
  const line = syncLine(syncLine([], ['knight', 'archer', 'wizard', 'samurai'], 5, 393, true), ['knight', 'archer', 'wizard', 'samurai', 'kunoichi'], 5, 393, false);
  assert.equal(settled(line), false, 'the fifth is still marching in');
  const up = raiseAll(syncLine([], ['knight', 'archer'], 5, 393, true));
  assert.ok(up.every((a) => a.phase === 'ready'));
  // (the swing rises to its height and holds there)
  const late = { ...up[0], t: 900 };
  const f = frameOf(late, { attack: 10, idle: 4 }, 0);
  assert.equal(f.row, 'attack');
  assert.equal(f.frame, Math.floor(10 * 0.45));
  // (PARTY-LINE 2, the owner's ask: the beat given, the hero holds its class's ready pose rather than going back to its idle)
  assert.equal(run(up[0], LINE.READY_MS + 60)!.phase, 'poised');
});

test('a frame of a row longer than the sheet is wide carries on along the next line', () => {
  // (the paladin's sheet: four across, its walk of eight on two lines)
  const rows = ['idle', 'walk', '_walk', 'attack'];
  assert.deepEqual(cellOf(rows, 'walk', 2, 4), { col: 2, line: 1 });
  assert.deepEqual(cellOf(rows, 'walk', 6, 4), { col: 2, line: 2 });
  assert.deepEqual(cellOf(rows, 'attack', 3, 4), { col: 3, line: 3 });
  assert.deepEqual(cellOf(['walk', 'attack', 'idle'], 'idle', 3, 8), { col: 3, line: 2 });
});

test("the king's banner stirs in a loop at its own rate, and holds still with reduced motion", () => {
  assert.equal(bannerFrame(0), 0);
  assert.equal(bannerFrame(1000 / BANNER.FPS + 1), 1);
  const seen = new Set(Array.from({ length: 60 }, (_, i) => bannerFrame(i * 50)));
  assert.equal(seen.size, BANNER.FRAMES, 'every frame of the strip is shown');
  assert.ok([...seen].every((f) => f >= 0 && f < BANNER.FRAMES));
  assert.equal(bannerFrame(12345, true), 0);
  // (the strip as painted: six cells of 32 x 96, bundled from src/art/party)
  const png = readFileSync('src/art/party/kings-banner.png');
  assert.equal(png.readUInt32BE(16), BANNER.W * BANNER.FRAMES);
  assert.equal(png.readUInt32BE(20), BANNER.H);
  assert.match(readFileSync('src/partyLine.ts', 'utf8'), /from '\.\/art\/party\/kings-banner\.png'/);
});

test('heroes who share a trait are linked neighbour to neighbour, the most shared first, at most three', () => {
  const links = traitLinks(['knight', 'paladin', 'cleric']);
  assert.ok(links.some((l) => l.trait === 'guardian' && l.a === 'knight' && l.b === 'paladin'));
  assert.ok(links.some((l) => l.trait === 'holy' && l.a === 'paladin' && l.b === 'cleric'));
  assert.deepEqual(traitLinks(['knight']), []);
  const many = traitLinks(ALL_HEROES.slice(0, 20));
  assert.ok(new Set(many.map((l) => l.trait)).size <= 3);
});

test('the weakness marks follow the army faced: a glow for a weakness, a shadow for a resistance', () => {
  const army = Object.keys(ARMY_MATCH)[0];
  const on = ARMY_WEAKNESS.on;
  try {
    ARMY_WEAKNESS.on = true;
    for (const k of ALL_HEROES) assert.equal(markOf(army, k), matchOf(army, k) ?? '');
    assert.ok(ALL_HEROES.some((k) => markOf(army, k) === 'weak'));
    assert.equal(markOf(undefined, 'knight'), '');
    ARMY_WEAKNESS.on = false;
    assert.ok(ALL_HEROES.every((k) => markOf(army, k) === ''));
  } finally {
    ARMY_WEAKNESS.on = on;
  }
});

test('the list pages, never scrolls: page sizes, turning, and a swipe', () => {
  assert.equal(perPage(330, 46), 7);
  assert.equal(perPage(20, 46), 1, 'at least one row');
  assert.equal(pageCount(25, 7), 4);
  assert.equal(pageCount(0, 7), 1);
  const rows = Array.from({ length: 25 }, (_, i) => i);
  assert.deepEqual(pageOf(rows, 3, 7), [21, 22, 23, 24]);
  assert.equal(clampPage(9, 25, 7), 3);
  assert.equal(clampPage(-1, 25, 7), 0);
  assert.equal(pageWith(rows, 15, 7), 2);
  assert.equal(swipeTo(-80, 5, 1, 4), 2, 'a pull left turns forward');
  assert.equal(swipeTo(80, 5, 1, 4), 0, 'a pull right turns back');
  assert.equal(swipeTo(-20, 0, 1, 4), 1, 'too short to count');
  assert.equal(swipeTo(-60, 70, 1, 4), 1, 'too slanted to count');
  assert.equal(swipeTo(-80, 0, 3, 4), 3, 'no page past the last');
});

test('the Trait perks in one line (LOOSE-ENDS: one name for the rule, "part-way" for "building")', () => {
  assert.match(bondsLine([]), /None yet/);
  assert.equal(bondsLine([{ trait: { name: 'Yokai' }, active: true }, { trait: { name: 'Holy' }, active: false }]), 'Yokai · 1 part-way');
  assert.equal(bondsLine([{ trait: { name: 'Holy' }, active: false }]), 'None awake · 1 part-way');
});

test('the page: no painted banner, a list that pages, the line on the bar, the standard pieces', () => {
  const html = readFileSync('src/index.html', 'utf8');
  const party = html.slice(html.indexOf('<div id="party"'), html.indexOf('<div id="settings"'));
  assert.doesNotMatch(party, /ptScene|ptTableau|ptSlots/);
  assert.match(party, /id="ptGrid" class="omWell"/);
  assert.match(party, /id="plPager"/);
  const src = readFileSync('src/party.ts', 'utf8');
  assert.doesNotMatch(src, /partyTableau/);
  assert.match(src, /new PartyLine\(\)/);
  assert.match(src, /ornateMenu\(\{ id: 'ptBondsCard'/);
  // (COOL-RUN: the line holds to the frame caps and the canvas to two device pixels at most)
  const line = readFileSync('src/partyLine.ts', 'utf8');
  assert.match(line, /FrameGate/);
  assert.match(line, /Math\.min\(2, stageRes\(/);
  assert.match(line, /prefers-reduced-motion/);
});

// --- PARTY-LINE 2 ---

test('each link says why: its trait and how many share it, once a trait, on the middle link of its chain', () => {
  const labels = linkLabels(['knight', 'paladin', 'cleric']);
  const holy = labels.find((l) => l.trait === 'holy')!;
  assert.match(holy.text, /^Holy ×2$/);
  assert.deepEqual([holy.a, holy.b], ['paladin', 'cleric']);
  const guardian = labels.find((l) => l.trait === 'guardian')!;
  assert.equal(guardian.text.endsWith('×2'), true);
  assert.equal(new Set(labels.map((l) => l.trait)).size, labels.length, 'one label a trait');
  // (three heroes of a trait: two links, the label on the first of them and the count three)
  const guards = ALL_HEROES.filter((k) => traitsOf(k).includes('guardian')).slice(0, 3);
  const three = linkLabels(guards).find((l) => l.trait === 'guardian' && l.text.endsWith('×3'));
  assert.ok(three);
  assert.ok(LINK_KEY.length <= 40, 'the key is short enough for 360 wide');
});

test('the ready beat given, each hero holds its class pose; a hero out breaks the pose', () => {
  const full = ['knight', 'samurai', 'archer', 'wizard', 'cleric'];
  const line = syncLine([], full, 5, 393, true);
  assert.ok(line.every((a) => a.phase === 'poised'), 'a set party opened on stands in its ready poses');
  assert.equal(moving(line), false, 'poised is a slow loop, not a full-rate one');
  const up = raiseAll(syncLine([], full.slice(0, 4), 5, 393, true).concat(syncLine([], ['cleric'], 5, 393, true)));
  const after = run(up[0], LINE.READY_MS + 60)!;
  assert.equal(after.phase, 'poised');
  const broken = syncLine(line, full.slice(0, 4), 5, 393, false);
  assert.ok(broken.filter((a) => a.kind !== 'cleric').every((a) => a.phase === 'idle' || a.phase === 'shift'));
  // (the pose's frame: the attack row's wind-up, held)
  const counts = { attack: 10, idle: 4 };
  const f = frameOf(line[3], counts, 5000, poseOf('wizard').hold);
  assert.deepEqual(f, { row: 'attack', frame: Math.floor(10 * POSES.caster.hold) });
  assert.deepEqual(frameOf(line[3], counts, 9000, poseOf('wizard').hold), f, 'held, whatever the time');
});

test('the poses by class: a mage charges, a healer raises light, an archer nocks, the rest ready their weapons', () => {
  assert.equal(poseOf('wizard').glow, 'charge');
  assert.equal(poseOf('cleric').glow, 'holy');
  assert.equal(poseOf('archer').glow, 'nock');
  assert.equal(poseOf('knight').glow, 'glint');
  assert.equal(poseOf('samurai').glow, 'glint');
  assert.equal(poseOf('no-such-hero').glow, 'glint');
  for (const p of Object.values(POSES)) {
    assert.ok(p.hold > 0 && p.hold < 1);
    const s = glowSpot(p);
    assert.ok(s.y > 0 && s.y < 1.3);
  }
  assert.ok(glowSpot(POSES.support).y > 1, 'holy light over the head');
  // (a loop: the breath and the light move; with reduced motion both stand still)
  assert.ok(new Set(Array.from({ length: 40 }, (_, i) => poseBob(i * 150))).size > 1);
  assert.equal(poseBob(1234, true), 0);
  const glows = Array.from({ length: 40 }, (_, i) => poseGlow(POSES.caster, i * 90));
  assert.ok(Math.max(...glows) - Math.min(...glows) > 0.3 && glows.every((g) => g >= 0 && g <= 1));
  assert.equal(poseGlow(POSES.caster, 1, true), poseGlow(POSES.caster, 999, true));
  assert.equal(poseGlow(POSES.front, 500, true), 0, 'no glint flashes with reduced motion');
});

test('the grid: three or four across, as many rows as fit; the strip follows a finger and settles on a page', () => {
  assert.deepEqual(gridShape(363, 314), { cols: 4, rows: 3 }, '393 x 852');
  assert.deepEqual(gridShape(330, 225), { cols: 4, rows: 3 }, '360 x 780: three rows');
  assert.deepEqual(gridShape(382, 377), { cols: 4, rows: 3 }, '412 x 915: three at most');
  assert.deepEqual(gridShape(330, 140), { cols: 4, rows: 1 });
  assert.equal(gridShape(240, 100).cols, 3, 'never fewer than three across');
  assert.equal(gridShape(800, 100).cols, 4, 'never more than four');
  assert.equal(gridShape(300, 40).rows, 1);
  // (following the finger, with a give past the ends)
  assert.equal(dragOffset(1, -50, 3, 360), -410);
  assert.equal(dragOffset(0, 50, 3, 360), 15);
  assert.equal(dragOffset(2, -50, 3, 360), -720 - 15);
  // (letting go: past a fifth, or a flick, turns the page; less springs back)
  assert.equal(dragSettle(0, -100, 400, 3, 360), 1);
  assert.equal(dragSettle(1, 100, 400, 3, 360), 0);
  assert.equal(dragSettle(1, -40, 600, 3, 360), 1, 'too short and slow: springs back');
  assert.equal(dragSettle(1, -40, 50, 3, 360), 2, 'a flick turns it');
  assert.equal(dragSettle(2, -200, 300, 3, 360), 2, 'no page past the last');
});

test('the plates lie low, one row each where they would meet, the strongest first; what will not fit is counted', () => {
  const w = (t: string) => t.length * 6;
  // (apart: both on the foot row)
  assert.deepEqual(layPlates([{ text: 'Holy ×3', x: 80 }, { text: 'Beast ×2', x: 220 }], w).map((p) => p.row), [0, 0]);
  // (where they would meet, the second steps up a row)
  const two = layPlates([{ text: 'Holy ×3', x: 100 }, { text: 'Beast ×2', x: 120 }], w);
  assert.deepEqual(two.map((p) => p.row), [0, 1]);
  // (a third with no room on either row is left out, and the last plate drawn counts it)
  const three = layPlates([{ text: 'Holy ×3', x: 100 }, { text: 'Beast ×2', x: 110 }, { text: 'Arcane ×2', x: 105 }], w);
  assert.equal(three.length, 2);
  assert.deepEqual(three.map((p) => p.text), ['Holy ×3', 'Beast ×2 +1']);
  assert.ok(three.every((p) => p.row < 2));
  assert.deepEqual(layPlates([], w), []);
});

test('a tile’s figure is crisp: a whole number of device pixels to an art pixel, near the size asked, never past the tile', () => {
  // (a 60-pixel figure asked for 84 CSS px on a 2x screen: three device pixels to one, 90 CSS px... too tall for a 86 box: two, 60)
  assert.deepEqual(wholeScale(40, 60, 84, 80, 86, 2), { k: 2, w: 40, h: 60 });
  assert.deepEqual(wholeScale(40, 60, 84, 80, 100, 2), { k: 3, w: 60, h: 90 });
  assert.equal(wholeScale(40, 60, 84, 80, 100, 1).k, 1, 'one CSS pixel a device pixel: once');
  // (too big even once: shrunk to fit, never cut)
  const big = wholeScale(80, 100, 50, 80, 47, 1);
  assert.ok(big.k < 1 && big.h <= 47 + 1e-9);
  const wide = wholeScale(200, 60, 84, 80, 100, 2);
  assert.ok(wide.w <= 80 + 1e-9, 'a wide figure keeps inside the tile');
  for (const dpr of [1, 1.5, 2]) {
    const s = wholeScale(52, 70, 70, 80, 90, dpr);
    assert.equal(Number.isInteger(s.k), true);
    assert.ok(s.h <= 90 || s.k === 1);
  }
});
