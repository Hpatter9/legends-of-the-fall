// ASKEL-SHADOW-CALL (docs/notes/askel-shadow-call.md): an Eidolon's attack as a film in the fight: off until chosen, its beats in the order every call
// keeps, the strike on the cut back to the board, and the film kept to the call's clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CALL_STYLE, SHADOW_FILMS, filmAt, filmOf, isShadow, shadowMoment } from '../src/eidolonShadowRules';
import { duckOf, FIGHT_DUCKS, HUSH } from '../src/render/audioRules';
import { callMs, CALL_OVER_MS, skipTarget } from '../src/eidolonRules';

test("today's call is the default, and the film plays only when it is asked for, in hand and wanted", () => {
  assert.equal(CALL_STYLE, 'now');
  assert.equal(isShadow('now', 'askel', true, false), false);
  assert.equal(isShadow('shadow', 'askel', true, false), true);
  assert.equal(isShadow('shadow', 'askel', false, false), false, 'a call never waits on a fetch');
  assert.equal(isShadow('shadow', 'askel', true, true), false, 'less motion keeps the still version');
  assert.equal(isShadow('shadow', 'nivra', true, false), false, 'an Eidolon with no film keeps its call');
});

test('its beats run in order, 5 to 6 s in full and about half for a short call, and the blow is seen even when it ends the wave', () => {
  for (const id of Object.keys(SHADOW_FILMS))
    for (const full of [true, false]) {
      const m = shadowMoment(id, full);
      const order = [m.HORN, m.PASS, m.EXIT, m.SPRITE, m.BUILD, m.STRIKE, m.AFTER, m.RESUME];
      for (let i = 1; i < order.length; i++) assert.ok(order[i] >= order[i - 1], `${id}: ${order.join(' ')}`);
      if (full) assert.ok(callMs(m) >= 5000 && callMs(m) <= 6600, `${callMs(m)}`);
      else assert.ok(callMs(m) <= 3000, `${callMs(m)}`);
      assert.ok(m.RESUME - m.STRIKE >= CALL_OVER_MS, 'a fight that ends on the strike keeps its last second, all of it the blow');
    }
});

test('the film shows from its cut to the strike, ends on the strike, and goes when it is skipped', () => {
  for (const id of Object.keys(SHADOW_FILMS))
    for (const full of [true, false]) {
      const f = filmOf(id, full);
      const m = shadowMoment(id, full);
      if (full) assert.equal(filmAt(id, m, m.EXIT - 1), null);
      assert.ok(Math.abs(filmAt(id, m, m.EXIT)! - 0) < 1e-9);
      assert.ok(filmAt(id, m, m.STRIKE - 1)! < f.ms / 1000);
      assert.equal(filmAt(id, m, m.STRIKE), null);
      assert.equal(filmAt(id, m, skipTarget(m, m.EXIT + 500), true), null);
      for (const [at] of f.cues) assert.ok(at >= 0 && at < f.ms);
    }
});

test('each film is there, silent, and kept for playing offline', () => {
  for (const { full, short } of Object.values(SHADOW_FILMS))
    for (const { file } of [full, short]) {
      assert.ok(existsSync(`src/callFilms/${file}.mp4`), file);
      assert.ok(!readFileSync(`src/callFilms/${file}.mp4`).includes('mp4a'), `${file}: its sounds are the page's own cues`);
    }
  assert.match(readFileSync('build.mjs', 'utf8'), /AUDIO_FILES\.push\(`films\/call\/\$\{f\}`\)/);
});

test("the fight's music is silent for the held quiet, then comes back; a fight's start or end lets it go whatever happens", () => {
  assert.equal(duckOf([HUSH]).gain, 0);
  assert.equal(duckOf(['eidolon', HUSH]).gain, 0);
  assert.ok(duckOf(['eidolon']).gain > 0);
  assert.ok(FIGHT_DUCKS.includes(HUSH));
  for (const { full, short } of Object.values(SHADOW_FILMS))
    for (const f of [full, short]) {
      const [from, to] = f.hush;
      assert.ok(from >= 0 && from < to && to < f.ms && to - from <= 1000, f.file);
      // (nothing is sounded into the quiet once it has fallen, and the roar is what ends it)
      assert.ok(!f.cues.some(([at]) => at > from + 350 && at < to), f.file);
      assert.ok(f.cues.some(([at]) => at === to), f.file);
    }
});
