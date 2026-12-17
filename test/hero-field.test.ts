// HERO-FIELD (docs/notes/hero-field.md, hero-field-2.md, hero-row.md): the Hero Field's rules (the clump and the statues, the camera's clamp, the taps,
// which heroes are drawn) and the war table's quest notes (where each belongs, the collision pass, the taps, the seals' glow).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BACK_SCALE, FIG_MIN, ROWS_MAX, ROWS_MIN, ZOOM_MAX, ZOOM_MIN, PLINTH_H, chevronAt, clampCam, clumpField, fieldOrder, paintingFit, paintingTiles, SKY_SHARE, figureBox, homeCam,
  onScreen, plateWidth, plinthBox, seeded, statueBox, tapChevron, tapStatue, tapHero, TAP_MIN_PX, type FieldLayout,
} from '../src/heroFieldRules';
import { ALL_HEROES } from '../src/sim/units';
import { IDLE_MS, idleFrameAt } from '../src/render/calmIdleRules';
import { ARMIES } from '../src/sim/armies';
import { KEEP_AT, MAP, campAt } from '../src/warTableRules';
import { BUNDLE_H, BUNDLE_W, bundleGlow, layBundle, onBundle, pieceBox } from '../src/warTableQuestRules';
import { FIELD_ART } from '../src/heroFieldArtData';

// (the field's canvas at the three phones: the page between the top bar and the tabs, about this tall)
const PHONES: [number, number][] = [[393, 705], [360, 640], [412, 765]];
const TOP = (h: number) => Math.max(h * 0.2, 74);
const ALL = ALL_HEROES.length;
/** The field laid for a save owning `n` heroes, at a phone. */
const lay = (n: number, [vw, vh]: [number, number], seed = 7): FieldLayout => clumpField(n, ALL - n, vw, vh, TOP(vh), seed);
const OWNED = [1, 6, 18, 40, 60, ALL];
/** An owned hero's name and level on the screen at zoom 1 (world px), and its body. */
const plateOf = (sp: FieldLayout['owned'][number]) => {
  const w = plateWidth(sp.slot, 1);
  return { x0: sp.x - w / 2, x1: sp.x + w / 2, y0: sp.y + 1, y1: sp.y + 21 };
};
const bodyOf = (sp: FieldLayout['owned'][number]) => ({ x0: sp.x - sp.fig * 0.3, x1: sp.x + sp.fig * 0.3, y0: sp.y - sp.fig, y1: sp.y });
const hit = (a: { x0: number; x1: number; y0: number; y1: number }, b: { x0: number; x1: number; y0: number; y1: number }) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

test('HERO-FIELD 2: every hero is on the field, the owned in two or three rows and one statue for each locked hero (HERO-ROW), at the three phones', () => {
  for (const ph of PHONES)
    for (const n of OWNED) {
      const f = lay(n, ph);
      const [vw, vh] = ph;
      assert.equal(f.owned.length, n);
      assert.equal(f.statues.length, ALL - n, `one statue for each locked hero (${n} owned)`);
      assert.equal(f.h, vh);
      // (the owner's "keep it to 2 or 3 rows only": the field spans sideways as wide as those rows need, a screen at least)
      const rows = new Set(f.owned.map((sp) => sp.row)).size;
      assert.ok(rows <= ROWS_MAX && (rows >= ROWS_MIN || n < ROWS_MIN), `${rows} rows at ${vw} with ${n} owned`);
      const across = Math.max(...f.owned.map((sp) => figureBox(sp).x1)) - Math.min(...f.owned.map((sp) => figureBox(sp).x0));
      assert.ok(f.w >= vw && f.w <= Math.max(vw, across + f.owned[0].slot * 2 + vw * 0.2 + 1), `width at ${vw}, ${n} owned: ${f.w}`);
      for (const sp of f.owned) {
        const b = figureBox(sp);
        assert.ok(b.x0 >= 0 && b.x1 <= f.w, `inside the width at ${vw}`);
        assert.ok(sp.y - sp.fig >= TOP(vh) - 1, `under the sky and the title at ${vw}`);
        assert.ok(sp.y + 22 <= vh, `its name on the field at ${vw}`);
        // (never smaller than the least figure, the back rows a tenth smaller still)
        assert.ok(sp.fig >= Math.floor(FIG_MIN * BACK_SCALE), `tall enough to read at ${vw}: ${sp.fig}`);
      }
      for (const st of f.statues) {
        const b = statueBox(st);
        assert.ok(b.x0 >= -st.fig && b.x1 <= f.w + st.fig && b.y0 >= TOP(vh) - st.fig, `a statue on the field at ${vw}`);
      }
    }
});

