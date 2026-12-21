// SPEED-LOCK (docs/notes/speed-lock-quest-wait.md): the faster fight speeds are shut until 7 army stars; then ×2 opens, told once; ×3 keeps
// its rule and is never open while ×2 is shut; an old save with the stars has it open and is told nothing; one that had picked ×2 with
// fewer stars fights at ×1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARMIES, totalStars } from '../src/sim/armies';
import { loadMeta, saveMeta, startedMeta, type Meta } from '../src/sim/meta';
import { maxSpeed, startAuto } from '../src/sim/autoReplay';
import { FAST_LINE, FAST_STARS, fastLockLine, fastOpen, fastStarsToGo, settleFast, tellFast } from '../src/sim/speedLock';

/** A save with `n` army stars, won on Normal an army at a time (three at most each), every army touched cleared once. */
function withStars(n: number): Meta {
  const m = startedMeta(1);
  let left = n;
  for (const a of ARMIES) {
    if (left <= 0) break;
    const got = Math.min(3, left);
    m.armies[a.id] = { best: a.waves.length, won: a.waves.length, clears: 1, stars: {}, met: { 0: (1 << got) - 1 } };
    left -= got;
  }
  assert.equal(totalStars(m), n, 'the stars were given');
  return m;
}
const store = () => {
  const kept = new Map<string, string>();
  return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
};

test('the gate: ×1 alone under seven army stars, ×2 from seven', () => {
  assert.equal(FAST_STARS, 7);
  for (let n = 0; n <= 9; n++) {
    const m = withStars(n);
    assert.equal(fastOpen(m), n >= 7, `${n} stars`);
    assert.equal(fastStarsToGo(m), Math.max(0, 7 - n));
    // (an army not yet fought, so ×3's own rule does not come into it)
    assert.equal(maxSpeed(m, ARMIES.at(-1)!.id, 0, false), n >= 7 ? 2 : 1, `${n} stars`);
    assert.equal(maxSpeed(m, undefined, 0, false), n >= 7 ? 2 : 1);
  }
  assert.equal(fastLockLine(withStars(3)), 'Faster fights open at 7 army stars (you have 3)');
});

test('×3 keeps its rule, and is never open while ×2 is shut', () => {
  const few = withStars(6);
  const first = ARMIES[0].id;
  // (a tier cleared, and an auto-replay of it: ×3's rule is met, but the stars are not)
  assert.equal(maxSpeed(few, first, 0, false), 1);
  assert.ok(startAuto(few, first, 0, 1), 'auto-replay itself is not shut');
  assert.equal(maxSpeed(few, first, 0, true), 1, 'an auto-replay respects the lock');
  const m = withStars(7);
  assert.equal(maxSpeed(m, first, 0, false), 3, 'a tier cleared');
  assert.equal(maxSpeed(m, first, 1, false), 2, 'a tier not cleared');
  assert.equal(maxSpeed(m, ARMIES.at(-1)!.id, 0, true), 3, 'an auto-replay');
});

test('the notice: told once, as the stars open it', () => {
  const m = withStars(6);
  assert.deepEqual(tellFast(m), [], 'shut: nothing to tell');
  assert.ok(!m.fastTold);
  m.armies[ARMIES[2].id] = { best: 1, won: 1, clears: 0, stars: {}, met: { 0: 1 } };
  assert.equal(totalStars(m), 7);
  assert.deepEqual(tellFast(m), [FAST_LINE]);
  assert.equal(m.fastTold, true);
  assert.deepEqual(tellFast(m), [], 'once');
  // (kept through a save and a load)
  const io = store();
  saveMeta(m, io as unknown as Storage);
  assert.deepEqual(tellFast(loadMeta(1, io)), []);
});

test('old saves: one with the stars already has it open and is told nothing; one without is told when it wins them', () => {
  const io = store();
  const rich = withStars(12);
  assert.equal(rich.fastTold, undefined, 'a save from before the lock');
  saveMeta(rich, io as unknown as Storage);
  const back = loadMeta(1, io);
  assert.ok(fastOpen(back));
  assert.equal(back.fastTold, true);
  assert.deepEqual(tellFast(back), [], 'no notice');

  const poor = withStars(4);
  saveMeta(poor, io as unknown as Storage);
  const young = loadMeta(1, io);
  assert.equal(young.fastTold, false);
  assert.equal(maxSpeed(young, ARMIES[0].id, 0, false), 1, 'a save that had ×2 fights at ×1');
  young.armies[ARMIES[2].id] = { best: 1, won: 1, clears: 0, stars: {}, met: { 0: 7 } };
  assert.deepEqual(tellFast(young), [FAST_LINE]);

  // (a stored value that is not a yes or no is settled by the stars)
  const odd = withStars(8);
  (odd as unknown as { fastTold: unknown }).fastTold = 'yes';
  settleFast(odd);
  assert.equal(odd.fastTold, true);
});

test('the page: every speed is held to the lock, a picked ×2 drops to ×1, and the shut button says why with the painted lock', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  // (the one place the speed is set holds it to the fastest allowed, so a remembered ×2 is ×1 under the stars)
  assert.match(main, /this\.speed = Math\.min\(n, this\.fastest\(\)\) as 1 \| 2 \| 3;/);
  assert.match(main, /return maxSpeed\(this\.meta, armyOfRun\(this\.run\)\?\.id, tierOfRun\(this\.run\), !!this\.auto\);/);
  assert.equal(main.match(/this\.speed = /g)!.length, 1, 'nothing else sets the speed');
  assert.match(main, /if \(!fastOpen\(this\.meta\)\) \{[^}]*toastLines\(\[fastLockLine\(this\.meta\)\]\);[^}]*return;\s*\}/s);
  assert.match(main, /toggleAttribute\('data-locked', locked\)/);
  const css = readFileSync('src/paintedButtons.css', 'utf8');
  assert.match(css, /#top #speed\[data-locked\]::after \{[^}]*ui\/sweep\/lock\.webp/s);
  // (no emoji stands in for the lock)
  assert.doesNotMatch(readFileSync('src/sim/speedLock.ts', 'utf8'), /🔒/);
});
