// PARTY-LINE (docs/notes/party-line.md): the War Council's list that pages and never scrolls, and the party standing on the bar over
// March to battle (`partyLineRules.ts`): marching in, the flourish, a hero taken out walking off, the ready beat, the trait links and the
// weakness marks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BANNER, bannerFrame, bondsLine, cellOf, clampPage, facesRight, flourishMs, frameOf, LINE, markOf, pageCount, pageOf, pageWith, perPage, raiseAll, readyBeat,
  settled, slotsX, stepActor, swipeTo, syncLine, traitLinks, type Actor,
} from '../src/partyLineRules';
import { ARMY_MATCH, ARMY_WEAKNESS, matchOf } from '../src/sim/armyWeakness';
import { ALL_HEROES } from '../src/sim/units';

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
  assert.equal(run(up[0], LINE.READY_MS + 60)!.phase, 'idle');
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

test('the Bonds of battle in one line', () => {
  assert.match(bondsLine([]), /None yet/);
  assert.equal(bondsLine([{ trait: { name: 'Yokai' }, active: true }, { trait: { name: 'Holy' }, active: false }]), 'Yokai · 1 building');
  assert.equal(bondsLine([{ trait: { name: 'Holy' }, active: false }]), 'None awake · 1 building');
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
