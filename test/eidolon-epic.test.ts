// EIDOLON-EPIC (docs/notes/eidolon-epic.md): each Eidolon's strike has its own shape (`src/sim/eidolonShapes.ts`): Askel's cone, Aurelan's
// column falling off from its heart, Nivra's two hits (the wave, then the shatter inside the ring), Voltara's cage, Gorm's fault line
// launching the foes on it, Vaelkhar's chains holding those left. The shape is fixed by the board (no stream), and a call still replays.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, startBattle, stepBattle, type Battle, type BattleEvent, type Unit } from '../src/sim/battle';
import { armEidolon, EFFECT, STRIKE } from '../src/sim/eidolons';
import { hasAil } from '../src/sim/ailments';
import { columnMult, EIDOLON_SHAPES, inCone, keptAim, SHAPE, strikeShape } from '../src/sim/eidolonShapes';
import { orderEidolon, replayLog } from '../src/sim/orders';

function arena(): Battle {
  const b = startBattle(3);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  b.kits = {};
  return b;
}
const spawn = (b: Battle, def: string, u: number, v: number, boost = {}): Unit => addUnit(b, def, u, v, boost);
function call(b: Battle, id: string): BattleEvent[] {
  assert.ok(armEidolon(b, id));
  assert.ok(orderEidolon(b, id));
  return stepBattle(b);
}
const share = (u: Unit) => (u.maxHp - u.hp) / u.maxHp;

test('Askel: a cone of fire from the side of the field; the foes in it take the strike in full, those outside half of it', () => {
  const b = arena();
  spawn(b, 'knight', 3, 9);
  // (three elites in a row and one far off the cone's line, all tough enough to stand)
  const row = [1, 3, 5].map((u) => spawn(b, 'eliteGorrak', u, 2, { hp: 10 }));
  const off = spawn(b, 'eliteGorrak', 4, 9, { hp: 10 });
  const s = strikeShape(b, 'askel');
  assert.ok(s.apex && s.dir !== undefined);
  for (const f of row) assert.ok(inCone(s.apex!, s.dir!, SHAPE.CONE_HALF, f), `in the cone: ${f.u},${f.v}`);
  assert.ok(!inCone(s.apex!, s.dir!, SHAPE.CONE_HALF, off));
  call(b, 'askel');
  for (const f of row) assert.ok(Math.abs(share(f) - STRIKE.ELITE) < 0.01);
  assert.ok(Math.abs(share(off) - STRIKE.ELITE * SHAPE.CONE_OUT) < 0.01, `outside ${share(off)}`);
});

test('Aurelan: the column strikes hardest at its heart and less a tile at a time further out', () => {
  assert.equal(columnMult(0), SHAPE.COLUMN_CORE);
  assert.ok(columnMult(3) < columnMult(1) && columnMult(3) > columnMult(9));
  assert.equal(columnMult(40), SHAPE.COLUMN_MIN);
  const b = arena();
  spawn(b, 'knight', 3, 9);
  const near = spawn(b, 'eliteGorrak', 3, 2, { hp: 10 });
  const far = spawn(b, 'eliteGorrak', 7, 6, { hp: 10 });
  spawn(b, 'eliteGorrak', 4, 2, { hp: 10 });
  call(b, 'aurelan');
  assert.ok(share(near) > share(far));
});

test('Nivra: two hits, the wave now and the shatter a tick later inside the ring only; the freeze after the last', () => {
  const b = arena();
  spawn(b, 'knight', 3, 9);
  const a = spawn(b, 'eliteGorrak', 3, 1, { hp: 10 });
  const ev1 = call(b, 'nivra');
  assert.ok(Math.abs(share(a) - STRIKE.ELITE * SHAPE.WAVE_IN) < 0.01, `wave ${share(a)}`);
  assert.deepEqual(ev1.filter((e) => e.kind === 'eidolon').map((e) => (e as { phase: string }).phase), ['call']);
  assert.ok(!((a.stunUntil ?? 0) > b.t), 'not frozen before the shatter');
  const ev2 = stepBattle(b);
  assert.deepEqual(ev2.filter((e) => e.kind === 'eidolon').map((e) => (e as { phase: string }).phase), ['hit', 'done']);
  assert.ok(Math.abs(share(a) - STRIKE.ELITE * (SHAPE.WAVE_IN + SHAPE.SHATTER)) < 0.02, `shatter ${share(a)}`);
  assert.ok((a.stunUntil ?? 0) > b.t, 'frozen after');
  // (an ordinary foe falls to the second hit)
  const c = arena();
  spawn(c, 'knight', 3, 9);
  const plain = spawn(c, 'skeleton', 2, 1, { hp: 40 });
  call(c, 'nivra');
  assert.equal(plain.alive, true);
  stepBattle(c);
  assert.equal(plain.alive, false);
});

