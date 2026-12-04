// HERO-FIELD (docs/notes/hero-field.md): the Hero Field's rules (the layout, the camera's clamp, the taps, which heroes are drawn) and the
// war table's quest notes (where each belongs, the collision pass, the taps, the seals' glow).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FIELD_SCREENS, ZOOM_MAX, ZOOM_MIN, chevronAt, clampCam, fieldOrder, paintingFit, SKY_SHARE, fieldSize, figureBox, homeCam, idleFrame, layField, onScreen, plateWidth,
  tapChevron, tapHero, TAP_MIN_PX,
} from '../src/heroFieldRules';
import { ALL_HEROES } from '../src/sim/units';
import { ARMIES } from '../src/sim/armies';
import { questById } from '../src/sim/questData';
import { KEEP_AT, MAP, campAt } from '../src/warTableRules';
import { NOTE_H, NOTE_W, BUNDLE_H, BUNDLE_W, layNotes, noteAt, pieceBox, placeOf, questNotes, sealGlow, tiltOf } from '../src/warTableQuestRules';
import type { Meta } from '../src/sim/meta';
import { FIELD_ART } from '../src/heroFieldArtData';

// (the field's canvas at the three phones: the page between the top bar and the tabs, about this tall)
const PHONES: [number, number][] = [[393, 705], [360, 640], [412, 765]];
const TOP = (h: number) => Math.max(h * 0.2, 74);
const FOOT = 80;

test('the field is two screens wide and one tall', () => {
  for (const [vw, vh] of PHONES) assert.deepEqual(fieldSize(vw, vh), { w: vw * FIELD_SCREENS, h: vh });
});

test('every hero in the game stands on the field, inside its width and between the sky and the buttons, at the three phones', () => {
  for (const [vw, vh] of PHONES) {
    const { w, h } = fieldSize(vw, vh);
    const spots = layField(ALL_HEROES.length, w, h, TOP(h), FOOT);
    assert.equal(spots.length, ALL_HEROES.length);
    for (const sp of spots) {
      const b = figureBox(sp);
      assert.ok(sp.x - sp.slot / 2 >= -0.5 && sp.x + sp.slot / 2 <= w + 0.5, `inside the width at ${vw}: ${sp.x}`);
      assert.ok(b.y0 >= TOP(h) - 1, `under the sky at ${vw}`);
      // (its plate's room under its feet is above the buttons)
      assert.ok(sp.y + 18 <= h - FOOT + 20, `above the buttons at ${vw}: ${sp.y}`);
      // (a figure big enough to read on a phone)
      assert.ok(sp.fig >= 40, `tall enough at ${vw}: ${sp.fig}`);
    }
    // (no two heroes share a place: in a row they stand a slot apart)
    for (let i = 0; i < spots.length; i++)
      for (let j = i + 1; j < spots.length; j++)
        if (spots[i].row === spots[j].row) assert.ok(Math.abs(spots[i].x - spots[j].x) >= spots[i].slot - 1, `apart at ${vw}`);
  }
});

test('the first heroes stand in the front row, from its middle outwards; the back rows stand smaller', () => {
  const [vw, vh] = PHONES[0];
  const { w, h } = fieldSize(vw, vh);
  const spots = layField(70, w, h, TOP(h), FOOT);
  const front = Math.max(...spots.map((s) => s.row));
  assert.equal(spots[0].row, front);
  assert.ok(Math.abs(spots[0].x - w / 2) <= spots[0].slot, 'the first in the middle');
  assert.ok(Math.abs(spots[1].x - w / 2) >= Math.abs(spots[0].x - w / 2));
  const back = spots.find((s) => s.row === 0)!;
  assert.ok(back.fig < spots[0].fig);
  assert.equal(layField(0, w, h, 50, 50).length, 0);
});

