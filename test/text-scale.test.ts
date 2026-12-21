import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// TEXT-SCALE (docs/notes/text-scale.md): cards laid out to the pixel, so the phone's own font size must not swell their words.

test('the app and the page keep the words at the size they were drawn', () => {
  const java = readFileSync('android/app/src/main/java/com/hpatter9/lastkeep/MainActivity.java', 'utf8');
  assert.match(java, /getSettings\(\)\.setTextZoom\(100\);/, "the app's web view");
  assert.ok(java.indexOf('setTextZoom') > java.indexOf('super.onCreate'), 'set once the bridge has made its view');
  const page = readFileSync('src/index.html', 'utf8');
  assert.match(page, /html \{ -webkit-text-size-adjust: 100%; text-size-adjust: 100%; \}/, 'the page in a browser');
});
