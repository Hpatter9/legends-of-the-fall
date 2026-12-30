// BATTLE-FX (docs/notes/battle-fx.md): the rules the painted battle effects are laid by, and their sheet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ELEMENTS, missileOf } from '../src/render/fxRules';
import { HAZARD_LOOKS } from '../src/render/hazardLooks';
import { TRAP_LOOKS } from '../src/render/trapLooks';
import { BRUSH_CELLS } from '../src/render/brushFxData';
import { HEAVY_CELLS } from '../src/render/heavyFxData';
import { CLIP_CELLS, BOLT_CUTS, boltCut, BRUSH_BURN, BRUSH_SCALE, BRUSH_TIME, brushBlow, brushBurst, brushFall, brushFrame, brushIce, brushLanding, brushLoops, brushMissile, BURST_STANDS, strokeWith, gatherOf, GATHER_TINT, type BrushClip } from '../src/render/brushFxRules';

/** A webp's size, from its header. */
function webpSize(path: string): [number, number] {
  const b = readFileSync(path);
  assert.equal(b.toString('latin1', 12, 16), 'VP8X', path);
  return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
}

const clips = Object.keys(CLIP_CELLS) as BrushClip[];

test('every frame lies on its sheet, over no other, and within its own cell', () => {
  for (const [cells, name, half, most] of [[BRUSH_CELLS, 'brush', 'half', 3900], [HEAVY_CELLS, 'heavy', 'heavy-half', 1600]] as const) {
    const [W, H] = webpSize(`src/art/fx/brush/${name}.webp`);
    // (well inside what any phone's graphics card takes, 4096, and smaller in memory than the old sheets it has replaced)
    assert.ok(W <= 2048 && H <= most, `${name} ${W}x${H}`);
    assert.deepEqual(webpSize(`src/art/fx/brush/${half}.webp`), [W / 2, H / 2], 'the half copy keeps every frame in its place');
    const own = Object.keys(cells) as BrushClip[];
    const boxes = own.flatMap((k) => CLIP_CELLS[k].at.map((a, i) => ({ k: `${k} ${i}`, c: CLIP_CELLS[k], a })));
    for (const { k, c, a: [x, y, w, h, ox, oy] } of boxes) {
      assert.ok(x >= 0 && y >= 0 && x + w <= W && y + h <= H, k);
      assert.ok(ox >= 0 && oy >= 0 && ox + w <= c.w && oy + h <= c.h, k);
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const [a, b] = [boxes[i].a, boxes[j].a];
      assert.ok(a[0] + a[2] <= b[0] || b[0] + b[2] <= a[0] || a[1] + a[3] <= b[1] || b[1] + b[3] <= a[1], `${boxes[i].k} over ${boxes[j].k}`);
    }
    for (const k of own) assert.equal(CLIP_CELLS[k].at.length, CLIP_CELLS[k].n, k);
  }
});

test('the sheet plays offline, is kept ready for a fight and rests at the camp', () => {
  assert.match(readFileSync('build.mjs', 'utf8'), /for \(const f of \['brush\.webp', 'half\.webp'\]\)[^]{0,120}SPELL_ART_FILES\.push\(`fx\/brush\/\$\{f\}`\);/);
  const src = readFileSync('src/render/brushFx.ts', 'utf8');
  assert.match(src, /keepReady\(ID, source\);/);
  assert.match(src, /canRest\(ID, source, file, img\);/);
});

