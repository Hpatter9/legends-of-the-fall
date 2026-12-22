// KF-SPELLS (docs/notes/kf-spells.md): the owner's paintings of the 45 royal spells KING-FIRST added.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import '../src/sim/battle';
import { SPELL_IDS, SPELLS } from '../src/sim/spells';
import { reachOf } from '../src/sim/spellShapes';
import { SCHOOLS } from '../src/sim/schools';
import { CAST_LOOKS } from '../src/kingCastRules';
import { KEPT_NEEDS } from '../src/render/keptNeedsData';
import { leanSheet } from '../src/render/texReadyRules';
import { BODY } from '../src/render/onFighterRules';
import { FALL_MS, FRONT_ALPHA, GROUND_LINE, isRoyal, LEAD, lineAt, overBody, ROYAL_CELL, ROYAL_LOOKS, ROYAL_ROWS, royalSheet, royalStage, RUN_MS, schoolOf, type Royal } from '../src/render/royalPaintRules';

const ALL = Object.keys(ROYAL_LOOKS) as Royal[];

test('each of the 45 has its row on its own school\'s sheet, and its look', () => {
  assert.equal(ALL.length, 45);
  assert.deepEqual(Object.values(ROYAL_ROWS).flat().sort(), [...ALL].sort());
  for (const id of ALL) {
    assert.ok(SPELL_IDS.includes(id), id);
    assert.equal(CAST_LOOKS[id].school, schoolOf(id), id);
    assert.ok(Object.values(SCHOOLS).some((s) => (s.spells as readonly string[]).includes(id)), id);
  }
});

test('every sheet is four cells to a row, each painting clear of its cell\'s edges and standing on its ground', async () => {
  const sharp: typeof import('sharp').default = createRequire(__filename)('sharp');
  for (const [school, rows] of Object.entries(ROYAL_ROWS)) {
    const file = `src/art/fx/royal/${school}.webp`;
    const { data, info } = await sharp(file).extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], [4 * ROYAL_CELL, rows.length * ROYAL_CELL], school);
    for (const [row, id] of rows.entries())
      for (let col = 0; col < 4; col++) {
        const a = (x: number, y: number): number => data[(row * ROYAL_CELL + y) * info.width + col * ROYAL_CELL + x];
        let [edge, solid] = [0, 0];
        for (let y = 0; y < ROYAL_CELL; y++) for (let x = 0; x < ROYAL_CELL; x++) {
          if (Math.min(x, y, ROYAL_CELL - 1 - x, ROYAL_CELL - 1 - y) < 5) edge = Math.max(edge, a(x, y));
          if (a(x, y) > 128) solid++;
        }
        assert.ok(edge < 24, `${id} ${col} touches its edge: ${edge}`);
        assert.ok(solid > 40, `${id} ${col} is empty`);
        // (drawn whole over a hero, its middle must be clear of the body: ON-FIGHTER)
        const look = ROYAL_LOOKS[id];
        if (!look.front || col === 0) continue;
        const tile = ROYAL_CELL / look.w;
        const foot = (look.foot ?? GROUND_LINE) * ROYAL_CELL;
        let [sum, n] = [0, 0];
        for (let y = Math.round(foot - BODY.TO * tile); y < foot - BODY.FROM * tile; y++) for (let x = Math.round(ROYAL_CELL / 2 - (BODY.W / 2) * tile); x < ROYAL_CELL / 2 + (BODY.W / 2) * tile; x++) { sum += a(x, y) / 255; n++; }
        assert.ok((sum / n) * FRONT_ALPHA <= BODY.CEILING, `${id} ${col} covers ${(sum / n).toFixed(2)} of the hero in it`);
      }
  }
});

test('the strike shows at the moment its number does, and the wind-up is never longer than a flash', () => {
  for (const id of ALL) {
    const { hit, ms } = ROYAL_LOOKS[id];
    const lead = LEAD[hit];
    assert.ok(lead <= BODY.FLASH_MS, id);
    assert.equal(royalStage(lead - 1, hit, lead, ms)!.i, hit - 1, `${id}: not before`);
    assert.equal(royalStage(lead, hit, lead, ms)!.i, hit, `${id}: at it`);
    // (all four stages are seen, in order, and it is over when it says)
    const seen = new Set<number>();
    let last = 0;
    for (let t = 0; t < lead + ms; t += 4) {
      const s = royalStage(t, hit, lead, ms)!;
      assert.ok(s.i >= last && s.alpha >= 0 && s.alpha <= 1 && s.mix >= 0 && s.mix <= 1, `${id} at ${t}`);
      last = s.i;
      seen.add(s.i);
    }
    assert.equal(seen.size, 4, id);
    assert.equal(royalStage(lead + ms, hit, lead, ms), null);
  }
});

test('one that falls has the whole of its fall before its strike, and is seen coming down at the last', () => {
  const fall = 800;
  assert.equal(royalStage(400, 2, fall, 700)!.i, 0);
  assert.equal(royalStage(fall - FALL_MS + 1, 2, fall, 700)!.i, 1);
  assert.equal(royalStage(fall - 1, 1, fall, 700)!.i, 0);
  assert.equal(royalStage(fall, 1, fall, 700)!.i, 1);
});

test('what runs along a line reaches its tiles in order, all of them quickly', () => {
  const at = Array.from({ length: 11 }, (_, i) => lineAt(i, 11));
  assert.deepEqual(at, [...at].sort((a, b) => a - b));
  assert.equal(at[0], 0);
  assert.equal(at[10], RUN_MS);
  assert.equal(lineAt(0, 1), 0);
});

test('a picture is thin over a fighter once its flash is done', () => {
  assert.equal(overBody(0), 1);
  assert.equal(overBody(BODY.FLASH_MS - 1), 1);
  assert.equal(overBody(BODY.FLASH_MS + 200), BODY.CEILING);
  assert.equal(overBody(BODY.FLASH_MS + 200, true), FRONT_ALPHA);
});

test('each is laid the way its spell reaches: along its line, over its field, on whom it strikes', () => {
  for (const id of ALL) {
    const look = ROYAL_LOOKS[id];
    const r = reachOf(id);
    if (r === 'column' || r === 'row') assert.ok(['line', 'roll', 'throw'].includes(look.lay), id);
    if (r === 'square5') assert.ok(look.lay === 'ground' && (look.w >= 4 || look.spots?.length === 5), `${id} covers its 5x5`);
    if (r === 'cone' || r === 'diamond' || r === 'cross') assert.equal(look.lay, 'ground', id);
    if (r === 'bigCross') assert.equal(look.lay, 'flat', id);
    // (nothing runs or stands on one tile for a spell over the whole field)
    if (SPELLS[id].target === 'all') assert.ok(['guard', 'touch', 'middle'].includes(look.lay), id);
  }
});

test('its sheet is kept for a fight whose king has the spell, and built for the offline game', () => {
  const build = readFileSync('build.mjs', 'utf8');
  assert.match(build, /SPELL_ART_FILES\.push\(`fx\/royal\/\$\{f\}`\)/);
  for (const id of ALL) {
    const sheet = royalSheet(schoolOf(id));
    assert.ok(leanSheet(sheet), sheet);
    assert.ok(KEPT_NEEDS.spell[id]?.includes(sheet), `${id} needs ${sheet}`);
    assert.ok(existsSync(`src/art/fx/royal/${schoolOf(id)}.webp`));
  }
  assert.ok(!isRoyal('meteor'));
});
