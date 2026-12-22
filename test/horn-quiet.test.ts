// HORN-QUIET (docs/notes/horn-quiet.md), the owner: "The horn doesnt need to be visible all the time, even on the main menus". The War Horn
// is on no menu; in a fight it shows only while it can be blown, rising in with its chime and fading once blown. Its choice and its fill
// live in the Pact Gallery, the Eidolon Shrine's page. Looks only: the horn's fill and rules are untouched.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { hornShown, hornStateLine, HORN_GONE_MS, HORN_RISE_MS } from '../src/eidolonRules';
import { HORN, HORN_FULL, hornReady } from '../src/sim/warHorn';
import { TUTORIALS } from '../src/tutorialRules';
import { newMeta } from '../src/sim/meta';

test('the fight horn shows only while it can be blown: held, full with an Eidolon to answer, this fight armed with it, not yet called', () => {
  const all = { held: true, ready: true, armed: true, spent: false };
  assert.equal(hornShown(all), true);
  assert.equal(hornShown({ ...all, held: false }), false, 'not before the first binding (HORN-GIFT)');
  assert.equal(hornShown({ ...all, ready: false }), false, 'hidden while it fills');
  assert.equal(hornShown({ ...all, armed: false }), false, 'filled after this fight began: hidden till the next');
  assert.equal(hornShown({ ...all, spent: true }), false, 'gone once blown');
  assert.ok(HORN_RISE_MS > 0 && HORN_RISE_MS <= 700 && HORN_GONE_MS > 0 && HORN_GONE_MS <= 600, 'a short rise and fade');
});

test('no horn on any menu: the camp horn, its card, its corner and its hooks are gone', () => {
  const call = readFileSync('src/eidolonCall.ts', 'utf8');
  assert.doesNotMatch(call, /new HornView\('ehCamp'/);
  assert.doesNotMatch(call, /openCamp|refreshCamp|hornSpot/);
  assert.match(call, /const show = hornShown\(\{ held: hornHeld\(m\), ready: hornReady\(m\), armed: !!b\?\.eidolon, spent \}\);/);
  assert.match(call, /play\('holyChime'\)/, 'its chime as it rises');
  assert.doesNotMatch(readFileSync('src/main.ts', 'utf8'), /eid\.camp|onTopBar/);
  assert.doesNotMatch(readFileSync('src/home.ts', 'utf8'), /onTopBar/);
  assert.ok(!existsSync('src/hornSpot.css'));
  assert.doesNotMatch(readFileSync('build.mjs', 'utf8'), /hornSpot\.css/);
  assert.doesNotMatch(readFileSync('src/eidolons.css', 'utf8'), /\.ehCamp/);
  // (its rise and fade, and a plain fade for reduced motion; Advance and the Auto switch glide over it)
  const css = readFileSync('src/eidolons.css', 'utf8');
  assert.match(css, /#panel > \.ehFight\.ehRise \{ animation: ehRise/);
  assert.match(css, /#panel > \.ehFight\.ehGone \{ animation: ehGone/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{\s*#panel > \.ehFight\.ehRise \{ animation: ehFade/);
  assert.match(readFileSync('src/combatKing.css', 'utf8'), /#tacticDock, #ultDock \{ transition: bottom/);
  assert.match(readFileSync('src/main.ts', 'utf8'), /hornLaid: \(\) => this\.placeTopHud\(\)/);
});

test('its home is the Pact Gallery, the Eidolon Shrine’s page: who answers it, and how full it is', () => {
  const view = readFileSync('src/eidolonChainView.ts', 'utf8');
  assert.match(view, /eyebrow: 'The Eidolon Shrine', title: 'Pact Gallery'/);
  assert.match(view, /if \(hornHeld\(m\)\) box\.append\(hornLine\(m\)\);/);
  assert.match(view, /'Answer the horn'/, 'the choice of who answers');
  assert.match(readFileSync('src/home.ts', 'utf8'), /\/\/ \(HORN-QUIET: the Shrine's page is the Pact Gallery[^\n]*\n\s*this\.openGallery\(\);/);
  assert.equal(hornStateLine(0, HORN.BOSS, HORN.FOE), `The War Horn is 0/${HORN_FULL}. Each boss wave won adds ${HORN.BOSS}, each foe slain ${HORN.FOE}; an auto-replay adds half.`);
  assert.match(hornStateLine(HORN_FULL, HORN.BOSS, HORN.FOE), /^The War Horn is full: it rises in your next fight, ready to blow\./);
});

test('its tutorial waits for the first fight it shows: held and full with an Eidolon to answer', () => {
  const t = TUTORIALS.find((x) => x.id === 'warHorn')!;
  assert.equal(t.at, 'fight');
  const m = newMeta(1);
  assert.equal(t.open(m), false);
  m.eidolons = { horn: 10, bound: ['askel'], chosen: 'askel' };
  assert.equal(t.open(m), false, 'held but filling: not yet');
  m.eidolons.horn = HORN_FULL;
  assert.ok(hornReady(m));
  assert.equal(t.open(m), true);
  assert.match(t.lines.join(' '), /shows only when it can be blown/);
});
