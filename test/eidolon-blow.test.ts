// EIDOLON-RESTAGE (docs/notes/eidolon-restage.md): the blow a call's film comes back to: its length and its beats, the camera (every foe struck
// held, and the fight's own frame again before the light), the throw, the numbers' places, and a creature of today's calls never left standing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hasHands, healedAt, blowOf, chainsAt, handsAt, sunkAt, BLOWS, blowMs, chainOrder, leaps, quakeAt, slabTilt, stoneAt, throwTo, WEB_MS, LEAST, camAt, camFrame, camOn, darkAt, flown, heldAt, layNumbers, passedAt, takenAt, thrownAt, type P } from '../src/eidolonBlowRules';
import { SHADOW_FILMS } from '../src/eidolonShadowRules';
import { CALL_OVER_MS } from '../src/eidolonRules';
import { LEAVE_AFTER_MS, LEAVE_FADE_MS } from '../src/eidolonEpicRules';
import { FOES as FOE_LIST } from '../src/sim/foes';

const PHONES: [number, number][] = [[360, 780], [393, 852], [412, 915]];
const FOES: Record<string, [number, number][]> = {
  'a knot, near': [[0.4, 0.42], [0.46, 0.44], [0.43, 0.46]],
  'a crowd across the field': [[0.1, 0.25], [0.5, 0.2], [0.95, 0.24], [0.3, 0.45], [0.75, 0.48]],
  'one alone, far off': [[0.92, 0.16]],
};
const beats = BLOWS.askel.beats;

test('every Eidolon with a film has its blow, about 2.2 seconds of it, its numbers there long enough to read', () => {
  for (const id of Object.keys(SHADOW_FILMS)) assert.ok(id in BLOWS, id);
  for (const id of Object.keys(BLOWS)) {
    const b = BLOWS[id].beats;
    assert.ok(b.END >= 1600 && b.END <= 2300);
    assert.equal(blowMs(id, true), blowOf(id, true).beats.END);
    // (the owner's: Vaelkhar's whole call has 0.8 s more, his chains and the hauling down to be seen; no other's)
    assert.equal(blowOf(id, true).beats.END - b.END, id === 'vaelkhar' ? 800 : 0);
    assert.equal(BLOWS[id].sounds.length, BLOWS[id].hits.length);
    assert.ok(BLOWS[id].hits.every((h) => h <= b.SPENT));
    const run = [0, b.OPEN, b.SPENT, b.PASSED, b.BACK, b.LIGHT, b.END];
    for (let i = 1; i < run.length; i++) assert.ok(run[i] > run[i - 1]);
    // (the numbers can be read: from the river's passing to the camera's going back)
    assert.ok(b.BACK - b.PASSED >= 250);
  }
});

test('the camera holds every foe struck, or the thickest knot of them where they stand too wide, and has given the fight its frame back by the end', () => {
  for (const [W, H] of PHONES)
    for (const [name, shares] of Object.entries(FOES)) {
      const foes: P[] = shares.map(([x, y]) => ({ x: x * W, y: y * H }));
      const on = camOn(foes, 1.2, W, H);
      for (const t of [0, beats.HOLD, beats.PASSED]) {
        const f = camFrame(camAt(on, beats, t, W, H), W, H);
        const held = foes.filter((p) => {
          const x = p.x * f.zoom + f.tx, y = p.y * f.zoom + f.ty;
          return x > 0 && x < W && y > H * 0.1 && y < H * 0.8;
        });
        assert.ok(f.zoom >= LEAST, 'never so far back that they are specks');
        assert.ok(held.length >= (name.startsWith('a crowd') ? 2 : foes.length), `${name} ${W} at ${t}: ${held.length} held`);
      }
      const f = camFrame(camAt(on, beats, beats.END, W, H), W, H);
      assert.ok(Math.abs(f.zoom - 1) < 1e-6 && Math.abs(f.tx) < 0.01 && Math.abs(f.ty) < 0.01);
    }
  assert.equal(darkAt(beats, 0), 1);
  assert.equal(darkAt(beats, beats.LIGHT), 1);
  assert.equal(darkAt(beats, beats.END), 0);
});

