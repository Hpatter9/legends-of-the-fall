// MARCH-STUTTER (docs/notes/march-stutter.md): the hand-over's heavy work waits for a still screen, and the sheets kept on the graphics card
// stay there through it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAM_STILL_PX, DISC_STILL, QUIET_FRAMES, RETIRE_SLICE_MS, ZOOM_STILL, quiet, retireNow, stillFrame, stillRun } from '../src/render/handOverRules';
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
