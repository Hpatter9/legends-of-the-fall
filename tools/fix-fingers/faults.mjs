// FIX-FINGERS (docs/notes/fix-fingers.md): the page's half of each fault fixed: the few steps that made it happen, played on the built game.
//
//   npm run web && node tools/fix-fingers/faults.mjs [--only name] [--size 360]      (ROOT=<folder> for another build)
import { serve, launch, phone, SAVES } from './lib.mjs';
import { ready } from '../fix-saves/lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ONLY = opt('--only', '');
const W = Number(opt('--size', '393'));
const server = serve(process.env.ROOT || 'out/web');
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();
let bad = 0;

const at = (p, sel) => p.page.evaluate((s) => {
  const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0 && getComputedStyle(x).display !== 'none' && getComputedStyle(x).visibility !== 'hidden');
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}, sel);
const need = async (p, sel, ms = 15000) => { await p.page.waitForSelector(sel, { state: 'visible', timeout: ms }); return at(p, sel); };
/** An army run at wave 1 with heroes hired and set out; `go`: its fight begun. */
async function run(p, go, runes = false) {
  await p.page.evaluate((runes) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 1001, mode: { kind: 'army', army: 'orcs' }, stage: 1, gold: 400 });
    if (runes && r.runes) r.runes.bag = [{ id: 900, kind: 'gale', level: 1 }, { id: 901, kind: 'arcana', level: 1 }];
    g.home.go(() => g.startRun(r));
  }, runes);
  await p.wait(1200);
  await p.page.evaluate(() => { for (let i = 0; i < 3; i++) document.getElementById('summon').click(); window.__game.autoArrange(true); });
  await p.wait(400);
  if (!go) return;
  await p.page.evaluate(() => document.getElementById('fight').click());
  await p.page.waitForFunction(() => window.__game.b.phase === 'fight' && window.__game.b.t > 200, null, { timeout: 60000 });
}

/** Back until `there` holds (a tip or a card up first is closed by the first press); each press's answer is kept. */
async function backTo(p, there, name) {
  const did = [];
  for (let i = 0; i < 5; i++) {
    did.push(await p.page.evaluate(() => window.__phoneBack()));
    await p.wait(900);
    if (await p.page.evaluate(there)) return did;
  }
  throw new Error(`Back never reached ${name}: ${did.join(', ')}`);
}