test('Voltara: the cage holds the foes\' middle; a straggler outside it takes a stray arc', () => {
  const b = arena();
  spawn(b, 'knight', 3, 9);
  const inside = [2, 3, 4].map((u) => spawn(b, 'eliteGorrak', u, 1, { hp: 10 }));
  const out = spawn(b, 'eliteGorrak', 7, 9, { hp: 10 });
  const s = strikeShape(b, 'voltara');
  assert.ok(s.cage!.u1 - s.cage!.u0 <= SHAPE.CAGE_MAX + 1e-9 && s.cage!.v1 - s.cage!.v0 <= SHAPE.CAGE_MAX + 1e-9);
  call(b, 'voltara');
  for (const f of inside) assert.ok(Math.abs(share(f) - STRIKE.ELITE) < 0.01);
  assert.ok(Math.abs(share(out) - STRIKE.ELITE * SHAPE.CAGE_OUT) < 0.01, `outside ${share(out)}`);
});

test('Gorm: the fault line runs through the most foes; those on it are struck harder and launched, the rest shaken', () => {
  const b = arena();
  spawn(b, 'knight', 3, 9);
  const line = [1, 2, 3].map((v) => spawn(b, 'eliteGorrak', 3, v, { hp: 10 }));
  const aside = spawn(b, 'eliteGorrak', 7, 1, { hp: 10 });
  const s = strikeShape(b, 'gorm');
  assert.deepEqual(new Set(s.line), new Set(line.map((f) => f.id)));
  // (the pillars reach the nearest first)
  assert.deepEqual(s.line, [...line].reverse().map((f) => f.id));
  call(b, 'gorm');
  for (const f of line) {
    assert.ok(Math.abs(share(f) - STRIKE.ELITE * SHAPE.LINE_IN) < 0.01);
    assert.ok((f.stunUntil ?? 0) >= b.t + SHAPE.LAUNCH_MS - 200, 'launched');
  }
  assert.ok(Math.abs(share(aside) - STRIKE.ELITE * SHAPE.QUAKE) < 0.01);
  assert.ok(!((aside.stunUntil ?? 0) > b.t));
});

// (EIDOLON-EPIC 3, the owner's call: the chains drag every foe into the dark, and those that live are spat back out and take more as they
// crash down: a second hit on the survivors only; the chains' hold after it)
test('Vaelkhar: dragged into the dark, then the survivors spat out for a second hit; every foe left standing held by the chains', () => {
  const b = arena();
  spawn(b, 'knight', 3, 9);
  const e = spawn(b, 'eliteGorrak', 3, 1, { hp: 10 });
  const plain = spawn(b, 'skeleton', 5, 2);
  const weak = spawn(b, 'skeleton', 1, 2);
  weak.hp = Math.ceil(weak.maxHp * 0.5);
  const ev1 = call(b, 'vaelkhar');
  assert.ok(Math.abs(share(e) - STRIKE.ELITE * EFFECT.MIGHT * SHAPE.DRAG) < 0.01, `dragged ${share(e)}`);
  assert.equal(weak.alive, false, 'a wounded one falls to the drag');
  assert.ok(plain.alive, 'an ordinary one lives through the drag...');
  assert.ok(!ev1.some((x) => x.kind === 'eidolon' && x.phase === 'done'), 'the strike is not over');
  assert.ok((e.stunUntil ?? 0) < b.t + 200, 'not held yet');
  const ev2 = stepBattle(b);
  assert.ok(ev2.some((x) => x.kind === 'eidolon' && x.phase === 'hit' && x.hit === 1), 'the spit lands on the next tick');
  assert.ok(Math.abs(share(e) - STRIKE.ELITE * EFFECT.MIGHT * (SHAPE.DRAG + SHAPE.SPIT)) < 0.01, `spat ${share(e)}`);
  // (the spit strikes only those left standing: the fallen take no second blow)
  assert.equal(plain.alive, false, '...and falls to the spit');
  assert.ok(!ev2.some((x) => x.kind === 'hit' && x.to === weak.id));
  assert.ok(ev2.some((x) => x.kind === 'hit' && x.to === e.id));
  assert.ok((e.stunUntil ?? 0) >= b.t + SHAPE.HOLD_MS - 200);
  // (the two shares stay near the old single blow on whoever lives through it, as the strike's power is kept)
  assert.ok(SHAPE.DRAG < 1 && SHAPE.DRAG + SHAPE.SPIT > 1 && SHAPE.DRAG + SHAPE.SPIT < 1.1);
});

test('Vaelkhar\'s spit replays from the log, as the order alone sets it', () => {
  const make = () => {
    const b = arena();
    spawn(b, 'knight', 3, 9);
    for (const [u, v] of [[2, 1], [4, 2], [6, 1]]) spawn(b, 'eliteGorrak', u, v, { hp: 6 });
    return b;
  };
  const a = make();
  assert.ok(armEidolon(a, 'vaelkhar'));
  assert.ok(orderEidolon(a, 'vaelkhar'));
  for (let i = 0; i < 30; i++) stepBattle(a);
  const r = make();
  assert.ok(armEidolon(r, 'vaelkhar'));
  for (let i = 0; i < 30; i++) {
    replayLog(r, a.log ?? []);
    stepBattle(r);
  }
  assert.ok(a.log?.some((x) => x.kind === 'eidolon' && x.id === 'vaelkhar'));
  assert.ok(a.units.some((u) => u.side === 'foe' && u.alive), 'some lived to be spat out');
  assert.deepEqual(r.units.map((u) => [u.id, u.hp, u.alive]), a.units.map((u) => [u.id, u.hp, u.alive]));
});

