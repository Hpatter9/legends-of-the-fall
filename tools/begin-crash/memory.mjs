// BEGIN-CRASH (docs/notes/begin-crash.md): what the page's own process holds from the title card, through Begin, to the first battle.
//   node tools/begin-crash/memory.mjs [--gb 8] [--w 412] [--h 915] [--dpr 2.625] [--secs 30] [--dump]   ROOT=<another build>
// The page's process ("renderer") is the one the phone kills; the drawing process is apart here, where in an Android app it is inside the app.
import { readFileSync, readdirSync } from 'node:fs';
import { serve, launch, opt } from '../fix-speed/lib.mjs';
const n = (k, d) => Number(opt(k, d));
const srv = serve();
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: n('--w', 412), height: n('--h', 915) }, deviceScaleFactor: n('--dpr', 2.625), hasTouch: true, isMobile: true, serviceWorkers: 'block' });
const page = await ctx.newPage();
const said = [];
page.on('crash', () => said.push('CRASH'));
page.on('pageerror', (e) => said.push(`error ${e.message}`));
page.on('console', (m) => /error|warning/.test(m.type()) && said.push(m.text().slice(0, 160)));
await page.addInitScript((gb) => Object.defineProperty(navigator, 'deviceMemory', { get: () => gb }), n('--gb', 8));
const cdp = await browser.newBrowserCDPSession();
const mb = (pid) => { try { const t = readFileSync(`/proc/${pid}/smaps_rollup`, 'utf8'); return ['Pss_Anon', 'Pss_Shmem'].map((k) => Math.round(Number(new RegExp(`${k}:\\s+(\\d+)`).exec(t)?.[1] ?? 0) / 1024)); } catch { return [0, 0]; } };
const rows = [];
const t0 = Date.now();
let mark = '';
async function sample() {
  const { processInfo } = await cdp.send('SystemInfo.getProcessInfo');
  const sum = (type) => processInfo.filter((p) => p.type === type).map((p) => mb(p.id)).sort((a, b) => b[0] - a[0])[0] ?? [0, 0];
  const [ra, rs] = sum('renderer'), [ga, gs] = sum('GPU');
  rows.push({ s: +((Date.now() - t0) / 1000).toFixed(1), mark, page: ra, pageShared: rs, gpu: ga, gpuShared: gs });
  mark = '';
}
/** What the page's process holds, by its own account (MB): `--dump` prints it at the title, in the talk, and in the battle. */
async function dump(name) {
  if (!process.argv.includes('--dump')) return;
  const events = [];
  const on = (e) => events.push(...e.value);
  cdp.on('Tracing.dataCollected', on);
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], memoryDumpConfig: { triggers: [] } }, transferMode: 'ReportEvents' });
  await cdp.send('Tracing.requestMemoryDump', { deterministic: false, levelOfDetail: 'detailed' }).catch(() => {});
  await cdp.send('Tracing.end');
  await done;
  cdp.off('Tracing.dataCollected', on);
  const size = (x) => Math.round(parseInt(x?.attrs?.size?.value ?? '0', 16) / 1048576);
  const all = events.filter((e) => e.ph === 'v' && e.args?.dumps?.allocators).map((e) => e.args.dumps.allocators).sort((a, b) => size(b.v8) - size(a.v8))[0] ?? {};
  const held = Object.entries(all).map(([k, v]) => [k, size(v)]).filter(([k, v]) => v >= 6 && k.split('/').length <= 3 && !/0x|global/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 26);
  console.log(name, held.map(([k, v]) => `${k} ${v}`).join(', '));
}
const timer = setInterval(() => void sample().catch(() => undefined), 500);
await page.goto(`http://localhost:${srv.port()}/?fall=1&nocool`);
const go = page.locator('#titleBeat button').last();
await go.waitFor({ timeout: 60000 });
await page.waitForTimeout(6000);
await dump('TITLE');
mark = 'BEGIN';
await go.click();
if (process.argv.includes('--dump')) { await page.waitForTimeout(3000); await dump('TALK'); }
const end = Date.now() + n('--secs', 30) * 1000;
let fought = false, board = false;
while (Date.now() < end) {
  const at = await page.evaluate(() => {
    [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^Skip/.test(b.textContent ?? '') && !b.classList.contains('fallSkip'))?.click();
    return { board: !!document.querySelector('.fallRoot'), phase: window.__game?.b?.phase };
  }).catch(() => ({}));
  if (at.board && !board) { board = true; mark = 'BOARD'; }
  if (board && !fought && at.phase === 'deploy') { fought = true; mark = 'FIGHT'; await page.evaluate(() => { window.__game.autoArrange(true); document.getElementById('fight').click(); }).catch((e) => said.push(e.message)); }
  await page.waitForTimeout(500);
}
await dump('BATTLE');
clearInterval(timer);
const peak = (k) => Math.max(...rows.map((r) => r[k]));
for (const r of rows.filter((r, i) => r.mark || i % 6 === 0)) console.log(JSON.stringify(r));
console.log('peak', JSON.stringify({ page: peak('page'), pageShared: peak('pageShared'), gpu: peak('gpu') }), 'said', JSON.stringify([...new Set(said)].slice(0, 8)));
await browser.close();
srv.server.close();
process.exit(0);
