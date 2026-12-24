// BATTLE-FX's trial (docs/notes/battle-fx-trial.md): the rules its two looks are laid by.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { missileOf } from '../src/render/fxRules';
import { TRIAL_CELLS } from '../src/render/trialFxData';
import { BOLT_CUTS, boltCut, TRIAL_BURN, TRIAL_SCALE, TRIAL_TIME, trialBlow, trialBurst, trialFall, trialFrame, trialIce, trialLanding, trialMissile, type TrialClip } from '../src/render/trialFxRules';

const clips = Object.keys(TRIAL_CELLS) as TrialClip[];

test('the game keeps its own look until a tool asks for another', () => {
  const src = readFileSync('src/render/trialFx.ts', 'utf8');
  assert.match(src, /style: TrialStyle = 'now';/);
  // (nothing in the game itself turns it on)
  for (const f of ['src/main.ts', 'src/settings.ts', 'src/render/fx.ts']) assert.doesNotMatch(readFileSync(f, 'utf8'), /trial\.wear|trial\.style\s*=/, f);
});

test('every clip lies on its sheet, over no other', () => {
  const boxes = clips.map((k) => { const c = TRIAL_CELLS[k]; return [c.x, c.y, c.x + c.w * c.n, c.y + c.h] as const; });
  boxes.forEach(([x0, y0, x1, y1], i) => {
    assert.ok(x0 >= 0 && y0 >= 0 && x1 <= 2048 && y1 <= 2048, clips[i]);
    boxes.forEach(([a0, b0, a1, b1], j) => i === j || assert.ok(x1 <= a0 || a1 <= x0 || y1 <= b0 || b1 <= y0, `${clips[i]} over ${clips[j]}`));
  });
});

test('each clip is quick, runs through its frames once and ends', () => {
  for (const k of clips) {
    const { ms, hold } = TRIAL_TIME[k], n = TRIAL_CELLS[k].n;
    assert.ok(ms <= 800, `${k} is gone inside 0.8 s`);
    assert.ok(hold < n, k);
    assert.equal(trialFrame(k, 0, false), 0);
    assert.equal(trialFrame(k, ms - 1, false), n - 1);
    assert.equal(trialFrame(k, ms, false), null);
    // (reduced motion: one still picture for the same time)
    assert.equal(trialFrame(k, 0, true), hold);
    assert.equal(trialFrame(k, ms - 1, true), hold);
  }
  for (const f of TRIAL_BURN.frames) assert.ok(f < TRIAL_CELLS.fire.n);
});

test('arrows, fire and lightning fly and land as themselves; the rest keep their look', () => {
  assert.equal(trialMissile(missileOf('arrow', 'Archer')), 'arrow');
  assert.equal(trialMissile(missileOf('fire', 'Fire Wizard')), 'ball');
  assert.equal(trialMissile(missileOf('bolt', 'Mage')), 'dart');
  assert.deepEqual([trialLanding(missileOf('arrow', 'Archer'))?.clip, trialLanding(missileOf('fire', 'x'))?.clip, trialLanding(missileOf('bolt', 'x'))?.clip], ['bite', 'fire', 'spark']);
  for (const s of ['holy', 'leaf', 'curse', 'bullet', 'bone'] as const) assert.equal(trialMissile(missileOf(s, 'x')), undefined, s);
  assert.deepEqual([trialBurst('fire'), trialBurst('ice'), trialBurst('lightning'), trialBurst('light')], ['fire', 'frost', 'spark', undefined]);
});

test('a heavy blow is larger than a light one, and neither grows without end', () => {
  assert.ok(trialBlow(0.1, true) > trialBlow(0.1, false));
  assert.ok(trialBlow(5, true) <= 1.15);
});

test('only a fall of flesh is the trial\'s', () => {
  assert.ok(trialFall('blood') && trialFall('thud'));
  for (const k of ['bones', 'burn', 'stone', 'light'] as const) assert.ok(!trialFall(k), k);
});

test('a bolt is cut near the length it runs, and the ice spreads from the middle', () => {
  for (const c of BOLT_CUTS) assert.equal(boltCut(c * TRIAL_SCALE), c);
  assert.equal(boltCut(5000), 384);
  assert.equal(boltCut(1), 96);
  assert.ok(trialIce(0, false).size > trialIce(1, false).size && trialIce(2, false).delay > trialIce(1, false).delay);
  assert.equal(trialIce(2, true).delay, 0);
});
