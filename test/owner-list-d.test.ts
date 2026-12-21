// OWNER-LIST D (docs/notes/owner-list-d.md): the War Council's hero grid shows each hero's painted face and shoulders in place of its pixel
// sprite: which tile a hero shows, that every hero has its two tiles and that they are small, that they are served and kept for offline
// play, and that the grid fetches and decodes them ahead, the sprite standing in until then; the party on the bar stays as sprites.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { ALL_HEROES } from '../src/sim/units';
import { NO_PARTY_FACE, partyFaceUrl } from '../src/partyFaceRules';

test('a hero shows its plain painting\'s tile, its awakened form\'s once awakened; a kind with no painting keeps its sprite', () => {
  assert.equal(partyFaceUrl('knight', 0), 'party-faces/knight.webp');
  assert.equal(partyFaceUrl('knight', 2), 'party-faces/awakened-knight.webp');
  // (a summon, a foe or a kind with no face box: none, so the sprite)
  assert.equal(partyFaceUrl('wolf', 0), null);
  assert.equal(partyFaceUrl('orcGrunt', 0), null);
  assert.deepEqual(NO_PARTY_FACE, [], 'every hero has a painting today');
});

test('every hero has its two tiles, each a small webp (cut by tools/owner-list-d/cut.py)', () => {
  let total = 0;
  for (const kind of ALL_HEROES) {
    for (const aw of [0, 1]) {
      const url = partyFaceUrl(kind, aw);
      assert.ok(url, `${kind} has a tile`);
      const file = `src/art/${url}`;
      assert.ok(existsSync(file), `${file} cut`);
      const size = statSync(file).size;
      assert.ok(size < 12_000, `${file} is small (${size} bytes)`);
      // (a webp: RIFF....WEBP)
      const head = readFileSync(file).subarray(0, 12).toString('latin1');
      assert.ok(head.startsWith('RIFF') && head.endsWith('WEBP'), `${file} is a webp`);
      total += size;
    }
  }
  assert.ok(total < 900_000, `all the tiles together stay light (${total} bytes)`);
});

test('the tiles are served beside the hero art and kept for offline play', () => {
  const build = readFileSync('build.mjs', 'utf8');
  assert.match(build, /readdirSync\('src\/art\/party-faces'\)/);
  assert.match(build, /copyFileSync\(`src\/art\/party-faces\/\$\{f\}`, `\$\{out\}\/party-faces\/\$\{f\}`\);\n\s*HERO_ART_FILES\.push\(`party-faces\/\$\{f\}`\);/);
  assert.match(build, /\$\{HERO_ART_FILES\.map/, 'the hero art list is in the service worker\'s files');
});

test('the grid shows the painting, decoded ahead, the sprite standing in until it has; the party on the bar stays as sprites', () => {
  const party = readFileSync('src/party.ts', 'utf8');
  assert.match(party, /const url = partyFaceUrl\(kind, awakenedOf\(m, kind\)\);/);
  assert.match(party, /face\.append\(url \? partyFaceEl\(url, sprite\) : sprite\);/);
  // (fetched and decoded as the game starts and as the Council opens)
  assert.equal((party.match(/this\.warmFaces\(\);/g) ?? []).length, 2);
  const faces = readFileSync('src/partyFaces.ts', 'utf8');
  assert.match(faces, /img\.decode\(\)/);
  assert.match(faces, /box\.append\(under\);/, 'the sprite under the picture until it has decoded');
  assert.match(faces, /img\.addEventListener\('error', \(\) => img\.remove\(\)\);/, 'a picture that will not load leaves the sprite');
  // (the line of heroes over March to battle draws their sprites as before)
  assert.doesNotMatch(readFileSync('src/partyLine.ts', 'utf8'), /party-faces|partyFace/);
  // (the rules are pure)
  assert.doesNotMatch(readFileSync('src/partyFaceRules.ts', 'utf8'), /document\.|window\./);
});
