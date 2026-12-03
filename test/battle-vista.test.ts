// BATTLE-VISTA (docs/notes/battle-vista.md): the view below the battlefield. The painting (or the stand-in) covers the screen at every zoom
// and pan the camera allows, at the three phones; the cliff falls from every drawn tile whose neighbour towards the camera is not drawn,
// however the section lies; every land has its depth and its life; the build serves the paintings and the service worker keeps them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AREAS } from '../src/sim/board';
import { turnTile, type Rot } from '../src/sim/turn';
import { cliffTiles, PAINT_H, PAINT_W, PLATEAU, VISTA, VISTA_LIFE, vistaPlace, vistaUrl } from '../src/render/vistaRules';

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
