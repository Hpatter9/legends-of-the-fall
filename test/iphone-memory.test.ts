// IPHONE-MEMORY (docs/notes/iphone-memory.md): a device short of memory (every iPhone and iPad, any device reporting 4 GB or less) loads
// the painted spell atlases at half size, at a resolution that keeps every part's frames in place, draws its foes from their 1x sheets, and
// gives the Blender effects half their budget; every other device is as it was.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { brushSheetUrl, hiresFoes, LOW_MEMORY_GB, lowMemory, spellAtlasRes, spellAtlasUrl } from '../src/memoryRules';
import { BFX_MEM, bfxMemFor } from '../src/render/blenderFxBudget';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const IPAD_AS_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.71 Mobile Safari/537.36';

test('short of memory: every iPhone and iPad, and any device reporting 4 GB or less; a Mac, and Android with more, are not', () => {
  assert.ok(lowMemory({ ua: IPHONE }));
  assert.ok(lowMemory({ ua: IPAD_AS_MAC, touchPoints: 5 }));
  assert.ok(!lowMemory({ ua: IPAD_AS_MAC, touchPoints: 0 }), 'a Mac');
  assert.ok(!lowMemory({ ua: ANDROID }), 'no figure given');
  assert.ok(!lowMemory({ ua: ANDROID, deviceMemory: 8 }));
  for (const gb of [0.5, 1, 2, 4]) assert.ok(lowMemory({ ua: ANDROID, deviceMemory: gb }), `${gb} GB`);
  assert.equal(LOW_MEMORY_GB, 4);
});

test('what a device short of memory loads: the half spell atlas at 0.5, the 1x foe sheets; elsewhere as before', () => {
  assert.equal(spellAtlasUrl('g-spells', false), 'fx/spells/g-spells.webp');
  assert.equal(spellAtlasUrl('g-spells', true), 'fx/spells/half/g-spells.webp');
  assert.equal(brushSheetUrl(false), 'fx/brush/brush.webp');
  assert.equal(brushSheetUrl(true), 'fx/brush/half.webp');
  assert.equal(spellAtlasRes(false), 1);
  assert.equal(spellAtlasRes(true), 0.5);
  assert.ok(hiresFoes(false));
  assert.ok(!hiresFoes(true));
});

test('the Blender effects get half their budget on a device short of memory, the same rules otherwise', () => {
  assert.equal(bfxMemFor(false), BFX_MEM);
  const low = bfxMemFor(true);
  assert.equal(low.DECODED_PX, BFX_MEM.DECODED_PX / 2);
  assert.equal(low.UPLOADED_PX, BFX_MEM.UPLOADED_PX / 2);
  assert.equal(low.GUARD_MS, BFX_MEM.GUARD_MS);
  assert.equal(low.LOADS, BFX_MEM.LOADS);
});

/** A WebP's width and height, read from its header (VP8, VP8L or VP8X). */
function webpSize(file: string): [number, number] {
  const b = readFileSync(file);
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)];
  }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

test('every spell atlas has its half copy, exactly half its size (so a part at 0.5 lands where the full atlas puts it); the build lists them', () => {
  const full = readdirSync('src/art/fx/spells').filter((f) => f.endsWith('.webp'));
  const half = readdirSync('src/art/fx/spells/half').filter((f) => f.endsWith('.webp'));
  assert.deepEqual(half.sort(), full.sort());
  for (const f of full) {
    const [w, h] = webpSize(`src/art/fx/spells/${f}`);
    assert.deepEqual(webpSize(`src/art/fx/spells/half/${f}`), [w / 2, h / 2], f);
  }
  // (copied and listed for the service worker with the full ones, so they play offline)
  const build = readFileSync('build.mjs', 'utf8');
  assert.match(build, /readdirSync\('src\/art\/fx\/spells\/half'\)/);
  assert.match(build, /SPELL_ART_FILES\.push\(`fx\/spells\/half\/\$\{f\}`\)/);
});

test('the page asks the rules: the spell loader, the foe sheets, the Blender effects and the moment’s speed lines', () => {
  const art = readFileSync('src/render/spellArt.ts', 'utf8');
  assert.match(art, /spellAtlasUrl\(session, low\)/);
  assert.match(art, /resolution: spellAtlasRes\(low\)/);
  assert.match(readFileSync('src/render/sheets.ts', 'utf8'), /hires && hiresFoes\(memoryLow\(\)\)/);
  assert.match(readFileSync('src/render/blenderFxArt.ts', 'utf8'), /bfxMemFor\(memoryLow\(\)\)/);
  const moment = readFileSync('src/ultMoment.ts', 'utf8');
  assert.match(moment, /const px = spellImageScale\(\);/);
  assert.equal((moment.match(/cell \* px, cell \* px/g) ?? []).length, 2, 'both drawings from the atlas scaled');
});

test('the service worker: a tab keeps the shell up front and the rest as used, up to a cap; installed, the whole game, kept across versions', () => {
  // (QUICK-UPDATES: the worker is `src/serviceWorker.js`, its lists filled in by the build; `test/quick-updates.test.ts` runs it against a
  //  pretend browser. The same promises, read from its text here)
  const build = readFileSync('build.mjs', 'utf8');
  const sw = readFileSync('src/serviceWorker.js', 'utf8');
  // (the shell: the page, the code, the manifest, the icons and the fonts)
  assert.match(build, /const SHELL = eval\(`\['\.', 'index\.html', 'game\.js', \$\{EARLY\.map[^\n]*?, 'manifest\.webmanifest', 'icon-192\.png', 'icon-512\.png', 'icon-maskable-512\.png', \$\{FONTS/);
  // (installed (the mark kept from an earlier version): the whole game at the install; else the shell)
  assert.match(sw, /await fillWhole\(\(await caches\.has\(MARK\)\) \? FILES : SHELL, true\)(\.finally\(\(\) => tell\(\{ end: true \}\)\))?;/);
  // (the mark outlives a version: it is never among the caches cleared)
  assert.match(sw, /k\.startsWith\('legends-'\) && k !== STORE && k !== META && k !== EXTRA && k !== MARK/);
  // (the page's word that it is installed: the mark made and every missing file kept)
  assert.match(sw, /e\.data\?\.kind !== 'installed'/);
  assert.match(sw, /caches\.open\(MARK\)\.then\(fillAll\)/);
  assert.match(sw, /fill\(FILES, false\)/);
  // (the cap, a tab's only: an installed game keeps everything; the shell is never given up)
  assert.match(sw, /const RUNTIME_CAP = 1500;/);
  assert.match(sw, /\(await caches\.has\(MARK\)\)\) return;/);
  assert.match(sw, /keys\.filter\(\(k\) => !SHELL_HASHES\.has\(/);
  assert.match(sw, /await trim\(\);/, 'a file kept as the game uses it is counted');
  // (the page tells the worker when it is opened from the Home Screen or as an installed app)
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /if \(browserFlags\(\)\.standalone\) \{/);
  assert.match(main, /navigator\.serviceWorker\.ready\.then\(\(reg\) => reg\.active\?\.postMessage\(\{ kind: 'installed' \}\)\)/);
});

test('Safari’s one tip says how long the keep is kept, how to keep it for good, and where its save code is', async () => {
  const { STORAGE_WORDS } = await import('../src/storageRules');
  const lines = STORAGE_WORDS.homeScreen.lines.join(' ');
  assert.match(lines, /Your keep is kept on this phone for seven days between visits unless the game is on your Home Screen\./);
  assert.match(lines, /Share → Add to Home Screen/);
  assert.match(lines, /save code in Settings → Save and data/);
});
