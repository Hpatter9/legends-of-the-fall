// IPHONE-MEMORY (docs/notes/iphone-memory.md): the page's memory through a normal session on an iPhone-sized page, at five checkpoints:
// the home screen, the first deploy, mid-fight, after five waves, and after visiting every tab. Playwright's iPhone 14 profile (Chromium
// standing in for Safari) at 3 device pixels to a CSS pixel, a mid-game save, the waves fought at x3 by the page's own buttons.
// At each checkpoint: the resident memory of Chromium's renderer and GPU processes (`ps`); Chromium's own memory dump of the renderer
// (decoded pictures in the compositor's cache, encoded image bytes, canvases, WebGL, the rest); the JS heap; and the textures the board
// holds on the graphics card (each source's pixels x 4). Writes out/iphone-memory/<TAG>.json and prints a table.
//
//   npm run web && TAG=before node tools/iphone-memory/measure.mjs        (ROOT=<a build> to measure another; UA=desktop for a desktop UA)
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, playwright, chromiumPath, midSave } from '../hero-field/lib.mjs';

const TAG = process.env.TAG ?? 'now';
const OUT = 'out/iphone-memory';
mkdirSync(OUT, { recursive: true });
const IPHONE = playwright.devices['iPhone 14'];
const server = serve(process.env.ROOT || 'out/web');
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
const ctx = await browser.newContext({ ...IPHONE, ...(process.env.UA === 'desktop' ? { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36' } : {}), viewport: { width: 393, height: 852 }, screen: { width: 393, height: 852 }, deviceScaleFactor: 3, serviceWorkers: 'block' });
// (BLOCK=<regex>: those requests refused, as a what-if: a high-resolution sheet that fails to load falls back to its 1x one)
if (process.env.BLOCK) await ctx.route((u) => new RegExp(process.env.BLOCK).test(u.toString()), (r) => r.abort());
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const save = midSave();
save.unlocked = [...new Set([...save.unlocked, 'mercenary', 'reaper', 'arcBlade'])];
await page.addInitScript((s) => {
  if (sessionStorage.getItem('m-set')) return;
  sessionStorage.setItem('m-set', '1');
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify(s));
  localStorage.setItem('legends.homeTip', '1');
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ music: 0, effects: 0, cinematics: false, quips: false }));
}, save);
const cdp = await browser.newBrowserCDPSession();

/** Chromium's memory dump of the renderer, in MB by the allocators that matter here. */
async function dump() {
  const events = [];
  const onData = (e) => events.push(...e.value);
  cdp.on('Tracing.dataCollected', onData);
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], memoryDumpConfig: { triggers: [] } }, transferMode: 'ReportEvents' });
  await cdp.send('Tracing.requestMemoryDump', { deterministic: true, levelOfDetail: 'detailed' }).catch(() => {});
  await cdp.send('Tracing.end');
  await done;
  cdp.off('Tracing.dataCollected', onData);
  const mb = (x) => Math.round(parseInt(x?.attrs?.size?.value ?? '0', 16) / 1048576);
  let best = null;
  for (const d of events.filter((e) => e.ph === 'v' && e.args?.dumps?.allocators)) {
    const a = d.args.dumps.allocators;
    if (!a['cc'] && !a['web_cache']) continue;
    const row = { images: mb(a['cc/image_memory']), encoded: mb(a['web_cache/Image_resources']), canvas: mb(a['canvas']), webgl: mb(a['webgl']), v8: mb(a['v8']), malloc: mb(a['malloc']), buffers: mb(a['partition_alloc/partitions/buffer']) };
    if (!best || row.images + row.malloc > best.images + best.malloc) best = row;
  }
  return best;
}
function processMemory() {
  let renderer = 0, gpu = 0;
  for (const r of execFileSync('ps', ['-eo', 'rss=,args='], { encoding: 'utf8' }).split('\n')) {
    const m = r.trim().match(/^(\d+)\s+(.*)$/);
    if (!m) continue;
    if (/--type=renderer/.test(m[2]) && !/--extension-process/.test(m[2])) renderer = Math.max(renderer, Number(m[1]));
    else if (/--type=gpu-process/.test(m[2])) gpu += Number(m[1]);
  }
  return { renderer: Math.round(renderer / 1024), gpu: Math.round(gpu / 1024) };
}
const rows = [];
async function checkpoint(name) {
  await page.waitForTimeout(1500);
  const inPage = await page.evaluate(() => {
    const list = window.__game?.app?.renderer?.texture?.managedTextures ?? [];
    return {
      heap: Math.round(performance.memory.usedJSHeapSize / 1048576),
      textures: Math.round(list.reduce((n, s) => n + (s?.pixelWidth ?? 0) * (s?.pixelHeight ?? 0) * 4, 0) / 1048576),
      textureCount: list.length,
      kinds: Object.entries([...list].filter(Boolean).reduce((m, t) => { const r = t.resource; const k = (r && r.constructor?.name) || 'none'; const key = k + (k === 'HTMLCanvasElement' ? ` ${t.pixelWidth}x${t.pixelHeight}`.replace(/\d{3,}/g, (n) => n.slice(0, -2) + 'xx') : ''); m[key] = m[key] ?? [0, 0]; m[key][0]++; m[key][1] += (t.pixelWidth * t.pixelHeight * 4) / 1048576; return m; }, {})).sort((a, b) => b[1][0] - a[1][0]).slice(0, 12).map(([k, [n, mb]]) => `${k}: ${n} (${Math.round(mb)} MB)`),
      top: [...list].filter(Boolean).sort((a, b) => b.pixelWidth * b.pixelHeight - a.pixelWidth * a.pixelHeight).slice(0, 25).map((t) => {
        const r = t.resource;
        const what = r?.currentSrc || r?.src || (r && r.constructor?.name) || t.label || '?';
        return `${Math.round((t.pixelWidth * t.pixelHeight * 4) / 1048576)}MB ${t.pixelWidth}x${t.pixelHeight} ${String(what).replace(location.origin + '/', '').slice(0, 70)}`;
      }),
    };
  });
  const row = { name, ...processMemory(), ...inPage, dump: await dump() };
  rows.push(row);
  if (process.env.TOP && name === process.env.TOP) console.log(row.top.join('\n'));
  if (process.env.KINDS) console.log('   ', row.kinds.join(' | '));
  console.log(`${name.padEnd(18)} renderer ${String(row.renderer).padStart(5)} MB  gpu ${String(row.gpu).padStart(4)} MB  textures ${String(row.textures).padStart(4)} MB (${row.textureCount})  heap ${row.heap} MB  | images ${row.dump?.images} encoded ${row.dump?.encoded} canvas ${row.dump?.canvas} webgl ${row.dump?.webgl} malloc ${row.dump?.malloc} buffers ${row.dump?.buffers}`);
}

