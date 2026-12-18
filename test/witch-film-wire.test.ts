// WITCH-FILM (docs/notes/witch-film.md): the Frost Witch's last quest battle, "The Annotated Winter", plays its two films in place of its
// painted story: `witch-winter` before the fight and `witch-joins` after the first win; the reduced-motion card keeps every line; the
// Scenes list replays them; the files are kept offline. The page's hooks are read from its source, as the other film tests do.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FILM_NAMES, filmPlan } from '../src/eidolonFilmRules';
import { QUEST_FILMS, STORY_FILM_NAMES, filmOffer, questFilm, questFilmRows } from '../src/storyFilmRules';
import { questBattleById } from '../src/sim/questBattles';
import type { Scene } from '../src/sim/sceneKit';

const ALL = [...FILM_NAMES, ...STORY_FILM_NAMES];

/** Every line a story's painted scene shows: its captions, what is said and told, and its title cards. */
function sceneWords(sc: Scene): string[] {
  const out: string[] = [];
  for (const s of sc.shots as Array<{ caption?: string; lines?: Array<{ text: string }>; title?: { name?: string; over?: string } }>) {
    if (s.caption) out.push(s.caption);
    for (const l of s.lines ?? []) out.push(l.text);
    if (s.title?.name) out.push(s.title.name);
    if (s.title?.over) out.push(s.title.over);
  }
  return out;
}

test('the Annotated Winter\u2019s story before and after is a film, when its file is in', () => {
  assert.deepEqual(questFilm('quest:kbWitchWinter', ALL), { name: 'witch-winter', url: 'films/witch-winter.mp4' });
  assert.deepEqual(questFilm('questAfter:kbWitchWinter', ALL), { name: 'witch-joins', url: 'films/witch-joins.mp4' });
  assert.equal(questFilm('quest:kbWitchWinter', []), undefined, 'no file: the painted scene, as before');
  assert.equal(questFilm('quest:kbWitchMargins', ALL), undefined, 'her other battles keep their painted scenes');
  for (const name of Object.values(QUEST_FILMS)) assert.ok(STORY_FILM_NAMES.includes(name), name);
  for (const key of Object.keys(QUEST_FILMS)) assert.ok(questBattleById(key.split(':')[1]), `${key} is a quest battle`);
});

test('the film\u2019s card under reduced motion keeps every line the player reads in the painted story', () => {
  const qb = questBattleById('kbWitchWinter')!;
  for (const [key, scene] of [['quest:kbWitchWinter', qb.before([])], ['questAfter:kbWitchWinter', qb.after([])]] as const) {
    const film = questFilm(key, ALL)!;
    assert.equal(filmPlan(film, true), 'offer');
    const card = filmOffer(film);
    const text = [card.eyebrow, card.title, ...card.lines].join(' ');
    for (const line of sceneWords(scene)) assert.ok(text.includes(line), `${key}: "${line}" on the card`);
  }
  assert.equal(filmOffer(questFilm('quest:kbWitchWinter', ALL)!).button, 'To the field');
});

test('the film\u2019s captions carry the story\u2019s lines (its script, read as text)', () => {
  const script = readFileSync('tools/witch-film/script.py', 'utf8');
  const qb = questBattleById('kbWitchWinter')!;
  for (const line of [...sceneWords(qb.before([])), ...sceneWords(qb.after([]))]) {
    assert.ok(script.includes(line.replace(/\.$/, '')), `"${line}" in a caption`);
  }
});

test('the Scenes list replays each film once its moment has come', () => {
  assert.deepEqual(questFilmRows(undefined, ALL).map((r) => [r.id, r.seen]), [['quest:kbWitchWinter', false], ['questAfter:kbWitchWinter', false]]);
  const told = questFilmRows({ told: ['kbWitchWinter'] }, ALL);
  assert.deepEqual(told.map((r) => r.seen), [true, false], 'told before the fight: the first film only');
  assert.deepEqual(questFilmRows({ told: ['kbWitchWinter'], won: ['kbWitchWinter'] }, ALL).map((r) => r.seen), [true, true]);
  assert.deepEqual(questFilmRows({ told: ['kbWitchWinter'] }, []), [], 'no files: no rows');
  assert.match(readFileSync('src/codexView.ts', 'utf8'), /for \(const f of questFilmRows\(m\.quests\)\) \{\s*if \(!f\.seen\) continue;/);
});

test('the page: the film in place of the painted scene, outside Auto; the after-film on the first win; replays by key', () => {
  const src = readFileSync('src/main.ts', 'utf8');
  assert.match(src, /const film = storyFilmsOn\(!!this\.auto\) \? questFilm\(`quest:\$\{id\}`\) : undefined;\s*if \(card\) await showChainCard\(card\);\s*else if \(film\) await playStory\(film\);\s*else await this\.scenes\.play\(qb\.before/);
  assert.match(src, /const after = storyFilmsOn\(!!this\.auto\) && !practice \? questFilm\(`questAfter:\$\{qb\.id\}`\) : undefined;\s*void \(after \? playStory\(after\) :/);
  assert.match(src, /const quest = questFilm\(id\);\s*if \(quest\) return playFilm\(quest\);/);
  // (the story's once is still the story's: marked told before the film plays)
  assert.ok(src.indexOf('markStoryTold(this.meta, id);') < src.indexOf('questFilm(`quest:${id}`)'));
});

test('the files are in and kept offline with the other films', () => {
  for (const name of Object.values(QUEST_FILMS)) assert.ok(existsSync(`src/films/${name}.mp4`), `src/films/${name}.mp4`);
  // (build.mjs copies every top-level film and lists it in the service worker's FILES)
  assert.match(readFileSync('build.mjs', 'utf8'), /copyFileSync\(`src\/films\/\$\{f\}\.mp4`, `\$\{out\}\/films\/\$\{f\}\.mp4`\);\s*AUDIO_FILES\.push\(`films\/\$\{f\}\.mp4`\);/);
});