test('the shape is fixed by the board, and with the switch off the strike is the old one', (t) => {
  const make = () => {
    const b = arena();
    spawn(b, 'knight', 3, 9);
    for (const [u, v] of [[1, 1], [4, 3], [6, 0], [2, 5]]) spawn(b, 'eliteGorrak', u, v, { hp: 10 });
    return b;
  };
  for (const id of ['askel', 'aurelan', 'nivra', 'voltara', 'gorm', 'vaelkhar']) assert.deepEqual(strikeShape(make(), id), strikeShape(make(), id));
  EIDOLON_SHAPES.on = false;
  t.after(() => void (EIDOLON_SHAPES.on = true));
  const b = make();
  call(b, 'askel');
  for (const f of b.units.filter((u) => u.side === 'foe')) assert.ok(Math.abs(share(f) - STRIKE.ELITE) < 0.01);
});

/* ------------------------------------------------------------------ the page's rules (`src/eidolonEpicRules.ts`) */

import { vaelkharFrame } from '../src/eidolonEpicRules';
import { canvasBox } from '../src/callPieceRules';
import { CHAIN_SNAP, HOWL_RISE, INHALE_HOLD, INHALE_TOP, howlOf, swellOf, chainReach, dragOf, headGeo, HEAD_SHARE, hookChains, tearFrame, CRUMBLE_MS, GORM_FOOT, GORM_REACH, gormSpot, ringTiles, ASKEL_BLAST, ASKEL_MOUTH, motionAt, stripPoint, chainAt, eyesOpen, headOut, nightOf, VAELKHAR, charge, GORM, gormGeo, gormPose, tossOf, VOLTARA, voltaraPose, ASKEL, askelGeo, askelJet, askelPose, askelTrail, AURELAN, aurelanGeo, aurelanPose, EPIC_SHEETS, EPIC_SHORT, EPIC_USES, epicHits, epicMoment, epicTimes, isEpic, NIVRA, nivraGeo, nivraPose, whiteOut } from '../src/eidolonEpicRules';
import { callMs } from '../src/eidolonRules';
import { existsSync, readFileSync } from 'node:fs';
import { pageSheets } from '../src/eidolonWarmRules';

// (EIDOLON-EPIC 3, the owner's call: no painted pass before the creature, and no ten-second cap: each call as long as it needs)
test('a new call\'s moment: straight on to the creature after the horn, the strike on the show\'s hit, quicker when short', () => {
  for (const id of ['askel', 'aurelan', 'nivra', 'voltara', 'gorm', 'vaelkhar']) {
    assert.ok(isEpic(id));
    const full = epicMoment(id, false)!;
    const short = epicMoment(id, true)!;
    assert.ok(full.EXIT === full.PASS && full.EXIT <= 500 && full.SPRITE === full.EXIT && full.BUILD < full.STRIKE && full.STRIKE < full.AFTER && full.AFTER < full.RESUME);
    assert.equal(short.EXIT, 0);
    assert.ok(callMs(full) >= 4000 && callMs(full) <= 25000, `${id} ${callMs(full)}`);
    assert.ok(callMs(short) < callMs(full));
    assert.equal(epicHits(id, full, false)[0], full.STRIKE);
    assert.equal(epicHits(id, short, true)[0], short.STRIKE);
    assert.ok(short.STRIKE - short.EXIT === Math.round(epicTimes(id)!.hits[0] * EPIC_SHORT));
  }
});

test('Askel: comes on from the far side, stands inside the screen to the side of the foes, blasts, and runs off the near side', () => {
  for (const [W, H] of [[393, 852], [360, 780], [412, 915]]) {
    for (const apex of [{ x: -60, y: 300 }, { x: W + 60, y: 340 }]) {
      const aim = { x: W / 2, y: 280 };
      const g = askelGeo(apex, aim, W, H);
      assert.ok(g.stand.x > 0 && g.stand.x < W, 'stands on the screen');
      assert.ok(Math.abs(g.stand.x - aim.x) >= W * 0.25 - 1, 'to the side of the foes');
      assert.ok(g.from.x < 0 || g.from.x > W, 'comes on from off the screen');
      assert.ok(g.away.x < 0 || g.away.x > W, 'runs off it');
      assert.ok(Math.sign(g.from.x - g.stand.x) !== Math.sign(g.away.x - g.stand.x), 'comes on one side, leaves by the other');
      assert.equal(askelPose(g, -1), null);
      assert.equal(askelPose(g, ASKEL.GONE + 1), null);
      // (he faces the foes while he blasts, shudders only then, and burns hottest then)
      const blast = askelPose(g, ASKEL.BLAST + 400)!;
      assert.equal(blast.face, aim.x >= g.stand.x ? 1 : -1);
      assert.ok(blast.heat > 0.9);
      assert.equal(askelPose(g, 300)!.shake, 0);
      // (the trail: lit in the order he passes, all before he skids)
      const tr = askelTrail(g, W);
      assert.ok(tr.length >= 3 && tr.every((p, i) => i === 0 || p.at >= tr[i - 1].at) && tr.every((p) => p.at <= ASKEL.SKID));
    }
  }
  // (the torrent reaches out by the hit and is gone after he turns away)
  assert.equal(askelJet(ASKEL.BLAST - 100), null);
  assert.ok(askelJet(ASKEL.BLAST + ASKEL.REACH_MS)!.reach > 0.99);
  assert.equal(askelJet(ASKEL.AWAY + 200), null);
  // (EIDOLON-EPIC 3: the torrent is out before he howls; he howls with his head back, then goes)
  assert.equal(askelJet(ASKEL.HOWL), null);
  assert.ok(ASKEL.HOWL_END - ASKEL.HOWL >= 1800 && ASKEL.STOP < ASKEL.HOWL && ASKEL.HOWL_END < ASKEL.AWAY);
  const g = askelGeo({ x: -60, y: 300 }, { x: 196, y: 280 }, 393, 852);
  assert.ok(askelPose(g, (ASKEL.HOWL + ASKEL.HOWL_END) / 2)!.rot < -10, 'head thrown back');
});

