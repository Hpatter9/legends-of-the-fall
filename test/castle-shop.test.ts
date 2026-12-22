// CASTLE-SHOP (docs/notes/castle-shop.md): the owner, "Is the shop in the castle page now? It should be if it's gone." Hester's Stall is a
// tap away on the Castle page (a Shop plate beside the Codex and Trophies), and on the shut gate's bar before the castle opens; it wears
// Hester's news as the Heroes tab does; the tavern's way in stays. (The page itself is checked by `tools/castle-shop/shots.mjs`.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newMeta } from '../src/sim/meta';
import { markSeen, newStock } from '../src/sim/stall';

const castle = readFileSync('src/castle.ts', 'utf8');
const home = readFileSync('src/home.ts', 'utf8');
const css = readFileSync('src/castleRemake.css', 'utf8');

test('the Castle page\'s header has a Shop, Hester\'s medal, beside the Codex and Trophies, opening Hester\'s Stall', () => {
  assert.match(castle, /plateButton\(\{ label: 'Shop', icon: 'hester', cls: 'crShop', onClick: \(\) => this\.onShop\?\.\(\) \}\)/);
  assert.match(castle, /utilities\.append\(shop, codex, trophies\);/);
  // (the home screen hands it the way in: the stall on its first tab)
  assert.match(home, /\/\/ \(CASTLE-SHOP: the Castle page's Shop[^\n]*\n\s*\(\) => this\.openShop\(\),\s*\);/);
  assert.match(home, /openShop\(\): void \{\s*openStall\(this\.meta, \(\) => this\.refresh\(\)\);\s*\}/);
});

test('it wears Hester\'s news as the Heroes tab does: her coin while her stock is new or a trader visits', () => {
  assert.match(castle, /setBadge\(b, news\.fresh \|\| news\.visitor \? \{ kind: 'shop' \} : null\);/);
  // (FIX-SPEED: the refresh keeps the news, and the Castle's page wears it when it is drawn: `drawPage`)
  assert.match(home, /this\.shopNews = shop;/);
  assert.match(home, /this\.castle\.setShopNews\(this\.shopNews\);/);
  // (the news is the tab's own: `hesterNews`, new stock until the stall is opened that day)
  const m = newMeta(3);
  assert.equal(newStock(m, 20261205), true);
  markSeen(m, 20261205);
  assert.equal(newStock(m, 20261205), false);
});

test('before the castle opens, the shut gate\'s bar has the Shop too, so the shop is never out of reach', () => {
  assert.match(home, /const stall = el\('button', 'ctChip ctShop'\);[\s\S]*?stall\.addEventListener\('click', \(\) => this\.openShop\(\)\);\s*row\.append\(stall, cdx\);/);
  // (the bar shows while the gate is shut: `bar.hidden = up`)
  assert.match(home, /bar\.hidden = up;/);
});

test('the plate is one target (a tap between the medal and the word is the button\'s), its coin on its corner; the tavern\'s way in stays', () => {
  assert.match(css, /\.crUtilities \.crShop > \*, \.ctShop > \* \{ pointer-events: none; \}/);
  assert.match(css, /\.crUtilities \.crShop \{ position: relative; \}/);
  assert.match(readFileSync('src/tavern.ts', 'utf8'), /HESTER/);
  // (LOOSE-ENDS, the director's ask: one home for Hester; the Recruit's Shop is a plain link to the same page the Castle's Shop opens)
  assert.match(home, /onShop: \(\) => this\.openShop\(\)/);
});
