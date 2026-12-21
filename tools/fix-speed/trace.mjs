// FIX-SPEED (docs/notes/fix-speed.md): the browser's own timeline for a screen at rest: the main thread's time by kind of work (script,
// style, layout, paint, ...) over a few seconds, and what was laid out or restyled most often.
//   npm run web && node tools/fix-speed/trace.mjs overlook|heroes|castle|rookery|king|warRoom|deploy|fight [--cpu 4] [--nodraw] [--secs 4]
import { serve, launch, phone, opt, args } from './lib.mjs';
const what = args[0] ?? 'overlook';
const CPU = Number(opt('--cpu', 4));
const SECS = Number(opt('--secs', 4));
const TABS = { overlook: 'battle', heroes: 'heroes', castle: 'castle', rookery: 'recruit', king: 'spells' };
const srv = serve();
const browser = await launch();
const { page, cdp } = await phone(browser);
// (`--nodraw`: the WebGL draws skipped, as tools/fix-speed/fight.mjs)
if (args.includes('--nodraw')) await page.addInitScript(() => { for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { if (P[k]) P[k] = function () {}; } });
await page.goto(`http://localhost:${srv.port()}/?nocool`, { timeout: 240000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
await page.waitForTimeout(6000);
if (what === 'deploy' || what === 'fight') {
  // (a run's deploy screen, the party placed; `fight`: the fight begun. The home screen is closed as the game closes it)
  await page.evaluate(() => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 777, mode: { kind: 'army', army: 'orcs' }, stage: 6, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, roster: ['knight', 'wizard', 'cleric', 'archer', 'samurai'].map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    g.home.go(() => g.startRun(r));
  });
  await page.waitForTimeout(3000);
  await page.evaluate((fight) => { const g = window.__game; g.autoArrange(true); document.getElementById('bossCard')?.click(); if (fight) document.getElementById('fight').click(); }, what === 'fight');
  await page.waitForTimeout(2500);
} else {
  await page.evaluate(([what, tab]) => (what === 'warRoom' ? window.__game.home.openArmies() : window.__game.home.show(tab)), [what, TABS[what]]);
  await page.waitForTimeout(4000);
}
await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
const events = [];
cdp.on('Tracing.dataCollected', (e) => events.push(...e.value));
await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.user_timing', 'disabled-by-default-devtools.timeline.invalidationTracking', 'disabled-by-default-devtools.timeline.stack'] } });
await page.waitForTimeout(SECS * 1000);
const done = new Promise((ok) => cdp.once('Tracing.tracingComplete', ok));
await cdp.send('Tracing.end');
await done;
// (the renderer's main thread: the one with the most RunTask time)
const byThread = new Map();
for (const e of events) if (e.ph === 'X' && e.name === 'RunTask') byThread.set(`${e.pid}/${e.tid}`, (byThread.get(`${e.pid}/${e.tid}`) ?? 0) + e.dur);
const main = [...byThread].sort((a, b) => b[1] - a[1])[0]?.[0];
const mine = events.filter((e) => e.ph === 'X' && `${e.pid}/${e.tid}` === main).sort((a, b) => a.ts - b.ts);
// (each event's own time: its length less its children's)
const own = new Map(), n = new Map();
const stack = [];
for (const e of mine) {
  while (stack.length && stack[stack.length - 1].end <= e.ts) stack.pop();
  if (stack.length) stack[stack.length - 1].kids += e.dur;
  const rec = { e, end: e.ts + e.dur, kids: 0 };
  stack.push(rec);
  e.__rec = rec;
}
for (const e of mine) { own.set(e.name, (own.get(e.name) ?? 0) + Math.max(0, e.dur - e.__rec.kids)); n.set(e.name, (n.get(e.name) ?? 0) + 1); }
console.log(`${what} at rest, ${SECS} s at CPU x${CPU}: the main thread's own time by kind (ms a second, how many a second)`);
for (const [k, v] of [...own].sort((a, b) => b[1] - a[1]).slice(0, 18)) console.log(`  ${String(Math.round(v / 1000 / SECS)).padStart(5)} ms/s  ${String(Math.round(n.get(k) / SECS)).padStart(5)}/s  ${k}`);
const lay = mine.filter((e) => e.name === 'Layout');
console.log(`layouts: ${lay.length}, forced from script: ${lay.filter((e) => e.args?.beginData?.stackTrace?.length).length}`);
const where = new Map();
for (const e of lay) { const f = e.args?.beginData?.stackTrace?.[0]; if (f) { const k = `${f.functionName} ${String(f.url).split('/').pop()}:${f.lineNumber}`; where.set(k, (where.get(k) ?? 0) + 1); } }
for (const [k, v] of [...where].sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(`   ${v} x forced by ${k}`);
// (what was restyled: each invalidation's element and reason, and the script line that scheduled a restyle)
const inval = new Map();
for (const e of events) if (e.name === 'StyleRecalcInvalidationTracking' || e.name === 'StyleInvalidatorInvalidationTracking') { const d = e.args?.data ?? {}; const k = `${d.nodeName ?? '?'} | ${d.reason ?? d.extraData ?? ''} ${d.invalidationSet ? '' : ''}`; inval.set(k, (inval.get(k) ?? 0) + 1); }
console.log('restyles asked, by element and reason (a second):');
for (const [k, v] of [...inval].sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log(`   ${String(Math.round(v / SECS)).padStart(5)}/s  ${k}`);
const sched = new Map();
for (const e of events) if (e.name === 'ScheduleStyleRecalculation') { const f = e.args?.data?.stackTrace?.[0]; const k = f ? `${f.functionName} ${String(f.url).split('/').pop()}:${f.lineNumber + 1}` : '(no script: an animation or the browser)'; sched.set(k, (sched.get(k) ?? 0) + 1); }
console.log('restyles scheduled by:');
for (const [k, v] of [...sched].sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log(`   ${String(Math.round(v / SECS)).padStart(5)}/s  ${k}`);
const counts = mine.filter((e) => e.name === 'UpdateLayoutTree').map((e) => e.args?.elementCount ?? 0);
console.log(`elements restyled a pass: mean ${Math.round(counts.reduce((a, b) => a + b, 0) / Math.max(1, counts.length))}, most ${Math.max(0, ...counts)}`);
await browser.close();
srv.server.close();