test('Askel\'s torrent leaves his jaws frame by frame, mirrored with him', () => {
  assert.equal(ASKEL_MOUTH.length, ASKEL_BLAST.n);
  const at = { x: 200, y: 400 };
  for (const [i, pt] of ASKEL_MOUTH.entries()) {
    // (his jaws are in the front, upper part of his frame: the strip faces left)
    assert.ok(pt[0] < ASKEL_BLAST.fw * 0.25 && pt[1] > ASKEL_BLAST.fh * 0.2 && pt[1] < ASKEL_BLAST.fh * 0.4, `frame ${i}`);
    if (i) assert.ok(Math.abs(pt[0] - ASKEL_MOUTH[i - 1][0]) <= 3 && Math.abs(pt[1] - ASKEL_MOUTH[i - 1][1]) <= 3, `smooth at ${i}`);
  }
  const l = stripPoint('askel', ASKEL_BLAST, 140, ASKEL_MOUTH[0], at, false);
  const r = stripPoint('askel', ASKEL_BLAST, 140, ASKEL_MOUTH[0], at, true);
  // (in front of him and up at his head, on whichever side the foes are)
  assert.ok(l.x < at.x - 50 && r.x > at.x + 50 && Math.abs(l.x - at.x + (r.x - at.x)) < 1e-9);
  assert.ok(l.y < at.y - 60 && l.y === r.y);
  // (the howl's stand-in is a held pose; the jet's frames come from the blast strip while it pours)
  assert.equal(motionAt('askel', ASKEL.BLAST + 100)!.seg.strip, ASKEL_BLAST);
  // (EIDOLON-EPIC 3, the owner's notes: the in-breath and the howl are his rear strip retimed until their strips land: a rise, a hold, a fall)
  assert.equal(motionAt('askel', ASKEL.HOWL + 500)!.seg.mode, 'keys');
  // (EIDOLON-EPIC 4: the owner's painted in-breath and howl, timed to the beats)
  assert.equal(motionAt('askel', ASKEL.HOWL)!.seg.strip.name, 'motion-askel-howl');
  assert.equal(motionAt('askel', ASKEL.HOWL)!.frame, 0, 'the howl rises from the blast\'s pose');
  assert.equal(motionAt('askel', ASKEL.HOWL + HOWL_RISE)!.frame, 5, 'his muzzle to the sky');
  assert.equal(motionAt('askel', ASKEL.AWAY - 1)!.frame, 19, 'and down again');
  assert.equal(motionAt('askel', ASKEL.REAR)!.seg.strip.name, 'motion-askel-inhale');
  assert.equal(motionAt('askel', ASKEL.REAR + INHALE_TOP)!.frame, 10, 'the breath drawn in to the top');
  assert.ok(motionAt('askel', ASKEL.REAR + INHALE_TOP + INHALE_HOLD / 2)!.frame <= 13, 'held at the top');
  assert.equal(motionAt('askel', ASKEL.BLAST - 1)!.frame, 17, 'snapping forward as the torrent fires');
  assert.ok(swellOf(ASKEL.REAR + INHALE_TOP + 100) > 0.02 && swellOf(ASKEL.BLAST + 10) === 0, 'his chest swells and lets go');
  assert.ok(howlOf((ASKEL.HOWL + ASKEL.AWAY) / 2) > 0.99 && howlOf(ASKEL.HOWL - 1) === 0);
});

/** A webp's frame size (the VP8X header's canvas, or the VP8L header's 14-bit sizes). */
function webpSize(f: string): [number, number] {
  const b = readFileSync(f);
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8L') {
    const n = b.readUInt32LE(21);
    return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1];
  }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

