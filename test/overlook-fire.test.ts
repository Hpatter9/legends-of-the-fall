import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BACK_ROOM,
  duchessGround,
  fireAt,
  heroBox,
  keepClear,
  litSide,
  overlaps,
  RING_ANGLES,
  ringSize,
  ringSpots,
  shadowOf,
  type Box,
} from '../src/render/fireRing';
import { overlookLayout } from '../src/render/overlookLayout';
import { CAMPFIRE, CAMPFIRE_SHADE } from '../src/render/campfireData';
import { SCENE_FPS, sceneFps } from '../src/coolRules';

// (the scenes the overlook is drawn at: the three phones' own, 393x852, 360x780 and 412x915, with and without the line under the scene
//  that tells a weak party to try the Daily first, which makes the scene shorter, and the older test sizes)
const SCENES = [[393, 624], [360, 554], [412, 687], [393, 607], [360, 535], [412, 670], [393, 590], [360, 520]] as const;

/** The fire's picture on the screen, its ring's middle on the fire's spot. */
const fireBox = (w: number, h: number): Box => {
  const f = fireAt(w, h);
  return { x: f.x - CAMPFIRE.groundX, y: f.y - CAMPFIRE.groundY, w: CAMPFIRE.w, h: CAMPFIRE.h };
};
/** A hero's body without its weapon's reach: two heroes' bodies never meet. */
const core = (b: Box): Box => ({ x: b.x + 4, y: b.y, w: b.w - 8, h: b.h });

test('the fire stands in the middle of the screen across, on the ledge, clear of the plate and the buttons (OVERLOOK-FIRE)', () => {
  for (const [w, h] of SCENES) {
    const f = fireAt(w, h);
    assert.ok(Math.abs(f.x - w / 2) <= 1, `centred at ${w}x${h}`);
    // (its stones on the ledge's flat rock: below the valley and the enemy's camp, which end at 0.64 of the scene; the flame may rise
    //  over the rock's far rim into the air before the valley)
    assert.ok(f.y - CAMPFIRE.ringW * 0.3 > h * 0.64, `on the ledge at ${w}x${h}`);
    const { plate, buttons } = keepClear(w, h);
    assert.ok(!overlaps(fireBox(w, h), plate) && !overlaps(fireBox(w, h), buttons), `clear at ${w}x${h}`);
    // (the overlook's layout carries the same fire)
    assert.deepEqual(overlookLayout(w, h).fire, f);
  }
});

test('one to five heroes stand round the fire, inside the scene, clear of the plate, the buttons, the fire and each other', () => {
  for (const [w, h] of SCENES) {
    const f = fireAt(w, h);
    const { plate, buttons } = keepClear(w, h);
    for (let n = 1; n <= 5; n++) {
      const spots = ringSpots(n, w, h);
      assert.equal(spots.length, n, `${n} spots at ${w}x${h}`);
      assert.equal(RING_ANGLES[n].length, n);
      const boxes = spots.map(heroBox);
      for (const [i, b] of boxes.entries()) {
        const at = `hero ${i + 1} of ${n} at ${w}x${h}`;
        assert.ok(b.x >= 0 && b.x + b.w <= w && b.y >= 0 && b.y + b.h <= h, `${at} inside the scene`);
        assert.ok(!overlaps(b, plate), `${at} clear of the Enemy below plate`);
        assert.ok(!overlaps(b, buttons), `${at} clear of the Trial, Daily and Council`);
        // (the feet on the ledge's rock: never back into the valley, never down by the plate)
        assert.ok(spots[i].y > h * 0.64 && spots[i].y < plate.y - 8, `${at} feet on the ledge`);
        // (a hero in front of the fire keeps off its stones: the fire shows between the front ones)
        if (spots[i].y > f.y) assert.ok(Math.abs(spots[i].x - f.x) >= CAMPFIRE.ringW / 2 + 10, `${at} beside the fire, not on it`);
        for (let j = 0; j < i; j++) assert.ok(!overlaps(core(b), core(boxes[j])), `${at} clear of hero ${j + 1}`);
      }
      // (the layout is the same every time)
      assert.deepEqual(ringSpots(n, w, h), spots);
    }
  }
});

test('the ring has heroes behind the fire facing us, at its sides facing in, and in front with their backs to us; nearer is bigger', () => {
  for (const [w, h] of SCENES) {
    const f = fireAt(w, h);
    const five = ringSpots(5, w, h);
    // (the leader behind the fire, facing us across it, far enough back that its face shows over the flame)
    assert.ok(five[0].y < f.y && five[0].view === 'front');
    assert.ok(f.y - five[0].y >= ringSize(w).ry * BACK_ROOM * 0.9, 'the leader stands back from the flame');
    // (two at the sides, two in front with their backs to us, either side of the fire)
    assert.equal(five.filter((s) => s.view === 'back').length, 2);
    const front = five.filter((s) => s.view === 'back');
    assert.ok(front.every((s) => s.y > f.y) && front.some((s) => s.x < f.x) && front.some((s) => s.x > f.x));
    for (let n = 1; n <= 5; n++) {
      const spots = ringSpots(n, w, h);
      for (const s of spots) {
        // (each faces the fire across, the one straight behind it as its sheet does)
        if (Math.abs(s.x - f.x) >= 4) assert.equal(s.face, s.x < f.x ? 1 : -1, `faces the fire at ${s.x}`);
        // (seen from behind only in front of the fire; those behind it show their faces)
        if (s.view === 'back') assert.ok(s.y > f.y + 4);
        if (s.y < f.y) assert.equal(s.view, 'front');
      }
      // (depth: sorted by their feet, as the camp draws them, the bigger come later, and the fire sorts between those behind it and
      //  those in front)
      const sorted = [...spots].sort((a, b) => a.y - b.y);
      for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i].scale >= sorted[i - 1].scale, 'nearer is drawn bigger');
      assert.ok(spots.every((s) => (s.y < f.y) === (s.scale < 1) || Math.abs(s.y - f.y) < 4));
      assert.ok(spots.every((s) => s.scale > 0.85 && s.scale < 1.15));
    }
  }
});