test('no blow washes the whole screen white', () => {
  assert.doesNotMatch(readFileSync('src/render/fx.ts', 'utf8'), /flashLayer|this\.flash\(/);
});

test('every hazard and trap goes off in a painted clip, and a gathering is behind the body and never a blink', () => {
  for (const [k, look] of [...Object.entries(HAZARD_LOOKS), ...Object.entries(TRAP_LOOKS)]) for (const g of look.go) assert.ok(g.clip in CLIP_CELLS && g.size > 0 && g.size <= 1.1, `${k}: ${g.clip}`);
  for (const k of Object.keys(HAZARD_LOOKS)) assert.ok(HAZARD_LOOKS[k as keyof typeof HAZARD_LOOKS].go.length, k);
  assert.deepEqual(Object.keys(GATHER_TINT).sort(), [...ELEMENTS].sort());
  assert.ok(gatherOf(50, false).ms >= 300 && gatherOf(9000, false).ms <= 1500 && gatherOf(700, false).ms === 700);
  assert.ok(gatherOf(700, true).size > gatherOf(700, false).size);
  assert.match(readFileSync('src/render/fx.ts', 'utf8'), /const under = this\.underAt\(by\.underLayer\(\), this\.lows\);/);
});

test('each clip is quick, runs through its frames once and ends', () => {
  for (const k of clips.filter((c) => !brushLoops(c))) {
    const { ms, hold } = BRUSH_TIME[k], n = CLIP_CELLS[k].n;
    assert.ok(ms <= 900, `${k} is gone inside 0.9 s`);
    assert.ok(hold < n, k);
    assert.equal(brushFrame(k, 0, false), 0);
    assert.equal(brushFrame(k, ms - 1, false), n - 1);
    assert.equal(brushFrame(k, ms, false), null);
    // (reduced motion: one still picture for the same time)
    assert.equal(brushFrame(k, 0, true), hold);
    assert.equal(brushFrame(k, ms - 1, true), hold);
  }
  for (const f of BRUSH_BURN.frames) assert.ok(f < CLIP_CELLS.fire.n);
});

test('each element flies, lands and bursts as itself', () => {
  assert.equal(brushMissile(missileOf('arrow', 'Archer')), 'arrow');
  const as = { fire: 'ball', bolt: 'dart', holy: 'ray', leaf: 'leaf', curse: 'shade' } as const;
  for (const [shot, clip] of Object.entries(as)) assert.equal(brushMissile(missileOf(shot as keyof typeof as, 'x')), clip, shot);
  assert.equal(brushMissile(missileOf('bolt', 'Gorgon')), 'spit');
  for (const s of ['bullet', 'bone'] as const) assert.equal(brushMissile(missileOf(s, 'x')), undefined, s);
  // (ten elements, ten bursts, no two the same; a shot lands as its element's burst, smaller than a skill's)
  assert.equal(new Set(ELEMENTS.map(brushBurst)).size, ELEMENTS.length);
  for (const s of ['fire', 'holy', 'leaf', 'curse'] as const) {
    const land = brushLanding(missileOf(s, 'x'))!;
    assert.equal(land.clip, brushBurst(missileOf(s, 'x').el));
    assert.ok(land.size < 0.8, s);
  }
  assert.deepEqual(ELEMENTS.filter(strokeWith).sort(), ['blood', 'wind']);
  for (const c of BURST_STANDS) assert.ok(CLIP_CELLS[c].ay > 0.8, `${c} stands on its foot`);
});

test('a cast that strikes no one keeps its own show, and so does an ultimate', () => {
  const src = readFileSync('src/render/fx.ts', 'utf8');
  assert.match(src, /!burstOver\(skillElement\(name\)\) \|\| mends \|\| \(strikes && \(!defOf\(by\)\.shot \|\| ultKeyOf\(by\) !== name\)\)/);
  assert.match(src, /if \(ultKeyOf\(by\) === cast\) return own && this\.slash\(/);
});

test('a heavy blow is larger than a light one, and neither grows without end', () => {
  assert.ok(brushBlow(0.1, true) > brushBlow(0.1, false));
  assert.ok(brushBlow(5, true) <= 1.15);
});

test('each kind falls in its own stuff: dust, bones, fire, stone, and a hero in light', () => {
  assert.deepEqual([brushFall('blood'), brushFall('thud'), brushFall('bones')], ['death', 'death', 'bones']);
  assert.deepEqual([brushFall('burn'), brushFall('stone'), brushFall('light')], ['fallBurn', 'fallStone', 'fallLight']);
});

test('a bolt is cut near the length it runs, and the ice spreads from the middle', () => {
  for (const c of BOLT_CUTS) assert.equal(boltCut(c * BRUSH_SCALE), c);
  assert.equal(boltCut(5000), 384);
  assert.equal(boltCut(1), 96);
  const at = (steps: number, still = false, saver = false) => brushIce(steps, still, saver);
  assert.ok(at(0)!.size > at(1)!.size && at(2)!.delay > at(1)!.delay);
  // (the battery saver leaves out the corners; reduced motion stands the middle's alone, at once)
  assert.ok(at(1, false, true) && !at(2, false, true));
  assert.ok(at(0, true)!.delay === 0 && !at(1, true));
});