await page.goto(`http://localhost:${port}/`);
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 180000 });
await page.waitForTimeout(6000);
await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
await checkpoint('home');

// (an army run: the first deploy)
await page.evaluate(async () => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 1, over: false, cleared: false, gold: 0, event: undefined, roster: ['knight', 'cleric', 'archer', 'wizard', 'samurai'].map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  await new Promise((ok) => setTimeout(ok, 800));
  g.autoArrange(true);
});
await page.waitForTimeout(3000);
await checkpoint('first deploy');

const clearCards = () => page.evaluate(() => {
  const c = document.getElementById('tutorialCard');
  if (c && !c.hidden && c.offsetParent) [...c.querySelectorAll('button')].pop()?.click();
  document.getElementById('bossCard')?.click();
});
const fight = async () => {
  await page.evaluate(() => { const g = window.__game; g.autoArrange(true); document.getElementById('fight').click(); });
  for (let i = 0; i < 5; i++) { await clearCards(); await page.waitForTimeout(300); }
  await page.evaluate(() => { window.__game.speed = 3; });
};
await fight();
await page.waitForTimeout(6000);
await checkpoint('mid-fight');

// (five waves: each fought out, its result and cards passed by their own buttons, the next set out and begun)
let waves = 0;
for (let guard = 0; guard < 400 && waves < 5; guard++) {
  const s = await page.evaluate(() => {
    const g = window.__game;
    const vis = (el) => !!el && !el.hidden && el.offsetParent !== null;
    for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click();
    const r = document.getElementById('result');
    if (vis(r)) {
      r.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const next = document.getElementById('next');
      if (vis(next)) next.click();
    }
    for (const b of document.querySelectorAll('#events button')) if (vis(b)) { b.click(); break; }
    for (const b of document.querySelectorAll('.omVeil .omPrimary')) if (vis(b)) { b.click(); break; }
    return { phase: g.b.phase, home: !!g.homeUp, over: !!g.run.over, stage: g.run.stage };
  });
  if (s.home || s.over) break;
  if (s.phase === 'deploy') {
    waves++;
    if (waves >= 5) break;
    await fight();
  }
  await page.waitForTimeout(1000);
}
await checkpoint(`after ${waves} waves`);

// (home, and every tab visited in turn)
await page.evaluate(() => { const g = window.__game; g.goHome?.() ?? document.getElementById('homeBtn')?.click(); });
await page.waitForTimeout(1500);
await page.evaluate(() => { document.getElementById('home').hidden = false; });
for (const tab of ['recruit', 'heroes', 'battle', 'castle', 'spells']) {
  await page.evaluate((t) => { window.__game.home.show(t); }, tab);
  await page.waitForTimeout(3500);
}
await checkpoint('after every tab');
writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify({ rows, errors }, null, 1));
console.log('errors', errors.length, errors.slice(0, 3));
await browser.close();
server.close();
