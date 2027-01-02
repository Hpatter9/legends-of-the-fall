// FILM-WIRE-2 (docs/notes/film-wire-2.md): which story film each moment picks, the play-once flags, the fallbacks and the ruler's cut of
// the ending; and the page's hooks, read from its source as the Eidolon films' test does.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { ARMIES } from '../src/sim/armies';
import { FILM_CUT_WAIT_MS, FILM_NAMES, FILM_START_MS, filmDeadline, filmNamed, filmOfBattle, filmPlan } from '../src/eidolonFilmRules';
import {
  SHORT_FROM, STORY_FILM_NAMES, armyBrokenFilm, armyFilm, armyFilmShort, shortMark, endingDue, endingFilm, filmOffer, filmPlayed, introFilm, keepGrowsFilm, kingFilm, keepStage, markFilm, roadFilm, settleKeepFilm,
  storyFilmsOn, warlordArmy, warlordFilm,
} from '../src/storyFilmRules';
import { castleTopRank } from '../src/sim/keepMap';
import { readRoad } from '../src/sim/roadSave';
import { dropNotice, nextNotice, oweBuilt, oweEnding, oweKeepFilm, readNotices, type Notice } from '../src/noticeRules';
import { C, filmEndCam } from '../src/keepMapRules';

const ALL = [...FILM_NAMES, ...STORY_FILM_NAMES];
/** A build missing a warlord's film (the Golem Forge's here) and the intro: their moments go on as before. */
const NOW = ALL.filter((n) => n !== 'golems-warlord' && n !== 'intro');

test('a story film is had by its name alone, when its file is in', () => {
  assert.deepEqual(filmNamed('the-long-road', ALL), { name: 'the-long-road', url: 'films/the-long-road.mp4' });
  assert.equal(filmNamed('the-long-road', []), undefined);
  assert.equal(STORY_FILM_NAMES.length, ARMIES.length * 2 + 5 + 5 + 3);
  for (const n of STORY_FILM_NAMES) assert.ok(!FILM_NAMES.includes(n), `${n} is not a chain film's name`);
});

test('the warlord\u2019s film: an army\u2019s last boss met the first time, not a quest\u2019s or a nemesis\u2019s, once', () => {
  const m: { films?: string[] } = {};
  const meet = (def: string, o: Partial<{ named: boolean; nemesis: boolean; met: boolean }> = {}) =>
    warlordFilm({ def, named: false, nemesis: false, met: false, ...o }, m, NOW);
  for (const a of ARMIES) {
    const boss = a.waves[a.waves.length - 1].foes[0];
    assert.equal(warlordArmy(boss), a.id);
    if (a.id === 'golems') assert.equal(meet(boss), undefined, 'a warlord without his film: his entrance as today');
    else assert.deepEqual(meet(boss), { name: `${a.id}-warlord`, url: `films/${a.id}-warlord.mp4` });
  }
  assert.deepEqual(warlordFilm({ def: 'forgeTitan', named: false, nemesis: false, met: false }, m, ALL)?.name, 'golems-warlord', 'it plays once its file lands');
  assert.equal(meet('orcWarlord', { met: true }), undefined, 'met before');
  assert.equal(meet('orcWarlord', { named: true }), undefined, 'a quest battle\u2019s boss');
  assert.equal(meet('orcWarlord', { nemesis: true }), undefined, 'a nemesis');
  assert.equal(meet('orcChieftain'), undefined, 'a mid-boss is no warlord');
  assert.equal(warlordArmy('orcChieftain'), undefined);
  markFilm(m, 'orcs-warlord');
  assert.equal(meet('orcWarlord'), undefined, 'played once');
  assert.ok(meet('lichKing'), 'another army\u2019s still to come');
});