test('the painted plain covers the whole field at the three phones, its horizon at the field\'s', () => {
  for (const [vw, vh] of PHONES) {
    const { w, h } = fieldSize(vw, vh);
    const f = paintingFit(w, h, FIELD_ART.w, FIELD_ART.h, FIELD_ART.horizon);
    assert.ok(f.x <= 1e-6 && f.y <= 1e-6 && f.x + f.w >= w - 1e-6 && f.y + f.h >= h - 1e-6, `covers at ${vw}`);
    assert.ok(Math.abs(f.y + FIELD_ART.horizon * f.h - SKY_SHARE * h) < 1, `horizon at ${vw}`);
    // (its rune ring lies on the field, under the heroes)
    for (const [, ry] of FIELD_ART.runes) assert.ok(f.y + ry * f.h > SKY_SHARE * h && f.y + ry * f.h < h, `ring on the field at ${vw}`);
  }
  // (a field taller than the painting's shape: it still covers, never leaving an edge bare)
  const f = paintingFit(300, 900, FIELD_ART.w, FIELD_ART.h, FIELD_ART.horizon);
  assert.ok(f.y <= 1e-6 && f.y + f.h >= 900 - 1e-6 && f.x <= 1e-6 && f.x + f.w >= 300 - 1e-6);
});

test('the owned heroes stand first, the strongest first; the rest in the game\'s order', () => {
  const owned = new Set(['wizard', 'knight', 'archer']);
  const power: Record<string, number> = { wizard: 5, knight: 9, archer: 1 };
  const order = fieldOrder(ALL_HEROES, owned, (k) => power[k] ?? 0);
  assert.deepEqual(order.slice(0, 3), ['knight', 'wizard', 'archer']);
  assert.equal(order.length, ALL_HEROES.length);
  assert.deepEqual(order.slice(3), ALL_HEROES.filter((k) => !owned.has(k)));
});

test('the camera never shows past the field\'s edge, at any zoom or place asked; it opens centred at its widest', () => {
  for (const [vw, vh] of PHONES) {
    const { w, h } = fieldSize(vw, vh);
    const home = homeCam(vw, vh, w, h);
    assert.deepEqual(home, { x: w / 2, y: h / 2, s: ZOOM_MIN });
    for (const s of [0.2, 0.5, 1, 1.3, 2, 2.4, 9, NaN])
      for (const x of [-500, 0, w / 3, w, 5000, NaN])
        for (const y of [-300, 0, h / 2, h, 3000]) {
          const c = clampCam({ x, y, s }, vw, vh, w, h);
          assert.ok(c.s >= ZOOM_MIN && c.s <= ZOOM_MAX);
          assert.ok(c.x - vw / 2 / c.s >= -1e-6 && c.x + vw / 2 / c.s <= w + 1e-6, `no side edge: ${JSON.stringify(c)}`);
          assert.ok(c.y - vh / 2 / c.s >= -1e-6 && c.y + vh / 2 / c.s <= h + 1e-6, `no top or foot edge: ${JSON.stringify(c)}`);
        }
    // (at its widest the field pans one screen each way and not up or down)
    assert.equal(clampCam({ x: 0, y: 0, s: 1 }, vw, vh, w, h).x, vw / 2);
    assert.equal(clampCam({ x: 1e9, y: 1e9, s: 1 }, vw, vh, w, h).y, h / 2);
  }
});

test('a tap finds the hero under it, or the nearest within a finger\'s size at any zoom, the one in front first', () => {
  const [vw, vh] = PHONES[0];
  const { w, h } = fieldSize(vw, vh);
  const spots = layField(70, w, h, TOP(h), FOOT);
  spots.forEach((sp, i) => assert.equal(tapHero([sp.x, sp.y - sp.fig / 2], 1, spots), i));
  // (just past a hero's box: found within a finger's size, not past it)
  const sp = spots[0];
  const b = figureBox(sp);
  assert.equal(tapHero([b.x1 + 1, b.y0 - TAP_MIN_PX + 2], 1, spots) >= 0, true);
  assert.equal(tapHero([sp.x, -500], 1, spots), -1);
  // (zoomed out to 1 the reach is the finger's; zoomed in it shrinks in world px, the same on the screen)
  assert.ok(tapHero([b.x0 - TAP_MIN_PX / 2.4 + 1, sp.y - 10], 2.4, spots) >= 0);
});

test('the gold chevron over a hero with a step ready is its own tap, a finger\'s size', () => {
  const sp = { x: 100, y: 300, fig: 60, row: 3, slot: 60 };
  const [x, y] = chevronAt(sp);
  assert.ok(y < sp.y - sp.fig / 2 && x > sp.x);
  assert.ok(tapChevron([x, y], 1, sp));
  assert.ok(tapChevron([x + TAP_MIN_PX - 1, y], 1, sp));
  assert.ok(!tapChevron([sp.x, sp.y], 1, sp));
});

