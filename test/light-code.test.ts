// LIGHT-CODE (docs/notes/light-code.md): an update of words or numbers sends the code and the page alone, about 2 MB: the small pictures are
// in icon packs named by their content, the loading card's paintings are files, and both are in the shell a browser tab keeps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const build = readFileSync('build.mjs', 'utf8');

test('the small pictures go to packs, by a key made of their path, and the page loads the packs before the code', () => {
  assert.match(build, /return \{ contents: `export default \/\* @__PURE__ \*\/ __icon\('\$\{key\}'\);`, loader: 'js' \};/);
  assert.match(build, /two small pictures with one key/, 'two of one key stop the build');
  assert.match(build, /`icons-\$\{n\}-\$\{hash8\(text\)\}\.js`/, 'named by their content');
  assert.match(build, /\$\{PACK_FILES\.length \? packTags\(\) : ''\}<script src="game\.js"><\/script>/);
  // (both the worker's lists have them: the whole game's, and the shell of a tab)
  assert.equal(build.match(/'game\.js', \$\{EARLY\.map/g)?.length, 2);
  assert.match(build, /const EARLY = \[\.\.\.PACK_FILES, \.\.\.Object\.values\(LOADING_FILES\)\];/);
});

// (held to the last build, when there is one with packs)
const packs = existsSync('out/web/game.js') ? readdirSync('out/web').filter((f) => /^icons-\d-[0-9a-f]{8}\.js$/.test(f)) : [];
test('the last build: every picture the code asks for is in a pack, none is left in the code, and the code and page are light', { skip: !packs.length }, () => {
  const game = readFileSync('out/web/game.js', 'utf8');
  const page = readFileSync('out/web/index.html', 'utf8');
  const win: { __ICONS?: Record<string, string | number> } = {};
  for (const f of packs) new Function('window', readFileSync(`out/web/${f}`, 'utf8'))(win);
  const asked = new Set([...game.matchAll(/__icon\(["'`]([0-9a-f]{10})["'`]\)/g)].map((m) => m[1]));
  assert.ok(asked.size > 400, `${asked.size} pictures asked for`);
  for (const k of asked) assert.match(String(win.__ICONS?.[k]), /^data:image\/(png|webp);base64,/, k);
  for (const f of packs) assert.ok(page.indexOf(f) > 0 && page.indexOf(f) < page.indexOf('src="game.js"'), `${f} is loaded before the code`);
  assert.ok(!/__LD_|__PRELOAD__/.test(page), 'the loading art has its files');
  const weight = (gzipSync(game).length + gzipSync(page).length) / 1e6;
  assert.ok(weight < 2.6, `an update of the code and the page is ${weight.toFixed(2)} MB: a picture has been written into one of them again`);
});
