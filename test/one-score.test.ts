// ONE-SCORE (docs/notes/the-fall.md, "One piece of music"): the opening of a new game plays one piece of music from the title to the player's own
// first board (the owner: "I dont like the music changing in the opening like that").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OPENING_TRACK, dipsUnderOpening } from '../src/render/battleMusic';
import { DUCKS, HUSH, SCORE, duckOf } from '../src/render/audioRules';
import { FILMS_OVER_MUSIC } from '../src/filmGainRules';
import { epicOf, sceneTrack } from '../src/render/epicMusic';
import { FALL_EVE } from '../src/sim/fallScene';

const src = (f: string): string => readFileSync(f, 'utf8');

test('the opening\'s piece is the talk\'s own, and long enough not to come round every minute', () => {
  assert.equal(sceneTrack(FALL_EVE.music!), OPENING_TRACK);
  assert.ok(epicOf(OPENING_TRACK)!.loop && epicOf(OPENING_TRACK)!.seconds > 120);
});

test('under it no silence, other music or muffling: only the plain dips', () => {
  assert.deepEqual(dipsUnderOpening(['eidolon', HUSH, SCORE, 'bossDrone', 'ult']), ['eidolon', 'ult']);
  const all = duckOf(dipsUnderOpening([HUSH, SCORE, 'bossDrone', 'eidolon', 'ult', 'cinematic', 'sheet']));
  assert.ok(all.gain >= 10 ** (-4 / 20) - 1e-9);
  assert.equal(all.hz, DUCKS.sheet.hz);
});

test('nothing the page asks for gets past it while it is held', () => {
  const s = src('src/render/sound.ts');
  assert.match(s, /function syncMusic\(fadeS\?: number\): void \{\n\s*if \(steady\.size\) \{\n\s*engine\?\.music\.setTrack\(OPENING_TRACK, FIGHT_LEVEL, CROSSFADE_S\);\n\s*return;/);
  assert.match(s, /if \(steady\.size\) return syncMusic\(\);\n\s*\/\/ \(a victory cinematic/, 'a scene\'s score');
  assert.match(s, /if \(steady\.size\) \{\n\s*music = endAt\(music, end\)\.state;\n\s*return syncMusic\(\);/, 'a wave\'s end rings no sting');
  assert.match(s, /if \(steady\.size\) return score\.stop\(\);/, 'an Eidolon\'s film');
});

test('it is held from before the first tap to the player\'s own board, and through the intro film', () => {
  const m = src('src/main.ts');
  assert.ok(m.indexOf("if (fallFirst) steadyMusic(true, 'fall')") < m.indexOf('fontsIn.then(studioOver).then(film)'));
  const end = m.slice(m.indexOf('private async endFall('), m.indexOf('private fallAgain('));
  assert.ok(end.indexOf('this.newBattle();') < end.indexOf("steadyMusic(false, 'fall')"));
  assert.ok(m.slice(m.indexOf('private fallAgain(')).includes("steadyMusic(true, 'fall')"));
  assert.deepEqual([...FILMS_OVER_MUSIC], ['intro']);
  const f = src('src/eidolonFilm.ts');
  assert.match(f, /if \(bare\) filmOverMusic\(true\);\n\s*else holdSound\(true\);/);
  assert.match(f, /if \(bare\) filmOverMusic\(false\);\n\s*else holdSound\(false\);/);
  // (and the film's own file has no music in it)
  assert.doesNotMatch(src('tools/intro-shadow/sound.py'), /src\/audio/);
});
