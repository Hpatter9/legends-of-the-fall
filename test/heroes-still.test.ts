// HEROES-STILL (docs/notes/heroes-still.md): the Heroes tab's screens hold still (the owner: "The heroes overview screens don't need a
// moving animation behind the art. It slows the game down when scrolling there."). The tavern's light layer is made still, and the CSS
// that stops the tavern's room, the roster's and Hall's card motes, a hero page's halo, motes and atmosphere is last in the cascade.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('HERO-WINDOWS: the Heroes tab\'s light moves at a scene\'s rate, and holds still with motion reduced', () => {
  const src = readFileSync('src/heroWindows.ts', 'utf8');
  assert.match(src, /prefers-reduced-motion: reduce/);
  // (with motion reduced the loop draws once a change and rests, its clock at nothing)
  assert.match(src, /if \(!this\.reduced \|\| busy \|\| this\.stirred\) this\.raf = requestAnimationFrame/);
  assert.match(src, /const t = this\.reduced \? 0 : this\.now;/);
  assert.match(src, /this\.gate\.pass\(t, this\.play \? 60 : sceneFps\(saverOn\(\)\)\)/);
});

test('every moving background on the Heroes screens is stopped by a rule loaded after the rules that start it', () => {
  const alive = readFileSync('src/alive.css', 'utf8');
  const block = alive.slice(alive.indexOf('HEROES-STILL'));
  // (HERO-FIELD 2: the roster and its cards are gone from the game)
  for (const sel of ['.heroDetail .hpic .heroCardHalo', '.heroDetail .hpic .heroCardMotes', '.dossierAtmosphere::before', '.dossierAtmosphere::after'])
    assert.ok(block.includes(sel), sel);
  assert.match(block, /animation: none !important/);
  // (alive.css comes after keepKingdom.css in the page's styles, where the animations are set)
  const build = readFileSync('build.mjs', 'utf8');
  const at = (f: string) => build.indexOf(`src/${f}`);
  assert.ok(at('alive.css') > at('keepKingdom.css'));
});
