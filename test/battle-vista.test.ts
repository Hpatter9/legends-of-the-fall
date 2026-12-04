// BATTLE-VISTA (docs/notes/battle-vista.md): the view below the battlefield. The painting (or the stand-in) covers the screen at every zoom
// and pan the camera allows, at the three phones; the cliff falls from every drawn tile whose neighbour towards the camera is not drawn,
// however the section lies; every land has its depth and its life; the build serves the paintings and the service worker keeps them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AREAS } from '../src/sim/board';
import { turnTile, type Rot } from '../src/sim/turn';
import { existsSync } from 'node:fs';
import { cliffTiles, coverMatrix, fitUpright, lockedMatrix, PAINT_H, PAINT_W, PLATEAU, PLATEAUS, surfaceCorners, VISTA, VISTA_LIFE, vistaPlace, vistaUrl } from '../src/render/vistaRules';
import { VISTA_EDGES, VISTA_PAINTED } from '../src/vistaArtData';
import { rawAt } from '../src/render/iso';

const PHONES = [[393, 852], [360, 780], [412, 915]] as const;

test('the painting covers the screen at every zoom and pan, never smaller than the screen nor slid past its edge', () => {
  for (const [w, h] of PHONES)
    for (const zoom of [1, 1.5, 3.1, 4.4, 8, 15])
      for (const fx of [-2, -0.6, -0.5, -0.2, 0, 0.3, 0.5, 0.7, 3])
        for (const fy of [-2, -0.5, 0, 0.4, 0.5, 1.2, 3])
          for (const boardY of [0.3, 0.4, 0.5]) {
            const p = vistaPlace(w, h, zoom, fx, fy, boardY);
            const at = `${w}x${h} zoom ${zoom} pan ${fx},${fy} rest ${boardY}`;
            assert.ok(p.x <= 0 && p.y <= 0, `${at}: its top-left corner is off the screen`);
            assert.ok(p.x + p.width >= w && p.y + p.height >= h, `${at}: its bottom-right corner is off the screen`);
            assert.ok(Math.abs(p.width / p.height - PAINT_W / PAINT_H) < 1e-9, `${at}: never stretched`);
          }
});

test('the painting lies under the board: at rest its plateau is under the board, and it follows the zoom and the pan only in part', () => {
  const [w, h] = PHONES[0];
  const rest = vistaPlace(w, h, 1, 0, 0, 0.4);
  assert.ok(Math.abs(rest.x + PLATEAU.x * rest.width - w / 2) < 1, 'the plateau under the board across');
  assert.ok(Math.abs(rest.y + PLATEAU.y * rest.height - h * 0.4) < 1, 'and down');
  const near = vistaPlace(w, h, 4, 0, 0, 0.4);
  assert.ok(near.scale > rest.scale && near.scale < rest.scale * 4 * 0.6, 'zoomed in four times, it swells, but much less');
  const panned = vistaPlace(w, h, 3, 0.2, 0, 0.4);
  const still = vistaPlace(w, h, 3, 0, 0, 0.4);
  assert.ok(panned.x < still.x, 'the camera to the right: it slides left');
  assert.ok(still.x - panned.x < 0.2 * w, 'by less than the board would');
});

