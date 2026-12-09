// OWNER-LIST C (docs/notes/owner-list-c.md): the owner's "weird shade blocks in different areas in the waves". The dark of a dark land
// and the sky's wash are each laid over the whole board; their box was taken from two named corners of the board, which on a section
// lying a quarter turn round are not its left and right, so the layer shrank to a stripe: a block of shade. `boardOutline` takes every
// corner, through the board's turn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { project, TW } from '../src/render/iso';
import { boardOutline, DARK_MARGIN } from '../src/render/landRimRules';
import type { Rot } from '../src/sim/turn';

/** Whether (x, y) lies inside a convex outline (or on its edge). */
function inside(shape: [number, number][], x: number, y: number): boolean {
  let sign = 0;
  for (let i = 0; i < shape.length; i++) {
    const [ax, ay] = shape[i];
    const [bx, by] = shape[(i + 1) % shape.length];
    const c = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (Math.abs(c) < 1e-6) continue;
    if (sign === 0) sign = Math.sign(c);
    else if (Math.sign(c) !== sign) return false;
  }
  return true;
}

test('a layer over the whole board covers it at every turn: as wide as the board, whichever way it lies', () => {
  for (const [w, d] of [[8, 11], [10, 13], [8, 8], [11, 8]])
    for (const rot of [0, 1, 2, 3] as Rot[]) {
      const f = { rot, w, d, ou: 3, ov: -2 };
      const at = (u: number, v: number, h: number) => project(f, u, v, h);
      const M = DARK_MARGIN;
      const box = boardOutline({ w, d }, at, M, 6, 30);
      // (from tile centre -M to w + M and -M to d + M: (w + d + 4M) half-tiles across, whichever way the board is turned)
      assert.equal(box.x1 - box.x0, ((w + d + 4 * M) * TW) / 2, `${w}x${d} turned ${rot}: the box's width`);
      // (every tile of the board, at its top and its foot, inside the outline)
      for (let u = 0; u < w; u++)
        for (let v = 0; v < d; v++)
          for (const h of [0, 6]) {
            const [x, y] = at(u, v, h);
            assert.ok(inside(box.shape, x, y), `${w}x${d} turned ${rot}: tile ${u},${v} at ${h} under the layer`);
          }
    }
});

test('an unturned board keeps the outline it had (the same box, the floor and the near sides)', () => {
  const f = { rot: 0 as Rot, w: 8, d: 11, ou: 0, ov: 0 };
  const at = (u: number, v: number, h: number) => project(f, u, v, h);
  const M = 1;
  const box = boardOutline({ w: 8, d: 11 }, at, M, 5, 30);
  // (the old reckoning, from the corners named for an unturned board)
  assert.equal(box.x0, at(-M, 11 + M, 0)[0]);
  assert.equal(box.x1, at(8 + M, -M, 0)[0]);
  assert.equal(box.y0, at(-M, -M, 5)[1]);
  assert.equal(box.y1, at(8 + M, 11 + M, 0)[1] + 30);
  assert.equal(box.shape.length, 6);
});

test('the dark and the sky take their boxes from the outline, not from two named corners', () => {
  const src = readFileSync('src/render/boardLife.ts', 'utf8');
  assert.match(src, /boardOutline\(b, at, M, top, 30\)/);
  assert.match(src, /boardOutline\(b, at, 2, Math\.max\(6, /);
  assert.doesNotMatch(src, /at\(-M, b\.d \+ M, 0\)/);
  assert.doesNotMatch(src, /at\(-2, b\.d \+ 1, 0\)/);
});
