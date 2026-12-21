// FIX-SPEED (docs/notes/fix-speed.md): where the main thread's time goes, by function, through the first load or a screen's opening. Use a
// plain build for the names:
//   node build.mjs --plain --out out/web-plain && ROOT=out/web-plain node tools/fix-speed/profile.mjs boot|bootNew|<screen> [--cpu 4] [--top 40]
// (<screen>: overlook, warRoom, castle, heroes, questBoard, rookery, hall, king, codex, settings; opened twice, the second profiled unless --first)
// It prints the functions with the most time of their own, and the most time in and under them.
import { serve, launch, phone, opt, args } from './lib.mjs';
const what = args[0] ?? 'boot';
const CPU = Number(opt('--cpu', 4));
const TOP = Number(opt('--top', 40));
const SCREENS = {
  overlook: () => window.__game.home.show('battle'),
  warRoom: () => window.__game.home.openArmies(),
  castle: () => window.__game.home.show('castle'),
  heroes: () => window.__game.home.show('heroes'),
  questBoard: () => window.__game.home.openQuests('board'),
  rookery: () => window.__game.home.show('recruit'),
  hall: () => window.__game.home.openHall(),
  king: () => window.__game.home.show('spells'),
  codex: () => window.__game.home.openCodex(),
  settings: () => document.getElementById('hmGear').click(),
};
const srv = serve();
const browser = await launch();
const { page, cdp } = await phone(browser, { withSave: what !== 'bootNew' });
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
const url = `http://localhost:${srv.port()}/`;
let profile;
if (what.startsWith('boot')) {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await cdp.send('Profiler.start');
  await page.goto(url, { waitUntil: 'commit', timeout: 240000 });
  await page.waitForFunction(() => !document.getElementById('loading') || [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Begin' && b.offsetParent), null, { timeout: 240000, polling: 100 });
  await page.waitForTimeout(1500);
  profile = (await cdp.send('Profiler.stop')).profile;
} else {
  await page.goto(url, { timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
  await page.waitForTimeout(2500);
  const home = async () => {
    await page.evaluate(() => { const h = window.__game.home; for (let i = 0; i < 3; i++) document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))); h.closeSub?.(); h.closeSheet?.(); h.show(location.hash === '#x' ? 'battle' : 'battle'); });
    await page.waitForTimeout(1800);
  };
  const go = async () => { if (what === 'overlook') { await page.evaluate(() => window.__game.home.show('heroes')); await page.waitForTimeout(2000); } };
  await home();
  if (!args.includes('--first')) { await go(); await page.evaluate((s) => new Function(`return (${s})()`)(), SCREENS[what].toString()); await page.waitForTimeout(2000); await home(); }
  await go();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await cdp.send('Profiler.start');
  await page.evaluate((s) => new Function(`return (${s})()`)(), SCREENS[what].toString());
  await page.waitForTimeout(Number(opt('--ms', 1500)));
  profile = (await cdp.send('Profiler.stop')).profile;
}
// (time of their own, and time in and under, by function)
const byId = new Map(profile.nodes.map((n) => [n.id, n]));
const self = new Map();
const dt = profile.timeDeltas;
profile.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + (dt[i] ?? 0) / 1000));
const name = (n) => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`;
const own = new Map(), total = new Map();
const walk = (n, stack) => {
  const k = name(n);
  const s = self.get(n.id) ?? 0;
  own.set(k, (own.get(k) ?? 0) + s);
  let sum = s;
  const inStack = stack.has(k);
  if (!inStack) stack.add(k);
  for (const c of n.children ?? []) sum += walk(byId.get(c), stack);
  if (!inStack) { stack.delete(k); total.set(k, (total.get(k) ?? 0) + sum); }
  return sum;
};
const all = walk(profile.nodes[0], new Set());
const show = (m, title) => { console.log(`\n${title}`); for (const [k, v] of [...m].sort((a, b) => b[1] - a[1]).slice(0, TOP)) console.log(`  ${String(Math.round(v)).padStart(6)} ms  ${k}`); };
console.log(`${what}: ${Math.round(all)} ms sampled at CPU x${CPU}`);
show(own, 'time of their own');
show(total, 'time in and under');
await browser.close();
srv.server.close();