const CASES = {
  async 'start-over-bounce'(p) {
    await p.fingers.tap(await need(p, '#hmGear'));
    await p.fingers.tap(await need(p, '.setMenu[data-page="data"]'));
    const b = await need(p, '#settingsBody button.danger');
    let loads = 0;
    p.page.on('load', () => loads++);
    await p.fingers.double(b, 20);
    await p.wait(1500);
    const kept = await p.page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta') ?? 'null')?.unlocked?.length ?? 0);
    if (loads || !kept) return 'a bouncing finger wiped the keep';
    const words = await p.page.evaluate(() => document.querySelector('#settingsBody button.danger')?.textContent);
    if (!/sure/i.test(words)) return `the question is not up ("${words}")`;
    // (and meant, it still answers)
    await Promise.all([p.page.waitForNavigation({ timeout: 20000 }), p.fingers.tap(b)]);
  },
  async 'settings-over-fight'(p) {
    await run(p, true);
    await p.page.waitForSelector('.sfNode', { state: 'visible', timeout: 15000 });
    const did = await backTo(p, () => !document.querySelector('#settings').hidden, 'Settings');
    if (did.length > 1) console.log(`  (Back first answered: ${did.slice(0, -1).join(', ')})`);
    if (await at(p, '.sfNode')) return 'the spell nodes show over Settings';
    await p.fingers.back();
    await p.wait(400);
    if (!(await at(p, '.sfNode'))) return 'the spell nodes did not come back once Settings was closed';
  },
  async 'fight-held-by-settings'(p) {
    await run(p, true);
    const t = () => p.page.evaluate(() => window.__game.b.t);
    await backTo(p, () => !document.querySelector('#settings').hidden, 'Settings');
    const a = await t();
    await p.wait(2000);
    if ((await t()) !== a) return `the fight ran on under Settings (${a} to ${await t()})`;
    await p.fingers.back();
    await p.wait(2500);
    if ((await t()) === a) return 'the fight did not run on once Settings was closed';
    // (paused by the player first: it stays paused, the card back)
    await p.fingers.tap(await need(p, '#pause'));
    await p.wait(700);
    await p.fingers.tap(await need(p, '#fightPause .omChoice'));
    await need(p, '#settings');
    const b = await t();
    await p.fingers.back();
    await p.wait(2000);
    if ((await t()) !== b || !(await at(p, '#fightPause'))) return 'a fight the player had paused ran on as Settings closed';
  },
  async 'horn-fan-back'(p) {
    await run(p, true);
    await p.fingers.tap(await need(p, '.ehFight', 30000));
    await p.page.waitForSelector('.hfLayer', { state: 'visible', timeout: 10000 });
    await p.wait(600);
    const did = await p.page.evaluate(() => window.__phoneBack());
    await p.wait(900);
    const s = await p.page.evaluate(() => ({ fan: !document.querySelector('.hfLayer').hidden, settings: !document.querySelector('#settings').hidden, t: window.__game.b.t, horn: window.__game.meta.eidolons.horn }));
    if (did !== 'close' || s.fan || s.settings) return `Back answered "${did}"; the fan ${s.fan ? 'is still up' : 'closed'}, Settings ${s.settings ? 'opened' : 'stayed shut'}`;
    if (s.horn !== 1000) return 'putting the horn away spent it';
    await p.wait(1500);
    if ((await p.page.evaluate(() => window.__game.b.t)) === s.t) return 'the fight did not go on once the fan was away';
  },
  async 'runes-under-camp'(p) {
    await run(p, false, true);
    if (await p.page.evaluate(() => document.querySelector('#runeBand')?.hidden !== false)) return 'the rune row was not up at the deploy (the case proves nothing)';
    const did = await backTo(p, () => window.__game.homeUp, 'the camp');
    if (did.length > 1) console.log(`  (Back first answered: ${did.slice(0, -1).join(', ')})`);
    await p.wait(1000);
    const n = await p.page.evaluate(async () => {
      const f = window.__game.runeFloat;
      const was = f.draw.bind(f);
      let n = 0;
      f.draw = (...a) => { n++; return was(...a); };
      await new Promise((ok) => setTimeout(ok, 1500));
      delete f.draw;
      return n;
    });
    if (n) return `the rune row drew itself ${n} times in 1.5 s under the camp`;
    await p.page.evaluate(() => window.__game.home.go(window.__game.home.hooks.onContinue));
    await p.wait(1500);
    if (await p.page.evaluate(() => document.querySelector('#runeBand')?.hidden !== false)) return 'the rune row did not come back at the deploy';
  },
};
const one = async ([name, play]) => {
  const p = await phone(browser, base, { w: W, h: { 393: 852, 360: 780, 412: 915 }[W], save: SAVES.rich() });
  let why;
  try {
    await p.page.goto(base);
    await ready(p.page);
    why = await play(p);
    const errs = (await p.look()).errors;
    if (!why && errs.length) why = `errors: ${errs.join('; ').slice(0, 300)}`;
  } catch (e) {
    why = `the case did not run: ${String(e).split('\n')[0]}`;
  }
  if (why) { bad++; await p.page.screenshot({ path: `out/fix-fingers/fault-${name}.png` }).catch(() => {}); }
  console.log(`${why ? 'FAIL' : 'PASS'} ${name}${why ? `: ${why}` : ''}`);
  await p.context.close();
};
// (two pages at a time: more than that starves the software renderer, and the waits run out)
const todo = Object.entries(CASES).filter(([name]) => !ONLY || name.includes(ONLY));
await Promise.all([0, 1].map(async () => { while (todo.length) await one(todo.shift()); }));
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