test('the cliff falls from every drawn tile whose neighbour towards the camera is not drawn, however the section lies', () => {
  const cells = (w: number, d: number, rot: Rot, gone: (u: number, v: number) => boolean = () => false) => {
    const out: { u: number; v: number; U: number; V: number }[] = [];
    for (let v = 0; v < d; v++) for (let u = 0; u < w; u++) if (!gone(u, v)) {
      const [U, V] = turnTile(rot, u, v, w, d);
      out.push({ u, v, U, V });
    }
    return out;
  };
  // (a plain 8 x 11 board: the two near edges, 11 + 8 faces)
  const plain = cliffTiles(cells(8, 11, 0));
  assert.equal(plain.length, 19);
  assert.ok(plain.every((t) => (t.side === 'u' && t.u === 7) || (t.side === 'v' && t.v === 10)));
  // (turned: still the two edges towards the camera, read in the world, so the same count)
  for (const rot of [1, 2, 3] as Rot[]) assert.equal(cliffTiles(cells(8, 11, rot)).length, 19, `turned ${rot}`);
  // (a ragged edge: a tile gone from the near corner leaves its two inner neighbours their faces)
  const ragged = cliffTiles(cells(8, 11, 0, (u, v) => u === 7 && v === 10));
  assert.ok(ragged.some((t) => t.u === 6 && t.v === 10 && t.side === 'u'));
  assert.ok(ragged.some((t) => t.u === 7 && t.v === 9 && t.side === 'v'));
  assert.ok(!ragged.some((t) => t.u === 7 && t.v === 10));
  // (a chasm in the middle: its far side's tiles show their faces into it)
  const chasm = cliffTiles(cells(8, 11, 0, (u, v) => u === 3 && v === 4));
  assert.ok(chasm.some((t) => t.u === 2 && t.v === 4 && t.side === 'u'));
  assert.ok(chasm.some((t) => t.u === 3 && t.v === 3 && t.side === 'v'));
  // (the mire's near water runs into the mist: no cliff)
  assert.deepEqual(cliffTiles(cells(8, 11, 0), true), []);
});

