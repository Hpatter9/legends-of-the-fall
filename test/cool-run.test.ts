import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COOL, coolBattery, coolNote, coolOn, coolSecond, coolStart, FPS, FrameGate, gateStep, loopFps, stageFps, stageRendering, stageRes, type CoolState } from '../src/coolRules';

// COOL-RUN (docs/notes/cool-run.md): the frame caps, the resolution, the gate that holds a loop to its rate on any screen, and the
// automatic cool mode.

/** The frames a gate lets through in `secs` seconds of a `hz` screen (each beat jittered by up to `jitter` ms either way). */
function drawn(hz: number, fps: number, secs = 10, jitter = 0): number {
  const g = new FrameGate();
  let n = 0;
  const beats = Math.round(hz * secs);
  for (let i = 1; i <= beats; i++) {
    const wobble = jitter ? Math.sin(i * 12.9898) * jitter : 0;
    if (g.pass((i * 1000) / hz + wobble, fps)) n++;
  }
  return n / secs;
}

test('the gate holds a loop to 60 a second on a 60, 90, 120 or 144 Hz screen', () => {
  for (const hz of [60, 90, 120, 144]) {
    const fps = drawn(hz, FPS.full);
    assert.ok(fps >= 59 && fps <= 60.5, `${hz} Hz: ${fps} a second`);
    // (a real screen's beats wobble by a millisecond or so: still every frame of a 60 Hz one, still 60 of a 120 Hz one)
    const wobbly = drawn(hz, FPS.full, 10, 1);
    assert.ok(wobbly >= 58.5 && wobbly <= 60.5, `${hz} Hz, jittered: ${wobbly} a second`);
  }
});

test('the battery saver holds it to 30, a paused fight to 12', () => {
  for (const hz of [60, 90, 120, 144]) {
    const saver = drawn(hz, FPS.saver);
    assert.ok(saver >= 29.5 && saver <= 30.5, `${hz} Hz saver: ${saver}`);
    const paused = drawn(hz, FPS.paused);
    assert.ok(paused >= 11.5 && paused <= 12.5, `${hz} Hz paused: ${paused}`);
  }
});

test('a screen slower than the cap draws every frame; a stall starts the beat again', () => {
  assert.equal(drawn(50, FPS.full), 50);
  assert.equal(drawn(30, FPS.full), 30);
  // (after a stall of a second, the next frame is drawn and the one a beat after it, not a burst to catch up)
  const a = gateStep(0, 1000, 60);
  assert.deepEqual(a, { pass: true, at: 1000 });
  assert.equal(gateStep(a.at, 1008, 60).pass, false);
  assert.equal(gateStep(a.at, 1016.7, 60).pass, true);
  // (no cap, or a clock that went back: every frame)
  assert.equal(gateStep(5, 6, 0).pass, true);
  assert.equal(gateStep(500, 100, 60).pass, true);
});

test('the board never runs at the screen rate; paused, still and hidden draw little or nothing', () => {
  const ask = { hidden: false, paused: false, still: false, saver: false };
  assert.equal(stageFps(ask), 60);
  assert.equal(stageFps({ ...ask, saver: true }), 30);
  assert.equal(stageFps({ ...ask, paused: true }), FPS.paused);
  assert.equal(stageFps({ ...ask, still: true }), FPS.still);
  assert.equal(stageFps({ ...ask, hidden: true, paused: true }), 0);
  // (PHONE-PACE: nor behind a page nothing shows through, a fight going or not)
  assert.equal(stageFps({ ...ask, behind: true }), 0);
  assert.equal(loopFps(false), 60);
  assert.equal(loopFps(true), 30);
});

test('the canvases are drawn at two device pixels to a CSS pixel at most, one and a half on the saver, never under one', () => {
  // (HERO-HIRES: the full setting draws at the device's own ratio up to 3; the saver keeps 1.5)
  assert.equal(stageRes(3, false), 3);
  assert.equal(stageRes(3.5, false), 3);
  assert.equal(stageRes(2.625, false), 2.625);
  assert.equal(stageRes(3, true), 1.5);
  assert.equal(stageRes(1.75, false), 1.75);
  assert.equal(stageRes(1, false), 1);
  assert.equal(stageRes(1, true), 1);
  assert.equal(stageRes(0.5, false), 1);
  assert.equal(stageRes(NaN, false), 1);
});