test('the effect sheets are in the game with the frames they say, warmed with the Eidolon, and small', () => {
  let bytes = 0;
  for (const s of Object.values(EPIC_SHEETS)) {
    const f = `src/art/eidolons/fx/${s.sheet}.webp`;
    assert.ok(existsSync(f), f);
    assert.deepEqual(webpSize(f), [s.fw * s.n, s.fh], f);
    bytes += readFileSync(f).length;
    if ('lit' in s && s.lit) assert.ok(existsSync(`src/art/eidolons/fx/${s.sheet}-glow.webp`));
  }
  for (const [id, uses] of Object.entries(EPIC_USES)) for (const n of uses) assert.ok(pageSheets(id).includes(`eidolons/fx/${EPIC_SHEETS[n].sheet}.webp`), `${id} ${n}`);
  assert.ok(bytes < 1_600_000, `${bytes} bytes`);
});

test('an aimed call (Askel\'s cone from the side of the screen) rides in the order and the log, and replays the same', () => {
  const make = () => {
    const b = arena();
    spawn(b, 'knight', 3, 9);
    for (const [u, v] of [[1, 1], [3, 2], [6, 1], [5, 5]]) spawn(b, 'eliteGorrak', u, v, { hp: 10 });
    return b;
  };
  const aim = keptAim({ u: 9.123456, v: 6.987654, dir: -2.718281 });
  assert.deepEqual(aim, { u: 9.12, v: 6.99, dir: -2.7183 });
  const a = make();
  assert.ok(armEidolon(a, 'askel'));
  assert.ok(orderEidolon(a, 'askel', aim));
  stepBattle(a);
  assert.deepEqual(a.log?.find((e) => e.kind === 'eidolon'), { t: 0, kind: 'eidolon', id: 'askel', aim });
  const r = make();
  assert.ok(armEidolon(r, 'askel'));
  replayLog(r, a.log!);
  stepBattle(r);
  assert.deepEqual(r.units.map((u) => u.hp), a.units.map((u) => u.hp));
  // (the aim is the cone's: a different side strikes differently)
  const o = make();
  assert.ok(armEidolon(o, 'askel'));
  assert.ok(orderEidolon(o, 'askel', keptAim({ u: -1.5, v: 1, dir: 0 })));
  stepBattle(o);
  assert.notDeepEqual(o.units.map((u) => u.hp), a.units.map((u) => u.hp));
});

test('Aurelan: walks in, leaps the field to land on its far side, faces the foes, slams; the column\'s white-out comes and goes', () => {
  for (const [W, H] of [[393, 852], [360, 780], [412, 915]]) {
    for (const cx of [W * 0.35, W * 0.65]) {
      const g = aurelanGeo({ x: cx, y: 320 }, W, H);
      assert.ok(g.from.x < 0 || g.from.x > W, 'walks in from off the screen');
      assert.ok(Math.sign(g.take.x - W / 2) === -Math.sign(g.land.x - W / 2), 'leaps across the field');
      const air = aurelanPose(g, (AURELAN.LIFT + AURELAN.LAND) / 2)!;
      assert.ok(air.lift > g.size * 0.5, 'high in his leap');
      const slam = aurelanPose(g, AURELAN.SLAM + 100)!;
      assert.equal(slam.face, cx >= g.land.x ? 1 : -1, 'faces the foes');
      assert.equal(aurelanPose(g, AURELAN.FULL + 200), null, 'gone in the white');
    }
  }
  assert.equal(whiteOut(AURELAN.WHITE - 10), 0);
  assert.ok(whiteOut(AURELAN.FULL + 50) > 0.9);
  assert.ok(whiteOut(AURELAN.FULL + 50, 1, true) <= 0.5, 'reduced motion: a soft fade');
  assert.equal(whiteOut(AURELAN.CLEAR + 1), 0);
  assert.ok(AURELAN.HIT > AURELAN.COLUMN && AURELAN.HIT < AURELAN.WHITE, 'the hit lands as the wave runs, before the white');
});

test('Nivra: slithers in, slaps, leaps off the top and dives onto the ring\'s middle; two hits, the slap and the shatter', () => {
  for (const [W, H] of [[393, 852], [360, 780], [412, 915]]) {
    const centre = { x: W * 0.55, y: 330 };
    const g = nivraGeo(centre, W, H);
    assert.ok(g.stand.x > 0 && g.stand.x < W);
    const gone = nivraPose(g, (NIVRA.GONE + NIVRA.DIVE) / 2)!;
    assert.equal(gone.alpha, 0, 'off the screen between the leap and the dive');
    const leapt = nivraPose(g, NIVRA.GONE - 10)!;
    assert.ok(leapt.y - leapt.lift < 0, 'leapt off the top');
    const dive = nivraPose(g, NIVRA.HIT2 - 60)!;
    assert.ok(Math.abs(dive.x - centre.x) < 1 && Math.abs(Math.abs(dive.rot) - 90) < 1, 'head down onto the middle');
  }
  assert.deepEqual(epicTimes('nivra')!.hits, [NIVRA.HIT1, NIVRA.HIT2]);
  const m = epicMoment('nivra', false)!;
  assert.deepEqual(epicHits('nivra', m, false), [m.EXIT + NIVRA.HIT1, m.EXIT + NIVRA.HIT2]);
});

