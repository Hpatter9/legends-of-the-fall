// ULT-BAR (docs/notes/ult-bar.md): the ultimate's gauge builds its glow near full, flares once as it fills (or as Auto fires it), never twice
// for one ultimate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLARE_GAP_MS, flareNow, meterLook, ULT_NEAR } from '../src/ultBarRules';

test('the look: nothing while charging, the glow building from three quarters, full when ready; nothing while locked', () => {
  assert.equal(meterLook(0.3, false, false), 'none');
  assert.equal(meterLook(ULT_NEAR - 0.01, false, false), 'none');
  assert.equal(meterLook(ULT_NEAR, false, false), 'near');
  assert.equal(meterLook(0.99, false, false), 'near');
  assert.equal(meterLook(1, true, false), 'full');
  assert.equal(meterLook(1, true, true), 'none');
});

test('a row flares as its ultimate fills, once; and as Auto fires one it never showed full; never twice for one', () => {
  assert.equal(flareNow(false, true, false, 5000, undefined), true, 'it filled');
  assert.equal(flareNow(true, true, false, 5100, 5000), false, 'still full: no second flare');
  assert.equal(flareNow(false, false, false, 5100, undefined), false, 'charging');
  // (Auto fires it the tick after it filled: the fill's flare covers it)
  assert.equal(flareNow(true, true, true, 5100, 5000), false);
  // (Auto fired one the row never showed full: it flares as it goes)
  assert.equal(flareNow(false, false, true, 9000, 5000), true);
  // (the next fill, well after)
  assert.equal(flareNow(false, true, false, 5000 + FLARE_GAP_MS, 5000), true);
});