const seconds = (s: CoolState, frames: number, n: number, worst = 30): CoolState => {
  for (let i = 0; i < n; i++) s = coolSecond(s, { frames, worst });
  return s;
};

test('frames running long for a sustained stretch turn the cool mode on, for the rest of the visit', () => {
  let s = coolStart();
  // (a moment's slowness is not enough)
  s = seconds(s, 30, COOL.HOT_OF - 1);
  s = seconds(s, 60, 3);
  assert.equal(coolOn(s), false);
  // (a fight that runs at 40 a second for twelve seconds is a phone working too hard)
  s = seconds(s, 40, COOL.WINDOW);
  assert.equal(coolOn(s), true);
  assert.equal(s.hot, true);
  // (once on, it stays on: a phone that cooled down under it is not flipped back mid-play)
  s = seconds(s, 60, 30);
  assert.equal(coolOn(s), true);
});

test('a phone at full speed, or a second held up by a load, never turns it on', () => {
  let s = seconds(coolStart(), 58, 60);
  assert.equal(coolOn(s), false);
  // (seconds with a long stall in them are not counted: a sheet decoded, a board built, the page coming back)
  s = seconds(coolStart(), 20, 40, COOL.STALL_MS + 100);
  assert.equal(coolOn(s), false);
  assert.equal(s.seconds.length, 0);
});

test('a low battery turns it on until the phone charges or the battery is past 30%', () => {
  let s = coolBattery(coolStart(), 0.5, false);
  assert.equal(coolOn(s), false);
  s = coolBattery(s, 0.2, false);
  assert.equal(coolOn(s), true);
  // (between 20% and 30% it stays as it was: no flipping at the edge)
  s = coolBattery(s, 0.25, false);
  assert.equal(coolOn(s), true);
  s = coolBattery(s, 0.31, false);
  assert.equal(coolOn(s), false);
  s = coolBattery(s, 0.25, false);
  assert.equal(coolOn(s), false);
  // (charging, never)
  s = coolBattery(coolBattery(coolStart(), 0.1, false), 0.1, true);
  assert.equal(coolOn(s), false);
  // (the same state back when nothing changed, so the page is not told again)
  const t = coolBattery(coolStart(), 0.9, true);
  assert.equal(coolBattery(t, 0.8, true), t);
});

test('the note says why, in British English', () => {
  assert.match(coolNote({ ...coolStart(), battery: true }), /^Battery low/);
  assert.match(coolNote({ ...coolStart(), hot: true }), /working hard/);
});

test("every loop asks the player's saver or the automatic one, never the setting alone", () => {
  // (`settings().saver` is the player's own choice; the loops and budgets ask `saverOn()`, which adds the automatic cool mode)
  for (const f of ['src/main.ts', 'src/camp.ts', 'src/hall.ts', 'src/tavern.ts', 'src/castle.ts', 'src/render/fx.ts', 'src/render/sceneView.ts', 'src/render/auraCanvas.ts', 'src/eidolonCall.ts']) {
    const src = readFileSync(f, 'utf8');
    assert.ok(!src.includes('settings().saver'), `${f} asks settings().saver`);
  }
  // (and no Pixi app is drawn at three device pixels to a CSS pixel any more)
  for (const f of ['src/main.ts', 'src/render/sceneView.ts']) assert.ok(/resolution: stageRes\(/.test(readFileSync(f, 'utf8')), f);
});

test('HERO-HIRES: a canvas stretched to the screen by whole pixels stays pixelated, by a part of one it is smoothed', () => {
  assert.equal(stageRendering(3, 3), 'pixelated');
  assert.equal(stageRendering(3, 1.5), 'pixelated');
  assert.equal(stageRendering(2.625, 2.625), 'pixelated');
  assert.equal(stageRendering(3.5, 3), 'auto');
  assert.equal(stageRendering(3, 2), 'auto');
  assert.equal(stageRendering(2.625, 1.5), 'auto');
});
