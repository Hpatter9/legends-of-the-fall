// FIX-SPEED (docs/notes/fix-speed.md): the rules that keep the menus and the start quick, held in the source: a tab tap draws one page, the
// start waits on no cutout or strip a fight has not asked for, a picture landing draws its map once a frame, and nothing unseen under the home
// screen runs a loop or an animation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FILM_WAITS, filmWait } from '../src/openingRules';

const read = (f: string): string => readFileSync(f, 'utf8');

test('a tap on a tab draws only the page on show; the rest wait for an idle turn', () => {
  const home = read('src/home.ts');
  const refresh = home.slice(home.indexOf('  refresh(): void {'), home.indexOf('  private drawPage(tab: Tab): void {'));
  assert.match(refresh, /for \(const id of order\) this\.stale\.add\(id\);\n\s*this\.drawPage\(this\.tab\);\n\s*this\.drawLater\(\);/);
  // (no page's own drawing is called from the refresh itself any more)
  for (const call of ['this.drawBattle()', 'this.tavern.update(m)', 'this.drawCastle()', 'this.castle.update(m)', 'this.hall.update(m)', 'this.library.update(m)'])
    assert.ok(!refresh.includes(call), `${call} is not in the tap's turn`);
  const page = home.slice(home.indexOf('  private drawPage(tab: Tab): void {'), home.indexOf('  private drawLater(): void {'));
  for (const call of ['this.drawBattle()', 'this.tavern.update(m)', 'this.drawCastle()', 'this.castle.update(m)', 'this.castle.setShopNews(this.shopNews)', 'this.hall.update(m)', 'this.library.update(m)'])
    assert.ok(page.includes(call), `${call} is drawn by its page`);
  assert.match(home, /private drawLater\(\): void \{[\s\S]{0,400}requestIdleCallback/);
});

test('the start does not wait on cutouts or strips a fight has not asked for', () => {
  const ability = read('src/render/abilityArt.ts');
  const load = ability.slice(ability.indexOf('export function loadAbilityArt'));
  assert.ok(!/getImageData/.test(load.slice(0, load.indexOf('export function abilityFrames'))), 'no cutout is cleaned in the load itself');
  assert.match(ability, /const base = baseOf\(id\);/);
  assert.match(read('src/render/fxSheets.ts'), /lazyStrips\(PACK,/);
  assert.match(read('src/render/vfxArt.ts'), /lazyStrips\(VFX,/);
  assert.match(read('src/render/fx.ts'), /lazyStrips\(magic,/);
});

test('a player with no save reads the title while the pictures load', () => {
  const main = read('src/main.ts');
  assert.match(main, /const title = fresh \? fontsIn\.then\(\(\) => titleBeat\(\)\)/);
  // (the film first, then the fight's pictures: at Begin whatever the film does, or after eight seconds)
  assert.match(main, /Promise\.race\(\[warmIntro\(\), begin, new Promise\(\(ok\) => setTimeout\(ok, 8000\)\)\]\)/);
  assert.match(main, /const art = filmIn\.then\(\(\) => Promise\.all\(\[loadRuler\([^\n]*, loadBoardArt\(\), loadFx\(\)\]\)\);/);
  assert.match(main, /await Promise\.all\(\[art, fontsIn\]\);\n\s*if \(title\) await title;/);
  // (and on a fast line their work is done before the film starts, never on top of its first moments)
  assert.match(main, /await Promise\.race\(\[art, new Promise\(\(ok\) => setTimeout\(ok, wait\)\)\]\);\n\s*await playStory\(intro\);/);
  assert.equal(filmWait(1_850_000, 1500), FILM_WAITS.slow, 'a 20 Mbps line, shared with the icons: the film does not wait for the pictures to come');
  assert.equal(filmWait(1_850_000, 150), FILM_WAITS.fast, 'a fast line: it waits for the work on them');
  assert.equal(filmWait(1_850_000, 3), FILM_WAITS.fast, 'from the phone itself, offline');
  assert.equal(filmWait(0, 0), FILM_WAITS.fast, 'nothing known: as it always did');
  assert.match(main, /if \(!title\) await titleBeat\(\);/);
});

test('a picture landing draws its map once a frame, not once a picture', () => {
  for (const f of ['src/keepMapView.ts', 'src/warTableView.ts']) {
    const src = read(f);
    assert.match(src, /private drawSoon\(\): void \{\n\s*if \(\(this\.running && this\.raf\) \|\| this\.soon\) return;/, f);
    // (the pictures' own loader: `pic`)
    const at = src.search(/private pic\(\w+: string\)[^\n]*\{/);
    const pic = src.slice(at, src.indexOf('\n  }\n', at));
    assert.ok(/this\.drawSoon\(\);/.test(pic) && !/this\.draw\(\);/.test(pic), `${f}: the load asks for a draw, it does not draw`);
  }
  // (the War Room's laid table goes as the home screen closes, so a fight never carries it)
  assert.match(read('src/home.ts'), /this\.library\.stop\(\);\n\s*\/\/[^\n]*\n\s*dropWarTable\(\);/);
});

test('nothing unseen under the home screen runs a loop or an animation', () => {
  const css = read('src/pixel.css');
  assert.match(css, /#sky\.rest \*, #sky\.rest \*::before, #sky\.rest \*::after \{ animation-play-state: paused !important; \}/);
  // (EIDOLON-SMOOTH's rule holds: the rest is a class, never one more `:has()` asked of the page)
  assert.ok(!/:has\([^)]*\)[^{]*#sky \*::before/.test(css));
  const main = read('src/main.ts');
  assert.match(main, /this\.runeFloat\.rest\(this\.homeUp\);/);
  assert.match(main, /\$\('sky'\)\.classList\.toggle\('rest', this\.homeUp\);/);
  const runes = read('src/runeFloat.ts');
  assert.match(runes, /if \(this\.raf \|\| this\.band\.hidden \|\| this\.covered\) return;/);
});

test('the Hall\'s portraits and a tip\'s bubble cost a tap and a frame nothing they need not', () => {
  assert.match(read('src/hallView.ts'), /portrait\(sheet, 40\)\.toBlob\(/);
  assert.match(read('src/tips.ts'), /if \(key === this\.placed\) return;/);
});

test('no board is built before every sheet its run can draw is in', () => {
  const main = read('src/main.ts');
  const gate = main.slice(main.indexOf('  private newBattle(): void {'), main.indexOf('  private buildBattle(): void {'));
  assert.match(gate, /if \(!this\.booted \|\| sheetsIn\(this\.runSheets\(run\)\)\)/);
  assert.match(gate, /'Readying the battlefield…'/);
  // (the board is built by the gate and by the start alone, and the start waits for its set first)
  assert.equal(main.match(/this\.buildBattle\(\)/g)?.length, 4);
  assert.match(main, /await this\.ready\(this\.firstSheets\(\), 'Preparing the keep…'\);\n\s*try \{\n\s*this\.buildBattle\(\);/);
  // (a set that will not come asks, never an endless wait)
  assert.match(main, /label: 'Try again'/);
  // (a hero who joined since is waited for as the fight begins)
  assert.match(main, /private begin\(\): void \{[\s\S]{0,400}if \(!sheetsIn\(this\.runSheets\(\)\)\)/);
});

test('the offline worker is handed every file fetched before it took charge', () => {
  const main = read('src/main.ts');
  assert.match(main, /performance\.setResourceTimingBufferSize\?\.\(5000\);/, 'the browser lists only 250 unless told');
  // (a visit with its worker registers at once)
  assert.match(main, /if \(navigator\.serviceWorker\.controller\) \{\n\s*navigator\.serviceWorker\.register\('sw\.js'\)/);
  // (an installed game says so only once the files are handed over, or its worker fetches them all a second time)
  assert.match(main, /void handOver\(\)\.catch\(\(\) => undefined\)\.then\(sayInstalled\);/);
  // (each file is asked for through the worker, which keeps it only by its hash, never put in a cache by the page)
  assert.match(main, /fetch\(u, \{ cache: 'force-cache' \}\)/);
  assert.ok(!/caches\.open/.test(main), 'the page writes nothing into the worker\'s store itself');
  assert.match(read('src/serviceWorker.js'), /if \(\(await hashOf\(buf\)\) !== hash\) return;/);
});

test('FIX-SPEED 3: the War Room\'s table is laid in steps ahead of its opening, never in the frame that shows it', () => {
  const src = readFileSync('src/warTableView.ts', 'utf8');
  const view = src.slice(src.indexOf('export class WarTableView'));
  assert.doesNotMatch(view, /laySteps\(/, 'the view lays nothing itself: it asks `layTable`');
  assert.equal((src.match(/laySteps\(canvas/g) ?? []).length, 1);
  assert.match(src, /for \(const step of laySteps[^\n]*\{\s*await turn\(\);\s*if \(LAYING !== mine\) break;/, 'a turn to a step, and given up once the home screen has closed');
  // (each picture decoded apart is closed again)
  assert.match(src, /'close' in p\) p\.close\(\)/);
  assert.match(src, /pic\?\.close\(\)/);
  assert.match(readFileSync('src/home.ts', 'utf8'), /!\$\('home'\)\.hidden && warmWarTable\(this\.meta\)/);
});
