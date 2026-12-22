// FIX-SPEED 2 (docs/notes/fix-speed.md): whole runs on a slow line, straight after a first visit. A new save (nothing cached, the line
// held to `--mbps`, 20 by default; the CPU slowed `--cpu` times, 2 by default) taps through its title, king and heroes the moment each
// can be tapped, plays its first army's waves, then from the camp starts a run against each other army in turn at once, while the rest of
// the game's pictures are still arriving behind. It fails on:
//   - a fighter drawn before its sheet was in (the game's own count of frames asked for from a sheet not loaded, `__sheets().misses`);
//   - a fighter on the board whose picture is empty when a fight begins;
//   - a page error;
// and reports how often and how long the "Readying the battlefield…" card was up, and each fight's worst frame in its first three seconds.
//
//   npm run web && node tools/fix-speed/soak.mjs [--mbps 20] [--cpu 2] [--waves 3] [--armies 4] [--drop] [--brief]
//   (`--drop`: the line is cut for ten seconds as the second run is asked for, then mended: the card must offer Try again or wait, and the run begin)
import { serve, launch, phone, opt, args } from './lib.mjs';
const MBPS = Number(opt('--mbps', 20));
const CPU = Number(opt('--cpu', 2));
const WAVES = Number(opt('--waves', 3));
const ARMIES = ['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems'].slice(0, Number(opt('--armies', 4)));
// (a build from before the gate has no `__sheets`: its fights are played all the same, for their frames)
const srv = serve();
const browser = await launch();
const { page, cdp, errors } = await phone(browser, { withSave: false });
await page.addInitScript(() => { window.__sheets ??= () => ({ misses: 0, last: '', behind: 0, readying: false }); });
await page.addInitScript(() => { for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { if (P[k]) P[k] = function () {}; } });
await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
await cdp.send('Network.enable');
const line = (on) => cdp.send('Network.emulateNetworkConditions', { offline: !on, latency: 40, downloadThroughput: (MBPS * 1e6) / 8, uploadThroughput: (MBPS * 1e6) / 16 });
await line(true);
const t0 = Date.now();
const at = () => `${((Date.now() - t0) / 1000).toFixed(0)} s`;
await page.goto(`http://localhost:${srv.port()}/?nocool`, { waitUntil: 'commit', timeout: 600000 });
const until = (f, arg, ms = 600000) => page.waitForFunction(f, arg, { timeout: ms, polling: 100 });
const tap = (re) => page.evaluate((src) => [...document.querySelectorAll('button')].find((b) => b.offsetParent && !b.disabled && new RegExp(src).test(b.textContent.trim()))?.click(), re.source);
await until(() => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Begin' && b.offsetParent));
await tap(/^Begin$/);
for (let i = 0; i < 4000 && !(await page.evaluate(() => !!document.querySelector('.omVeil#kingPick'))); i++) { await tap(/^Skip/); await page.waitForTimeout(150); }
await page.evaluate(() => document.querySelector('.omVeil#kingPick .omChoice')?.click());
await page.waitForTimeout(300);
await page.evaluate(() => document.querySelector('.omVeil#kingPick .omPrimary, .omVeil#kingPick .primary')?.click());
for (let i = 0; i < 4000 && !(await page.evaluate(() => !!document.querySelector('.omVeil#starter'))); i++) { await tap(/^Skip/); await page.waitForTimeout(150); }
await page.evaluate(() => document.querySelector('.omVeil#starter .omChoice')?.click());
await page.waitForTimeout(300);
await page.evaluate(() => document.querySelector('.omVeil#starter .omPrimary, .omVeil#starter .primary')?.click());
await until(() => !document.getElementById('loading') && window.__game?.b?.phase === 'deploy' && !window.__game.homeUp);
console.log(`the first deploy at ${at()}`);
// (the first steps' coach is skipped, as a player may)
await page.evaluate(() => { const g = window.__game; if (g.meta.firstSteps) Object.assign(g.meta.firstSteps, { off: true, ran: true }); g.meta.tutorials = [...(g.meta.tutorials ?? [])]; localStorage.setItem('lotf-tips-off', '1'); document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))); });
const faults = [];
const cards = [];
const fights = [];
/** Play the run on the board for `waves` waves (or to its end). */
async function play(label, waves) {
  for (let w = 0; w < waves; w++) {
    // (the card, if the run's pictures are still coming: timed)
    const c0 = Date.now();
    let carded = false;
    for (let i = 0; i < 3000 && (await page.evaluate(() => !!document.getElementById('loading') || window.__sheets().readying)); i++) {
      carded = true;
      // (a set that would not come: Try again)
      await page.evaluate(() => document.querySelector('.omVeil#sheetsFail .omPrimary, .omVeil#sheetsFail .primary')?.click());
      await page.waitForTimeout(200);
    }
    if (carded) cards.push({ label, wave: w + 1, s: +((Date.now() - c0) / 1000).toFixed(1) });
    await until(() => window.__game.b.phase === 'deploy' && !window.__game.homeUp, null, 120000).catch(() => undefined);
    const ok = await page.evaluate(() => {
      const g = window.__game;
      for (const el of document.querySelectorAll('.omVeil .omPrimary')) el.click();
      document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose')));
      // (hire what the gold allows, then set the party out)
      for (let i = 0; i < 6; i++) document.getElementById('summon')?.click();
      g.autoArrange(true);
      document.getElementById('bossCard')?.click();
      return g.b.phase === 'deploy';
    });
    if (!ok) break;
    await page.waitForTimeout(700);
    const before = await page.evaluate(() => window.__sheets().misses);
    await page.evaluate(() => {
      window.__gaps = [];
      let last = performance.now();
      const t0 = last;
      const tick = (t) => { window.__gaps.push(t - last); last = t; if (t - t0 < 3000) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      document.getElementById('bossCard')?.click();
      document.getElementById('fight').click();
      window.__game.speed = 2;
    });
    await page.waitForTimeout(3200);
    // (every fighter on the board has its picture: none drawn from the empty frame)
    const look = await page.evaluate(() => {
      const g = window.__game;
      const empty = [];
      for (const [id, s] of g.sprites ?? []) { const t = s.body?.texture ?? s.sprite?.texture; if (t && (t.source?.width ?? 2) <= 1) empty.push(g.b.units.find((u) => u.id === id)?.def ?? String(id)); }
      return { phase: g.b.phase, n: g.b.units.length, empty, worst: Math.round(Math.max(0, ...window.__gaps.slice(1))), misses: window.__sheets().misses, last: window.__sheets().last };
    });
    if (look.empty.length) faults.push(`${label} wave ${w + 1}: fighters with no picture: ${look.empty.join(', ')}`);
    if (look.misses > before) faults.push(`${label} wave ${w + 1}: ${look.misses - before} frames asked of a sheet not in (${look.last})`);
    fights.push({ label, wave: w + 1, fighters: look.n, worstMs: look.worst });
    // (`--brief`: the fights' beginnings alone, for comparing two builds' frames in about a minute)
    if (args.includes('--brief')) return;
    let phase = look.phase;
    for (let i = 0; i < 400 && phase === 'fight'; i++) {
      await page.waitForTimeout(500);
      phase = await page.evaluate(() => { const g = window.__game; for (const el of document.querySelectorAll('.omVeil .omPrimary')) el.click(); for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click(); return g.b.phase; });
    }
    await page.evaluate(() => { window.__endB = window.__game.b; });
    let on = false;
    for (let i = 0; i < 120 && !on; i++) {
      await page.waitForTimeout(500);
      const st = await page.evaluate(() => {
        const g = window.__game;
        const vis = (el) => !!el && !el.hidden && el.offsetParent !== null;
        if (g.b !== window.__endB && g.b.phase === 'deploy' && !(window.__screens?.() ?? []).length && !g.homeUp) return 'next';
        for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click();
        for (const el of document.querySelectorAll('.omVeil .omPrimary')) el.click();
        const r = document.getElementById('result');
        if (vis(r)) { r.dispatchEvent(new MouseEvent('click', { bubbles: true })); const next = document.getElementById('next'); if (vis(next) && !g.passing) next.click(); }
        return g.homeUp || ((g.run.over || g.run.cleared) && !vis(r)) ? 'over' : 'wait';
      });
      if (st === 'next') on = true;
      if (st === 'over') return;
    }
    if (!on) return;
  }
}
await play('orcs (the first run)', WAVES);
console.log(`the first run played by ${at()}; pictures still to come: ${(await page.evaluate(() => window.__sheets().behind))}`);
let n = 0;
for (const army of ARMIES) {
  // (from the camp, a run against the next army at once, as a player who taps straight through)
  await page.evaluate(() => { const g = window.__game; for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click(); g.closeResult?.(); g.home.open(); });
  await page.waitForTimeout(800);
  if (args.includes('--drop') && n === 0) { await line(false); setTimeout(() => void line(true), 10000); console.log(`the line cut at ${at()} for ten seconds`); }
  await page.evaluate((army) => {
    const g = window.__game;
    document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose')));
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 900 + army.length, mode: { kind: 'army', army }, stage: 1, over: false, cleared: false, gold: 60, event: undefined, duel: undefined, nemesis: undefined, roster: g.meta.party.map((k, i) => ({ id: 100 + i, kind: k, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    g.home.go(() => g.startRun(r));
  }, army);
  await play(army, WAVES);
  console.log(`${army} played by ${at()}; pictures still to come: ${(await page.evaluate(() => window.__sheets().behind))}`);
  n++;
}
console.log(`the card was up ${cards.length} times: ${cards.map((c) => `${c.label} wave ${c.wave} ${c.s} s`).join('; ') || 'never'}`);
console.log(`fights begun: ${fights.length}; worst frame in a fight's first 3 s: ${Math.max(0, ...fights.map((f) => f.worstMs))} ms (each: ${fights.map((f) => `${f.label.split(' ')[0]} ${f.wave} ${f.worstMs}`).join(', ')})`);
console.log(`page errors: ${errors.length} ${errors.slice(0, 3).join(' | ')}`);
console.log(faults.length ? `FAULTS:\n  ${faults.join('\n  ')}` : 'no fighter was ever drawn before its sheet was in');
await browser.close();
srv.server.close();
process.exit(faults.length || errors.length ? 1 : 0);
