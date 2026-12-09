// ART-WIRE heroes (docs/notes/art-wire-heroes.md): every attack in-between strip the game registers is two cels of its sheet's own size, for
// a row the sheet has; REAR-ART 2's rear strips among them, and the one sent back left out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import units from '../src/art/units/sheets.json';
import awakened from '../src/art/awakened/manifest.json';

type Layout = { w: number; h: number; rows: string[] };
const LAYOUTS = { ...(units as unknown as Record<string, Layout>), ...(awakened.layouts as unknown as Record<string, Layout>) };
const DIR = 'src/art/attack-inbetweens';
/** A PNG's width and height, read from its header. */
const size = (file: string): [number, number] => {
  const b = readFileSync(file);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};
/** The register's sheets and the rows each has a strip for, read from its source (it imports pictures, which the tests do not load). */
const REGISTER = readFileSync('src/render/attackInbetweenArt.ts', 'utf8');
const FILE = new Map([...REGISTER.matchAll(/^import (\w+) from '\.\.\/art\/attack-inbetweens\/(.+\.png)';$/gm)].map((m) => [m[1], m[2]]));
/** Each sheet's rows and the strip each plays (an alternate may share its attack's strip, `register-inbetweens.py`). */
const STRIPS = new Map([...REGISTER.matchAll(/^  (\w+): \{ (.*) \},$/gm)].map((m) => [m[1], new Map([...m[2].matchAll(/(attack2?): (\w+)/g)].map((r) => [r[1], FILE.get(r[2])!]))]));
const registered = new Map([...STRIPS].map(([s, rows]) => [s, [...rows.keys()]]));

test('every registered in-between strip is two cels of its sheet, for a row the sheet has, and every strip on disk is registered', () => {
  assert.ok(registered.size > 100, `${registered.size} sheets`);
  const used = new Set<string>();
  for (const [sheet, rows] of STRIPS) {
    const lay = LAYOUTS[sheet];
    assert.ok(lay, `${sheet} has a layout`);
    for (const [row, file] of rows) {
      assert.ok(file, `${sheet} ${row} has a file`);
      used.add(file);
      assert.ok(lay.rows.includes(row), `${sheet} has an ${row} row`);
      assert.deepEqual(size(`${DIR}/${file}`), [2 * lay.w, lay.h], `${sheet} ${row}`);
    }
  }
  for (const f of readdirSync(DIR).filter((f) => f.endsWith('.png'))) assert.ok(used.has(f), `${f} registered`);
});

test('REAR-ART 2: every rear strip is in, the last (the awakened Demon Swordsman\'s attack) on its third try', () => {
  for (const s of ['hero_res_arc_blade_back', 'awakened_arcBlade_back', 'mythic_astrax_back', 'hero_samurai_archer_back', 'awakened_knight_back', 'hero_res_reaper_back']) {
    assert.deepEqual(registered.get(s), ['attack', 'attack2'], s);
  }
  // (the second batch, PR #849: the Dhampir's attack, the Vampire Lord's attack2 and the Werewolf red look's attack joined their sheets'
  //  other strips)
  for (const s of ['hero_res_dhampir_back', 'hero_res_vampire_lord_back', 'hero_res_werewolf_awakened_back']) {
    assert.deepEqual(registered.get(s), ['attack', 'attack2'], s);
  }
  // (the awakened Demon Swordsman's attack strip went back to be drawn again, twice; its third try landed with ART-WIRE-6b)
  assert.deepEqual(registered.get('awakened_demonSwordsman_back'), ['attack', 'attack2']);
});
