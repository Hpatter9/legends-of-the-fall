// BATTLE-POLISH (docs/notes/battle-polish.md): the fight camera follows the fighting (`followCamRules.ts`), and a camera the player moved is
// theirs for a few seconds after their last touch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { combatRange, combatZoom, COMBAT, engagedAt, FILL, FOLLOW, followFrame, followView, heatOf, seatView, HOLD_MS, manualHeld, RETURN_MOVE_MS, RETURN_MS, returnEase, tileKey, type HotSpot } from '../src/render/followCamRules';
import { framing, PAD } from '../src/render/cameraRules';

const spot = (x: number, y: number, engaged: boolean, heat = engaged ? FOLLOW.ENGAGED : FOLLOW.IDLE): HotSpot => ({ x, y, tall: 40, engaged, heat });

test('heat: a little for being alive, more in a fight, more for a blow a moment ago, most for an ultimate; each fades to none', () => {
  assert.equal(heatOf({ engaged: false }), FOLLOW.IDLE);
  assert.equal(heatOf({ engaged: true }), FOLLOW.ENGAGED);
  assert.equal(heatOf({ engaged: true, sinceBlow: 0 }), FOLLOW.ENGAGED + FOLLOW.BLOW);
  assert.ok(heatOf({ engaged: true, sinceBlow: FOLLOW.BLOW_MS / 2 }) < FOLLOW.ENGAGED + FOLLOW.BLOW);
  assert.equal(heatOf({ engaged: true, sinceBlow: FOLLOW.BLOW_MS }), FOLLOW.ENGAGED);
  assert.ok(heatOf({ engaged: false, sinceUlt: 0 }) > heatOf({ engaged: true, sinceBlow: 0 }), 'an ultimate outweighs a blow');
  assert.equal(heatOf({ engaged: false, sinceUlt: FOLLOW.ULT_MS + 1 }), FOLLOW.IDLE);
});

test('engaged: a foe within two tiles, diagonals counting one', () => {
  const foes = new Set([tileKey(5, 5)]);
  assert.ok(engagedAt(3, 3, foes));
  assert.ok(engagedAt(7, 5, foes));
  assert.ok(!engagedAt(2, 5, foes));
  assert.ok(engagedAt(3.4, 5, foes), 'a fighter mid-step counts from its nearest tile');
});

test('the follow looks at the fight, not the average of everyone alive', () => {
  // (a fight of four at the right; two idle fighters far off at the left)
  const spots = [spot(400, 200, true), spot(440, 210, true), spot(420, 240, true), spot(460, 230, true), spot(-200, 100, false), spot(-220, 300, false)];
  const f = followFrame(spots)!;
  const everyone = framing(spots)!;
  const mid = (everyone.x0 + everyone.x1) / 2;
  assert.ok(f.cx > 380 && f.cx < 480, `looks at the fight: ${f.cx}`);
  assert.ok(f.cx > mid + 150, 'well off the middle of everyone');
  // (the idle ones are not framed: the box is the fight's)
  assert.ok(f.box.x0 > 0);
});

test('the follow leans to the hotter fight, and zooms out to keep every fight in view', () => {
  const left = [spot(0, 200, true), spot(30, 210, true)];
  const right = [spot(600, 200, true), spot(630, 210, true)];
  const even = followFrame([...left, ...right])!;
  const hot = followFrame([...left, ...right.map((s) => ({ ...s, heat: heatOf({ engaged: true, sinceUlt: 0 }) }))])!;
  assert.ok(hot.cx > even.cx + 100, 'an ultimate on the right draws the middle that way');
  // (even leaning, both fights stay inside the box)
  for (const s of [...left, ...right]) assert.ok(s.x >= hot.box.x0 && s.x <= hot.box.x1, `${s.x} in ${hot.box.x0}..${hot.box.x1}`);
  // (and the view zooms out for the wider box)
  const one = followView(left, 360, 400, 1, 0.2, 3)!;
  const both = followView([...left, ...right], 360, 400, 1, 0.2, 3)!;
  assert.ok(both.zoom < one.zoom);
  assert.equal(followView([], 360, 400, 1, 0.2, 3), null);
});

