// FIX-FIRST-HOUR (docs/notes/fix-first-hour.md): a brand-new player's first hour and offline play, the bugs found by playing a fresh save
// by touch and by cutting the network: the tutorial's hand never points at a tile hidden behind the king; the first rune's card waits until
// the guided run's marks let the rune be dragged; the page asks only for the raven paintings the build found; and every file the build
// writes for the page is in the service worker's list.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { KING_FIELD_H, kingCover } from '../src/kingFieldRules';
import { RUN_ORDER, runeCardWaits, runPartOn, type FirstSteps } from '../src/firstStepsRules';
import { RAVEN_ART, ravenArtToLoad } from '../src/heroHorizonRules';

describe('FIX-FIRST-HOUR: the tutorial\'s tile', () => {
  it('the king covers the tiles straight behind the feet, and none to the side or beyond the crown', () => {
    const c = kingCover(100, 200);
    const inside = (x: number, y: number) => x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h;
    assert.ok(inside(100, 200 - KING_FIELD_H * 0.3), 'a tile a third of the king\'s height behind the feet is hidden');
    assert.ok(inside(100, 200 - KING_FIELD_H), 'so is one behind the crown');
    assert.ok(!inside(100 + KING_FIELD_H, 200 - KING_FIELD_H * 0.3), 'a tile a king\'s height to the side is clear');
    assert.ok(!inside(100, 200 - KING_FIELD_H * 1.5), 'and one well beyond the crown');
  });
  it('the page leaves a tile behind the king out, as it does one behind a hero', () => {
    const main = readFileSync('src/main.ts', 'utf8');
    const spot = main.slice(main.indexOf('private coachSpot()'), main.indexOf('private coachLone()'));
    assert.match(spot, /kingCover\(feet\.x, feet\.y\)/);
    assert.match(spot, /bodies\.push\(/);
  });
});

describe('FIX-FIRST-HOUR: the first rune\'s card', () => {
  const fs = (done: string[], more: Partial<FirstSteps> = {}): FirstSteps => ({ done, ...more }) as FirstSteps;
  it('waits while the guided run still has marks to show', () => {
    const early = fs(['hire', 'place', 'hire2', 'place2', 'fight']);
    assert.ok(runPartOn(early));
    assert.equal(runeCardWaits(early, false, 1), true, 'the second wave\'s deploy: the marks hold the screen');
  });
  it('comes once the last mark is done, the run has ended, or the tutorial is skipped', () => {
    assert.equal(runeCardWaits(fs([...RUN_ORDER]), false, 1), false);
    assert.equal(runeCardWaits(fs(['hire'], { ran: true }), false, 1), false);
    assert.equal(runeCardWaits(fs([], { off: true }), false, 1), false);
    assert.equal(runeCardWaits(undefined, false, 1), false);
  });
  it('has nothing to wait for with no rune, or once told', () => {
    assert.equal(runeCardWaits(fs([]), false, 0), false);
    assert.equal(runeCardWaits(fs([]), true, 2), false);
  });
});

describe('FIX-FIRST-HOUR: the raven paintings', () => {
  it('none is asked for until the build has found it', () => {
    assert.deepEqual(ravenArtToLoad([]), {});
  });
  it('each found is asked for by its served path', () => {
    assert.deepEqual(ravenArtToLoad(['raven-fly', 'campfire-far', 'something-else']), { fly: 'ravens/raven-fly.webp', fire: 'ravens/campfire-far.webp' });
    assert.equal(Object.keys(ravenArtToLoad(Object.values(RAVEN_ART))).length, 4);
  });
  it('the build tells the page which are in, copies them and lists them for offline play', () => {
    const build = readFileSync('build.mjs', 'utf8');
    assert.match(build, /__RAVEN_ART__: JSON\.stringify\(RAVEN_ART\)/);
    assert.match(build, /UI_FILES\.push\(`ravens\/\$\{f\}\.webp`\)/);
    assert.doesNotMatch(readFileSync('src/heroField.ts', 'utf8'), /loadImage\('ravens\//, 'no painting asked for by a fixed name');
  });
});
