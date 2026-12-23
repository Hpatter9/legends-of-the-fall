// FIX-SPEED 3 (docs/notes/fix-speed-3.md): the two mends to the renderer (`src/render/pixiMend.ts`), held to the renderer the game ships.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = 'node_modules/pixi.js/lib';

test('the page makes the mends before anything draws', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  assert.ok(main.indexOf("import './render/pixiMend'") > 0);
  assert.ok(main.indexOf("import './render/pixiMend'") < main.indexOf("from './render/"));
});

test('the renderer still has what the mends take hold of', () => {
  // (a new version of it may have mended these itself, or named them otherwise: look at `pixiMend.ts` again)
  const g = readFileSync(`${root}/scene/graphics/shared/Graphics.mjs`, 'utf8');
  assert.match(g, /this\.context = this\._ownedContext = new GraphicsContext\(\)/);
  assert.match(g, /if \(this\._ownedContext && !options\) \{\s*this\._ownedContext\.destroy\(options\);/);
  const c = readFileSync(`${root}/scene/graphics/shared/GraphicsContext.mjs`, 'utf8');
  assert.match(c, /destroy\(options = false\) \{\s*if \(this\.destroyed\) return;/, 'destroyed twice is destroyed once');
  const b = readFileSync(`${root}/rendering/batcher/shared/BatchTextureArray.mjs`, 'utf8');
  assert.match(b, /this\.ids\[t\.uid\] = null;/);
  // (an empty slot and no slot are the same to the one place that reads the table)
  assert.match(readFileSync(`${root}/rendering/batcher/shared/Batcher.mjs`, 'utf8'), /if \(!textureId && textureId !== 0\) return false;/);
});