test('Askel\'s scorched ground smoulders in patches that never overlap, on the foes\' ground, a look: the burning is on the foes (EIDOLON-RIDERS)', () => {
  const b = arena();
  spawn(b, 'knight', 3, 9);
  const foes = [[1, 1], [2, 2], [3, 1], [4, 2], [5, 1]].map(([u, v]) => spawn(b, 'eliteGorrak', u, v, { hp: 10 }));
  const ev = call(b, 'askel');
  const patches = ev.filter((e) => e.kind === 'zone') as { u: number; v: number; what?: string }[];
  assert.ok(patches.length >= 1);
  for (const a of patches) for (const c of patches) if (a !== c) assert.ok(Math.abs(a.u - c.u) > 2 || Math.abs(a.v - c.v) > 2, 'no overlap');
  assert.ok(patches.every((e) => e.what === 'smoulder'));
  assert.ok(patches.every((z) => z.v <= 4), 'on the foes\' ground, not the heroes\'');
  assert.equal(b.zones.length, 0, 'no burning zone in the fight');
  assert.ok(foes.filter((f) => f.alive).some((f) => hasAil(f, 'burn', b.t)), 'the foes burn');
});

test('Voltara: strides in, plants her staff, the cage charges and lets go on the hit; she winds her key and walks off the way she came', () => {
  const W = 393, H = 852;
  const g = nivraGeo({ x: W * 0.6, y: 330 }, W, H);
  assert.equal(voltaraPose(g, -1), null);
  assert.ok(Math.abs(voltaraPose(g, VOLTARA.PLANT + 100)!.x - g.stand.x) < 1, 'planted where she stands');
  const off = voltaraPose(g, VOLTARA.GONE - 20)!;
  assert.ok(Math.sign(off.x - g.stand.x) === Math.sign(g.from.x - g.stand.x), 'walks off the way she came');
  assert.equal(charge(VOLTARA.ARCS - 10), 0);
  assert.ok(charge(VOLTARA.BOLT) > 0.99, 'darkest as the bolt falls');
  assert.equal(charge(VOLTARA.HIT + 600), 0, 'the discharge lets it go');
  assert.ok(VOLTARA.PYLON + 3 * VOLTARA.PYLON_GAP < VOLTARA.ARCS, 'the four pylons are in before the arcs');
});

test('Gorm: gathers from a ring of stones, two steps to the foes, slams; the foes on the line are thrown and dropped; he crumbles', () => {
  for (const [W, H] of [[393, 852], [360, 780], [412, 915]]) {
    const g = gormGeo({ x: W * 0.5, y: 450 }, { x: W * 0.5, y: 300 }, W, H);
    assert.equal(gormPose(g, 1, GORM.RISE - 10), null, 'not yet formed: the stones are still gathering');
    // (EIDOLON-EPIC 3: he builds up from the heap the stones flew into, standing on the ground, not drawn up from under it)
    assert.equal(gormPose(g, 1, GORM.RISE + 50)!.lift, 0, 'on the ground as he forms');
    assert.ok(GORM.ROCKS < GORM.RISE && GORM.RISE < GORM.BUILT);
    const at = gormPose(g, 1, GORM.SLAM + 10)!;
    assert.ok(Math.abs(at.x - g.stand.x) < 1 && Math.abs(at.y - g.stand.y) < 1, 'stands where his two steps took him');
    assert.ok(gormPose(g, 1, GORM.CRUMBLE + CRUMBLE_MS - 20)!.alpha < 0.3, 'crumbling away');
    // (he forms where he is told to: the empty patch)
    const f = gormGeo({ x: W * 0.5, y: 450 }, { x: W * 0.5, y: 300 }, W, H, { x: W * 0.3, y: 500 });
    assert.ok(Math.abs(f.mound.x - W * 0.3) < 1 && Math.abs(f.mound.y - 500) < 1);
  }
  assert.equal(tossOf(-1), 0);
  assert.ok(tossOf(300) > 0.8, 'high in the air');
  assert.equal(tossOf(700), 0, 'down again');
});