test('the fire takes them left to right as the picture tears, and leaves them left to right', () => {
  const W = 393;
  for (const of of [takenAt, passedAt]) assert.ok(of(beats, 40, W) < of(beats, 200, W) && of(beats, 200, W) < of(beats, 380, W));
  assert.ok(takenAt(beats, W, W) < beats.OPEN);
  assert.ok(passedAt(beats, 0, W) >= beats.SPENT && passedAt(beats, W, W) <= beats.PASSED);
});

test('the held beat stands still and is made up nowhere: a foe hangs in the air through it', () => {
  assert.equal(heldAt(beats, beats.HOLD + 50), beats.HOLD);
  assert.equal(heldAt(beats, beats.END), beats.END);
  const before = flown(beats, beats.HOLD, 100);
  assert.equal(flown(beats, beats.HOLD + beats.HOLD_MS, 100), before);
  assert.equal(flown(beats, beats.HOLD + beats.HOLD_MS + 40, 100), before + 40);
});

test('a foe left standing is back on its tile; one felled lies where it was thrown', () => {
  const back = thrownAt(1200, false);
  assert.ok(Math.abs(back.x) < 1e-9 && Math.abs(back.lift) < 1e-9 && Math.abs(back.rot) < 1e-9);
  assert.equal(thrownAt(1200, true).x, 1);
  assert.ok(thrownAt(260, true).lift > 0.9);
  assert.deepEqual(thrownAt(0, true), { x: 0, lift: 0, rot: 0 });
});

test('the bolt goes to each of them once, the nearest next, then round again and again, sooner each time, with no lull before the great strike', () => {
  const at = [{ x: 300, y: 200 }, { x: 40, y: 100 }, { x: 80, y: 140 }, { x: 200, y: 210 }];
  assert.deepEqual(chainOrder(at), [1, 2, 3, 0]);
  assert.deepEqual(chainOrder([]), []);
  const b = BLOWS.voltara.beats;
  assert.deepEqual(leaps(b, 0), []);
  for (const n of [1, 2, 4, 8, 14]) {
    const l = leaps(b, n);
    assert.equal(l[0].at, b.OPEN);
    assert.equal(new Set(l.map((x) => x.n)).size, n, 'every one of them is reached');
    for (let i = 2; i < l.length; i++) assert.ok(l[i].at - l[i - 1].at <= l[i - 1].at - l[i - 2].at + 1e-9);
    assert.ok(b.SPENT - WEB_MS - l[l.length - 1].at < 60 && l[1].at - l[0].at <= 125);
  }
});

test("Gorm's blow is one: the ring goes outwards, every slab comes down and lies still, every stone rolls to a stop, all before the camera goes back", () => {
  const b = BLOWS.gorm.beats;
  assert.equal(BLOWS.gorm.hits.length, 1);
  // (the mountain is down before its beat is held, and the held beat is over before a number shows)
  assert.ok(b.SPENT <= b.HOLD && b.HOLD_MS > 0);
  const free = b.BACK - b.SPENT - b.HOLD_MS;
  for (let d = 0; d < 4; d++) {
    assert.ok(quakeAt(d + 1) > quakeAt(d));
    assert.deepEqual(slabTilt(0, d), { tilt: 0, lift: 0 });
    const up = slabTilt(140, d), still = slabTilt(free - quakeAt(d), d);
    assert.ok(up.tilt > still.tilt * 3 && up.lift > 0.1);
    assert.ok(still.lift < 1e-9);
    assert.deepEqual(slabTilt(free + 500, d), still);
    if (d) assert.ok(up.tilt < slabTilt(140, d - 1).tilt, 'the nearer the steeper');
  }
  for (const slow of [0.6, 1.2]) {
    let out = 0;
    for (let ms = 0; ms <= free; ms += 20) {
      const s = stoneAt(ms, slow);
      assert.ok(s.out >= out && s.out <= 1 && s.up >= 0);
      out = s.out;
    }
    assert.ok(stoneAt(free, slow).out > 0.99 && stoneAt(free, slow).up === 0);
  }
});

