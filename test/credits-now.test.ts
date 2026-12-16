// CREDITS-NOW (docs/notes/credits-now.md): every asset file the game can ship (under src/art, src/sfx and src/audio, and the fonts
// build.mjs copies) has a credit: a rule in credits-map.json that names words of CREDITS.md and entries of the Credits page. It is the
// check `node tools/credits-now/audit.mjs` makes, so a new picture or sound without a credit fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CREDIT_GROUPS, PLAYER_CREDITS } from '../src/data/credits';
// @ts-expect-error: a plain Node module of the tool's, with no types
import { assetFiles, audit, fontFiles, globRe, readMap } from '../tools/credits-now/check.mjs';

const record = readFileSync('CREDITS.md', 'utf8');
const entries = CREDIT_GROUPS.flatMap((g) => PLAYER_CREDITS[g]);
const pageIds = entries.map((e) => e.id);
const files: string[] = assetFiles();
const { rules } = readMap();
const run = (fs: string[]) => audit({ files: fs, rules, record, pageIds });

test('every asset file has a credit', () => {
  // (a floor that the listing found the art at all: about 3,830 files since ART-TIDY took out the 380 the build never shipped)
  assert.ok(files.length > 3500, `${files.length} files read`);
  const { uncovered } = run(files);
  assert.deepEqual(uncovered, [], `no credit (add a rule to credits-map.json and its lines to CREDITS.md): ${uncovered.join(', ')}`);
});

test('each rule points at words CREDITS.md holds and at entries the Credits page has', () => {
  const res = run(files);
  assert.deepEqual(res.badRecord.map((r: { record: string }) => r.record), [], 'CREDITS.md does not hold these');
  assert.deepEqual(res.badPage.map((r: { files: unknown }) => r.files), [], 'these rules name no entry, or one the page does not have');
});

test('the Credits page’s entries have ids, each its own', () => {
  assert.equal(new Set(pageIds).size, pageIds.length);
  for (const id of pageIds) assert.match(id, /^[a-z0-9-]+$/);
});

test('a new file with no rule is caught, and the fonts are among the files', () => {
  assert.deepEqual(run([...files, 'src/art/brand-new/thing.webp']).uncovered, ['src/art/brand-new/thing.webp']);
  const fonts: string[] = fontFiles();
  assert.ok(fonts.length >= 5 && fonts.every((f) => files.includes(f)), fonts.join(', '));
  assert.ok(files.includes('src/audio/camp.opus') && files.includes('src/sfx/cues/' + files.find((f) => f.startsWith('src/sfx/cues/'))!.split('/').pop()));
});

test('the patterns read as meant', () => {
  assert.ok(globRe('src/art/units/hero_*').test('src/art/units/hero_res_cleric.png'));
  assert.ok(!globRe('src/art/units/*').test('src/art/units/hires/orc.png'));
  assert.ok(globRe('src/art/fx/spells/**').test('src/art/fx/spells/half/a-toolkit.webp'));
  assert.ok(globRe('src/audio/{spire,comic}.opus').test('src/audio/comic.opus'));
  assert.ok(!globRe('src/audio/{spire,comic}.opus').test('src/audio/camp.opus'));
});

test('music once credited to tracks the game does not hold is not on the page', () => {
  // (the older battle, boss, camp, victory and triumph files are the game's own theme: CREDITS-NOW laid them against renders of it)
  const text = entries.map((e) => `${e.work} ${e.author ?? ''}`).join(' | ');
  for (const gone of ['Blackmoor Colossus', 'Woodland Fantasy', 'Victory Fanfare', 'Boss Battle #2']) assert.ok(!text.includes(gone), gone);
});
