// MERGE-MARK (docs/notes/merge-mark.md): the Merge button off the hero's face; a ready card wears a rising-star badge and a gold rim breathing
// in step with its match's; a tap on the badge or the card merges the pair after a thread of gold runs between them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inStep, MERGE_AFTER_MS, readyIds, RIM_MS, tapMerge, threadOf, THREAD_MS } from '../src/mergeMarkRules';

test('the cards of a ready pair, and only those, wear the badge and the rim', () => {
  assert.deepEqual([...readyIds([[1, 2], [5, 9]])].sort(), [1, 2, 5, 9]);
  assert.equal(readyIds([]).size, 0, 'none ready: no badge, no glow');
});

test('every ready rim breathes in step, whenever its card was made', () => {
  for (const [a, b] of [[100, 100 + RIM_MS], [37, 37 + RIM_MS * 5], [0, RIM_MS * 3]]) {
    // (a rim made at `a` and one made at `b`, a whole number of beats apart, are at the same point of the beat now)
    const phase = (made: number, now: number) => ((now - made - inStep(made)) % RIM_MS + RIM_MS) % RIM_MS;
    assert.equal(phase(a, 5000), phase(b, 5000));
  }
  const t = 12345;
  // (a delay of -t mod the beat: the rim starts as if it had begun at the page's time 0)
  assert.equal(((t + inStep(t)) % RIM_MS + RIM_MS) % RIM_MS, 0);
  assert.ok(inStep(t) <= 0 && inStep(t) > -RIM_MS);
});

test('a tap on a ready card merges it with its match (the tapped one first); not after a drag, in a fight, under Auto, or with no match', () => {
  const pairs: [number, number][] = [[4, 7]];
  assert.deepEqual(tapMerge(pairs, 7, false, true, false), [7, 4]);
  assert.deepEqual(tapMerge(pairs, 4, false, true, false), [4, 7]);
  assert.equal(tapMerge(pairs, 4, true, true, false), null, 'a drag is not a tap');
  assert.equal(tapMerge(pairs, 4, false, false, false), null, 'only between waves');
  assert.equal(tapMerge(pairs, 4, false, true, true), null, 'not under Auto');
  assert.equal(tapMerge(pairs, 9, false, true, false), null, 'a card with no match does nothing');
});

test('the thread of gold runs from the tapped card to its match, eased, before the merge plays', () => {
  const a = { x: 10, y: 100 };
  const b = { x: 110, y: 100 };
  assert.equal(threadOf(a, b, 0).len, 0);
  assert.equal(threadOf(a, b, 1).len, 100);
  assert.ok(threadOf(a, b, 0.5).len > 50, 'eased out: quick then settling');
  assert.equal(threadOf(a, b).angle, 0);
  assert.ok(Math.abs(threadOf(a, { x: 10, y: 0 }).angle + Math.PI / 2) < 1e-9);
  assert.ok(MERGE_AFTER_MS > THREAD_MS, 'the thread reaches the match before the merge plays');
});

test('the bench cards have no Merge button across the face; the badge sits in the corner; reduced motion stills it all', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  assert.ok(!main.includes("'mergeMark mergeBtn'"), 'the old button is gone');
  assert.match(main, /markReady\(card,/);
  const css = readFileSync('src/mergeMark.css', 'utf8');
  assert.match(css, /\.mergeBadge \{[^}]*top: -6px; right: -6px;/, 'in the top corner, on the frame');
  assert.match(css, /url\(ui\/sweep\/pip\.webp\)/);
  assert.match(css, /url\(ui\/sweep\/star\.webp\)/);
  assert.match(css, /url\(ui\/sweep\/up\.webp\)/);
  const still = css.slice(css.indexOf('prefers-reduced-motion'));
  assert.match(still, /\.mergeReady \{ animation: none;/);
  assert.match(still, /\.mergeBadge \{ animation: none; \}/);
  assert.match(still, /\.mergeSparks \{ display: none; \}/);
  assert.match(readFileSync('build.mjs', 'utf8'), /src\/mergeMark\.css/);
});
