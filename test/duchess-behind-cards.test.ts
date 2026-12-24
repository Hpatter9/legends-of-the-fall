// Duchess at the edge of the fight's panel stands behind every card and sheet: she lay over a fight's result card and took the taps meant for
// "Fight the last wave again" (docs/notes/last-wave-retry.md). `node tools/last-wave/touch.mjs` asks the real page the same.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { BACK_LAYERS } from '../src/backRules';

const page = readFileSync('src/index.html', 'utf8');
const at = (id: string): number => {
  const i = page.search(new RegExp(`<div id="${id}"`));
  assert.ok(i > 0, `#${id} is in the page`);
  return i;
};

test('she is given no height of her own, anywhere', () => {
  const files = readdirSync('src').filter((f) => /\.(css|ts|html)$/.test(f));
  for (const f of files) {
    for (const [rule, sel] of readFileSync(`src/${f}`, 'utf8').matchAll(/([^{}\n]*\.duchess(?![\w-])[^{}\n]*)\{[^{}]*\}/g)) {
      if (/\.uiCard\.duchess/.test(sel)) continue; // (the card about her, not her)
      assert.doesNotMatch(rule, /z-index/, `${f}: ${sel.trim()}`);
    }
  }
});

test('she stands in the page after the panel and before the first card', () => {
  assert.match(readFileSync('src/duchess.ts', 'utf8'), /getElementById\('result'\);\s*if \(card\) card\.before\(this\.root\);/);
  assert.ok(at('stage') < at('panel') && at('panel') < at('result'), 'the board and the panel come before her');
  // (what the page itself holds after her lies over her; the rest are added at its end, or hold a height, as the boss's card does)
  for (const id of ['gacha', 'home', 'party', 'settings']) assert.ok(at('result') < at(id), `#${id} comes after her`);
  assert.match(page, /#bossCard \{[^}]*z-index: [1-9]/);
});

test('no layer of the page is sent below her', () => {
  const css = readdirSync('src').filter((f) => /\.(css|ts|html)$/.test(f)).map((f) => readFileSync(`src/${f}`, 'utf8')).join('\n');
  for (const l of BACK_LAYERS) {
    const name = l.sel.match(/[#.][\w-]+/)![0];
    for (const [rule] of css.matchAll(new RegExp(`(?:^|[\\s,}])\\${name}(?:\\.[\\w-]+)* \\{[^}]*\\}`, 'g'))) assert.doesNotMatch(rule, /z-index: *-/, name);
  }
});
