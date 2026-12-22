// SHADOW-SCENES (docs/notes/shadow-scenes.md): a film measures the phone it plays on, and slows its moves where they cannot be kept up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawsNow, FilmPace, filmLines, PACE_FILM, paceNow, parseFilms, withFilm, type FilmLog } from '../src/render/shadowPaceRules';

/** A film of `s` seconds on a phone whose frame takes `cost(width)` ms. */
function film(cost: (w: number, t: number) => number, s = 6, making = (_t: number): boolean => false): { pace: FilmPace; w: number; at: number } {
  const pace = new FilmPace();
  let [t, w, at] = [1000, 640, -1];
  while (t < 1000 + s * 1000) {
    w = pace.frame(t, w, making(t - 1000)) ?? w;
    if (pace.fps && at < 0) at = t - 1000;
    t += cost(w, t - 1000);
  }
  return { pace, w, at };
}

test('a quick phone is left alone, and its rate is known after three seconds', () => {
  const { pace, w, at } = film(() => 1000 / 60);
  assert.equal(w, 640);
  assert.equal(pace.stiller, false);
  assert.equal(pace.fps, 60);
  assert.ok(at >= PACE_FILM.FIRST_MS && at < PACE_FILM.FIRST_MS + 200);
});

test('a slow phone is given a smaller picture first, and keeps its moves if that is enough', () => {
  const { pace, w } = film((q) => 90 * (q / 640) ** 2);
  assert.ok(w < 640 && w >= PACE_FILM.LEAST_W);
  assert.equal(pace.stiller, false);
  assert.ok(pace.fps >= PACE_FILM.HOLD_FPS);
});

test('one that cannot hold twenty at the smallest goes over to stiller moves, once, and is measured no more', () => {
  const { pace, w } = film(() => 80);
  assert.equal(w, PACE_FILM.LEAST_W);
  assert.equal(pace.stiller, true);
  assert.equal(pace.fps, 13);
  assert.equal(pace.frame(99999, 640, false), null);
});

test('a hitch or two is not a slow phone, and the verdict waits for the cutting of the figures', () => {
  assert.equal(film((_w, t) => (Math.floor(t / 20) % 25 === 0 ? 300 : 20)).pace.stiller, false);
  const slowWhileMade = film((_w, t) => (t < 4000 ? 70 : 18), 9, (t) => t < 4500);
  assert.equal(slowWhileMade.pace.stiller, false);
});

test('a page left alone is not counted', () => {
  const pace = new FilmPace();
  let t = 0;
  for (let i = 0; i < 20; i++) pace.frame((t += 5000), 640, false);
  assert.equal(pace.fps, 0);
});

test('the next film begins as the last was judged, till a new version or a week has gone', () => {
  let log: FilmLog = { phone: null, films: [] };
  log = withFilm(log, { at: 1000, id: 'a', fps: 13, w: 300, stiller: true }, '1');
  assert.deepEqual(paceNow(log, 2000, '1'), { at: 1000, v: '1', stiller: true, w: 300, fps: 13 });
  assert.equal(paceNow(log, 2000, '2'), null);
  assert.equal(paceNow(log, 1000 + PACE_FILM.AGAIN_MS, '1'), null);
  // (a film begun in stiller moves was not measured: it neither renews the verdict nor undoes it)
  log = withFilm(log, { at: 3000, id: 'b', fps: 0, w: 300, stiller: true, from: true }, '1');
  assert.equal(log.phone!.at, 1000);
  log = withFilm(log, { at: 4000, id: 'c', fps: 58, w: 640, stiller: false, full: true }, '1');
  assert.equal(paceNow(log, 5000, '1')!.w, 0);
  // (made smaller, and easily kept up since: a little larger the next time)
  assert.equal(withFilm(log, { at: 4000, id: 'c', fps: 58, w: 400, stiller: false }, '1').phone!.w, 500);
  for (let i = 0; i < 9; i++) log = withFilm(log, { at: i, id: `d${i}`, fps: 30, w: 500, stiller: false }, '1');
  assert.equal(log.films.length, PACE_FILM.KEEP);
  assert.deepEqual(parseFilms(JSON.stringify(log)).films, log.films);
});

test('the log says the number in words, and a damaged one is an empty one', () => {
  const log = withFilm({ phone: null, films: [] }, { at: 0, id: 'opening', fps: 14, w: 300, stiller: true }, '1');
  assert.match(filmLines(log), /This device: 14 frames a second, so its films play in stiller moves/);
  assert.match(filmLines(log), /14 frames a second, 300 wide, in stiller moves {2}opening/);
  assert.equal(filmLines(parseFilms('{"films":3')), '');
  assert.deepEqual(parseFilms('{"phone":{"at":"x"},"films":[null,{"id":1}]}'), { phone: null, films: [] });
});

test('stiller moves are drawn on a steady beat, and hardly at all at rest', () => {
  assert.ok(drawsNow(84, true) && !drawsNow(60, true) && !drawsNow(120, false) && drawsNow(250, false));
});