test('only the heroes on the screen are drawn and move', () => {
  const [vw, vh] = PHONES[0];
  const { w, h } = fieldSize(vw, vh);
  const spots = layField(70, w, h, TOP(h), FOOT);
  const home = homeCam(vw, vh, w, h);
  const seen = spots.filter((s) => onScreen(s, home, vw, vh));
  assert.ok(seen.length > 0 && seen.length < spots.length * 0.7, `about half: ${seen.length}`);
  const left = clampCam({ x: 0, y: 0, s: 1 }, vw, vh, w, h);
  const right = clampCam({ x: w, y: 0, s: 1 }, vw, vh, w, h);
  // (each hero is on the screen at one end or the other: none is never seen)
  assert.ok(spots.every((s) => onScreen(s, left, vw, vh) || onScreen(s, right, vw, vh)));
  const zoomed = clampCam({ x: w / 2, y: h, s: 2.4 }, vw, vh, w, h);
  assert.ok(spots.filter((s) => onScreen(s, zoomed, vw, vh)).length < seen.length);
});

test('the idle plays each hero out of step, and holds its first frame with motion reduced', () => {
  assert.equal(idleFrame(12345, 6, 3, true), 0);
  assert.equal(idleFrame(12345, 1, 3, false), 0);
  const frames = new Set(Array.from({ length: 20 }, (_, i) => idleFrame(i * 140, 6, 0, false)));
  assert.equal(frames.size, 6);
  assert.notEqual(idleFrame(0, 6, 0, false), idleFrame(0, 6, 1, false));
});

test('a plate is its slot less a gap on the screen, in steps of four, never too narrow to read', () => {
  assert.equal(plateWidth(60, 1), 56);
  assert.equal(plateWidth(60, 2.4), 84);
  assert.equal(plateWidth(20, 1), 44);
  for (const s of [1, 1.3, 1.7, 2.4]) assert.equal(plateWidth(63, s) % 4, 0);
});

