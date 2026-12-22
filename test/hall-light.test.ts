// HALL-LIGHT (docs/notes/hall-light.md): the Hall of Heroes scrolls lightly: each hero's portrait is a cached picture (an <img> of its sheet's
// portrait, made once a sheet), never a canvas of its own, and what moves on the roster under the Hall's sheet waits while the Hall is open.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('the Hall\'s hero cells show a cached picture, not a canvas each', () => {
  const src = readFileSync('src/hallView.ts', 'utf8');
  const cells = src.slice(src.indexOf("const grid = section('Every hero')"));
  assert.ok(!/portrait\(/.test(cells), 'no portrait canvas made in the cells');
  assert.match(cells, /const sheet = UNITS\[r\.kind\]\.sheet;/);
  assert.match(src, /PICS\.set\(sheet, url\)/, 'one picture a sheet, kept');
  // (FIX-SPEED 2: a sheet not in yet keeps nothing blank: it is fetched, and the cell filled when it lands)
  assert.match(cells, /if \(hasSheet\(sheet\)\) picInto\(img, sheet\);\n\s*else void needSheets\(\[sheet\]\)\.then\(\(\) => picInto\(img, sheet\)/, 'a sheet not loaded yet keeps nothing blank');
  // (FIX-SPEED: the pictures are encoded off the opening tap's turn, never seventy `toDataURL` in it)
  assert.ok(!/toDataURL\(/.test(src), 'no picture encoded in the tap that opens the Hall');
  assert.match(src, /\.toBlob\(/);
});

test('the roster under the Hall holds its animations while the Hall is open', () => {
  const css = readFileSync('src/warRoom.css', 'utf8');
  // (EIDOLON-SMOOTH: asked of the page's own children, where the Hall's sheet is put (`ornateMenu` appends it to the body): asked of every
  //  descendant, the rule had the whole page restyled for each piece of an Eidolon's call)
  assert.match(css, /body:has\(> #hallOfHeroes\) #hmSheet \* \{ animation-play-state: paused !important; \}/);
  assert.match(readFileSync('src/ornateMenu.ts', 'utf8'), /document\.body\.append\(root\)/);
  assert.match(readFileSync('src/hallView.ts', 'utf8'), /id: 'hallOfHeroes'/);
});