test('Duchess keeps her patch beside the ring, clear of the heroes, the fire and the chests', () => {
  for (const [w, h] of SCENES) {
    const d = duchessGround(w, h);
    const goat: Box = { x: d.min - 14, y: d.y - 34, w: d.max - d.min + 28, h: 34 };
    assert.ok(goat.x >= 0 && d.min < d.max, `her strip at ${w}x${h}`);
    for (const s of ringSpots(5, w, h)) assert.ok(!overlaps(core(heroBox(s)), goat), `clear of the hero at ${s.x} at ${w}x${h}`);
    assert.ok(!overlaps(goat, fireBox(w, h)));
    const { stash } = overlookLayout(w, h);
    assert.ok(d.y <= stash.y, `her feet above the chests at ${w}x${h}`);
  }
});

test('the firelight falls on the side towards the fire, and each shadow away from it, long and swaying a little with the flame', () => {
  const [w, h] = [393, 624];
  const f = fireAt(w, h);
  for (const s of ringSpots(5, w, h)) {
    const lit = litSide(s, f);
    if (Math.abs(s.x - f.x) >= 4) assert.equal(lit.side, s.x < f.x ? 1 : -1);
    // (one behind the fire is lit full on; one in front shows us its back's dark side)
    assert.equal(lit.power, s.y < f.y - 4 ? 1 : s.y > f.y + 4 ? 0.35 : 0.7);
    const sh = shadowOf(s, f);
    assert.ok(Math.abs(Math.hypot(sh.dx, sh.dy) - 1) < 1e-9, 'a unit step on the screen');
    assert.ok(sh.dx * (s.x - f.x) + sh.dy * (s.y - f.y) > 0, `away from the fire for the hero at ${s.x},${s.y}`);
    assert.ok(sh.long > 0.5 && sh.long < 2, 'a long shadow, but not across the scene');
    // (the flame standing taller throws it shorter; a little sway turns it, a still fire keeps it)
    assert.ok(shadowOf(s, f, 1.2).long < sh.long && shadowOf(s, f, 0.8).long > sh.long);
    const turned = shadowOf(s, f, 1, 0.05);
    assert.ok(Math.abs(turned.dx - sh.dx) + Math.abs(turned.dy - sh.dy) > 1e-4 && Math.abs(turned.dx - sh.dx) < 0.15);
    assert.deepEqual(shadowOf(s, f, 1, 0), sh);
  }
});

test('the scene draws 30 frames a second, 20 on the battery saver, and the camp is wired to the ring, the fire and its light', () => {
  assert.equal(sceneFps(false), SCENE_FPS.rest);
  assert.equal(sceneFps(true), SCENE_FPS.saver);
  assert.ok(SCENE_FPS.rest === 30 && SCENE_FPS.saver < 30);
  const camp = readFileSync('src/camp.ts', 'utf8');
  for (const want of [/ringSpots\(this\.party\.length/, /sceneFps\(this\.saver\)/, /campfire-base\.webp/, /campfire-flame\.webp/, /rearView\(heroSheet/, /shadowOf\(/, /litSide\(/, /puffAt\(/, /emberAt\(/])
    assert.match(camp, want);
  // (none of CLIFF-ROAM's wandering is left, and the old picked-apart campfire is gone)
  assert.ok(!/pickSpot|cliffRoam|campfire\.png/.test(camp));
  // (still with motion reduced: the flame's first frame, no smoke or embers, the light steady)
  assert.match(camp, /const flick = plan\.run \? flicker\(t, 3, 'fire'\) : 1;/);
  assert.match(camp, /const i = run \? \(\(Math\.floor\(t \* 12\) % CAMPFIRE\.frames\) \+ CAMPFIRE\.frames\) % CAMPFIRE\.frames : 0;/);
  assert.match(camp, /if \(!plan\.run \|\| !plan\.particles \|\| !this\.puff \|\| !this\.spark\) return;/);
  // (the ring's rules are plain sums: no clock, no chance, no page)
  const ring = readFileSync('src/render/fireRing.ts', 'utf8');
  assert.ok(!/Math\.random|Date\.now|document\.|window\.|from 'pixi/.test(ring));
});

test('the campfire’s pictures match their data (16 frames of the flame side by side, the stones and logs one, their shadows one)', () => {
  /** A lossless WebP's size, from its VP8L header. */
  const size = (path: string): [number, number] => {
    const b = readFileSync(path);
    assert.equal(b.toString('ascii', 12, 16), 'VP8L', path);
    const bits = b.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
  };
  assert.deepEqual(size('src/art/camp/campfire-base.webp'), [CAMPFIRE.w, CAMPFIRE.h]);
  assert.deepEqual(size('src/art/camp/campfire-flame.webp'), [CAMPFIRE.w * CAMPFIRE.frames, CAMPFIRE.h]);
  assert.deepEqual(size('src/art/camp/campfire-shade.webp'), [CAMPFIRE_SHADE.w, CAMPFIRE_SHADE.h]);
  assert.ok(CAMPFIRE.groundX > 0 && CAMPFIRE.groundX < CAMPFIRE.w && CAMPFIRE.groundY > CAMPFIRE.h / 2 && CAMPFIRE.groundY < CAMPFIRE.h);
});