// (EIDOLON-EPIC 3, the owner's new staging)
test('Vaelkhar: the dark, his head behind the field above every target, chains in batches, the drag into the tears, the spit', () => {
  const V = VAELKHAR;
  assert.equal(nightOf(0), 0);
  assert.ok(nightOf(V.NIGHT + 10) > 0.99, 'black');
  assert.ok(nightOf(V.HIT) > 0.99, 'still black as they are dragged down');
  assert.equal(nightOf(V.DAY + 1), 0, 'colour comes back');
  // (three batches of chains, all shot before he draws breath)
  const n = 9;
  const batches = new Set(Array.from({ length: n }, (_, i) => chainAt(i, n)));
  assert.equal(batches.size, 3);
  assert.ok(Math.max(...batches) + V.CHAIN_SHOT + 400 < V.BREATH);
  const hooks = hookChains({ x: 200, y: 400 }, 60, 80, 1000);
  assert.equal(hooks.length, 3);
  // (each latches on to a part of the foe, its arms, body and legs: high, middle, low; each from out in the dark round it)
  assert.ok(hooks[0].to.y < hooks[1].to.y && hooks[1].to.y < hooks[2].to.y);
  assert.ok(hooks.every((c) => c.to.y <= 400 && c.to.y >= 400 - 60 && Math.hypot(c.from.x - 200, c.from.y - 400) > 40));
  // (EIDOLON-EPIC 4: out fast past its mark, springing back as it bites, slack a moment, then snapping taut)
  assert.ok(chainReach(0).reach === 0 && chainReach(V.CHAIN_SHOT * 0.8).reach > 1, 'overshoots');
  assert.ok(Math.abs(chainReach(V.CHAIN_SHOT + 500).reach - 1) < 0.01, 'settles on its mark');
  assert.ok(chainReach(V.CHAIN_SHOT).bite === 1 && chainReach(V.CHAIN_SHOT + 30).slack === 1, 'bites, still slack');
  assert.ok(chainReach(CHAIN_SNAP).snap === 1 && chainReach(CHAIN_SNAP + 10).taut === 1, 'snaps taut');
  // (his head behind the field: wholly above the highest target, so it covers none, at every phone)
  for (const [W, H] of [[393, 852], [360, 780], [412, 915]]) {
    const top = 300;
    const hg = headGeo({ x: W / 2, y: 360 }, W, H, top);
    assert.ok(hg.at.y + (hg.w * HEAD_SHARE) / 2 <= top + 0.5, `${W}: over the targets`);
    assert.ok(hg.w > W * 0.3, 'still large');
  }
  assert.ok(eyesOpen(V.HEAD) > 0.99 && headOut(V.HEAD) === 0, 'the eyes before the head');
  // (dragged down at the first hit; the fallen stay under while the tear seals; those left standing are spat up and crash at the second)
  assert.ok(Math.abs(dragOf(V.HIT - 1, 1, 60, true)) < 1e-9);
  assert.ok(dragOf(V.HIT + V.DRAG_MS, 1, 60, false) < -15, 'dragged down');
  assert.ok(dragOf((V.SPIT + V.HIT2) / 2, 1, 60, true) > 30, 'spat up high');
  assert.ok(dragOf((V.SPIT + V.HIT2) / 2, 1, 60, false) < 0, 'the fallen stay under');
  assert.ok(Math.abs(dragOf(V.HIT2, 1, 60, true)) < 1e-9, 'down again on the second hit');
  // (the tear: opening at the drag, twinkling, sealing; gone)
  assert.equal(tearFrame(V.HIT - 1, V.HIT, V.SEAL), -1);
  assert.ok(tearFrame(V.HIT + 100, V.HIT, V.SEAL) <= 3);
  assert.ok(tearFrame(V.HIT + 800, V.HIT, V.SEAL) >= 4 && tearFrame(V.HIT + 800, V.HIT, V.SEAL) <= 11);
  assert.ok(tearFrame(V.SEAL + 200, V.HIT, V.SEAL) >= 12);
  assert.equal(tearFrame(V.SEAL + 600, V.HIT, V.SEAL), -1);
  // (the order of it: the hunt, the drag, the day, the tears seal, then the spit)
  assert.ok(V.BREATH < V.TORRENT && V.TORRENT < V.EXPLODE && V.EXPLODE <= V.HIT && V.HIT < V.SUN && V.SEAL < V.SPIT && V.SPIT < V.HIT2 && V.HIT2 < V.END);
  assert.deepEqual(epicTimes('vaelkhar')!.hits, [V.HIT, V.HIT2]);
});

/** EIDOLON-EPIC 3: the page's loop through a call, as `eidolonCall.ts` runs it (its `holds`: the fight waits for the whole call, but for
 *  one tick let through on each of the strike's hits), at a call `scale` times as long; then `after` ordinary ticks. */
function throughCall(id: string, scale: number, after = 120): { b: Battle; during: number } {
  const b = arena();
  for (const [def, u, v] of [['knight', 2, 9], ['paladin', 4, 9], ['archer', 3, 10], ['wizard', 5, 10], ['cleric', 6, 9]] as const) spawn(b, def, u, v);
  for (const [u, v] of [[2, 2], [3, 1], [4, 2], [5, 1], [3, 3]]) spawn(b, 'eliteGorrak', u, v, { hp: 4 });
  for (let i = 0; i < 6; i++) stepBattle(b);
  assert.ok(armEidolon(b, id));
  assert.ok(orderEidolon(b, id));
  const m = epicMoment(id, false)!;
  const hits = epicHits(id, m, false).map((h) => h * scale);
  const end = m.RESUME * scale;
  const t0 = b.t;
  let done = 0;
  for (let t = 0; t < end; t += 16) {
    while (done < hits.length && t >= hits[done]) {
      // (the first hit is the order's own tick; a later one only while the sim has a hit to land)
      if (done === 0 || b.eidolon?.next?.length) stepBattle(b);
      done++;
    }
  }
  const during = Math.round((b.t - t0) / 100);
  for (let i = 0; i < after && b.phase === 'fight'; i++) stepBattle(b);
  return { b, during };
}
const fightOf = (b: Battle) => JSON.stringify({ t: b.t, phase: b.phase, units: b.units.map((u) => [u.id, u.def, u.hp, u.u, u.v, u.alive]) });