test('no hero\'s name lies over another hero or another name, at the three phones and any number owned', () => {
  for (const ph of PHONES)
    for (const n of OWNED) {
      const f = lay(n, ph);
      f.owned.forEach((a, i) => {
        const p = plateOf(a);
        f.owned.forEach((b, j) => {
          if (i === j) return;
          assert.ok(!hit(p, bodyOf(b)), `${i}'s name over ${j} at ${ph[0]} with ${n} owned`);
          if (j > i) assert.ok(!hit(p, plateOf(b)), `${i}'s and ${j}'s names at ${ph[0]} with ${n} owned`);
        });
      });
    }
});

test('every owned hero is tappable: a tap at its middle finds it, at the three phones', () => {
  for (const ph of PHONES)
    for (const n of OWNED) {
      const f = lay(n, ph);
      f.owned.forEach((sp, i) => assert.equal(tapHero([sp.x, sp.y - sp.fig / 2], 1, f.owned), i, `hero ${i} at ${ph[0]} with ${n} owned`));
    }
});

test('the rows span: the strongest in the front row\'s middle and on the opening view, the field wider as more are owned', () => {
  for (const ph of PHONES) {
    const [vw, vh] = ph;
    const f = lay(18, ph);
    const front = f.owned.filter((s) => s.row === 0);
    assert.ok(Math.abs(f.owned[0].x - f.w / 2) <= f.owned[0].slot * 0.6, 'the first in the middle of the front row');
    assert.ok(front.length >= f.owned.length / ROWS_MAX, 'the front row as full as any');
    // (the page opens on the strongest: the first five whole on the opening view)
    const cam = homeCam(vw, vh, f.w, f.h, f.owned[0].x);
    for (const sp of f.owned.slice(0, 5)) {
      const b = figureBox(sp);
      assert.ok((b.x0 - cam.x) * cam.s + vw / 2 >= 0 && (b.x1 - cam.x) * cam.s + vw / 2 <= vw, `${sp.x} on the opening view at ${vw}`);
    }
    // (more owned, a wider field, never taller rows)
    const big = lay(60, ph);
    assert.ok(big.w > f.w && big.w > vw * 2, `60 owned span several screens at ${vw}: ${big.w}`);
    // (the back rows a little smaller)
    const back = f.owned.reduce((a, b) => (b.row > a.row ? b : a));
    assert.ok(back.fig <= f.owned[0].fig);
  }
});

