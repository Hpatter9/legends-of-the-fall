// ASKEL-SHADOW-CALL (docs/notes/askel-shadow-call.md): an Eidolon's attack as a film in the fight: off until chosen, its beats in the order every call
// keeps, the strike on the cut back to the board, and the film kept to the call's clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { blowMs } from '../src/eidolonBlowRules';
import { SHADOW_HORN, CALL_STYLE, FILMED, SHADOW_FILMS, filmAt, filmOf, isShadow, shadowMoment, styleOf } from '../src/eidolonShadowRules';
import { duckOf, FIGHT_DUCKS, HUSH } from '../src/render/audioRules';
import { callMs, CALL_OVER_MS, skipTarget } from '../src/eidolonRules';

test("Voltara's call is her film, the owner's word; the others keep today's; a tool may ask for either", () => {
  assert.deepEqual([...FILMED], ['voltara']);
  for (const id of FILMED) assert.ok(id in SHADOW_FILMS, `${id} has a film to be told by`);
  assert.equal(styleOf('voltara'), 'film');
  for (const id of ['askel', 'nivra', 'gorm', 'aurelan', 'vaelkhar']) assert.equal(styleOf(id), 'now', id);
  assert.equal(styleOf('voltara', 'now'), 'now');
  assert.equal(styleOf('askel', 'film'), 'film');
  // (less motion, or a film not yet fetched: today's call, hers too)
  assert.equal(isShadow(styleOf('voltara'), 'voltara', true, true), false);
  assert.equal(isShadow(styleOf('voltara'), 'voltara', false, false), false);
});

test('only the films the game plays are shipped: each file in callFilms belongs to an Eidolon, and none is left over', () => {
  const played = Object.values(SHADOW_FILMS).flatMap(({ full, short }) => [`${full.file}.mp4`, `${short.file}.mp4`]).sort();
  assert.deepEqual(readdirSync('src/callFilms').sort(), played);
});

test("today's call is the default, and the film plays only when it is asked for, in hand and wanted", () => {
  assert.equal(CALL_STYLE, 'now');
  assert.equal(isShadow('now', 'askel', true, false), false);
  assert.equal(isShadow('film', 'askel', true, false), true);
  assert.equal(isShadow('film', 'askel', false, false), false, 'a call never waits on a fetch');
  assert.equal(isShadow('film', 'askel', true, true), false, 'less motion keeps the still version');
  assert.equal(isShadow('film', 'gorm', true, false), false, 'an Eidolon with no film keeps its call');
});

test('its beats run in order, however long the film is; the short call is short, and the blow is seen even when it ends the wave', () => {
  for (const id of Object.keys(SHADOW_FILMS))
    for (const full of [true, false]) {
      const m = shadowMoment(id, full);
      const order = [m.HORN, m.PASS, m.EXIT, m.SPRITE, m.BUILD, m.STRIKE, m.AFTER, m.RESUME];
      for (let i = 1; i < order.length; i++) assert.ok(order[i] >= order[i - 1], `${id}: ${order.join(' ')}`);
      // (the film's length is the film's: the call is the horn, all of it, and the board's own time after)
      assert.equal(callMs(m), (full ? SHADOW_HORN : 0) + filmOf(id, full).ms + blowMs(id, full));
      if (!full) assert.ok(callMs(m) <= 3500, `${callMs(m)}`);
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
    for (const { file, ms } of [full, short]) {
      assert.ok(existsSync(`src/callFilms/${file}.mp4`), file);
      const mp4 = readFileSync(`src/callFilms/${file}.mp4`);
      assert.ok(!mp4.includes('mp4a'), `${file}: its sounds are the page's own cues`);
      // (and as long as its rules say it is: the file's own header, its length over its clock's rate)
      const h = mp4.indexOf('mvhd');
      const long = (1000 * mp4.readUInt32BE(h + 20)) / mp4.readUInt32BE(h + 16);
      assert.ok(ms <= long + 1, `${file}: ${ms} ms asked of ${long}`);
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