test('with nobody in a fight yet, it frames everyone', () => {
  const spots = [spot(0, 100, false), spot(300, 100, false)];
  const f = followFrame(spots)!;
  assert.ok(f.box.x0 <= 0 && f.box.x1 >= 300);
});

test('a moved camera is the player\'s for HOLD_MS after the last touch, while a finger is down, then eased back slowly', () => {
  assert.equal(manualHeld(null, 1000, false), false);
  assert.equal(manualHeld(1000, 1000 + HOLD_MS - 1, false), true);
  assert.equal(manualHeld(1000, 1000 + HOLD_MS, false), false);
  assert.equal(manualHeld(1000, 1000 + HOLD_MS * 5, true), true, 'a finger still on the board keeps it');
  const usual = { move: 420, zoom: 650 };
  assert.deepEqual(returnEase(null, 5000, usual), usual);
  assert.equal(returnEase(5000, 5000, usual).move, RETURN_MOVE_MS);
  assert.deepEqual(returnEase(5000, 5000 + RETURN_MS, usual), usual);
  assert.ok(HOLD_MS >= 3500 && HOLD_MS <= 4500, 'about 4 s, the owner\'s ask');
});

// BIGGER-BOARD (docs/notes/bigger-board.md): the fighters a quarter bigger mid-fight, the board filling the room rather than the sky.
test('across, the follow frames closer than the padded box, but never so close a fighter at the edge loses its body', () => {
  // (a narrow fight: the padding is most of the box, so the full quarter closer)
  const narrow = [spot(0, 200, true), spot(40, 200, true)];
  const padded = (360 / (40 + PAD.side * 2));
  assert.ok(Math.abs(followView(narrow, 360, 2000, 1, 0.1, 99)!.zoom - Math.min(padded * FILL.ACROSS, 360 / (40 + FILL.SIDE * 2))) < 1e-9);
  assert.ok(followView(narrow, 360, 2000, 1, 0.1, 99)!.zoom > padded);
  // (a wide fight: every fighter's feet keep FILL.SIDE world px of room at the sides)
  const wide = [spot(0, 200, true), spot(600, 200, true)];
  const v = followView(wide, 360, 2000, 1, 0.1, 99)!;
  const half = 360 / 2 / v.zoom;
  for (const s of wide) assert.ok(Math.abs(s.x - v.cx) <= half - FILL.SIDE + 1e-9, `${s.x} inside the view about ${v.cx}`);
  // (up and down the padding is kept whole: a tall room-filling box is framed as before)
  const tall = [spot(0, 0, true), spot(0, 800, true)];
  const tb = followFrame(tall)!.box;
  assert.ok(Math.abs(followView(tall, 360, 400, 1, 0.1, 99)!.zoom - 400 / (tb.y1 - tb.y0)) < 1e-9);
});