test('a longer call does not change the fight: it waits through the whole show but for the strike\'s own ticks', () => {
  for (const id of ['askel', 'aurelan', 'nivra', 'voltara', 'gorm', 'vaelkhar']) {
    const short = throughCall(id, 1);
    const long = throughCall(id, 2.2);
    assert.equal(short.during, epicTimes(id)!.hits.length, `${id}: one tick for each hit, nothing else`);
    assert.equal(long.during, short.during, id);
    assert.equal(fightOf(long.b), fightOf(short.b), `${id}: the same fight after an 8 s or an 18 s call`);
  }
});

test('Nivra: every tile inside the ring freezes over, from the middle out (looks only)', () => {
  const board = { w: 8, d: 11, tiles: new Array(88).fill(0) };
  const t = ringTiles(board, 3, 4, SHAPE.RING);
  // (the whole square of the ring that lies on the board, each tile once)
  const want = [];
  for (let v = 0; v < 11; v++) for (let u = 0; u < 8; u++) if (Math.max(Math.abs(u - 3), Math.abs(v - 4)) <= SHAPE.RING) want.push(`${u},${v}`);
  assert.deepEqual(new Set(t.map((x) => `${x.u},${x.v}`)), new Set(want));
  assert.equal(t.length, want.length);
  assert.ok(t.every((x, i) => i === 0 || x.d >= t[i - 1].d), 'the middle first');
  assert.ok(t.every((x) => x.u >= 0 && x.u < 8 && x.v >= 0 && x.v < 11));
});

test('Gorm forms on a patch with no hero or foe under him, nearest the foes; none, and he forms where he did', () => {
  const board = { w: 8, d: 11 };
  const u = (side: string, uu: number, v: number, alive = true) => ({ side, u: uu, v, alive });
  const units = [u('foe', 3, 1), u('foe', 4, 2), u('hero', 3, 8), u('hero', 4, 9), u('hero', 5, 6)];
  const from = { u: 4, v: 4 };
  const s = gormSpot(board, units, from)!;
  assert.ok(s, 'a patch is found');
  const cheb = (a: { u: number; v: number }, b: { u: number; v: number }) => Math.max(Math.abs(a.u - b.u), Math.abs(a.v - b.v));
  // (nobody under his footprint, on the board, within reach of where he strikes from)
  assert.ok(units.every((x) => cheb(x, s) > GORM_FOOT), JSON.stringify(s));
  assert.ok(s.u - GORM_FOOT >= 0 && s.u + GORM_FOOT < 8 && s.v - GORM_FOOT >= 0 && s.v + GORM_FOOT < 11);
  assert.ok(cheb(s, from) <= GORM_REACH);
  // (no free patch nearer the foes)
  const dFoe = (p: { u: number; v: number }) => Math.min(...units.filter((x) => x.side === 'foe').map((f) => Math.hypot(f.u - p.u, f.v - p.v)));
  for (let v = 1; v < 10; v++)
    for (let uu = 1; uu < 7; uu++) {
      const p = { u: uu, v };
      if (cheb(p, from) > GORM_REACH || units.some((x) => cheb(x, p) <= GORM_FOOT)) continue;
      assert.ok(dFoe(p) >= dFoe(s) - 1e-9, `${uu},${v} is nearer the foes than ${s.u},${s.v}`);
    }
  // (the fallen do not count)
  assert.deepEqual(gormSpot(board, [...units, u('foe', s.u, s.v, false)], from), s);
  // (a board with someone everywhere: none)
  const crowd = [];
  for (let v = 0; v < 11; v += 2) for (let uu = 0; uu < 8; uu += 2) crowd.push(u('hero', uu, v));
  assert.equal(gormSpot(board, crowd, from), null);
});

test("a call's canvases take in all that the camera shows: Vaelkhar's head, behind the field, is never cut off", () => {
  const W = 393, H = 852;
  assert.deepEqual(canvasBox({ zoom: 1, tx: 0, ty: 0 }, W, H), { x: 0, y: 0, w: W, h: H }, 'unframed: the screen');
  // (foes high on the screen, as the board stands now: the camera slides the field down, and he rises above the page's own top)
  for (const y of [120, 190, 300]) {
    const pts = [{ x: 90, y: y + 90 }, { x: 150, y: y + 60 }, { x: 260, y }, { x: 330, y: y + 40 }];
    const f = vaelkharFrame(pts, W, H);
    const box = canvasBox(f, W, H);
    const hg = headGeo({ x: 220, y: y + 40 }, W, H, y - 40, f);
    const half = (hg.w * HEAD_SHARE) / 2;
    assert.ok(hg.at.y - half >= box.y - 1 && hg.at.y + half <= box.y + box.h, `his head on the canvas, field at ${y}`);
    assert.ok(hg.at.x - half >= box.x - 1 && hg.at.x + half <= box.x + box.w, `and its sides, field at ${y}`);
    const seen = hg.at.y * f.zoom + f.ty;
    assert.ok(seen > 0 && seen < H * 0.5, 'and on the screen');
  }
});