test('HERO-ROW: the statues always stand behind every hero, a distant crowd across the whole width, smaller and hazier further back', () => {
  for (const ph of PHONES)
    for (const n of [...OWNED, 2, 3, 69])
      for (const seed of [1, 7, 4242]) {
        const f = lay(n, ph, seed);
        if (!f.owned.length || !f.statues.length) continue;
        // (every statue's plinth above the back row's top)
        const backTop = Math.min(...f.owned.map((sp) => figureBox(sp).y0));
        for (const st of f.statues) assert.ok(statueBox(st).y1 < backTop, `a statue's foot ${statueBox(st).y1} above the back row's top ${backTop} at ${ph[0]}, ${n} owned`);
        // (no statue's box overlaps a hero's box)
        for (const st of f.statues)
          for (const sp of f.owned) assert.ok(!hit(statueBox(st), figureBox(sp)), `a statue over a hero at ${ph[0]}, ${n} owned`);
        // (each, on its plinth, smaller than a hero, its head on the field, its plinth under it)
        for (const st of f.statues) {
          assert.ok(st.fig * (1 + PLINTH_H) < f.owned[0].fig, 'smaller than a hero');
          assert.ok(statueBox(st).y0 >= 0, 'its head on the field');
          assert.ok(plinthBox(st).y1 === st.y && plinthBox(st).y0 < st.y);
        }
        // (the crowd spans the field: its ends within a fifth of a screen of the field's ends)
        if (f.statues.length >= 10) {
          const xs = f.statues.map((b) => b.x);
          const room = Math.max(ph[0] * 0.2, f.w / f.statues.length);
          assert.ok(Math.min(...xs) < room && Math.max(...xs) > f.w - room, `the crowd spans the width at ${ph[0]}, ${n} owned`);
        }
        // (the farther back, the higher up the plain and the smaller)
        const nearRow = f.statues.filter((b) => b.far === 0);
        const farRow = f.statues.filter((b) => b.far === 1);
        if (farRow.length && nearRow.length) {
          const mean = (a: typeof f.statues, k: 'y' | 'fig') => a.reduce((t, b) => t + b[k], 0) / a.length;
          assert.ok(mean(farRow, 'y') < mean(nearRow, 'y'), 'the far rows higher');
          assert.ok(mean(farRow, 'fig') < mean(nearRow, 'fig'), 'the far rows smaller');
        }
        // (none of a row hides another of its row)
        for (const a of f.statues)
          for (const b of f.statues) if (a !== b && a.row === b.row) assert.ok(Math.abs(a.x - b.x) >= plinthBox(a).x1 - plinthBox(a).x0 - 1, 'shoulder to shoulder, no closer');
      }
});

test('HERO-ROW: the statues nearest to joining stand in the nearest row and its middle, where the strongest owned stand', () => {
  for (const ph of PHONES) {
    const f = lay(18, ph);
    const mid = f.w / 2;
    // (the nearest row filled first, each row from its middle out: the first statues the nearest row's middle ones)
    const rows = f.statues.map((st) => st.row);
    assert.deepEqual(rows, [...rows].sort((a, b) => a - b), 'the nearest row first');
    const first = f.statues.filter((st) => st.row === 0);
    first.forEach((st, i) => i && assert.ok(Math.abs(st.x - mid) >= Math.abs(first[i - 1].x - mid) - 0.5, 'from the middle out'));
    assert.ok(Math.abs(f.statues[0].x - mid) <= f.statues[0].slot, 'the first in the middle');
  }
});

test('the field is the same each visit for a save, nudged differently for another; no randomness asked', () => {
  const a = lay(18, PHONES[0], 7);
  const b = lay(18, PHONES[0], 7);
  const c = lay(18, PHONES[0], 8);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.owned.map((x) => x.x), c.owned.map((x) => x.x));
  const r = seeded(1);
  const xs = Array.from({ length: 50 }, r);
  assert.ok(xs.every((x) => x >= 0 && x < 1) && new Set(xs).size === 50);
  // (the module never asks Math.random)
  assert.doesNotMatch(readFileSync('src/heroFieldRules.ts', 'utf8'), /Math\.random/);
});

test('a tap on a statue or its plinth finds it, the one in front of two (a finger\'s size at any zoom); a tap on open sky does not', () => {
  const f = lay(18, PHONES[0]);
  const st = f.statues[0];
  assert.equal(tapStatue([st.x, st.y - st.fig], 1, f.statues), 0, 'the figure');
  assert.equal(tapStatue([st.x, st.y - 2], 1, f.statues), 0, 'the plinth');
  assert.equal(tapStatue([st.x, 5], 1, f.statues), -1, 'the sky');
  assert.equal(tapStatue([10, 10], 1, []), -1);
  // (inside two at once: the one standing lower, in front)
  const back = { ...st, y: st.y - 6, row: 1, far: 1 };
  assert.equal(tapStatue([st.x, st.y - st.fig * 0.5], 1, [back, st]), 1);
});

