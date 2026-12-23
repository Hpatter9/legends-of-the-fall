// FIX-SPEED 3 (docs/notes/fix-speed-3.md): the War Room's first opening in a fresh page, frame by frame: how long each task of the page's thread
// took after the tap, and what was in the longest (the browser's own work by name, and the script's by function; needs `node build.mjs --plain`).
//   node tools/fix-speed/warroom.mjs [--runs 3] [--cpu 4] [--profile] [--soon] [--camp]     ROOT=<another build>
import { serve, launch, phone, opt, args } from './lib.mjs';
const RUNS = Number(opt('--runs', 3)), CPU = Number(opt('--cpu', 4)), PROFILE = args.includes('--profile');
// (--soon: tapped as the camp comes up, before anything is made ready; --camp: not tapped at all, what making it ready costs the camp)
const SOON = args.includes('--soon'), CAMP = args.includes('--camp');
const srv = serve();
const mid = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const longest = [], total = [];
for (let run = 1; run <= RUNS; run++) {
  const browser = await launch();
  const { page, cdp, errors } = await phone(browser, {});
  await page.goto(`http://localhost:${srv.port()}/?nocool`, { timeout: 120000 });
  await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('loading') && (window.__sheets?.().behind ?? 0) === 0, null, { timeout: 120000 });
  if (!SOON && !CAMP) await page.waitForTimeout(6000);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  if (!SOON && !CAMP) await page.waitForTimeout(1000);
  const events = [], take = (d) => events.push(...d.value);
  cdp.on('Tracing.dataCollected', take);
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'toplevel', 'blink.user_timing'] } });
  if (PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  await page.evaluate((camp) => { performance.mark('tap'); if (camp) window.__game.home.open(); else window.__game.home.openArmies(); }, CAMP);
  await page.waitForTimeout(4000);
  const prof = PROFILE ? (await cdp.send('Profiler.stop')).profile : null;
  const done = new Promise((ok) => cdp.once('Tracing.tracingComplete', ok));
  await cdp.send('Tracing.end'); await done;
  const tap = events.find((e) => e.name === 'tap');
  const mine = events.filter((e) => e.tid === tap.tid && e.pid === tap.pid && e.ph === 'X' && e.dur);
  const tasks = mine.filter((e) => e.name === 'ThreadControllerImpl::RunTask' && e.ts + e.dur > tap.ts).sort((a, b) => b.dur - a.dur);
  longest.push(tasks[0].dur / 1000); total.push(tasks.reduce((n, t) => n + Math.max(0, t.dur / 1000 - 50), 0));
  console.log(`run ${run}: longest tasks ${tasks.slice(0, 6).map((t) => `${Math.round(t.dur / 1000)} at ${Math.round((t.ts - tap.ts) / 1000)}`).join(', ')}; past 50 ms ${Math.round(total.at(-1))}; page errors ${errors.length}`);
  for (const t of tasks.slice(0, 2)) {
    const by = {};
    for (const e of mine) if (e !== t && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e.dur > 1500) by[e.name] = (by[e.name] ?? 0) + e.dur / 1000;
    console.log('    in it: ' + Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => `${k} ${Math.round(v)}`).join(', '));
    if (!prof) continue;
    const node = new Map(prof.nodes.map((n) => [n.id, n])), up = new Map();
    for (const n of prof.nodes) for (const c of n.children ?? []) up.set(c, n.id);
    const sum = {}, self = {};
    let at = prof.startTime;
    prof.samples.forEach((s, j) => {
      at += prof.timeDeltas[j];
      if (at < t.ts || at > t.ts + t.dur) return;
      const d = (prof.timeDeltas[j + 1] ?? 0) / 1000, name = (n) => `${n.callFrame.functionName || '?'}:${n.callFrame.lineNumber}`, seen = new Set();
      self[name(node.get(s))] = (self[name(node.get(s))] ?? 0) + d;
      for (let x = s; x !== undefined; x = up.get(x)) { const k = name(node.get(x)); if (!seen.has(k)) { seen.add(k); sum[k] = (sum[k] ?? 0) + d; } }
    });
    const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ');
    console.log('    under: ' + top(sum, 40) + '\n    self: ' + top(self, 20));
  }
  await browser.close();
}
console.log(`MIDDLE longest task ${Math.round(mid(longest))} ms, past 50 ms ${Math.round(mid(total))} ms`);
process.exit(0);
