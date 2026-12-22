// EIDOLON-FILM-WIRE (docs/notes/eidolon-film-wire.md): which chain film plays where, the fallbacks, and the build and player's parts.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { FILM_NAMES, FILM_PARTS, filmBattle, filmDeadline, filmOf, filmOfBattle, filmPlan, FILM_HUSH_MS, FILM_STALL_MS, FILM_START_MS } from '../src/eidolonFilmRules';
import { CHAINS, chainById } from '../src/sim/eidolonChainData';
import { trialOfChainId } from '../src/sim/eidolonTrials';
import { QUEST_BATTLES } from '../src/sim/questBattles';
import { BACK_LAYERS } from '../src/backRules';
import { STORY_FILM_NAMES } from '../src/storyFilmRules';
import { RULERS } from '../src/rulerRules';

const ALL = FILM_NAMES;

test('a chain film is there only when its file is', () => {
  assert.equal(filmOf('askel', 'prologue', []), undefined);
  assert.deepEqual(filmOf('askel', 'prologue', ['askel-prologue']), { name: 'askel-prologue', chain: 'askel', part: 'prologue', url: 'films/askel-prologue.mp4' });
  assert.equal(filmOf('askel', 'binding', ['askel-prologue']), undefined, 'one film in does not bring the others');
  // (each chain's three names, and nothing else)
  assert.equal(ALL.length, CHAINS.length * FILM_PARTS.length);
  for (const c of CHAINS) for (const p of FILM_PARTS) assert.ok(ALL.includes(`${c.id}-${p}`));
});

test('the part film plays before the chain\u2019s battle part, the trial film before its trial', () => {
  // (Askel's chain has no trial: its battle film is The Kennel Fires', a part film)
  assert.equal(filmBattle(chainById('askel')!, 'part'), 'kennelFires');
  assert.equal(filmBattle(chainById('askel')!, 'trial'), undefined);
  assert.deepEqual(filmOfBattle('kennelFires', ALL), { name: 'askel-part', chain: 'askel', part: 'part', url: 'films/askel-part.mp4' });
  for (const c of CHAINS) {
    const at = filmBattle(c, 'part');
    assert.ok(at, `${c.id} has a battle part for its part film`);
    assert.deepEqual(filmOfBattle(at!, ALL), { name: `${c.id}-part`, chain: c.id, part: 'part', url: `films/${c.id}-part.mp4` });
    const t = c.trial ? trialOfChainId(c.id) : undefined;
    assert.equal(filmBattle(c, 'trial'), t?.id, `${c.id}'s trial film is before its trial, if it has one`);
    // (a chain with both has both: its part and its trial each play their own film)
    if (t) assert.deepEqual(filmOfBattle(t.id, ALL), { name: `${c.id}-trial`, chain: c.id, part: 'trial', url: `films/${c.id}-trial.mp4` });
  }
  // (with the file not in, the card alone; one film in does not stand in for the other)
  assert.equal(filmOfBattle('kennelFires', []), undefined);
  assert.equal(filmOfBattle('kennelFires', ['askel-trial']), undefined);
});

test('no quest-board battle plays a chain film', () => {
  const chainBattles = new Set(CHAINS.flatMap((c) => [filmBattle(c, 'part'), filmBattle(c, 'trial')]));
  assert.ok(QUEST_BATTLES.length > 5);
  for (const { id } of QUEST_BATTLES) {
    assert.ok(!chainBattles.has(id));
    assert.equal(filmOfBattle(id, ALL), undefined, id);
  }
  assert.equal(filmOfBattle('not-a-battle', ALL), undefined);
});

test('the plan: the film then the card, the card with Watch under reduced motion, the card alone with no film', () => {
  const f = filmOf('askel', 'binding', ALL);
  assert.equal(filmPlan(f, false), 'play');
  assert.equal(filmPlan(f, true), 'offer');
  assert.equal(filmPlan(undefined, false), 'card');
  assert.equal(filmPlan(undefined, true), 'card');
});