test('an army\u2019s film: whole the first time its page is opened, its end as the first run starts, each once', () => {
  for (const a of ARMIES) {
    const m: { films?: string[] } = {};
    assert.equal(armyFilm(a.id, m, ALL)?.name, `${a.id}-warlord`);
    assert.equal(armyFilm(a.id, m, ALL)?.from, undefined);
    markFilm(m, `${a.id}-warlord`);
    assert.equal(armyFilm(a.id, m, ALL), undefined, 'once');
    const short = armyFilmShort(a.id, m, ALL)!;
    assert.equal(short.url, `films/${a.id}-warlord.mp4`, 'the same file, so nothing more to fetch');
    assert.ok(short.from! === SHORT_FROM[a.id] && short.from! >= 9 && short.from! <= 11.5, 'three to five seconds of a film of fourteen or fifteen');
    markFilm(m, shortMark(a.id));
    assert.equal(armyFilmShort(a.id, m, ALL), undefined, 'once');
  }
  assert.equal(armyFilm('nobody', {}, ALL), undefined);
  assert.equal(armyFilm('orcs', {}, []), undefined, 'no file');
  // (an old save: an army beaten, or its warlord met, is not introduced; one only fought has its film but no short one)
  assert.equal(armyFilm('orcs', { armies: { orcs: { best: 15, clears: 1 } } }, ALL), undefined);
  assert.equal(armyFilm('orcs', { entrances: ['orcWarlord'] }, ALL), undefined);
  assert.equal(armyFilmShort('orcs', { entrances: ['orcWarlord'] }, ALL), undefined);
  assert.ok(armyFilm('orcs', { armies: { orcs: { best: 6, clears: 0 } } }, ALL));
  assert.equal(armyFilmShort('orcs', { armies: { orcs: { best: 6, clears: 0 } } }, ALL), undefined);
});

test('the army\u2019s fall plays in place of its first-clear scene', () => {
  for (const a of ARMIES) assert.deepEqual(armyBrokenFilm(`clear:${a.id}`, ALL), { name: `army-broken-${a.id}`, url: `films/army-broken-${a.id}.mp4` });
  assert.equal(armyBrokenFilm('clear:orcs', []), undefined, 'no file: the old scene');
  assert.equal(armyBrokenFilm('intro:orcs', ALL), undefined);
  assert.equal(armyBrokenFilm('clear:nobody', ALL), undefined);
});

test('the keep\u2019s film: the stage reached, once ever a stage; an old save past a stage never sees it', () => {
  const top = castleTopRank();
  assert.equal(keepStage(0, top), 0);
  assert.equal(keepStage(top, top), 5);
  // (each stage's film, as the keep reaches it)
  for (let s = 1; s <= 5; s++) assert.deepEqual(keepGrowsFilm(s, s - 1, ALL), { name: `keep-grows-${s}`, url: `films/keep-grows-${s}.mp4` });
  assert.equal(keepGrowsFilm(3, 3, ALL), undefined, 'a build that left the stage where it was');
  assert.equal(keepGrowsFilm(2, 3, ALL), undefined, 'below the highest told');
  assert.equal(keepGrowsFilm(0, 0, ALL), undefined);
  assert.equal(keepGrowsFilm(4, 2, ALL)?.name, 'keep-grows-4', 'a leap plays only the stage reached');
  // (an old save starts at its own stage; a new one at 0; a save with its number is left alone)
  const old: { keepFilm?: number } = {};
  assert.ok(settleKeepFilm(old, 3));
  assert.equal(old.keepFilm, 3);
  assert.ok(!settleKeepFilm(old, 4));
  assert.equal(old.keepFilm, 3);
  assert.equal(keepGrowsFilm(3, old.keepFilm, ALL), undefined);
  assert.equal(keepGrowsFilm(4, old.keepFilm, ALL)?.name, 'keep-grows-4');
});

test('the keep\u2019s film comes first among the notices, then the building\u2019s card; it survives the queue\u2019s storage', () => {
  let q: Notice[] = [];
  oweBuilt(q, 'mageTower', 3, false);
  oweKeepFilm(q, 2);
  oweKeepFilm(q, 3);
  assert.equal(q.filter((n) => n.kind === 'keepFilm').length, 1, 'one film owed, the latest stage');
  assert.deepEqual(nextNotice(q), { kind: 'keepFilm', stage: 3 });
  q = dropNotice(q, nextNotice(q)!);
  assert.equal(nextNotice(q)?.kind, 'built');
  oweEnding(q);
  oweEnding(q);
  assert.equal(q.filter((n) => n.kind === 'ending').length, 1);
  const kept = JSON.stringify([{ kind: 'keepFilm', stage: 2 }, { kind: 'ending' }, { kind: 'keepFilm' }]);
  assert.deepEqual(readNotices({ getItem: () => kept }), [{ kind: 'keepFilm', stage: 2 }, { kind: 'ending' }]);
});