test('every land has its depth, its motes and its life, and its painting is served and kept offline', () => {
  for (const a of AREAS) {
    assert.ok(VISTA[a], `${a}: its depth`);
    assert.match(VISTA[a].top + VISTA[a].mid + VISTA[a].deep, /^(#[0-9a-f]{6}){3}$/, `${a}: three colours`);
    assert.ok(VISTA_LIFE[a].length > 0, `${a}: some life over its painting`);
    for (const s of VISTA_LIFE[a]) assert.ok(s.x - s.w / 2 >= -0.01 && s.x + s.w / 2 <= 1.01 && s.y - s.h / 2 >= 0 && s.y + s.h / 2 <= 1, `${a}: ${s.kind} on the painting`);
    assert.equal(vistaUrl(a), `vista/${a}.webp`);
  }
  const build = readFileSync('build.mjs', 'utf8');
  assert.match(build, /copyFileSync\(`src\/art\/vista\/\$\{f\}`/, 'the build copies the paintings');
  assert.match(build, /\$\{VISTA_FILES\.map/, 'and the service worker keeps them');
  assert.match(build, /src\/vista\.css/, 'the depth and its life are styled');
  // (the backdrop no longer lays the old side-on packs behind a fight; the films still draw from them)
  const backdrop = readFileSync('src/render/backdrop.ts', 'utf8');
  assert.doesNotMatch(backdrop, /backgroundImage = `url\(\$\{file\(/);
  // (still for reduced motion)
  assert.match(readFileSync('src/vista.css', 'utf8'), /prefers-reduced-motion: reduce[\s\S]*animation: none !important/);
});

test("every land's painting has landed and is packed, its plateau measured, and its edges' colours kept", () => {
  for (const a of AREAS) {
    assert.ok(VISTA_PAINTED.includes(a), `${a}: painted`);
    assert.ok(existsSync(`src/art/vista/${a}.webp`), `${a}: packed`);
    assert.match(VISTA_EDGES[a]?.join('') ?? '', /^(#[0-9a-f]{6}){2}$/, `${a}: its top and foot colours`);
    const p = PLATEAUS[a];
    assert.ok(p.left[0] < p.top[0] && p.top[0] < p.right[0], `${a}: its plateau's corners run left, top, right`);
    assert.ok(p.top[1] < p.left[1] && p.top[1] < p.right[1] && p.bottom[1] > p.left[1] && p.bottom[1] > p.right[1], `${a}: and top to bottom`);
    assert.ok(p.right[0] - p.left[0] > 700 && p.right[0] - p.left[0] < 1000, `${a}: as wide as the paintings' plateaus came out`);
  }
});

test('a painting is locked to the board: upright, its plateau carried onto the board\'s surface, whatever the board\'s shape', () => {
  for (const [w, d] of [[8, 11], [14, 18], [24, 24]]) {
    const tops: { x: number; y: number }[] = [];
    for (let v = 0; v < d; v++) for (let u = 0; u < w; u++) { const [x, y] = rawAt(u, v, 0); tops.push({ x, y }); }
    const board = surfaceCorners(tops, 64, 32);
    for (const k of [0.28, 0.86, 1.22]) {
      const m = lockedMatrix(PLATEAUS.forest, k, 100, 200, board);
      assert.equal(m.b, 0);
      assert.equal(m.c, 0, 'no shear, no turn: the painting stays upright');
      assert.ok(m.a / m.d < 1.2 + 1e-9 && m.d / m.a < 1.2 + 1e-9, 'never squashed by more than a fifth');
      // (the plateau's middle on the board's middle)
      const pm = [(PLATEAUS.forest.left[0] + PLATEAUS.forest.right[0]) / 2, (PLATEAUS.forest.top[1] + PLATEAUS.forest.bottom[1]) / 2];
      const bm = [100 + ((board.left[0] + board.right[0]) / 2) * k, 200 + ((board.top[1] + board.bottom[1]) / 2) * k];
      assert.ok(Math.abs(m.a * pm[0] + m.e - bm[0]) < 40 * k + 1, `${w}x${d} at ${k}: across`);
      assert.ok(Math.abs(m.d * pm[1] + m.f - bm[1]) < 60 * k + 1, `${w}x${d} at ${k}: down`);
      // (as wide as the board, a little more: a narrow edge of clifftop round it)
      const pw = (PLATEAUS.forest.right[0] - PLATEAUS.forest.left[0]) * m.a;
      const bw = (board.right[0] - board.left[0]) * k;
      assert.ok(pw > bw * 0.98 && pw < bw * 1.15, `${w}x${d} at ${k}: the plateau about the board's width (${Math.round(pw)} for ${Math.round(bw)})`);
    }
  }
  // (the fit on its own: a plain scale and shift is found exactly)
  const src = [[0, 0], [10, 0], [10, 20], [0, 20]] as [number, number][];
  const m = fitUpright(src, src.map(([x, y]) => [2 * x + 5, 1.8 * y - 3] as [number, number]));
  assert.ok(Math.abs(m.a - 2) < 1e-9 && Math.abs(m.d - 1.8) < 1e-9 && Math.abs(m.e - 5) < 1e-9 && Math.abs(m.f + 3) < 1e-9);
});

test('a locked painting always covers the screen: grown about the board\'s middle only where the fit would leave it smaller', () => {
  const tops: { x: number; y: number }[] = [];
  for (let v = 0; v < 18; v++) for (let u = 0; u < 14; u++) { const [x, y] = rawAt(u, v, 0); tops.push({ x, y }); }
  const board = surfaceCorners(tops, 64, 32);
  for (const [w, h] of PHONES)
    for (const k of [0.25, 0.28, 0.5, 0.86, 1.22, 3])
      for (const [ox, oy] of [[0, 0], [200, 300], [-600, -200], [900, 900]]) {
        const fit = lockedMatrix(PLATEAUS.graveyard, k, ox, oy, board);
        const cx = ox + ((board.left[0] + board.right[0]) / 2) * k;
        const cy = oy + ((board.top[1] + board.bottom[1]) / 2) * k;
        const m = coverMatrix(fit, w, h, cx, cy);
        const at = `${w}x${h} k ${k} at ${ox},${oy}`;
        assert.ok(m.e <= 1e-6 && m.f <= 1e-6 && m.e + m.a * PAINT_W >= w - 1e-6 && m.f + m.d * PAINT_H >= h - 1e-6, `${at}: covers`);
        assert.ok(Math.abs(m.a / m.d - fit.a / fit.d) < 1e-9, `${at}: grown evenly`);
        // (big enough already: left exactly as the fit laid it, unless it had to be held on the screen)
        if (fit.a * PAINT_W >= w && fit.d * PAINT_H >= h) assert.equal(m.a, fit.a, `${at}: not grown`);
      }
});
