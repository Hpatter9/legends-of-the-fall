// SWING-READY (docs/notes/swing-ready.md): what goes to the graphics card first, and the first swings' frames made before they are asked for.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { attackTween, easedFrames } from '../src/render/motionRules';
import { DECODE_AHEAD, HAND_BUDGET_MS, QUICK_GAP_MS, warmRank } from '../src/render/texReadyRules';
import { decodeApart } from '../src/render/decodeApart';

test('the fighters go up first, their strips next, then what any fight draws, then what it may', () => {
  const ids = ['spell-sheet-g-spells', 'bfx-px-0', 'status-atlas', 'fighter:hero_res_paladin:swing', 'painted-battle', 'fighter:hero_res_paladin_back', 'king:iron_stag-idle-se', 'next:orc'];
  assert.deepEqual([...ids].sort((a, b) => warmRank(a) - warmRank(b)), ['fighter:hero_res_paladin_back', 'next:orc', 'fighter:hero_res_paladin:swing', 'status-atlas', 'painted-battle', 'king:iron_stag-idle-se', 'spell-sheet-g-spells', 'bfx-px-0']);
  assert.ok(DECODE_AHEAD <= 4, 'only a few pictures are held decoded for it');
  assert.ok(HAND_BUDGET_MS <= 8 && QUICK_GAP_MS >= 100);
});

test('every frame a swing can be eased out of is made ahead, and no other', () => {
  for (let count = 1; count <= 16; count++) {
    const asked = new Set<number>();
    for (let p = 0; p <= 1; p += 0.001) { const f = attackTween(p, count); if (f >= 0) asked.add(f); }
    assert.deepEqual([...asked].sort((a, b) => a - b), easedFrames(count), `${count} poses`);
  }
});

test('a picture decoded apart is whole or none at all, and none is no fault', async () => {
  const g = globalThis as Record<string, unknown>;
  const was = [g.fetch, g.createImageBitmap];
  let shut = 0;
  const pic = (width: number) => ({ width, height: 10, close: () => shut++ });
  const img = { src: 'x', currentSrc: '', naturalWidth: 20, naturalHeight: 10 } as HTMLImageElement;
  g.fetch = async () => ({ ok: true, blob: async () => ({}) });
  g.createImageBitmap = async () => pic(20);
  assert.equal((await decodeApart(img))?.width, 20);
  g.createImageBitmap = async () => pic(7);
  assert.equal(await decodeApart(img), null);
  assert.equal(shut, 1, 'one of another size is closed, not used');
  g.fetch = async () => ({ ok: false });
  assert.equal(await decodeApart(img), null);
  g.fetch = async () => { throw new Error('no line'); };
  assert.equal(await decodeApart(img), null);
  [g.fetch, g.createImageBitmap] = was;
});

test('every bitmap made for a hand-over is closed, and the sheet keeps its own picture', () => {
  const src = readFileSync('src/render/texReady.ts', 'utf8');
  assert.match(src, /finally \{\s+source\.resource = own;\s+pic\.close\(\);/);
  assert.match(src, /a\.pic\?\.close\(\);\s+AHEAD\.delete\(id\);/, 'one no longer wanted too');
  // (an hour's play found these held for good: decoded for a fighter whose fight had ended first)
  const ease = readFileSync('src/render/sheets.ts', 'utf8');
  assert.match(ease, /if \(sheets\.includes\(id\) \|\| pic === 'decoding'\) continue;\s+pic\?\.close\(\);\s+easing\.delete\(id\);/);
  assert.equal(readFileSync('src/main.ts', 'utf8').match(/easeNext\(\[\]\)/g)?.length, 2, 'swept as the board is left, and again at the camp');
});

test('no cut of a sheet is left registered on a picture that lives for good (FIX-SPEED 3: an hour of play kept thousands)', () => {
  const fx = readFileSync('src/render/blenderFxArt.ts', 'utf8');
  assert.match(fx, /t\.source = Texture\.EMPTY\.source;\s+t\.update\(\);[\s\S]{0,220}Texture\.EMPTY\.source\.off\('resize', t\.update, t\);/);
  assert.match(readFileSync('src/render/boardLife.ts', 'utf8'), /if \(have\?\.\[0\]\?\.source === lifeSheet\.source\) return have;/, 'the board\'s creatures are cut once');
});

test('the fight writes its numbers and words in styles it keeps, so words alike are drawn once', () => {
  const fx = readFileSync('src/render/fx.ts', 'utf8');
  const texts = fx.match(/new Text\(\{[\s\S]*?\}\)/g) ?? [];
  assert.ok(texts.length >= 2);
  assert.equal((fx.match(/new Text\(/g) ?? []).length, (fx.match(/style: styleOf\(/g) ?? []).length, 'a text with a style of its own');
  assert.doesNotMatch(fx, /\btxt\.style\b/, 'a kept style is never changed');
  // (each Eidolon's word over the heroes is one the fight has)
  for (const [, what] of /RIDER_WORDS[^{]*\{([^}]*)\}/.exec(fx)![1].matchAll(/: '(\w+)'/g)) assert.match(fx, new RegExp(`${what}: '`), what);
});
