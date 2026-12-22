// FIX-SOUND (docs/notes/fix-sound.md): what the sound holds after each of ten fights in a row (a boss's every third, the camp between runs, the king's spells
// cast in each): the audio nodes alive, the decoded sound still held (after a clean-up), the page's heap. A leak climbs; the rest levels off.
//   npm run web && node tools/fix-sound/memory.mjs [fights]
import { createRequire } from 'node:module';
import { serve } from '../battle-ui/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const port = Number(process.env.PORT ?? 8783);
const server = serve(process.env.ROOT ?? 'out/web', port);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const PARTY = ['knight', 'samurai', 'wizard', 'barbarian', 'lightningMage'];
const castle = { treasury: 1, barracks: 1, armoury: 0, mageTower: 7, stable: 0, library: 0 };
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, serviceWorkers: 'block' });
const page = await ctx.newPage();
page.setDefaultTimeout(60000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript(([owned, castle, parts]) => {
  localStorage.setItem('legends.meta', JSON.stringify(Object.assign({ seed: 7, crowns: 1200, unlocked: owned, party: owned, pulls: 0, castle, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, 400000])), bestStage: 14, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['orcs'], films: ['orcs-warlord'] }, parts)));
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, bossEntrance: 'off', speed: 1, quips: false }));
  localStorage.setItem('lotf-tips-off', '1');
  // (every sound decoded, held by a loose string: what a clean-up leaves is what the page still holds)
  window.__decoded = [];
  const real = BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData = function (...a) { return real.apply(this, a).then((b) => { window.__decoded.push(new WeakRef(b)); return b; }); };
}, [PARTY, castle, settled({ castle })]);
await page.goto(`http://localhost:${port}/`);
await page.waitForFunction(() => window.__game?.home && window.__audioApi);
await page.waitForTimeout(1000);
await page.mouse.click(196, 300);
await page.waitForFunction(() => window.__audioDebug().cueFiles > 100);
await page.waitForTimeout(2500);
const cdp = await ctx.newCDPSession(page);
await cdp.send('Performance.enable');
await cdp.send('HeapProfiler.enable');
const look = async (what) => {
  for (let i = 0; i < 2; i++) { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(150); }
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const s = await page.evaluate(() => { const live = window.__decoded.map((r) => r.deref()).filter(Boolean); return { n: live.length, made: window.__decoded.length, mb: live.reduce((n, b) => n + b.length * b.numberOfChannels * 4, 0) / 1048576, d: window.__audioDebug() }; });
  console.log(`${what.padEnd(20)} audio nodes ${String(m.AudioHandlers).padStart(4)}  decoded held ${s.mb.toFixed(1).padStart(5)} MB (${s.n} of ${s.made} ever decoded)  heap ${(m.JSHeapUsedSize / 1048576).toFixed(0)} MB  listeners ${m.JSEventListeners}  track ${s.d.track} sounding ${s.d.sounding.join('+') || '-'}`);
};
await look('the camp, at first');
const N = Number(process.argv[2] ?? 10);
for (let n = 1; n <= N; n++) {
  const boss = n % 3 === 0;
  await page.evaluate(([party, stage, fresh]) => {
    const g = window.__game;
    if (fresh) {
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      g.home.go(() => {});
      g.startRun(r);
    }
    g.autoArrange(true);
  }, [PARTY, boss ? 15 : 4 + (n % 5), true]);
  await page.waitForTimeout(700);
  await page.evaluate(() => { window.__game.begin(); });
  for (let i = 0; i < 6; i++) {
    await page.evaluate((i) => { const g = window.__game; const b = g.b; const f = b.units.find((u) => u.alive && u.side === 'foe'); if (f && b.phase === 'fight') { const id = ['meteor', 'chain', 'quake'][i % 3]; b.spells.mana = 10; b.spells.ready[id] = 0; window.__castSpell(b, id, f.u, f.v); } }, i);
    await page.waitForTimeout(350);
  }
  await page.waitForFunction(() => { const b = window.__game.b; for (const u of b.units) if (u.side === 'foe') u.hp = Math.min(u.hp, 1); for (const x of document.querySelectorAll('.omVeil button')) if (/got it|close|continue|resume/i.test(x.textContent)) x.click(); return b.phase !== 'fight'; }, {}, { polling: 200, timeout: 25000 }).catch(() => console.log(`fight ${n} did not end`));
  await page.waitForTimeout(700);
  await page.evaluate(() => window.__game.home.open());
  await page.waitForTimeout(3800);
  await look(`after fight ${n}${boss ? ' (boss)' : ''}`);
}
console.log(errors.length ? `page errors: ${errors.slice(0, 3).join(' | ')}` : 'no page errors');
await browser.close();
server.close();
