// FIX-SOUND (docs/notes/fix-sound.md): how loud the page gets where the master's limiter waits (-1.5 dBFS), in a real fight in headless Chromium: the
// blows alone, the king's loudest spells one on another, five ultimates at once (the shows and Auto), and each Eidolon's call.
//   npm run web && node tools/fix-sound/master.mjs [plain spells shows auto askel nivra aurelan voltara gorm vaelkhar]      (two pages at a time)
// The peak is every sound summed before the limiter: over 0 dBFS it would clip with none. The louder of the two sides.
import { createRequire } from 'node:module';
import { serve } from '../battle-ui/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const port = Number(process.env.PORT ?? 8781);
const server = serve(process.env.ROOT ?? 'out/web', port);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const PARTY = ['knight', 'samurai', 'wizard', 'barbarian', 'lightningMage'];
const EIDS = ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar'];
const db = (x) => 20 * Math.log10(Math.max(1e-6, x));

async function scene(what) {
  const eid = EIDS.includes(what) ? what : null;
  const castle = { treasury: 1, barracks: 1, armoury: 0, mageTower: 7, stable: 0, library: 0 };
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([owned, castle, eid, parts, auto]) => {
    localStorage.setItem('legends.meta', JSON.stringify(Object.assign({ seed: 7, crowns: 1200, unlocked: owned, party: owned, pulls: 0, castle, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, 400000])), bestStage: 14, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['orcs'], ultAuto: auto, ...(eid ? { eidolons: { horn: 1000, bound: [eid], chosen: eid, confirmed: true } } : {}) }, parts)));
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false }));
    localStorage.setItem('lotf-tips-off', '1');
    window.__sfxLog = [];
  }, [PARTY, castle, eid, settled({ castle }), what === 'auto']);
  await page.goto(`http://localhost:${port}/`);
  await page.waitForFunction(() => window.__game?.home && window.__audioApi);
  await page.waitForTimeout(1200);
  await page.mouse.click(196, 300);
  await page.evaluate((party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 7, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    g.home.go(() => {});
    g.startRun(r);
    g.autoArrange(true);
  }, PARTY);
  await page.waitForFunction(() => window.__audioDebug().cueFiles > 100);
  await page.waitForTimeout(2500);
  // (both sides outlast the measure)
  await page.evaluate(() => { const g = window.__game; for (const b of document.querySelectorAll('.omVeil button')) if (/got it|close|continue/i.test(b.textContent)) b.click(); g.begin(); for (const u of g.b.units) { u.maxHp *= 60; u.hp = u.maxHp; } window.__audioApi.probe(); });
  await page.waitForTimeout(1500);
  const got = [];
  const t0 = Date.now();
  const secs = what === 'plain' ? 10 : what === 'shows' ? 22 : 14;
  let did = 0;
  while (Date.now() - t0 < secs * 1000) {
    const s = await page.evaluate(([what, eid, i]) => {
      const g = window.__game;
      const b = g.b;
      for (const x of document.querySelectorAll('.omVeil button')) if (/got it|close|continue|resume/i.test(x.textContent)) x.click();
      if (what === 'spells' && i % 4 === 0) {
        const f = b.units.find((u) => u.alive && u.side === 'foe') ?? { u: 3, v: 2 };
        for (const id of ['meteor', 'quake', 'chain', 'starfall'].slice((i / 4) % 2 ? 2 : 0, (i / 4) % 2 ? 4 : 2)) { b.spells.mana = 10; b.spells.ready[id] = 0; window.__castSpell(b, id, f.u, f.v); }
      }
      if ((what === 'shows' || what === 'auto') && i % 12 === 0) for (const u of b.units) if (u.side === 'hero' && u.alive) u.charge2 = 1e5;
      if (what === 'shows' && !g.ultm.queue.current) { const u = b.units.find((x) => x.side === 'hero' && x.alive && (x.charge2 ?? 0) > 1e4); if (u) g.hud.tapUlt(u.id); }
      if (eid && i === 1) document.querySelector('.ehFight')?.click();
      if (eid && i === 4) document.querySelector(`.hfNode[data-id='${eid}']`)?.click();
      const p = window.__audioApi.probe();
      return { peak: p.peak, rms: p.rms, cues: window.__sfxLog.splice(0), call: !!document.querySelector('.ecLayer, .ecBoard, .ecPass'), show: !!g.ultm.queue.current, limiter: window.__audioDebug().limiter };
    }, [what, eid, did++]);
    got.push(s);
    await page.waitForTimeout(300);
  }
  const top = got.reduce((a, x, i) => (x.peak > got[a].peak ? i : a), 0);
  const over = got.filter((x) => db(x.peak) > -1.5).length;
  const big = [...new Set([...(got[top - 1]?.cues ?? []), ...got[top].cues])].join(' ');
  const loud = got.reduce((n, x) => Math.max(n, x.rms), 0);
  const line = `${what.padEnd(9)} peak ${db(got[top].peak).toFixed(1).padStart(5)} dBFS, loudest 0.7 s ${db(loud).toFixed(1)} dB RMS, over the limiter in ${over} of ${got.length} looks${eid ? `, call seen in ${got.filter((x) => x.call).length}` : what === 'shows' ? `, a show in ${got.filter((x) => x.show).length}` : ''}; ultimates heard ${got.flatMap((x) => x.cues).filter((c) => c === 'ultimate').length}; limiter ${got[0].limiter}\n            at the peak: ${big}${errors.length ? `\n            errors: ${errors[0]}` : ''}`;
  await ctx.close();
  return line;
}
const left = process.argv.slice(2).length ? process.argv.slice(2) : ['shows', 'spells', 'plain', 'auto', ...EIDS];
await Promise.all([0, 1].map(async () => { while (left.length) { const w = left.shift(); console.log(await scene(w).catch((e) => `${w} FAILED ${e.message.split('\n')[0]}`)); } }));
await browser.close();
server.close();
