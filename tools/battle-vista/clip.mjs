// BATTLE-VISTA (docs/notes/battle-vista.md): a short clip of the camera over two lands, at 393x852 and two device pixels: the fight's view
// eased out to the widest zoom, panned across, and back in, the depth below following it in part. Chrome's own screencast, each frame kept
// for as long as it stood, made into an MP4 (under 4 MB).
//
//   npm run web && node tools/battle-vista/clip.mjs [--lands graveyard,volcano] [--out docs/samples/battle-vista/vista.mp4]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const LANDS = opt('--lands', 'graveyard,volcano').split(',');
const OUT = opt('--out', 'docs/samples/battle-vista/vista.mp4');
const PORT = Number(process.env.PORT ?? 9199);
const root = process.env.ROOT ?? 'out/web';
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true });
const page = await ctx.newPage();
await page.addInitScript(([owned]) => {
  if (sessionStorage.getItem('bv-set')) return;
  sessionStorage.setItem('bv-set', '1');
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned, pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: {}, bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['orcs', 'undead', 'beasts'] }));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false }));
}, [PARTY]);
await page.goto(`http://localhost:${PORT}/`, { timeout: 240000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
await page.waitForTimeout(1200);
await page.evaluate(() => document.getElementById('tipSkip')?.click());
await page.mouse.click(196, 300);
const clear = async () => { for (let i = 0; i < 12; i++) { const had = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Got it.*|Skip tutorial|Skip)$/.test(x.textContent ?? '') && x.offsetParent); b?.click(); return !!b; }); if (!had) break; await page.waitForTimeout(400); } };
const fightOn = async (land) => {
  await page.evaluate(([party, land]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, area: land, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    g.home.go(() => {});
    g.startRun(r);
    g.autoArrange(true);
  }, [PARTY, land]);
  for (let k = 0; k < 3; k++) { await page.waitForTimeout(600); await clear(); }
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForTimeout(500);
  await clear();
  await page.evaluate(() => { for (const u of window.__game.b.units) { u.maxHp *= 50; u.hp = u.maxHp; } document.querySelectorAll('.toast, .notice, .note').forEach((e) => e.remove()); });
  await page.waitForTimeout(800);
};
/** Ease the camera from zoom `z0` to `z1` and the pan from `p0` to `p1` (shares of the board's width and height) over `ms`, as a hand would. */
const glide = (z0, z1, p0, p1, ms) => page.evaluate(([z0, z1, p0, p1, ms]) => new Promise((done) => {
  const g = window.__game;
  const { lo, hi } = g.camLimits();
  const box = g.bbox;
  const t0 = performance.now();
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    const z = Math.max(lo, Math.min(hi, z0 + (z1 - z0) * e));
    g.zoomTo(z, innerWidth / 2, innerHeight * 0.4);
    g.cx = g.tx = (box.x0 + box.x1) / 2 + (p0[0] + (p1[0] - p0[0]) * e) * (box.x1 - box.x0);
    g.cy = g.ty = (box.y0 + box.y1) / 2 + (p0[1] + (p1[1] - p0[1]) * e) * (box.y1 - box.y0);
    g.clampCam();
    g.place();
    if (k < 1) requestAnimationFrame(step);
    else done();
  };
  step();
}), [z0, z1, p0, p1, ms]);

const cdp = await ctx.newCDPSession(page);
const frames = [];
let rec = false;
cdp.on('Page.screencastFrame', (f) => { if (rec) frames.push({ data: f.data, at: f.metadata.timestamp }); void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); });
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 786, maxHeight: 1704, everyNthFrame: 1 });
for (const land of LANDS) {
  await fightOn(land);
  const z = await page.evaluate(() => window.__game.zoom);
  rec = true;
  await page.waitForTimeout(700);
  await glide(z, 0.45, [0, 0], [0, 0], 2200);
  await page.waitForTimeout(500);
  await glide(0.45, 1.1, [0, 0], [-0.35, -0.2], 2000);
  await glide(1.1, 1.1, [-0.35, -0.2], [0.35, 0.25], 2400);
  await glide(1.1, z, [0.35, 0.25], [0, 0.1], 1800);
  await page.waitForTimeout(600);
  rec = false;
}
await cdp.send('Page.stopScreencast');
await browser.close();
srv.close();
const dir = `${dirname(OUT)}/raw-clip`;
mkdirSync(dir, { recursive: true });
let list = '';
frames.forEach((f, i) => {
  const name = `${String(i).padStart(5, '0')}.jpg`;
  writeFileSync(`${dir}/${name}`, Buffer.from(f.data, 'base64'));
  // (a frame stands until the next; across the cut between the lands, a tenth of a second)
  const gap = (frames[i + 1]?.at ?? f.at + 0.1) - f.at;
  list += `file '${name}'\nduration ${Math.max(0.001, gap > 1 ? 0.1 : gap).toFixed(4)}\n`;
});
writeFileSync(`${dir}/list.txt`, list);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${dir}/list.txt`, '-vf', 'fps=30,scale=786:1704:force_original_aspect_ratio=decrease,pad=786:1704:(ow-iw)/2:(oh-ih)/2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '30', '-preset', 'slow', '-movflags', '+faststart', '-an', OUT]);
rmSync(dir, { recursive: true, force: true });
console.log(`${frames.length} frames, ${(statSync(OUT).size / 1048576).toFixed(2)} MB: ${OUT}`);