test('the view is set down on the board: no sky above its far edge while the fighters fit, and the fighters always inside', () => {
  const board = { x0: -500, x1: 500, y0: 0, y1: 600 };
  // (fighters near the far edge, a view with room to spare: it slides down until its top meets the board's top)
  const box = { x0: -100, x1: 100, y0: 20, y1: 120 };
  const seated = seatView({ cx: 0, cy: 70, zoom: 1 }, box, board, 400, 1);
  assert.equal(seated.cy - 200, board.y0);
  assert.ok(seated.cy - 200 <= box.y0 && seated.cy + 200 >= box.y1, 'the fighters stay inside');
  // (it never slides so far the fighters leave the top)
  const low = { x0: -100, x1: 100, y0: 380, y1: 420 };
  const v = seatView({ cy: 400, cx: 0, zoom: 1 }, low, { ...board, y0: -400 }, 400, 1);
  assert.ok(v.cy - 200 <= low.y0 && v.cy + 200 >= low.y1);
  // (a view already below the board's top, or without room to spare, is left alone)
  assert.equal(seatView({ cx: 0, cy: 150, zoom: 1 }, box, { ...board, y0: -300 }, 400, 1).cy, 150);
  assert.equal(seatView({ cx: 0, cy: 70, zoom: 1 }, { ...box, y0: -400, y1: 600 }, board, 400, 1).cy, 70);
  // (followView seats its view when it is given the board)
  const spots = [spot(-50, 100, true), spot(50, 100, true)];
  const free = followView(spots, 360, 800, 1, 0.1, 2)!;
  const set = followView(spots, 360, 800, 1, 0.1, 2, board)!;
  assert.ok(set.cy > free.cy && set.cy - 400 / set.zoom <= board.y0 + 1e-9);
});

// COMBAT-ZOOM (docs/notes/combat-zoom.md): the owner's zoom for a regular fight: a tile 15% of the room's width, held whatever the fighters
// do; the follow pans to the fight at it, within its old limits.
test('the combat zoom: a tile COMBAT.TILE of the room wide on any phone, kept within the follow\'s limits; the follow holds it and pans', () => {
  for (const [w, base] of [[393, 0.583], [360, 0.531], [412, 0.613]]) {
    const z = combatZoom(w, 64, base, 0.5, 3);
    assert.ok(Math.abs(64 * base * z - COMBAT.TILE * w) < 1e-6, `${w}: a tile is ${(64 * base * z).toFixed(1)} px`);
  }
  assert.ok(COMBAT.TILE > 0.14 && COMBAT.TILE < 0.16, 'about 15% of the width, the owner\'s shot');
  assert.equal(combatZoom(393, 64, 0.583, 0.5, 1.2), 1.2, 'no closer than the follow\'s ceiling');
  assert.equal(combatZoom(393, 64, 0.583, 2, 3), 2, 'no wider than its floor');
  // (held at it, near fighters and far: the zoom does not fit the box any more, the middle still follows the heat)
  const z = combatZoom(393, 64, 1, 0.1, 9);
  const near = followView([spot(100, 100, true), spot(120, 100, true)], 393, 600, 1, z, z)!;
  const far = followView([spot(0, 100, true), spot(800, 400, true)], 393, 600, 1, z, z)!;
  assert.equal(near.zoom, z);
  assert.equal(far.zoom, z);
  assert.ok(Math.abs(near.cx - 110) < 1e-9 && Math.abs(far.cx - 400) < 1e-9, 'it pans to the fight');
});

// COMBAT-ZOOM's opening: until the lines meet the follow may widen to frame everyone (the coming wave, a hero at the back); once they meet it
// holds the combat zoom.
test('the combat range: wide as the floor allows until the lines meet, the combat zoom once they have', () => {
  const apart = [spot(0, 0, false), spot(600, 300, false)];
  const met = [spot(0, 0, true), spot(600, 300, false)];
  const struck = [spot(0, 0, false, FOLLOW.ENGAGED), spot(600, 300, false)];
  assert.deepEqual(combatRange(apart, 1.5, 0.6), [0.6, 1.5]);
  assert.deepEqual(combatRange(met, 1.5, 0.6), [1.5, 1.5]);
  assert.deepEqual(combatRange(struck, 1.5, 0.6), [1.5, 1.5], 'a fighter struck counts as in the fight');
  assert.deepEqual(combatRange(apart, 0.5, 0.6), [0.5, 0.5], 'a floor over the combat zoom never inverts the range');
  // (before the lines meet both lines are framed: the view zooms out past the combat zoom to hold them)
  const [lo, hi] = combatRange(apart, 1.5, 0.1);
  const v = followView(apart, 393, 600, 1, lo, hi)!;
  assert.ok(v.zoom < 1.5, `${v.zoom}`);
});
