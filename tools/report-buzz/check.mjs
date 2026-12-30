// REPORT and BUZZ (docs/notes/report-problem.md, docs/notes/buzz.md): on the built game, at the three phones: the report card opens from
// Settings, fits, shows an error the page met, and hands the phone's share screen the very text it shows (a stand-in here, and one that
// fails: the report is copied). Then a real fight: a merge, an ultimate and a boss's fall each buzz (`navigator.vibrate`, recorded), and
// none does with the switch off. Shots into docs/samples/report-buzz/.
//   npm run web && node tools/report-buzz/check.mjs
import { mkdirSync } from 'node:fs';
import { settled } from '../lib/settledSave.mjs';
import { serve, launch } from '../audit/lib.mjs';

const dir = 'docs/samples/report-buzz';
mkdirSync(dir, { recursive: true });
const srv = serve('out/web');
const base = `http://localhost:${srv.address().port}/`;
const browser = await launch();
const fails = [];
const must = (ok, what) => { if (!ok) fails.push(what); console.log(ok ? 'ok  ' : 'FAIL', what); };
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];

async function open(w, h, vibrates = true) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.addInitScript(([owned, parts, vibrates]) => {
    window.__buzzes = [];
    window.__shared = [];
    if (vibrates) navigator.vibrate = (p) => (window.__buzzes.push(p), true);
    else delete Navigator.prototype.vibrate;
    navigator.share = async (d) => { if (window.__shareFails) throw new Error('no share screen'); window.__shared.push(d); };
    if (sessionStorage.getItem('set')) return;
    sessionStorage.setItem('set', '1');
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned, xp: Object.fromEntries(owned.map((k) => [k, 119040])), bestStage: 30, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'wildwood', 'castle'], shards: {}, stars: {}, ...parts }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, quips: false, ultFull: false, ultShort: true, bossEntrance: 'off' }));
  }, [PARTY, settled({}), vibrates]);
  await page.goto(base);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  return { ctx, page };
}