test('the painted plain covers the whole field at the three phones, its horizon at the field\'s', () => {
  for (const [vw, vh] of PHONES)
    for (const n of OWNED) {
      const { w, h } = lay(n, [vw, vh]);
      const f = paintingFit(w, h, FIELD_ART.w, FIELD_ART.h, FIELD_ART.horizon);
      assert.ok(f.x <= 1e-6 && f.y <= 1e-6 && f.x + f.w >= w - 1e-6 && f.y + f.h >= h - 1e-6, `covers at ${vw}`);
      assert.ok(Math.abs(f.y + FIELD_ART.horizon * f.h - SKY_SHARE * h) < 1, `horizon at ${vw}`);
    }
  const f = paintingFit(300, 900, FIELD_ART.w, FIELD_ART.h, FIELD_ART.horizon);
  assert.ok(f.y <= 1e-6 && f.y + f.h >= 900 - 1e-6 && f.x <= 1e-6 && f.x + f.w >= 300 - 1e-6);
});

test('HERO-FIELD 2: on a field of many screens the painting is repeated, mirrored copy by copy, never stretched past two screens', () => {
  for (const [vw, vh] of PHONES)
    for (const n of OWNED) {
      const { w, h } = lay(n, [vw, vh]);
      const tiles = paintingTiles(w, h, FIELD_ART.w, FIELD_ART.h, FIELD_ART.horizon, vw * 2);
      const one = paintingFit(Math.min(w, vw * 2), h, FIELD_ART.w, FIELD_ART.h, FIELD_ART.horizon);
      // (every copy the size of the painting fitted to two screens at most, side by side, every other mirrored)
      tiles.forEach((t, i) => {
        assert.equal(t.w, one.w);
        assert.equal(t.y, one.y);
        if (i) assert.ok(Math.abs(t.x - (tiles[i - 1].x + tiles[i - 1].w)) < 1e-6 && t.flip !== tiles[i - 1].flip, 'side by side, mirrored in turn');
      });
      assert.ok(tiles[0].x <= 1e-6 && tiles[tiles.length - 1].x + one.w >= w - 1e-6, `covers ${w} at ${vw}`);
      assert.equal(tiles[tiles.length >> 1].flip, false, 'the middle copy as painted');
    }
});

test('the owned heroes stand first, the strongest first; the rest in the game\'s order', () => {
  const owned = new Set(['wizard', 'knight', 'archer']);
  const power: Record<string, number> = { wizard: 5, knight: 9, archer: 1 };
  const order = fieldOrder(ALL_HEROES, owned, (k) => power[k] ?? 0);
  assert.deepEqual(order.slice(0, 3), ['knight', 'wizard', 'archer']);
  assert.equal(order.length, ALL_HEROES.length);
});

test('the camera never shows past the field\'s edge, at any zoom or place asked; it opens where it is asked, clamped', () => {
  for (const ph of PHONES)
    for (const n of [6, 18, ALL]) {
      const [vw, vh] = ph;
      const { w, h } = lay(n, ph);
      assert.deepEqual(homeCam(vw, vh, w, h), clampCam({ x: w / 2, y: h / 2, s: ZOOM_MIN }, vw, vh, w, h));
      for (const s of [0.2, 1, 1.3, 2.4, 9, NaN])
        for (const x of [-500, 0, w / 3, w, 5000, NaN])
          for (const y of [-300, 0, h / 2, h, 3000]) {
            const c = clampCam({ x, y, s }, vw, vh, w, h);
            assert.ok(c.s >= ZOOM_MIN && c.s <= ZOOM_MAX);
            assert.ok(c.x - vw / 2 / c.s >= -1e-6 && c.x + vw / 2 / c.s <= w + 1e-6, `no side edge: ${JSON.stringify(c)}`);
            assert.ok(c.y - vh / 2 / c.s >= -1e-6 && c.y + vh / 2 / c.s <= h + 1e-6, `no top or foot edge: ${JSON.stringify(c)}`);
          }
    }
});