test('the Hero Field took the tavern\'s place: the Heroes tab, its services, and none of the quests', () => {
  const home = readFileSync('src/home.ts', 'utf8');
  assert.match(home, /this\.tavern = new HeroField\(/);
  assert.doesNotMatch(home, /PaintedTavern/);
  const field = readFileSync('src/heroField.ts', 'utf8');
  for (const word of ['Roster', 'Hall', 'Upgrade', 'Trophies', 'Gwen', 'Shop']) assert.match(field, new RegExp(`this\\.button\\('${word}'`));
  assert.doesNotMatch(field, /onQuests|onBoard/);
  // (a silhouette's card is the standard ornate card)
  assert.match(field, /ornateMenu\(\{ id: 'hfLocked'/);
});

// ---- the quests on the war table ----

test('a quest is pinned by the army its goal names, else by the camp of its battle\'s land, else by the keep', () => {
  const orcs = ARMIES.findIndex((a) => a.id === 'orcs');
  assert.deepEqual(placeOf(questById('cartersWheels')!), { kind: 'camp', i: orcs, by: 'army' });
  const yokai = ARMIES.findIndex((a) => a.id === 'yokai');
  assert.deepEqual(placeOf(questById('twoBladesBridge')!), { kind: 'camp', i: yokai, by: 'land' });
  assert.deepEqual(placeOf(questById('roundForTheHouse')!), { kind: 'keep' });
});

test('the notes are the papers up on the quest board (stamped first, then unread), each with its giver and its look; the pool is not shown (QUEST-BOARD)', () => {
  const m = { quests: { active: [{ id: 'quietHands', progress: 0, took: 1, v: 1 }, { id: 'cartersWheels', progress: 3, took: 1, v: 1 }, { id: 'freshBread', progress: 0, took: 1, v: 1, unread: true }], offers: [{ id: 'twosCompany', giver: 'gwen', day: 1 }], done: [] } } as unknown as Meta;
  const notes = questNotes(m, (q) => q.giver);
  assert.deepEqual(notes.map((n) => [n.id, n.state]), [['cartersWheels', 'ready'], ['freshBread', 'new'], ['quietHands', 'going']]);
  assert.equal(notes[0].giver, 'gwen');
  assert.deepEqual(questNotes({} as Meta, (q) => q.giver), []);
});

/** Whether two laid notes overlap. */
const overlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;
const coversBox = (l: { x: number; y: number; w: number; h: number }, b: { x0: number; y0: number; x1: number; y1: number }) => l.x + l.w / 2 > b.x0 && l.x - l.w / 2 < b.x1 && l.y + l.h / 2 > b.y0 && l.y - l.h / 2 < b.y1;

test('the collision pass: no note covers a camp, the keep or another note, and every note stays on the map, near its place', () => {
  const camps = ARMIES.map((_, i) => campAt(i));
  // (a crowded table: the bundle, then three notes at each camp and four at the keep)
  const anchors = [
    { at: KEEP_AT, w: BUNDLE_W, h: BUNDLE_H, tilt: 0 },
    ...camps.flatMap((c, i) => [0, 1, 2].map((k) => ({ at: c, w: NOTE_W, h: NOTE_H, tilt: tiltOf(`q${i}-${k}`) }))),
    ...[0, 1, 2, 3].map((k) => ({ at: KEEP_AT, w: NOTE_W, h: NOTE_H, tilt: tiltOf(`k${k}`) })),
  ];
  const laid = layNotes(anchors, camps);
  assert.equal(laid.length, anchors.length);
  const boxes = [...camps.map((c) => pieceBox(c)), pieceBox(KEEP_AT, true)];
  laid.forEach((l, i) => {
    for (const b of boxes) assert.ok(!coversBox(l, b), `note ${i} covers a piece`);
    for (let j = 0; j < i; j++) assert.ok(!overlap(l, laid[j]), `notes ${i} and ${j} overlap`);
    assert.ok(l.x - l.w / 2 >= MAP.x && l.x + l.w / 2 <= MAP.x + MAP.w && l.y - l.h / 2 >= MAP.y && l.y + l.h / 2 <= MAP.y + MAP.h, `note ${i} on the map`);
    // (near its place: within about two plinths)
    assert.ok(Math.hypot(l.x - anchors[i].at[0], l.y - anchors[i].at[1]) < 560, `note ${i} near its place`);
  });
  // (the same every time)
  assert.deepEqual(layNotes(anchors, camps), laid);
});

test('a tap finds the note under it, or the nearest within a finger\'s size at any zoom', () => {
  const camps = ARMIES.map((_, i) => campAt(i));
  const laid = layNotes([{ at: KEEP_AT, w: BUNDLE_W, h: BUNDLE_H, tilt: 0 }, { at: camps[0], w: NOTE_W, h: NOTE_H, tilt: 0 }], camps);
  assert.equal(noteAt([laid[0].x, laid[0].y], 1, laid), 0);
  assert.equal(noteAt([laid[1].x, laid[1].y], 1, laid), 1);
  // (zoomed far out, a finger's 22 px is many world px: still found just off its edge)
  assert.equal(noteAt([laid[1].x + laid[1].w / 2 + 60, laid[1].y], 0.3, laid), 1);
  assert.equal(noteAt([laid[1].x + laid[1].w / 2 + 60, laid[1].y], 1.5, laid), -1);
  assert.equal(noteAt([0, 0], 1, laid), -1);
});

test('a seal glows while its quest is new or ready (the board\'s while it has offers), steady with motion reduced', () => {
  assert.equal(sealGlow(1000, 'going', true, false), 0);
  assert.equal(sealGlow(1000, 'board', false, false), 0);
  assert.ok(sealGlow(1000, 'board', true, false) > 0);
  for (const st of ['new', 'ready'] as const) {
    assert.equal(sealGlow(1234, st, false, true), 1);
    const a = sealGlow(0, st, false, false);
    const b = sealGlow(1300, st, false, false);
    assert.ok(a > 0 && b > 0 && a !== b, 'it pulses');
  }
});

test('the war table pins the notes and the board\'s bundle, and a tap on one opens the quest board (on that note\'s paper)', () => {
  const view = readFileSync('src/warTableView.ts', 'utf8');
  assert.match(view, /this\.laid = layNotes\(anchors, this\.camps\)/);
  assert.match(view, /noteAt\(p, this\.cam!\.s, this\.laid\)/);
  const home = readFileSync('src/home.ts', 'utf8');
  // (QUEST-BOARD: a note opens the board on its own paper)
  assert.match(home, /onQuest: \(_giver, id\) => this\.openQuests\('board', id\)/);
  assert.match(home, /onQuestBoard: \(\) => this\.openQuests\('board'\)/);
});
