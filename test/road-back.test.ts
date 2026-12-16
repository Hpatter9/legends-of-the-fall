// ROAD-BACK (docs/notes/road-back.md): "‹ Back" from the road page returns to where it was opened (the Overlook). The owner: "Clicked the
// Long Road, then clicked Back. It put me back into the last battle I did, at the very end, and I wasn't able to back out."
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { roadBack } from '../src/roadRules';

test('Back from the road page opens the home screen again whenever it is hidden; a way on picked is not a Back', () => {
  // (opened from the home screen, which hid itself as it handed over: Back brings it back, never the last fight's board behind it)
  assert.equal(roadBack(false, false), 'home');
  // (opened over the home screen still showing (the road's opening notice): it is simply there again)
  assert.equal(roadBack(false, true), 'stay');
  // (carry on, a waystone, the beginning: the run or the War Council takes the page over)
  assert.equal(roadBack(true, false), 'none');
  assert.equal(roadBack(true, true), 'none');
});

test('the page wires its road page by the rule: its close opens the home screen when it is hidden', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  const open = main.slice(main.indexOf('private openRoad(): void {'), main.indexOf('private setOutOnRoad('));
  assert.match(open, /onClose: \(\) => \{\s*if \(roadBack\(false, !\$\('home'\)\.hidden\) === 'home'\) this\.home\.open\(\);/);
  // (the old close that did nothing, which left the player on the ended fight, is gone)
  assert.ok(!open.includes('onClose: () => undefined'));
  // (and the page itself calls the close only when no way on was picked)
  const view = readFileSync('src/roadView.ts', 'utf8');
  assert.match(view, /if \(!picked\) hooks\.onClose\(\);/);
});