test('a film that will not start is given up on; one that stalls is ended a little after its length', () => {
  // (INTRO-SHADOW: 4 s with no first frame, or 4 s standing still once begun, however long the film: the director's call)
  assert.equal(filmDeadline(false), FILM_START_MS);
  assert.equal(filmDeadline(true), FILM_STALL_MS);
  assert.ok(FILM_START_MS <= 4000 && FILM_STALL_MS <= 4000);
  // (only a frame that moved on starts the wait again)
  assert.match(readFileSync('src/eidolonFilm.ts', 'utf8'), /addEventListener\('timeupdate', \(\) => \{\n\s*if \(video\.currentTime === at \|\| over\) return;/);
});

test('every file in src/films is a chain film or a story film, an MP4 the build copies and caches for offline play', () => {
  // (FILM-WIRE-2: the story films by name beside the chains', and the rulers' cuts of the ending in their own folder; anything else fails)
  const named = new Set([...ALL, ...STORY_FILM_NAMES]);
  const files = existsSync('src/films') ? readdirSync('src/films') : [];
  for (const f of files) {
    if (f === 'ending') {
      for (const g of readdirSync('src/films/ending')) {
        const r = /^the-ending-([a-z_]+)\.mp4$/.exec(g)?.[1];
        assert.ok(r && r !== 'iron_stag' && RULERS.some((x) => x.id === r), `ending/${g} is a ruler's own cut, the-ending-<ruler>.mp4`);
      }
      continue;
    }
    assert.match(f, /\.mp4$/, `${f}: films ship as MP4 only`);
    assert.ok(named.has(f.slice(0, -4)), `${f} is a chain's film (<chain>-<prologue|part|trial|binding>.mp4) or a story film (storyFilmRules.ts)`);
  }
  const build = readFileSync('build.mjs', 'utf8');
  assert.match(build, /readdirSync\('src\/films'\)\.filter\(\(f\) => f\.endsWith\('\.mp4'\)\)/);
  assert.match(build, /__FILMS__: JSON\.stringify\(FILMS\)/);
  assert.match(build, /AUDIO_FILES\.push\(`films\/\$\{f\}\.mp4`\)/, 'listed in the service worker\u2019s FILES');
});

test('the card plays its film first, and offers it under reduced motion; the page\u2019s paths all go through the card', () => {
  const cards = readFileSync('src/eidolonCineCards.ts', 'utf8');
  assert.match(cards, /const plan = filmPlan\(c\.film, reducedMotion\(\)\);\s*if \(plan === 'play' && c\.film\) await playFilm\(c\.film\);\s*return cardOnly\(c, plan === 'offer'\);/);
  assert.match(cards, /menuChoice\(menu\.body, \{ title: 'Watch'/);
  const rules = readFileSync('src/eidolonCineRules.ts', 'utf8');
  assert.match(rules, /film: filmOf\(c\.id, 'prologue'\)/);
  assert.match(rules, /film: filmOfBattle\(battle\)/);
  assert.match(rules, /film: filmOf\(c\.id, 'binding'\)/);
  // (none of it asks the Cinematics setting)
  assert.doesNotMatch(cards, /cinematics/i);
  assert.doesNotMatch(readFileSync('src/eidolonFilm.ts', 'utf8'), /settings\(\)/);
});

test('the player lets the video go when it ends, and Back skips it', () => {
  const p = readFileSync('src/eidolonFilm.ts', 'utf8');
  const fin = p.slice(p.indexOf('} finally {'));
  for (const step of ['video.pause()', "video.removeAttribute('src')", 'video.load()', 'URL.revokeObjectURL(blobUrl)', 'host.remove()', "classList.remove('filmUp')", 'holdSound(false)'])
    assert.ok(fin.includes(step), step);
  // (a fetch that hangs cannot hold the card back past the deadline: it races the film's end and is called off)
  assert.match(p, /Promise\.race\(\[fetchWithFallback\(film, fetching\.signal\), ended\.then\(\(\) => null\)\]\)/);
  // (FILM-WIRE-2: a film without a fallback is fetched as before; one with one tries it first, within its own wait)
  assert.match(p, /if \(!film\.fallback\) return fetchFilm\(film\.url, signal\);/);
  assert.match(p, /void ended\.then\(\(\) => fetching\.abort\(\)\)/);
  assert.doesNotMatch(p, /await video\.play\(\)/, 'play is never waited on');
  // (INTRO-SHADOW: as loud as the sound switch and the Music slider say; held while the game is put away; and nothing left listening)
  assert.match(p, /const level = filmLevel\(\);\n\s*video\.volume = level;\n\s*video\.muted = level === 0;/);
  assert.match(readFileSync('src/render/sound.ts', 'utf8'), /export const filmLevel = \(\): number => \(muted \? 0 : musicLevel\(\)\);/);
  assert.match(p, /if \(document\.hidden\) \{\n\s*clearTimeout\(timer\);\n\s*video\.pause\(\);/);
  // (a skipped film's sound fades, not cut; its picture and its taps go at once)
  assert.ok(FILM_HUSH_MS > 0 && FILM_HUSH_MS <= 250);
  assert.match(fin, /video\.volume = from \* \(1 - k\);/);
  assert.match(fin, /else if \(hush\) \{\n\s*host\.classList\.add\('efGone'\);\n\s*setTimeout\(empty, hush \+ 40\);/);
  assert.ok(fin.includes("document.removeEventListener('visibilitychange', onSight)"));
  assert.ok(BACK_LAYERS.some((l) => l.sel === '#filmHost' && l.act?.includes('.efSkip')));
});