test('a tap just past a hero is found within a finger\'s size at any zoom, and not further', () => {
  const f = lay(18, PHONES[0]);
  const sp = f.owned[0];
  const b = figureBox(sp);
  assert.ok(tapHero([b.x1 + TAP_MIN_PX - 2, sp.y - 10], 1, f.owned) >= 0);
  assert.equal(tapHero([sp.x, -500], 1, f.owned), -1);
  assert.ok(tapHero([b.x0 - TAP_MIN_PX / 2.4 + 1, sp.y - 10], 2.4, f.owned) >= 0);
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
  const f = lay(ALL, PHONES[0]);
  const home = homeCam(vw, vh, f.w, f.h);
  const seen = f.owned.filter((s) => onScreen(s, home, vw, vh));
  assert.ok(seen.length > 0, 'some seen');
  // (a field of several screens: on any one view only some are drawn, and a pan from end to end shows every one)
  assert.ok(seen.length < f.owned.length, 'not all at once');
  const pan = Array.from({ length: Math.ceil(f.w / vw) + 1 }, (_, i) => clampCam({ x: (i * f.w) / Math.ceil(f.w / vw), y: 0, s: 1 }, vw, vh, f.w, f.h));
  assert.ok(f.owned.every((s) => pan.some((c) => onScreen(s, c, vw, vh))));
  const zoomed = clampCam({ x: f.w / 2, y: f.h, s: 2.4 }, vw, vh, f.w, f.h);
  assert.ok(f.owned.filter((s) => onScreen(s, zoomed, vw, vh)).length < f.owned.length);
});

test('the idle plays each hero out of step, and holds its first frame with motion reduced (CALM-IDLES\' one tempo)', () => {
  assert.equal(idleFrameAt('knight_plain_sheet', 6, 12345, 'a', true), 0);
  assert.equal(idleFrameAt('knight_plain_sheet', 1, 12345, 'a', false), 0);
  const frames = new Set(Array.from({ length: 20 }, (_, i) => idleFrameAt('knight_plain_sheet', 6, i * IDLE_MS, 'a', false)));
  assert.equal(frames.size, 6);
  assert.ok(['b', 'c', 'd', 'e'].some((k) => idleFrameAt('knight_plain_sheet', 6, 0, 'a', false) !== idleFrameAt('knight_plain_sheet', 6, 0, k, false)));
});

test('a name\'s width is nine tenths of its slot less a gap, in steps of four, never too narrow to read', () => {
  assert.equal(plateWidth(60, 1), 48);
  assert.equal(plateWidth(60, 2.4), 84);
  assert.equal(plateWidth(20, 1), 44);
  for (const s of [1, 1.3, 1.7, 2.4]) assert.equal(plateWidth(63, s) % 4, 0);
});

