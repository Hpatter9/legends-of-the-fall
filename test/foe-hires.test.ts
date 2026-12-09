// FOE-HIRES (docs/notes/foe-hires.md): the foes' painted faces: every painted foe has its face cut and its painting behind it, a foe drawn
// from a painted sheet shares its face, and the build serves the faces, keeps them offline and smooths them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FACE_ONLY_FOES, PAINTED_FOES, foeFaceOf, foeFaceUrl, foePaintingOf } from '../src/foeFaceRules';
import { UNITS } from '../src/sim/units';
import { ARMIES, bossesOf } from '../src/sim/armies';

test('every painted foe is a foe with its face cut and its painting behind it', () => {
  for (const id of PAINTED_FOES) {
    assert.equal(UNITS[id]?.side, 'foe', id);
    assert.ok(existsSync(`src/art/foe-faces/${id}.webp`), id);
    assert.ok(existsSync(`src/art/cine/foe-${id}.webp`), id);
    assert.equal(foeFaceOf(id), id);
    assert.equal(foePaintingOf(id), id);
  }
});

test('a face-only foe (the art consistency pass) has its face cut but no cine painting, and no figure is asked of the films', () => {
  for (const id of FACE_ONLY_FOES) {
    assert.equal(UNITS[id]?.side, 'foe', id);
    assert.ok(existsSync(`src/art/foe-faces/${id}.webp`), id);
    assert.ok(!(PAINTED_FOES as readonly string[]).includes(id), `${id} is in one list only`);
    assert.equal(foeFaceOf(id), id);
    assert.equal(foePaintingOf(id), null, `${id}: the boss card keeps its sprite`);
  }
});

test('a foe drawn from a painted sheet shares its face; a hero or an unpainted foe has none', () => {
  assert.equal(foeFaceOf('calBoss1'), 'orcWarlord');
  assert.equal(foeFaceOf('ogre'), 'clanOgre');
  assert.equal(foeFaceOf('imp'), 'hellImp');
  assert.equal(foeFaceOf('knight'), null);
  // (since the art consistency pass every army's foe has a face; the spearman, the elites, the Eidolons and the trials' champions do not)
  assert.equal(foeFaceOf('spearman'), null);
  assert.equal(foeFaceOf('orcArcher'), 'orcArcher');
  assert.equal(foePaintingOf('orcArcher'), null);
  assert.equal(foeFaceOf('nobody'), null);
  assert.equal(foeFaceUrl('orcGrunt'), 'foe-faces/orcGrunt.webp');
});

test('the build serves the faces and keeps them offline, and the page smooths them', () => {
  const build = readFileSync('build.mjs', 'utf8');
  assert.match(build, /src\/art\/foe-faces/);
  assert.match(build, /FOE_FACE_FILES\.map/);
  assert.match(build, /src\/foeFace\.css/);
  assert.match(readFileSync('src/foeFace.css', 'utf8'), /canvas\.foeFace\.foeFace \{ image-rendering: auto; \}/);
});

test('BOSS-INTRO-FACES: every army boss but the second forest boss has a painting for its intro card', () => {
  const unpainted = ARMIES.flatMap((a) => bossesOf(a).map((b) => b.id)).filter((id) => !foeFaceOf(id) || !existsSync(`src/art/cine/foe-${foeFaceOf(id)}.webp`));
  assert.deepEqual([...new Set(unpainted)], ['forestBoss2']);
  // (the intro asks the herald's painting first, then this, then the sprite's whole figure)
  assert.match(readFileSync('src/main.ts', 'utf8'), /heraldPortrait\(boss\.def, 'heraldIntro'\) \?\? bossFigure\(boss\.def, 'heraldIntro'\) \?\? wholeFigure\(/);
});
