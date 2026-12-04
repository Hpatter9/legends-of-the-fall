// REAR-AUDIT: the rears the audit passed, filmed on a live board at 393 × 852 (the director's check: "their numbers being fine on the cut
// sheets isn't the same as reading right in play"). Each hero is put in a real fight's deploy, faces away up the board and walks
// several tiles towards the foes' rows through the game's own sprite (`UnitSprite.update` with a step, as the fight moves it), drawn by
// the game's renderer; each hero's crop is taken every eighth of a step. Writes its frames to out/rear-film/ and the sheets docs/samples/rear-audit/live-sheet.jpg and live-boards.jpg.
//
//   npm run web && node tools/rear-audit/film.mjs [kind | awakened:kind | kind@grade ...]   (NAME=side-on: the sheets' name, live by default)
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { build } = await import('esbuild');
await build({ entryPoints: ['tools/hero-remakes/fixture.ts'], outfile: 'out/web/art-fixture.js', bundle: true, platform: 'browser', format: 'iife', globalName: 'ART_FIXTURE', logLevel: 'silent' });
await build({ entryPoints: ['tools/hero-remakes/fixture.ts'], outfile: 'out/rear-film-seed.cjs', bundle: true, platform: 'node', format: 'cjs', logLevel: 'silent' });
const seed = require('../../out/rear-film-seed.cjs');
const OUT = `out/rear-film-${process.env.NAME ?? 'live'}`;   // (the frames; the sheets are written to docs/samples/rear-audit/)
mkdirSync(OUT, { recursive: true });
// (a spread across the classes, and the awakened and mythic rears the audit hesitated over)
const PICKS = process.argv.slice(2).length ? process.argv.slice(2) : [
  'paladin', 'barbarian', 'vael', 'ranger', 'wizard', 'nyxara',
  'cleric', 'kunoichi', 'awakened:buccaneer', 'awakened:dhampir', 'awakened:satyr', 'awakened:illusionist',
];
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', json: 'application/json', webmanifest: 'application/manifest+json', woff2: 'font/woff2', opus: 'audio/ogg' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  try { const f = `out/web${p === '/' ? '/index.html' : p}`; res.setHeader('Content-Type', mime[f.split('.').pop()] || 'application/octet-stream'); res.end(readFileSync(f)); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://localhost:${server.address().port}`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await (await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const meta = seed.startedMeta(7);
meta.unlocked = [...seed.ALL_HEROES]; meta.heroesSeen = [...seed.ALL_HEROES];
// (the awakened sheets are fetched at start only for the heroes the save has awakened)
meta.awakened = Object.fromEntries(PICKS.filter((p) => p.startsWith('awakened:')).map((p) => [p.slice(9).split('@')[0], 1]));
for (const k of Object.keys(meta.awakened)) meta.shards = { ...meta.shards, [k]: 9999 };   // (a save keeps an awakening only with the shards it cost)
await page.addInitScript((m) => {
  localStorage.setItem('legends.meta', JSON.stringify(m));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ music: 0, effects: 0, cinematics: false, quips: false }));
}, meta);
await page.goto(`${url}/?seed=7`, { timeout: 120000 });
await page.waitForFunction(() => window.__game, null, { timeout: 90000 });
await page.addScriptTag({ url: `${url}/art-fixture.js` });

