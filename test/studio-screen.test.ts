// STUDIO-SCREEN (docs/notes/studio-screen.md): when the studio's film shows, how loud it is, and that it is kept for offline play.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { STUDIO_FADE_MS, STUDIO_MOST_MS, studioLevel, studioOver, studioShows } from '../src/studioRules';
import { sliderGain } from '../src/render/audioRules';
import { BACK_LAYERS } from '../src/backRules';

test('every opening of the game shows it, a page loading itself again does not, nor the tools unasked', () => {
  const start = { nav: 'navigate', tools: false, query: '' };
  assert.equal(studioShows(start), true);
  assert.equal(studioShows({ ...start, nav: 'back_forward' }), true);
  assert.equal(studioShows({ ...start, nav: 'reload' }), false);
  assert.equal(studioShows({ ...start, tools: true, query: '?seed=4' }), false);
  assert.equal(studioShows({ ...start, tools: true, query: '?fall&studio' }), true);
});

test('its sound follows the mute and the Music slider, on the game\u2019s own curve', () => {
  assert.equal(studioLevel('off', null), 0);
  assert.equal(studioLevel(null, null), 1);
  assert.equal(studioLevel('on', 'not json'), 1);
  assert.equal(studioLevel('on', 'null'), 1);
  for (const music of [0, 5, 40, 65, 100]) assert.ok(Math.abs(studioLevel('on', JSON.stringify({ music })) - sliderGain(music)) < 1e-9, `${music}`);
});

test('nothing waits where it was not shown, and Back ends it', async () => {
  await studioOver();
  assert.ok(BACK_LAYERS.some((l) => l.sel.startsWith('#studio') && l.kind === 'cinematic'));
});

test('the page\u2019s fade is the script\u2019s, and it can never hold the game for long', () => {
  assert.match(readFileSync('src/index.html', 'utf8'), new RegExp(`#studio \\{[^}]*transition: opacity ${String(STUDIO_FADE_MS / 1000).replace('0.', '\\.')}s`));
  assert.ok(STUDIO_MOST_MS <= 7000);
});

test('the last build: its script is before the code, and its film and still are in the worker\u2019s lists', { skip: !existsSync('out/web/sw.js') }, () => {
  const page = readFileSync('out/web/index.html', 'utf8');
  const sw = readFileSync('out/web/sw.js', 'utf8');
  const film = /loading\/studio-[0-9a-f]{8}\.mp4/.exec(page)?.[0];
  const still = /loading\/studio-[0-9a-f]{8}\.webp/.exec(page)?.[0];
  assert.ok(film && still);
  assert.ok(page.indexOf(film) < page.indexOf('src="game.js"'));
  const script = page.split('<script>').find((s) => s.includes(film))!.split('</script>')[0];
  assert.ok(script.length < 8000, `the script in the page is ${script.length} letters: it has brought the game's own code with it`);
  for (const f of [film, still]) assert.equal(sw.split(f).length - 1, 2, `${f}: the whole list and the shell`);
});
