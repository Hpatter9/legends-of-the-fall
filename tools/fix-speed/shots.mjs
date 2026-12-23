// FIX-SPEED (docs/notes/fix-speed.md): the same screens from two builds, to check a speed fix changed nothing a player sees. Each screen is
// opened in the same order with the same save and photographed once it has settled (motion reduced, so the scenes hold still).
// (--size 360x780 for another phone, --only overlook,warRoom,gallery,fight for some of them)
//   ROOT=out/web-before node tools/fix-speed/shots.mjs --out out/fix-speed/before && node tools/fix-speed/shots.mjs --out out/fix-speed/after
import { mkdirSync } from 'node:fs';
import { serve, launch, opt, save } from './lib.mjs';
const out = opt('--out', 'out/fix-speed/shots');
const [width, height] = opt('--size', '393x852').split('x').map(Number), ONLY = opt('--only', '');
const wanted = (n) => !ONLY || ONLY.split(',').includes(n);
mkdirSync(out, { recursive: true });
const srv = serve();
const browser = await launch();
const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block', reducedMotion: 'reduce' });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.message)));
await page.addInitScript((s) => {
  if (sessionStorage.getItem('fs-set')) return;
  sessionStorage.setItem('fs-set', '1');
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify(s));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false, keepDay: true }));
}, { ...save(), eidolons: { horn: 1000, bound: ['askel', 'nivra', 'gorm', 'voltara', 'aurelan', 'vaelkhar', 'duchess'], chosen: 'askel', confirmed: true } });
await page.goto(`http://localhost:${srv.port()}/`, { timeout: 240000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
await page.waitForTimeout(6000);
const SCREENS = {
  overlook: () => window.__game.home.show('battle'),
  heroes: () => window.__game.home.show('heroes'),
  castle: () => window.__game.home.show('castle'),
  rookery: () => window.__game.home.show('recruit'),
  king: () => window.__game.home.show('spells'),
  warRoom: () => window.__game.home.openArmies(),
  questBoard: () => window.__game.home.openQuests('board'),
  hall: () => window.__game.home.openHall(),
  codex: () => window.__game.home.openCodex(),
  gallery: () => window.__game.home.openGallery(),
  settings: () => document.getElementById('hmGear').click(),
};
for (const [name, fn] of Object.entries(SCREENS)) {
  if (!wanted(name)) continue;
  await page.evaluate((s) => new Function(`return (${s})()`)(), fn.toString());
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${out}/${name}.png` });
  await page.evaluate(() => { const h = window.__game.home; for (let i = 0; i < 3; i++) document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))); h.closeSub?.(); h.closeSheet?.(); document.querySelector('#settings:not([hidden]) .stBack, #settings:not([hidden]) button')?.click(); });
  await page.waitForTimeout(600);
}
// (a fight: the first army's deploy, then ten seconds in)
await page.evaluate(() => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, roster: g.meta.party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
});
await page.waitForTimeout(2500);
await page.evaluate(() => window.__game.autoArrange(true));
await page.waitForTimeout(1500);
if (wanted('deploy')) await page.screenshot({ path: `${out}/deploy.png` });
// (four seconds into the fight, stood still)
if (wanted('fight')) {
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForFunction(() => window.__game.b.phase === 'fight' && window.__game.b.t >= 4000, null, { timeout: 60000, polling: 20 });
  await page.screenshot({ path: `${out}/fight.png` });
}
console.log('errors', errors.length, errors.slice(0, 3));
await browser.close();
srv.server.close();