test('the mountain lands on the board close on its blow in the film, and none is thrown off the screen', () => {
  const f = SHADOW_FILMS.gorm.full;
  const blow = f.cues.find(([, cue]) => cue === 'bossImpact')![0];
  const gap = f.ms - blow + BLOWS.gorm.beats.SPENT;
  assert.ok(gap > 600 && gap < 850, `${gap}`);
  for (const [W] of PHONES)
    for (const x of [-20, 10, 60, W / 2, W - 20, W + 30])
      for (const out of [-58, 58]) {
        const to = x + throwTo(x, out, 48, W);
        assert.ok(to >= 48 && to <= W - 48);
      }
  assert.equal(throwTo(200, 58, 48, 393), 58);
});

test('no number lies on another, and all are on the screen', () => {
  for (const [W, H] of PHONES)
    for (const n of [1, 2, 5, 8]) {
      const h = 44;
      const spots = Array.from({ length: n }, (_, i) => ({ x: W * (0.5 + 0.06 * ((i * 7) % 5) + 0.3 * (i % 2)), y: H * (0.4 + 0.01 * i), w: 70 + 26 * (i % 3) }));
      const at = layNumbers(spots, h, W, H * 0.1);
      at.forEach((p, i) => {
        assert.ok(p.x - spots[i].w / 2 >= 0 && p.x + spots[i].w / 2 <= W && p.y - h >= H * 0.1);
        for (let j = 0; j < i; j++) assert.ok(Math.abs(p.x - at[j].x) >= (spots[i].w + spots[j].w) / 2 || Math.abs(p.y - at[j].y) >= h, `${n} on ${W}: ${i} on ${j}`);
      });
    }
});

test("the Black Sun, whole and short: his chains come up under one, three, then all, are tight before he hauls; who falls is known by then; each is hauled down, its hands last, and the tear closed before the numbers", () => {
  const mid = { x: 200, y: 300 };
  for (const full of [true, false]) {
    const spec = blowOf('vaelkhar', full), b = spec.beats, e = spec.eclipse!;
    for (const n of [1, 2, 4, 9]) {
      const at = chainsAt(Array.from({ length: n }, (_, i) => ({ x: 200 + 37 * ((i * 5) % 7) - 90, y: 300 + 20 * (i % 4) })), mid, e);
      assert.equal(at.filter((t) => t === e.CHAINS[0]).length, 1);
      assert.equal(at.filter((t) => t === e.CHAINS[1]).length, Math.min(3, n - 1));
      assert.ok(at.every((t) => t + 120 <= e.TIGHT));
    }
    assert.deepEqual(chainsAt([], mid, e), []);
    assert.ok(spec.hits[1] < e.DRAG && e.TIGHT < b.HOLD && b.HOLD + b.HOLD_MS <= e.DRAG && e.GONE < e.SEAL && e.SEAL <= e.BLOW && e.BLOW === b.SPENT && e.DAY < b.PASSED);
    assert.equal(spec.sounds.length, spec.hits.length);
    const run = [0, b.OPEN, b.SPENT, b.PASSED, b.BACK, b.LIGHT, b.END];
    for (let i = 1; i < run.length; i++) assert.ok(run[i] > run[i - 1]);
    let was = 0;
    for (let t = e.DRAG; t <= e.GONE; t += 5) {
      const d = sunkAt(t, e);
      assert.ok(d >= was && d <= 1);
      was = d;
    }
    assert.equal(sunkAt(e.DRAG, e), 0);
    assert.ok(sunkAt(e.DRAG + 0.85 * (e.GONE - e.DRAG), e) === 1 && handsAt(e.DRAG + 0.85 * (e.GONE - e.DRAG), e) < 0.2 && handsAt(e.GONE, e) === 1);
  }
  // (whole, each catch is a beat that can be counted, and the hauling is more than half a second)
  const w = blowOf('vaelkhar', true).eclipse!;
  assert.ok(w.CHAINS[1] - w.CHAINS[0] >= 200 && w.CHAINS[2] - w.CHAINS[1] >= 200 && w.GONE - w.DRAG >= 600);
});