test('the film ends where the Castle\u2019s map takes over: on the keep, 360 world px across', () => {
  const cam = filmEndCam(393);
  assert.deepEqual([cam.x, cam.y], [C[0], C[1] - 30]);
  assert.ok(Math.abs(cam.s - 393 / 360) < 1e-9);
});

test('the road\u2019s film: a set-out that is not a carrying on, once; its flag kept in the road\u2019s save', () => {
  assert.equal(roadFilm('start', undefined, ALL)?.name, 'the-long-road');
  assert.equal(roadFilm('waystone', undefined, ALL)?.name, 'the-long-road');
  assert.equal(roadFilm('continue', undefined, ALL), undefined);
  assert.equal(roadFilm('start', true, ALL), undefined);
  assert.equal(roadFilm('start', undefined, []), undefined);
  assert.deepEqual(readRoad({ best: 0, paid: 0, filmed: true }), { best: 0, paid: 0, filmed: true });
  assert.equal(readRoad({ best: 3, paid: 0, filmed: 'yes' })?.filmed, undefined);
});

test('the ending: every army beaten, once; the ruler\u2019s own cut with the Iron Stag\u2019s in its place', () => {
  const m: { films?: string[] } = {};
  assert.ok(!endingDue(ARMIES.length - 1, m));
  assert.ok(endingDue(ARMIES.length, m));
  markFilm(m, 'the-ending');
  assert.ok(filmPlayed(m, 'the-ending'));
  assert.ok(!endingDue(ARMIES.length, m), 'once');
  const stag = { name: 'the-ending', url: 'films/the-ending.mp4' };
  const cuts = ['sun_viper', 'frost_witch'];
  assert.deepEqual(endingFilm('sun_viper', cuts, ALL), { name: 'the-ending-sun_viper', url: 'films/ending/the-ending-sun_viper.mp4', fallback: stag });
  assert.deepEqual(endingFilm('iron_stag', cuts, ALL), stag, 'the Iron Stag\u2019s is the ending itself');
  assert.deepEqual(endingFilm('ember_sovereign', cuts, ALL), stag, 'a ruler without a cut');
  assert.deepEqual(endingFilm('sun_viper', [], ALL), stag, 'the store build has no cuts');
  assert.equal(endingFilm('iron_stag', cuts, []), undefined);
  assert.deepEqual(endingFilm('sun_viper', cuts, []), { name: 'the-ending-sun_viper', url: 'films/ending/the-ending-sun_viper.mp4' }, 'no fallback without the Iron Stag\u2019s');
});

test('a ruler\u2019s cut that cannot be fetched gives way to the fallback before the start\u2019s deadline', () => {
  assert.equal(filmDeadline(false, true), FILM_START_MS + FILM_CUT_WAIT_MS);
  assert.equal(filmDeadline(false, false), FILM_START_MS);
  assert.equal(filmDeadline(true, true), filmDeadline(true, false), 'once it plays, only a stall ends it');
  const p = readFileSync('src/eidolonFilm.ts', 'utf8');
  assert.match(p, /window\.setTimeout\(off, FILM_CUT_WAIT_MS\)/);
  assert.match(p, /return fetchFilm\(film\.fallback\.url, signal\)/);
});

