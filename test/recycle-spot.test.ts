// RECYCLE-SPOT (docs/notes/recycle-spot.md; the owner: "The recycle box is in a bad spot. I keep recycling people by accident trying to
// merge."): the zone sits far from the bench, a match in reach always merges, the zone's hit is its drawn circle, and every recycle asks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ZONE, dropOutcome, inZone, recycleAsks, zoneHot, zoneSpot } from '../src/recycleSpotRules';

const zone = zoneSpot(90);

test('the zone is a medallion in the board\'s top-left corner, under the top bar', () => {
  assert.deepEqual(zone, { cx: ZONE.GAP + ZONE.SIZE / 2, cy: 90 + ZONE.GAP + ZONE.SIZE / 2, r: ZONE.SIZE / 2 });
  // (at every phone the bench is at the page's foot: the zone's foot stays in the page's top third)
  for (const h of [780, 852, 915]) assert.ok(zone.cy + zone.r < h / 3);
});

test('a drop near both a match and the zone merges', () => {
  assert.equal(dropOutcome({ mergeOnto: 7, fromBoard: false, finger: { x: zone.cx, y: zone.cy }, zone }), 'merge');
  assert.equal(zoneHot({ mergeOnto: 7, fromBoard: false, finger: { x: zone.cx, y: zone.cy }, zone }), false, 'and the zone stays dark');
});

test('a drop on the zone alone recycles, and that asks first, whatever the hero\'s stars', () => {
  assert.equal(dropOutcome({ mergeOnto: null, fromBoard: false, finger: { x: zone.cx, y: zone.cy }, zone }), 'recycle');
  assert.equal(zoneHot({ mergeOnto: null, fromBoard: false, finger: { x: zone.cx, y: zone.cy }, zone }), true);
  for (const grade of [1, 2, 3, 4]) assert.equal(recycleAsks(grade), true, `a ${grade}-star hero asks`);
});

test('the zone\'s hit is its drawn circle, with no reach beyond it', () => {
  assert.ok(inZone({ x: zone.cx + zone.r - 1, y: zone.cy }, zone));
  assert.ok(!inZone({ x: zone.cx + zone.r + 1, y: zone.cy }, zone));
  // (the circle's box corner is outside the circle)
  assert.ok(!inZone({ x: zone.cx + zone.r - 2, y: zone.cy + zone.r - 2 }, zone));
  assert.ok(!inZone({ x: zone.cx, y: zone.cy }, null), 'no zone while nothing is held');
  assert.equal(dropOutcome({ mergeOnto: null, fromBoard: false, finger: { x: zone.cx + zone.r + 4, y: zone.cy }, zone }), 'other');
});

test('a hero picked up from the board is never recycled by a drop', () => {
  assert.equal(dropOutcome({ mergeOnto: null, fromBoard: true, finger: { x: zone.cx, y: zone.cy }, zone }), 'other');
});

test('the page: the zone is out of the bench, the drop asks the rules, and every recycle asks', () => {
  const html = readFileSync('src/index.html', 'utf8');
  const bench = html.slice(html.indexOf('<div id="benchWrap">'), html.indexOf('</div></div>', html.indexOf('<div id="benchWrap">')) + 12);
  assert.ok(!bench.includes('recycleZone'), 'not inside the bench');
  assert.ok(html.includes('<div id="recycleZone" hidden>'));
  const main = readFileSync('src/main.ts', 'utf8');
  assert.ok(main.includes("const out = dropOutcome({ mergeOnto: onto"));
  assert.ok(main.includes('if (!recycleAsks(h.grade)) return this.recycleHero(h.id, card);'));
  assert.ok(!/if \(h\.grade < 2\) return this\.recycleHero/.test(main));
});

test('hidden is hidden in the deploy phase too: no medallion shows with no hero held', () => {
  const sheet = readFileSync('src/recycleSpot.css', 'utf8');
  // (the deploy phase's rule names the zone as `body[data-phase='deploy'] #recycleZone`; a bare `#recycleZone[hidden]` lost to it)
  assert.match(sheet, /body\[data-phase='deploy'\] #recycleZone\[hidden\], #recycleZone\[hidden\] \{ display: none; \}/);
});
