// MARCH-STUTTER (docs/notes/march-stutter.md): the hand-over's heavy work waits for a still screen, and the sheets kept on the graphics card
// stay there through it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BAKE_SLICE_MOST, BAKE_SLICE_MS, bakeSlice, CAM_STILL_PX, DISC_STILL, QUIET_FRAMES, RETIRE_SLICE_MS, ZOOM_STILL, quiet, retireNow, stillFrame, stillRun } from '../src/render/handOverRules';
import { mayRelease, mayWarm } from '../src/render/texReadyRules';

const rest = { marching: false, camPx: 0, zoomStep: 0, discSpeed: 0 };

test('a still frame: no march, the camera at rest, the king\'s disc arrived', () => {
  assert.equal(stillFrame(rest), true);
  assert.equal(stillFrame({ ...rest, marching: true }), false);
  // (the deploy's camera easing in, by its move or its zoom)
  assert.equal(stillFrame({ ...rest, camPx: CAM_STILL_PX + 0.1 }), false);
  assert.equal(stillFrame({ ...rest, zoomStep: ZOOM_STILL * 2 }), false);
  assert.equal(stillFrame({ ...rest, zoomStep: -ZOOM_STILL * 2 }), false);
  // (the disc gliding to its spot behind the rows)
  assert.equal(stillFrame({ ...rest, discSpeed: DISC_STILL + 1 }), false);
  // (a camera all but arrived, the last fraction of a px of its ease, is at rest)
  assert.equal(stillFrame({ ...rest, camPx: CAM_STILL_PX / 2, zoomStep: ZOOM_STILL / 2, discSpeed: DISC_STILL / 2 }), true);
});

test('heavy work waits for a run of still frames: a camera that pauses for a frame mid-ease is not at rest', () => {
  let run = 0;
  const seen: boolean[] = [];
  for (const still of [false, true, true, false, true, true, true, true]) {
    run = stillRun(run, still);
    seen.push(quiet(run));
  }
  assert.deepEqual(seen, [false, false, false, false, false, false, true, true]);
  assert.equal(QUIET_FRAMES, 3);
});

test('the kept sheets: held on the graphics card while the board is up, a fight or a hand-over; handed to it only on a still frame outside a fight', () => {
  // (the board up: never let go, so a hand-over does not send them all to the graphics card again under the deploy's ease)
  assert.equal(mayRelease(true), false);
  assert.equal(mayRelease(false), true);
  // (the deploy's ease or the disc's glide: wait; at rest: one goes)
  assert.equal(mayWarm(false, quiet(0)), false);
  assert.equal(mayWarm(false, quiet(QUIET_FRAMES)), true);
  // (in a fight, never: it goes up when it is first drawn)
  assert.equal(mayWarm(true, quiet(QUIET_FRAMES)), false);
});

test('the section walked off becomes its picture a slice a frame, and is taken in its place only on a still frame', () => {
  // (a slice well inside a phone's frame, so the march's arrival and the stand that follows keep their pace)
  assert.ok(RETIRE_SLICE_MS > 0 && RETIRE_SLICE_MS <= 4);
  assert.equal(retireNow(true), true);
  assert.equal(retireNow(false), false);
});

test('WAVE-START: a section of the road behind is made a slice a frame, more of a still frame and more where frames are few', () => {
  assert.equal(bakeSlice(false, 16), RETIRE_SLICE_MS);
  assert.equal(bakeSlice(false, 500), RETIRE_SLICE_MS);
  assert.equal(bakeSlice(true, 16), BAKE_SLICE_MS);
  assert.equal(bakeSlice(true, 60), 15);
  assert.equal(bakeSlice(true, 5000), BAKE_SLICE_MOST);
});

test('WAVE-START: the page\'s size is never asked of the page where the camera moves or the runes\' row is laid', async () => {
  const { readFileSync } = await import('node:fs');
  for (const f of ['src/render/backdrop.ts', 'src/runeFloat.ts']) assert.doesNotMatch(readFileSync(f, 'utf8'), /[^.\w]inner(Width|Height)\b/, f);
});

test('the deploy takes the board made ahead only when the fight\'s own is the same in every part, as drawn the same way', async () => {
  const { makeBoard } = await import('../src/sim/board');
  const { boardKey, prebuildNow } = await import('../src/render/handOverRules');
  const a = makeBoard(4242);
  // (the fight's own board, made again from the same seed: another object, the same content)
  const b = makeBoard(4242);
  assert.notEqual(a, b);
  assert.equal(boardKey(a, { boss: false }, 0), boardKey(b, { boss: false }, 0));
  // (drawn another way, or turned: not the same)
  assert.notEqual(boardKey(a, { boss: true }, 0), boardKey(b, { boss: false }, 0));
  assert.notEqual(boardKey(a, {}, 1), boardKey(b, {}, 0));
  // (a trap, a flood, a height: any difference and the deploy makes its own)
  const c = makeBoard(4242);
  c.tiles[5] = { ...c.tiles[5], h: c.tiles[5].h + 1 };
  assert.notEqual(boardKey(a, {}, 0), boardKey(c, {}, 0));
  const d = makeBoard(4242);
  d.tiles[7] = { ...d.tiles[7], ground: 'deep' };
  assert.notEqual(boardKey(a, {}, 0), boardKey(d, {}, 0));
  // (a board that cannot be written out is never taken for another, nor for itself)
  const loop: Record<string, unknown> = {};
  loop.self = loop;
  assert.notEqual(boardKey(loop, {}, 0), boardKey(loop, {}, 0));
  // (made ahead only once the section walked off is drawn)
  assert.equal(prebuildNow(false), false);
  assert.equal(prebuildNow(true), true);
});