const STEPS = 3, PER = 8, MS = 650;
// (three a batch; a kind awakened and the same kind plain never share a batch, as the save holds one awakening a kind, nor does one kind
//  appear twice, as the field takes one of each)
const BATCHES = [];
for (const p of PICKS) {
  const kind = p.replace('awakened:', '').split('@')[0], awake = p.startsWith('awakened:');
  const fit = BATCHES.find((b) => b.length < 3 && b.every((q) => q.replace('awakened:', '').split('@')[0] !== kind && q.startsWith('awakened:') === awake));
  if (fit) fit.push(p); else BATCHES.push([p]);
}
const shots = [];
for (let i = 0; i < BATCHES.length * 3; i += 3) {
  const batch = BATCHES[i / 3].map((p) => ({ kind: p.replace('awakened:', '').split('@')[0], grade: +(p.split('@')[1] ?? 1), awake: p.startsWith('awakened:') ? 1 : 0, label: p.replace(':', ' ') }));
  const placed = await page.evaluate((batch) => {
    const g = window.__game, a = window.ART_FIXTURE;
    document.getElementById('tipSkip')?.click();
    g.meta.awakened = Object.fromEntries(batch.filter((h) => h.awake).map((h) => [h.kind, h.awake]));
    const kinds = batch.map((h) => h.kind);
    g.meta.party = kinds;
    g.run = a.newRun(7, kinds, g.meta.castle, 0, 999);
    g.run.roster = batch.map((h, j) => ({ id: j + 1, kind: h.kind, grade: h.grade }));
    g.run.squad = kinds.map((_, j) => j + 1); g.run.nextId = kinds.length + 1;
    g.newBattle(); g.endIntro?.(); g.app.ticker.start();
    const b = g.b, heroes = b.units.filter((u) => u.side === 'hero');
    return { W: b.board.w ?? b.board.W, D: b.board.d ?? b.board.D, heroes: heroes.map((u) => ({ id: u.id, def: u.def, u: u.u, v: u.v })), foes: b.units.filter((u) => u.side !== 'hero').map((u) => [u.u, u.v]).slice(0, 3) };
  }, batch);
  await page.waitForTimeout(2500);   // (the sheets are fetched as the fight is first seen)
  // (set facing away first, so the rear sheets are fetched too)
  await page.evaluate(() => { for (const u of window.__game.b.units) if (u.side === 'hero') u.facing = 3; });
  await page.waitForTimeout(2500);
  // (the three columns with the plainest ground over the walk: nothing standing or growing on it, the fewest changes of height)
  const cols = await page.evaluate((n) => {
    const b = window.__game.b.board, a = window.ART_FIXTURE, score = [];
    for (let u = 0; u < b.w - 2; u++) {
      let bad = 0;
      for (let v = 5; v <= 9; v++) {
        const t = a.tileAt(b, u, v);
        bad += Object.keys(t).filter((k) => k !== 'h' && t[k]).length * 3 + Math.abs(t.h - a.tileAt(b, u, 9).h);
      }
      score.push([bad, u]);
    }
    score.sort((x, y) => x[0] - y[0]);
    const pick = [];
    for (const [, u] of score) if (pick.length < n && pick.every((p) => Math.abs(p - u) >= 2)) pick.push(u);
    return pick.sort((x, y) => x - y);   // (kept off the board's far right, where a crop would run off the screen)
  }, batch.length);
  const missing = batch.filter((h) => !placed.heroes.some((p) => p.def === h.kind));
  if (missing.length) throw Error(`not placed: ${missing.map((h) => h.label)}`);
  for (let k = 0; k < STEPS; k++) for (let f = 0; f < PER; f++) {
    const boxes = await page.evaluate(({ cols, k, f, STEPS, PER, MS }) => {
      try {
      const g = window.__game, a = window.ART_FIXTURE;
      g.app.ticker.stop();
      const heroes = g.b.units.filter((u) => u.side === 'hero');
      const T = 100000, now = T + k * MS + ((f + 0.25) / PER) * MS;
      const cv = g.app.canvas.getBoundingClientRect();
      const out = heroes.map((u, j) => {
        const v0 = 9;
        u.u = cols[j]; u.v = v0 - k - 1; u.facing = 3;
        delete u.swing; delete u.cast; delete u.look;
        u.step = { u: u.u, v: v0 - k, h: a.tileAt(g.b.board, u.u, v0 - k).h, at: T + k * MS, ms: MS };
        const s = g.sprites.get(u.id);
        try { s.update(g.b.board, now, true); } catch (e) { throw Error(`${u.def} ${s.sheet}: ${e.message}`); }
        const p = s.root.getGlobalPosition();
        const res = g.app.renderer.resolution, scaleX = cv.width / (g.app.canvas.width / res);
        return { def: u.def, sheet: s.sheet, x: cv.left + p.x * scaleX, y: cv.top + p.y * scaleX };
      });
      g.app.renderer.render({ container: g.app.stage });
      return out;
      } catch (e) { throw Error(e.stack); }
    }, { cols, k, f, STEPS, PER, MS });
    const name = `${OUT}/b${i / 3}-s${k}-f${f}.png`;
    await page.screenshot({ path: name });
    shots.push({ file: name, batch: i / 3, k, f, boxes: boxes.map((bx, j) => ({ ...bx, label: batch[j].label })) });
  }
}
writeFileSync(`${OUT}/frames.json`, JSON.stringify(shots, null, 1));
console.log(`${shots.length} frames, errors: ${errors.length ? errors.join(' | ') : 'none'}`);
await browser.close(); server.close();
execFileSync('python3', ['tools/rear-audit/film-sheet.py', OUT, 'docs/samples/rear-audit', process.env.NAME ?? 'live'], { stdio: 'inherit' });