test('HERO-FIELD 2: the field has no row of buttons; a tap is a hero, its chevron or a far hero\'s card (RAVENS stage 3, in place of HERO-ROW\'s statues), a standard ornate card', () => {
  const home = readFileSync('src/home.ts', 'utf8');
  assert.match(home, /this\.tavern = new HeroField\(/);
  const field = readFileSync('src/heroField.ts', 'utf8');
  assert.doesNotMatch(field, /hfBar|hfBtn|this\.button\(/);
  assert.doesNotMatch(field, /onQuests|onBoard|onRoster|onUpgrades|onGwen|onStall/);
  assert.match(field, /ornateMenu\(\{ id: 'hfStatue'/);
  // (RAVENS stage 3: the far hero's card, with its letters)
  assert.match(field, /Your ravens plead with/);
  assert.match(field, /lettersBlock\(w\.letters\)/);
  // (no plate behind the names: the words alone, outlined)
  assert.doesNotMatch(field, /roundRect/);
  assert.match(field, /strokeText/);
});

// ---- the quests on the war table ----
// (WAR-TABLE-NOTES, the owner's call: the notes once pinned for each quest are gone; the quest board's bundle by the keep alone stays)

const coversBox = (l: { x: number; y: number; w: number; h: number }, b: { x0: number; y0: number; x1: number; y1: number }) => l.x + l.w / 2 > b.x0 && l.x - l.w / 2 < b.x1 && l.y + l.h / 2 > b.y0 && l.y - l.h / 2 < b.y1;

test('the quest board\'s bundle lies by the keep, covering no camp or the keep, on the map, the same every time', () => {
  const camps = ARMIES.map((_, i) => campAt(i));
  const l = layBundle(camps);
  assert.deepEqual([l.w, l.h], [BUNDLE_W, BUNDLE_H]);
  for (const b of [...camps.map((c) => pieceBox(c)), pieceBox(KEEP_AT, true)]) assert.ok(!coversBox(l, b), 'the bundle covers a piece');
  assert.ok(l.x - l.w / 2 >= MAP.x && l.x + l.w / 2 <= MAP.x + MAP.w && l.y - l.h / 2 >= MAP.y && l.y + l.h / 2 <= MAP.y + MAP.h, 'on the map');
  // (beside the keep: within about two plinths)
  assert.ok(Math.hypot(l.x - KEEP_AT[0], l.y - KEEP_AT[1]) < 400, 'near the keep');
  assert.deepEqual(layBundle(camps), l);
});

test('a tap on the bundle, or within a finger\'s size of it at any zoom, finds it', () => {
  const l = layBundle(ARMIES.map((_, i) => campAt(i)));
  assert.ok(onBundle([l.x, l.y], 1, l));
  // (zoomed far out, a finger's 22 px is many world px: still found just off its edge)
  assert.ok(onBundle([l.x + l.w / 2 + 60, l.y], 0.3, l));
  assert.ok(!onBundle([l.x + l.w / 2 + 60, l.y], 1.5, l));
  assert.ok(!onBundle([0, 0], 1, l));
});

test('the bundle\'s seal glows while the board has something to do, steady with motion reduced', () => {
  assert.equal(bundleGlow(1000, false, false), 0);
  assert.equal(bundleGlow(1234, true, true), 1);
  const a = bundleGlow(0, true, false);
  const b = bundleGlow(1300, true, false);
  assert.ok(a > 0 && b > 0 && a !== b, 'it pulses');
});

test('the war table draws the board\'s bundle alone, a tap on it opens the quest board, and no note is pinned for a quest', () => {
  const view = readFileSync('src/warTableView.ts', 'utf8');
  assert.match(view, /this\.bundle = this\.hooks\.board \? layBundle\(this\.camps\) : null/);
  assert.match(view, /onBundle\(p, this\.cam!\.s, this\.bundle\)\) \{\n\s*this\.hooks\.board\?\.\(\)/);
  assert.match(view, /this\.drawBundle\(b\)/);
  // (no note for each quest: none drawn, none laid, none tapped, and their pictures gone)
  assert.doesNotMatch(view, /drawNote|questNotes|layNotes|noteAt|quest-note|quest-seal|hooks\.quest\b/);
  const rules = readFileSync('src/warTableQuestRules.ts', 'utf8');
  assert.doesNotMatch(rules, /export function (placeOf|questNotes|layNotes|noteAt|tiltOf)/);
  const home = readFileSync('src/home.ts', 'utf8');
  assert.doesNotMatch(home, /onQuest:/);
  assert.match(home, /onQuestBoard: \(\) => this\.openQuests\('board'\)/);
});