async function report(w, h) {
  const { ctx, page } = await open(w, h);
  // (a fault nothing catches, as a tester's phone would meet one)
  await page.evaluate(() => { setTimeout(() => { throw new RangeError('a staged fault'); }, 0); Promise.reject(new Error('a staged refusal')); });
  await page.waitForTimeout(200);
  await page.locator('#hmGear').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${dir}/settings-${w}.png` });
  await page.locator('.setMenu[data-page="report"]').click();
  await page.waitForSelector('#report .om');
  await page.locator('#reportSaid').fill('The screen went dark after the third wave.');
  await page.waitForTimeout(400);
  const at = await page.evaluate(() => {
    const r = document.querySelector('#report .om').getBoundingClientRect();
    const inView = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth; };
    const body = document.querySelector('#report .omBody');
    return { fits: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, buttons: [...document.querySelectorAll('#report .omFoot button')].every(inView), wide: body.scrollWidth - body.clientWidth, text: document.querySelector('.reportText').textContent };
  });
  must(at.fits && at.buttons && at.wide <= 0, `${w}: the card fits, its buttons in view (${at.wide} px over)`);
  for (const s of ['The screen went dark', 'a staged fault', 'a staged refusal', 'home screen', 'Version 0.']) must(at.text.includes(s), `${w}: the report says "${s}"`);
  must(!/https?:|localhost/.test(at.text), `${w}: no address in the report`);
  await page.screenshot({ path: `${dir}/report-${w}.png` });
  if (w === 393) console.log(at.text);
  await page.locator('#report .omPrimary').click();
  await page.waitForTimeout(200);
  must((await page.evaluate(() => window.__shared[0]?.text)) === at.text, `${w}: what is shared is what is shown`);
  await page.evaluate(() => (window.__shareFails = true));
  await page.locator('#report .omPrimary').click();
  await page.waitForTimeout(300);
  must((await page.locator('#report [role=status]').textContent()).length > 10, `${w}: a share screen that fails is told of`);
  await page.locator('#report .omBack').click();
  await page.waitForTimeout(200);
  must(await page.evaluate(() => !document.querySelector('#report') && !document.querySelector('#settings').hidden), `${w}: Close goes back to Settings`);
  await page.locator('.setMenu[data-page="display"]').click();
  await page.waitForTimeout(300);
  must(await page.locator('#settingsBody .setting', { hasText: 'Vibration' }).isVisible(), `${w}: the vibration switch is there`);
  await page.screenshot({ path: `${dir}/vibration-${w}.png` });
  await ctx.close();
}

async function iphone() {
  const { ctx, page } = await open(393, 852, false);
  await page.locator('#hmGear').click();
  await page.locator('.setMenu[data-page="display"]').click();
  await page.waitForTimeout(300);
  must((await page.locator('#settingsBody .setting', { hasText: 'Vibration' }).count()) === 0, 'a phone that cannot buzz is shown no switch');
  await ctx.close();
}

async function fight(on) {
  const { ctx, page } = await open(393, 852);
  const name = on ? 'on' : 'off';
  if (!on) {
    await page.locator('#hmGear').click();
    await page.locator('.setMenu[data-page="display"]').click();
    await page.locator('#settingsBody .setting', { hasText: 'Vibration' }).locator('button').click();
    await page.locator('#settings .setBack').click();
    await page.locator('#settingsClose').click();
    must((await page.evaluate(() => JSON.parse(localStorage.getItem('legends.settings')).buzz)) === false, 'off: the switch is saved');
  }
  await page.evaluate((party) => {
    const g = window.__game, r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 15, over: false, cleared: false, gold: 0, roster: [...party, party[0]].map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    window.__buzzes.length = 0;
    g.mergeHeroes(105, 100);
  }, PARTY);
  await page.waitForTimeout(500);
  const merged = await page.evaluate(() => window.__buzzes.map(String));
  await page.evaluate(() => { window.__game.autoArrange(true); });
  for (let i = 0; i < 40; i++) {
    if (await page.evaluate(() => { [...document.querySelectorAll('.omVeil .omPrimary, .omVeil .omBack')].find((x) => x.getClientRects().length)?.click(); document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); return window.__game.b.phase === 'fight'; })) break;
    await page.waitForTimeout(250);
  }
  // (every ultimate full and on its own; the boss down to a scratch once one has fired)
  await page.evaluate(() => { const g = window.__game; g.speed = 2; window.__buzzes.length = 0; for (const u of g.b.units) { u.maxHp *= 20; u.hp *= 20; if (u.side === 'hero') u.charge2 = 9999; } });
  await page.evaluate(() => { const b = document.querySelector('.fhAutoUlt'); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); });
  await page.waitForFunction(() => window.__game.ultsFired.length > 0, null, { timeout: 40000 }).catch(() => fails.push(`${name}: no ultimate fired`));
  await page.evaluate(() => { const b = window.__game.b; for (const u of b.units) if (u.side === 'foe') { u.maxHp = u.hp = 1; } });
  await page.waitForFunction(() => window.__game.b.phase !== 'fight' || window.__game.b.units.filter((u) => u.side === 'foe').every((u) => !u.alive), null, { timeout: 40000 }).catch(() => fails.push(`${name}: the foes never fell`));
  await page.waitForTimeout(300);
  const buzzes = await page.evaluate(() => window.__buzzes.map(String));
  console.log(name, 'merge', merged, 'fight', buzzes);
  if (on) {
    must(merged.join() === '18', 'on: a merge buzzes once');
    must(buzzes.includes('35'), 'on: an ultimate buzzes');
    must(buzzes.filter((x) => x === '60,60,140').length >= 1, 'on: a boss’s fall buzzes');
  } else must(!merged.length && !buzzes.length, 'off: nothing buzzes');
  await ctx.close();
}

/** The Android app: its share screen is Capacitor's plugin, over a stand-in for the app's bridge. */
async function app() {
  const { ctx, page } = await open(393, 852);
  await page.addInitScript(() => {
    window.androidBridge = { postMessage() {} };
    window.Capacitor = {
      isNativePlatform: () => true,
      PluginHeaders: [{ name: 'Share', methods: [{ name: 'share', rtype: 'promise' }] }],
      nativePromise: async (plugin, method, o) => { if (window.__shareSays) throw new Error(window.__shareSays); window.__shared.push(o); return {}; },
    };
  });
  await page.reload();
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.locator('#hmGear').click();
  await page.locator('.setMenu[data-page="report"]').click();
  await page.locator('#report .omPrimary').click({ timeout: 5000 });
  await page.waitForTimeout(300);
  must(await page.evaluate(() => window.__shared[0]?.text === document.querySelector('.reportText').textContent), 'app: the plugin is handed the report');
  for (const [says, told] of [['Share canceled', false], ['no app', true]]) {
    await page.evaluate((s) => (window.__shareSays = s), says);
    await page.locator('#report .omPrimary').click({ timeout: 5000 });
    await page.waitForTimeout(300);
    must(!!(await page.locator('#report [role=status]').textContent()) === told, `app: "${says}" ${told ? 'is told of' : 'says nothing'}`);
  }
  await ctx.close();
}

const jobs = [app, () => report(393, 852), () => report(360, 780), () => report(412, 915), iphone, () => fight(true), () => fight(false)];
// (two at a time: the pictures are drawn by the processor here)
const next = async () => { for (let j; (j = jobs.shift()); ) await j().catch((e) => fails.push(String(e).slice(0, 400))); };
await Promise.all([next(), next()]);
await browser.close();
srv.close();
console.log(fails.length ? `FAILED:\n${fails.join('\n')}` : 'all well');
process.exit(fails.length ? 1 : 0);