test('the intro: once a save, and only when its file is in', () => {
  const m: { films?: string[] } = {};
  assert.equal(introFilm(m, NOW), undefined, 'not in yet: no film');
  assert.deepEqual(introFilm(m, ALL), { name: 'intro', url: 'films/intro.mp4' });
  markFilm(m, 'intro');
  assert.equal(introFilm(m, ALL), undefined);
  // (INTRO-SHADOW: the shadow play keeps the first intro's name, so a save that saw that one is not shown this; its last picture clears off
  //  the king's pick, which stands whole under it)
  assert.ok(existsSync('src/films/intro.mp4'));
  assert.match(readFileSync('src/storyFilm.ts', 'utf8'), /film\.name === 'intro' \? \{ \.\.\.\(dark \? \{\} : \{ still: OPENING_PICTURE \}\), clear: true \}/);
  // (and it is fetched as the page loads)
  assert.match(readFileSync('src/main.ts', 'utf8'), /const filmIn = fresh && !fallFirst \? Promise\.race\(\[warmIntro\(\), [^\n]*\n[\s\S]{0,2000}const first = fresh/);
  assert.match(readFileSync('src/kingPick.ts', 'utf8'), /#kingPick\.omVeil \{ animation: none;/);
});

test('the films play by default and never in Auto; reduced motion offers each on its card', () => {
  // (the director's call: on by default, as the Eidolon films; only an auto-replay holds them, and the camp's card covers the ending)
  assert.ok(storyFilmsOn(false));
  assert.ok(!storyFilmsOn(true), 'Auto');
  for (const n of STORY_FILM_NAMES) {
    const f = filmNamed(n, ALL)!;
    assert.equal(filmPlan(f, false), 'play');
    assert.equal(filmPlan(f, true), 'offer');
    const w = filmOffer(f);
    assert.ok(w.title && w.eyebrow && w.lines.length && w.button, n);
  }
  assert.equal(filmPlan(undefined, true), 'card');
});

test('Vaelkhar\u2019s Guest Wing has its part-film slot, beside its trial\u2019s', () => {
  assert.equal(filmOfBattle('guestWing', [])?.name, undefined, 'no file yet: the card alone');
  assert.deepEqual(filmOfBattle('guestWing', ['vaelkhar-part']), { name: 'vaelkhar-part', chain: 'vaelkhar', part: 'part', url: 'films/vaelkhar-part.mp4' });
  assert.equal(filmOfBattle('vaelkharTrial', ['vaelkhar-part']), undefined, 'the part film is not the trial\u2019s');
  assert.equal(filmOfBattle('vaelkharTrial', ['vaelkhar-trial'])?.name, 'vaelkhar-trial');
});

test('a king\u2019s tale: the kings won by a quest, as they join, once; before the Quest complete card at both places a quest is handed in', () => {
  const m: { films?: string[] } = {};
  assert.equal(kingFilm('frost_witch', m, ALL)?.url, 'films/king-frost_witch.mp4');
  assert.equal(kingFilm('iron_stag', m, ALL), undefined, 'a king picked at the start has none');
  assert.equal(kingFilm(undefined, m, ALL), undefined);
  assert.equal(kingFilm('moon_oracle', m, []), undefined, 'not made yet: the card alone');
  markFilm(m, 'king-frost_witch');
  assert.equal(kingFilm('frost_witch', m, ALL), undefined);
  for (const f of ['src/home.ts', 'src/questBoard.ts']) assert.match(readFileSync(f, 'utf8'), /kingTaleFirst\(m, snap, .*openQuestComplete\(/, f);
});

test('the page\u2019s hooks: each marks its film before it plays, holds in Auto and never reads the Cinematics setting', () => {
  const src = readFileSync('src/main.ts', 'utf8');
  // (the warlord: before the entrance marks him met, with entrances not off; the short entrance after a film, the full one after its card)
  assert.match(src, /!sceneJustPlayed && storyFilmsOn\(!!this\.auto\) && settings\(\)\.bossEntrance !== 'off'\s*\? warlordFilm\(\{ def: boss\.def, named: !!named, nemesis: !!boss\.nem, met: hasMet\(this\.meta\.entrances, ek\) \}, this\.meta\)/);
  assert.ok(src.indexOf('warlordFilm({') < src.indexOf('this.meta.entrances = withMet(this.meta.entrances, ek)'));
  assert.match(src, /markFilm\(this\.meta, wf\.name\);\s*saveMeta\(this\.meta\);/);
  assert.match(src, /this\.startIntro\(how === 'played'\)/);
  // (the army's fall in place of its scene, before its end card)
  assert.match(src, /const broken = storyFilmsOn\(!!this\.auto\) \? armyBrokenFilm\(id\) : undefined;\s*if \(broken\) await playStory\(broken\);\s*else if \(settings\(\)\.cinematics\) await this\.scenes\.play/);
  // (the keep: the stage kept as told, its film owed outside Auto, and the map where it ends)
  assert.match(src, /this\.meta\.keepFilm = stage;\s*saveMeta\(this\.meta\);\s*if \(keepFilm && storyFilmsOn\(!!this\.auto\)\) this\.notices\.owe\(\(q\) => oweKeepFilm\(q, stage\)\)/);
  assert.match(src, /playStory\(film\)\.then\(\(\) => this\.home\.keepFilmEnd\(\)\)\.finally\(done\)/);
  // (the road: its flag in the road's save, set before it plays; then the War Council)
  assert.match(src, /this\.meta\.longRoad = \{ \.\.\.roadOf\(this\.meta\), filmed: true \};\s*saveMeta\(this\.meta\);\s*if \(storyFilmsOn\(!!this\.auto\)\) return void playStory\(rf\)\.then\(\(\) => this\.setOutOnRoadNow\(s\)\)/);
  // (the ending: before the last army's clear scene, the ruler's cut; a save past it owed its card at the camp)
  assert.ok(src.indexOf("endingFilm(rulerOf(settings().ruler).id);\n        markFilm(this.meta, 'the-ending')") < src.indexOf("void this.queueScene({ kind: 'armyClear', army: army.id })"));
  assert.match(src, /if \(storyFilmsOn\(!!this\.auto\) && endingDue\(clearedCount\(this\.meta\), this\.meta\)\) \{\s*markFilm\(this\.meta, 'the-ending'\);\s*saveMeta\(this\.meta\);\s*this\.notices\.owe\(oweEnding\)/);
  // (the intro: before the king's pick)
  assert.match(src, /private async opening\([\s\S]{0,200}introFilm\(this\.meta\)[\s\S]{0,200}markFilm\(this\.meta, film\.name\);\s*saveMeta\(this\.meta\);\s*if \(!shown\) await playStory\(film\);\s*\}/);
  assert.match(src, /if \(!fell\) await this\.opening\(titled\);\s*const picked = pickKing/);
  // (INTRO-AFTER: where the first fight opens the game, the film follows it, on the way to the king's pick)
  assert.match(src, /if \(falls\) \{\s*(?:\/\/[^\n]*\s*)?saveMeta\(this\.meta\);\s*this\.wearFall\(true\);/);
  assert.match(src, /if \(film\) markFilm\(f\.kept, film\.name\);\s*saveMeta\(f\.kept\);\s*if \(film\) await playStory\(film, true\);/);
  assert.match(src, /army && this\.pay\?\.firstClear && storyFilmsOn\(!!this\.auto\) && endingDue\(/);
  assert.match(src, /const film = storyFilmsOn\(false\) \? introFilm\(this\.meta\)/);
  // (no hook asks the Cinematics setting: it governs the painted scenes alone)
  const hooks = src.split('\n').filter((l) => /warlordFilm|armyBrokenFilm\(id\)|oweKeepFilm\(q, stage\)|playStory\(rf\)|endingDue\(|introFilm\(/.test(l));
  assert.ok(hooks.length >= 6);
  for (const l of hooks) assert.doesNotMatch(l, /scenesOn|cinematics/, l.trim());
  // (none of it touches the simulation)
  for (const f of ['src/storyFilmRules.ts', 'src/storyFilm.ts']) assert.doesNotMatch(readFileSync(f, 'utf8'), /stepBattle|\bplace\(|from '\.\/sim\/battle'/);
});

test('the build: the rulers\u2019 cuts for the web build alone, unlisted; the rest kept offline', () => {
  const build = readFileSync('build.mjs', 'utf8');
  assert.match(build, /const ENDING_CUTS = storeArg !== 'play' && existsSync\('src\/films\/ending'\)/);
  assert.match(build, /__ENDING_CUTS__: JSON\.stringify\(ENDING_CUTS\)/);
  const copy = build.slice(build.indexOf('for (const r of ENDING_CUTS)'));
  assert.doesNotMatch(copy.slice(0, copy.indexOf('\n')), /AUDIO_FILES/, 'never in the service worker\u2019s FILES');
});

test('every video the game makes has a clear poster, so Android draws no grey play mark before its first frame', () => {
  const made = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).flatMap((f) => [...readFileSync(`src/${f}`, 'utf8').matchAll(/(?:createElement|\bel)\('video'[^\n]*\n([^\n]*)/g)].map((m) => [f, m[1]]));
  // (the fourth: the studio's film, STUDIO-SCREEN)
  assert.equal(made.length, 4);
  for (const [f, next] of made) assert.match(next, /^\s*\w+\.poster = CLEAR_POSTER;$/, f);
  assert.doesNotMatch(readFileSync('src/index.html', 'utf8'), /<video/);
});
