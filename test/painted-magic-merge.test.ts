// PAINTED-MAGIC merge (docs/notes/painted-magic-merge.md): what the merge itself added to PR #904's painted effects.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fx = readFileSync('src/render/fx.ts', 'utf8');
const paint = readFileSync('src/render/battlePaint.ts', 'utf8');

test('the four painted sheets are kept ready for a fight (WAVE-DELAY), each under its own name', () => {
  for (const [file, id] of [['battlePaint', 'painted-battle'], ['paintedMagic', 'painted-magic'], ['paintedFields', 'painted-fields'], ['paintedCommand', 'painted-command']]) {
    const src = readFileSync(`src/render/${file}.ts`, 'utf8');
    assert.match(src, new RegExp(`keepReady\\('${id}', source\\);`), file);
    assert.match(src, /loadImage\(url\)/, `${file} decodes its sheet before it is used`);
  }
});

test("every painted effect asks the automatic cool mode (COOL-RUN), never the player's switch alone", () => {
  assert.ok(!/settings\(\)\.saver/.test(fx));
});

test("the Meteor Swarm's rock is in the sky from the show's sky beat until the strike lands it, and never outlives its moment", () => {
  // (never left out for want of room above its target, nor scaled to nothing)
  assert.ok(!/k < 0\.16\) return/.test(paint));
  assert.match(paint, /export const SKY_ROCK_MIN = 0\.\d+;/);
  assert.match(paint, /if \(landed \|\| elapsed >= SKY_ROCK_LIMIT_MS\) return false;/);
  // (made at the sky beat on the moment's layer and stepped with it; landed by the wizard's impact; thrown away with the moment)
  assert.match(fx, /const rock = skyRock\(x, y, y - this\.view\.y0, this\.view\.x1 - x\);\s+this\.moment\.root\.addChild\(rock\.view\);\s+this\.momentPaint\.push\(rock\);\s+this\.swarmRocks\.push\(rock\);/);
  assert.match(fx, /for \(const rock of this\.swarmRocks\) rock\.land\(\);\s+this\.swarmRocks = \[\];/);
  assert.match(fx, /this\.momentPaint = \[\];\s+this\.swarmRocks = \[\];/);
  // (the show's dim stays lifted round a rock in the sky)
  assert.match(fx, /\.\.\.this\.swarmRocks\.map\(\(rock\) => \(\{ x: rock\.view\.x, y: rock\.view\.y, r: 110 \}\)\)/);
});
