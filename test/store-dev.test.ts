// STORE-DEV (docs/notes/store-dev-page.md), DEV-PAGE (docs/notes/dev-page.md) and PLAY-LISTING (docs/notes/play-listing.md): the Developer
// page (free crowns, shards and stones, Unlock all Eidolons) is on the web and in the GitHub release's app, and never in the Google Play
// build; Build Town and Try an Assault stay gone with the Assault. And each Settings screen has one way back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { DEV_PAGE, devPageOn, settingsPages } from '../src/settings';
import { STORE } from '../src/appUpdate';

test('the web and the GitHub app list the Developer page, the Play build never does, and the lists are otherwise the same', () => {
  assert.equal(DEV_PAGE, true, 'on: the owner tests with it on the web and in the GitHub app');
  assert.equal(STORE, '', 'the tests build with no store');
  const web: string[] = settingsPages('').map((p) => p.id);
  for (const keep of ['dev', 'diag', 'about', 'credits', 'updates', 'data']) assert.ok(web.includes(keep), keep);
  const play: string[] = settingsPages('play').map((p) => p.id);
  assert.deepEqual(play, web.filter((id) => id !== 'dev'));
  assert.equal(devPageOn('play', true), false, 'the switch cannot put it in a store build');
  // (off, no build has it)
  for (const store of ['', 'play']) assert.deepEqual(settingsPages(store, false).map((p) => p.id), play);
});

test('the page holds the grants (crowns, shards, stones) and Unlock all Eidolons, and none of the Assault\'s: Build Town and Try an Assault stay gone', () => {
  assert.ok(existsSync('src/sim/devGrant.ts'), 'the grant\'s rules');
  const settings = readFileSync('src/settings.ts', 'utf8');
  assert.match(settings, /case 'dev':\s*return devPageOn\(STORE\) \? devRows\(\) : \[\];/, 'the page draws nothing where it is not listed');
  assert.match(settings, /Unlock all Eidolons/);
  for (const f of ['src/settings.ts', 'src/main.ts', 'src/index.html', 'src/sim/devGrant.ts']) {
    const src = readFileSync(f, 'utf8');
    assert.doesNotMatch(src, /Build Town|Try an Assault|devTrial|eidolons=all|buildTown/, f);
  }
  // (one switch: DEV_PAGE is written once, in settings.ts)
  assert.equal(settings.match(/export const DEV_PAGE = /g)?.length, 1);
});

test('the Settings header’s “‹ Back” stays hidden on a sub-page, so each screen has one way back', () => {
  const css = readFileSync('src/settingsMenu.css', 'utf8');
  assert.match(css, /#settingsClose\[hidden\]\s*\{\s*display:\s*none\s*!important;?\s*\}/);
  const src = readFileSync('src/settings.ts', 'utf8');
  assert.match(src, /\$\('settingsClose'\)\.hidden = page !== null/);
});
