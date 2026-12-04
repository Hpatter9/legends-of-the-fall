// STORE-DEV (docs/notes/store-dev-page.md), RELEASE-TRIM (docs/notes/release-trim.md) and DEV-PAGE (docs/notes/dev-page.md): the Developer
// page (free crowns, shards and stones, Unlock all Eidolons) is in every build while `DEV_PAGE` is on and in none when it is off; Build
// Town and Try an Assault stay gone with the Assault. And each Settings screen has one way back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { DEV_PAGE, settingsPages } from '../src/settings';
import { STORE } from '../src/appUpdate';

// (DEV-PAGE, docs/notes/dev-page.md, the owner's call after RELEASE-TRIM took it out: the Developer page is back in every build, the store's,
// the web's and the GitHub app's alike, while `DEV_PAGE` is on; the owner turns it off before the Play Store with that one line)
test('while DEV_PAGE is on every build lists the Developer page; off, none does, and the lists are otherwise the same', () => {
  assert.equal(DEV_PAGE, true, 'on for now: the owner turns it off before the Play Store');
  const play: string[] = settingsPages('play').map((p) => p.id);
  for (const keep of ['dev', 'diag', 'about', 'credits', 'updates', 'data']) assert.ok(play.includes(keep), keep);
  for (const store of ['', 'play', 'github', STORE]) {
    const on: string[] = settingsPages(store, true).map((p) => p.id);
    const off: string[] = settingsPages(store, false).map((p) => p.id);
    assert.ok(on.includes('dev'), `${store || 'web'} on: ${on.join(', ')}`);
    assert.ok(!off.includes('dev'), `${store || 'web'} off: ${off.join(', ')}`);
    assert.deepEqual(on, play);
    assert.deepEqual(off, play.filter((id) => id !== 'dev'));
  }
});

test('the page holds the grants (crowns, shards, stones) and Unlock all Eidolons, and none of the Assault\'s: Build Town and Try an Assault stay gone', () => {
  assert.ok(existsSync('src/sim/devGrant.ts'), 'the grant\'s rules');
  const settings = readFileSync('src/settings.ts', 'utf8');
  assert.match(settings, /case 'dev':\s*return DEV_PAGE \? devRows\(\) : \[\];/, 'the page draws nothing with the switch off');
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
