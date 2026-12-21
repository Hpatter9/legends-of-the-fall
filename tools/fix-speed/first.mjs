// FIX-SPEED (docs/notes/fix-speed.md): from opening the game to each first screen, on a slow phone and a slow line. A first visit (nothing
// cached, no service worker), the CPU slowed (4 times by default) and the line held to a speed (`--mbps 20`; none: this machine's own), for
// a new save and for a late one. It keeps the seconds and the bytes fetched at each step:
//   a new save:  the title's Begin, then (each tap made the moment it can be: a player takes longer) the king's pick, the heroes' pick and
//                the first deploy;
//   a late save: the Overlook (the loading card gone), then the first deploy of a run begun at once.
// and the files still arriving after the last step.
//
//   npm run web && node tools/fix-speed/first.mjs [--cpu 4] [--mbps 20] [--only new|late] [--json out.json]     ROOT=<another build>
import { writeFileSync } from 'node:fs';
import { serve, launch, phone, opt, MB } from './lib.mjs';
const CPU = Number(opt('--cpu', 4));
const MBPS = Number(opt('--mbps', 0));
const ONLY = opt('--only', '');
const srv = serve();
const browser = await launch();
const out = { cpu: CPU, mbps: MBPS || 'unlimited' };
for (const kind of ['new', 'late']) {
  if (ONLY && ONLY !== kind) continue;
  srv.sent.length = 0;
  const { context, page, cdp, errors } = await phone(browser, { withSave: kind === 'late' });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  // (the bytes that have reached the page, by the browser's own count: on a held line the server has sent long before they arrive)
  let got = 0;
  await cdp.send('Network.enable');
  cdp.on('Network.loadingFinished', (e) => (got += e.encodedDataLength));
  if (MBPS) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: (MBPS * 1e6) / 8, uploadThroughput: (MBPS * 1e6) / 16 });
  const t0 = Date.now();
  const steps = [];
  const mark = (name) => steps.push({ step: name, s: +((Date.now() - t0) / 1000).toFixed(1), MB: MB(got) });
  await page.goto(`http://localhost:${srv.port()}/`, { waitUntil: 'commit', timeout: 600000 });
  const until = (f, arg) => page.waitForFunction(f, arg, { timeout: 600000, polling: 100 });
  const veil = (id) => until((id) => !!document.querySelector(`#${id}.omVeil, .omVeil#${id}`), id);
  const tap = (re) => page.evaluate((src) => [...document.querySelectorAll('button')].find((b) => b.offsetParent && !b.disabled && new RegExp(src).test(b.textContent.trim()))?.click(), re.source);
  if (kind === 'new') {
    await until(() => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Begin' && b.offsetParent));
    mark('the title (Begin)');
    await tap(/^Begin$/);
    // (the intro film is skipped as soon as it can be; then the king's pick)
    for (let i = 0; i < 4000 && !(await page.evaluate(() => !!document.querySelector('.omVeil#kingPick'))); i++) { await tap(/^Skip/); await page.waitForTimeout(150); }
    mark('the king\'s pick');
    await page.evaluate(() => document.querySelector('.omVeil#kingPick .omChoice')?.click());
    await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('.omVeil#kingPick .omPrimary, .omVeil#kingPick .primary')?.click());
    for (let i = 0; i < 4000 && !(await page.evaluate(() => !!document.querySelector('.omVeil#starter'))); i++) { await tap(/^Skip/); await page.waitForTimeout(150); }
    mark('the heroes\' pick');
    await page.evaluate(() => document.querySelector('.omVeil#starter .omChoice')?.click());
    await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('.omVeil#starter .omPrimary, .omVeil#starter .primary')?.click());
    await until(() => !document.getElementById('loading') && window.__game?.b?.phase === 'deploy' && !window.__game.homeUp);
    mark('the first deploy');
  } else {
    await until(() => !document.getElementById('loading') && !!window.__game?.home);
    mark('the Overlook');
    await page.evaluate(() => {
      const g = window.__game;
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 777, mode: { kind: 'army', army: 'undead' }, stage: 1, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, roster: g.meta.party.map((k, i) => ({ id: 100 + i, kind: k, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      g.home.go(() => g.startRun(r));
    });
    await until(() => window.__game.b.phase === 'deploy' && !window.__game.homeUp);
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
    mark('a run\'s first deploy');
  }
  const at = got;
  await page.waitForTimeout(8000);
  out[kind] = { steps, 'MB still arriving in the 8 s after': MB(got - at), files: srv.sent.length, errors: errors.length };
  console.log(kind, JSON.stringify(out[kind]));
  await context.close();
}
if (opt('--json', '')) writeFileSync(opt('--json', ''), JSON.stringify(out, null, 1));
await browser.close();
srv.server.close();