test("today's creatures are gone before the result of a fight their strike ended", () => {
  assert.ok(LEAVE_AFTER_MS + LEAVE_FADE_MS < CALL_OVER_MS);
});

// EIDOLON-JOIN (docs/notes/eidolon-restage.md, "The join"): what must not come back on to the frame the board returns on.
test('the cut asks the page nothing that would have it laid out, and puts off what can wait', () => {
  const call = readFileSync('src/eidolonCall.ts', 'utf8');
  const drop = call.slice(call.indexOf('  private dropFilm('), call.indexOf("  /** The board's middle on the page. */"));
  assert.match(drop, /style\.visibility = 'hidden'/);
  assert.match(drop, /setTimeout\(\(\) => \{\s+v\.removeAttribute\('src'\);\s+v\.load\(\);\s+\}, FILM_SHUT_MS\)/);
  assert.doesNotMatch(drop, /v\.remove\(\)|display/, 'taken out of the page or its layout, it has the page laid out again');
  assert.match(call, /private pass\([^)]*\): void \{[^}]*?if \(p\.asFilm\) return;/);
  const view = readFileSync('src/render/blowView.ts', 'utf8');
  assert.equal(view.match(/innerWidth/g)?.length, 1, "the screen's size is kept (`screenSize`)");
  assert.doesNotMatch(view.slice(view.indexOf('  constructor(private e: BlowEnv)'), view.indexOf('  /** A hit of the strike has landed')), /this\.lay\(\)/, 'the numbers are laid a few frames on');
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /this\.eid\?\.staged \? this\.canvasBox\(\)/);
  assert.match(main, /if \(this\.eid\.staged\) this\.oweRefresh = 4;/);
});

test("no foe's number is due before the numbers are laid", () => {
  const at = Number(/const LAY_AT = (\d+)/.exec(readFileSync('src/render/blowView.ts', 'utf8'))![1]);
  // (the soonest each element shows one: fire as the stream passes, ice as the first bursts, the dawn as the first burns, lightning after its held beat)
  assert.ok(at <= 100);
  assert.ok(BLOWS.voltara.beats.HOLD + BLOWS.voltara.beats.HOLD_MS + 90 > at + 200);
});

test('no large sheet goes to the graphics card under the blow: the ailments\' is ready before the fight, and none goes up while a show is on', () => {
  assert.match(readFileSync('src/render/statusArt.ts', 'utf8'), /keepReady\('status-atlas', base\.source\)/);
  assert.match(readFileSync('src/main.ts', 'utf8'), /readyStep\(this\.app\.renderer, b\.phase === 'fight' \|\| this\.eid\.playing \|\| !!this\.ultm\.queue\.current, true/);
});

test("Aurelan's light comes down on each hero he has mended once the camera is on its way back to them, and all of it soon after the fight goes on", () => {
  const b = BLOWS.aurelan.beats;
  for (const of of [1, 3, 5, 6]) {
    const at = Array.from({ length: of }, (_, i) => healedAt(i, of, b));
    for (let i = 1; i < of; i++) assert.ok(at[i] > at[i - 1], 'one after another');
    assert.ok(at[0] >= b.BACK && at[of - 1] <= b.END + 60, `${at}`);
  }
});

test('only a foe with hands reaches up out of the tear: no werewolf, golem or great beast', () => {
  for (const def of ['wolfBlack', 'packWhite', 'alphaWolf', 'stoneGolem', 'sapphireColossus', 'forgeTitan', 'nineTails', 'boarKing', 'vaelkharKing']) assert.equal(hasHands(def), false, def);
  for (const def of ['orcGrunt', 'boneVolley', 'imp', 'minotaur1', 'yokaiMonk', 'lichKing', 'voltaraGoddess']) assert.equal(hasHands(def), true, def);
  for (const def of ['wolfBlack', 'sapphireColossus', 'orcGrunt', 'voltaraGoddess']) assert.ok(FOE_LIST[def], `${def} is a foe of the game`);
});
