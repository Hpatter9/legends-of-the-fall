// FIX-SPEED (docs/notes/fix-speed.md): which animation-frame loops and timers run on each screen: every requestAnimationFrame and
// setInterval/setTimeout callback run over a few seconds, counted by the line that asked for it. Use a plain build for the names:
//   node build.mjs --plain --out out/web-plain && ROOT=out/web-plain node tools/fix-speed/loops.mjs [--screens overlook,heroes,...] [--secs 3]
import { serve, launch, phone, opt } from './lib.mjs';
const SECS = Number(opt('--secs', 3));
const TABS = { overlook: 'battle', heroes: 'heroes', castle: 'castle', rookery: 'recruit', king: 'spells' };
const SCREENS = opt('--screens', 'overlook,heroes,castle,rookery,king,warRoom,codex,settings,fight').split(',');
const srv = serve();
const browser = await launch();
const { page } = await phone(browser);
await page.addInitScript(() => {
  const seen = (window.__loops = new Map());
  const where = () => (new Error().stack ?? '').split('\n').slice(3, 5).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\//, '').replace(/\(|\)/g, '')).join(' < ');
  const wrap = (name) => {
    const real = window[name].bind(window);
    window[name] = (f, ...a) => {
      if (typeof f !== 'function') return real(f, ...a);
      const k = `${name === 'requestAnimationFrame' ? 'frame' : name === 'setInterval' ? 'every' : 'after'} ${a[0] ?? ''} ${where()}`;
      return real((...b) => { seen.set(k, (seen.get(k) ?? 0) + 1); return f(...b); }, ...a);
    };
  };
  wrap('requestAnimationFrame'); wrap('setInterval'); wrap('setTimeout');
});
await page.goto(`http://localhost:${srv.port()}/`, { timeout: 240000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
await page.waitForTimeout(8000);
for (const s of SCREENS) {
  await page.evaluate((s) => {
    const g = window.__game, h = g.home;
    for (let i = 0; i < 3; i++) document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose')));
    h.closeSub?.(); h.closeSheet?.();
    const tabs = { overlook: 'battle', heroes: 'heroes', castle: 'castle', rookery: 'recruit', king: 'spells' };
    if (tabs[s]) h.show(tabs[s]);
    else if (s === 'warRoom') h.openArmies();
    else if (s === 'codex') h.openCodex();
    else if (s === 'settings') document.getElementById('hmGear').click();
    else if (s === 'fight') {
      document.querySelector('#settings:not([hidden]) button')?.click();
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, roster: g.meta.party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      document.getElementById('home').hidden = true;
      g.startRun(r);
      setTimeout(() => { g.autoArrange(true); document.getElementById('fight').click(); }, 1500);
    }
  }, s);
  await page.waitForTimeout(4000);
  await page.evaluate(() => window.__loops.clear());
  await page.waitForTimeout(SECS * 1000);
  const got = await page.evaluate(() => [...window.__loops]);
  console.log(`\n== ${s}: callbacks a second, by who asked`);
  for (const [k, v] of got.sort((a, b) => b[1] - a[1]).slice(0, 9)) if (v / SECS >= 0.5) console.log(`  ${String(Math.round(v / SECS)).padStart(4)}/s  ${k.slice(0, 150)}`);
}
await browser.close();
srv.server.close();
