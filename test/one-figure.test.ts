// ONE-FIGURE (docs/notes/one-figure.md): a hero's battle sheet shows one figure from its first cel to its last. Three heroes' sheets had been
// packed half from single frames of another figure; tools/one-figure/mend.py takes those cels from the hero's own whole sheet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { SWINGS } from '../src/render/swingArt';
import units from '../src/art/units/sheets.json';

test('the Inquisitor, the Sea Reaver and the Nightstalker are drawn as one figure, from their whole sheets', () => {
  execFileSync('python3', ['tools/one-figure/mend.py', '--check'], { stdio: 'pipe' });
});

test('the packer leaves out the single frames of another figure, so a packing never mixes them in again', () => {
  const src = readFileSync('tools/heroes-20/pack-sheets.py', 'utf8');
  const set = src.match(/^OTHER_FIGURE = \{(.*)\}$/m)?.[1] ?? '';
  for (const h of ['inquisitor', 'seaReaver', 'nightstalker']) assert.ok(set.includes(`'${h}'`), h);
});

test("the Sea Reaver's fuller attack is laid from his own cels, in the sheet's own cel, with his third pose as the blow", () => {
  for (const s of ['hero_res_sea_reaver', 'hero_res_sea_reaver_back']) {
    const l = (units as unknown as Record<string, { w: number; h: number }>)[s], g = SWINGS[s]!;
    assert.deepEqual([g.key, g.before, g.after, g.x, g.y, g.w, g.h], [2, 3, 2, 0, 0, l.w, l.h], s);
  }
});
