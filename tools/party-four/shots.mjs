// PARTY-FOUR in the built page (docs/notes/party-four.md):   npm run web && node tools/party-four/shots.mjs [--sizes 393x852,360x780,412x915] [--out docs/samples/party-four]
// The camp, the War Council, the Daily's card, a new army run's deploy and fight with four, and a run saved with five (no size of its own) opened
// again, still with five. Checks how many stand and that nothing runs off the page's sides.
import { mkdirSync } from 'node:fs';
import { serve, launch, open, richSave, facts } from '../fix-runs/lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const SIZES = opt('--sizes', '393x852,360x780,412x915').split(',').map((s) => s.split('x').map(Number));
const OUT = opt('--out', 'docs/samples/party-four');
mkdirSync(OUT, { recursive: true });
const server = await serve();
const browser = await launch();
let faults = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) faults++; };
const FIVE = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];
const CLOSE = () => { setInterval(() => document.querySelectorAll('.omVeil:not(#resultCard):not(.keep)').forEach((v) => v.dispatchEvent(new Event('omclose'))), 60); };

await Promise.all(SIZES.map(async ([width, height]) => {
  const at = `${width}:`;
  // (the save still holds a party of five, as every save does the day it updates)
  const save = richSave({ level: 40, extra: { party: FIVE, castle: { ...facts().maxed() }, stamina: { n: 120, at: Date.now(), king: 30, forgiven: true }, films: ['intro', 'orcs-warlord', 'army-broken-orcs', 'the-ending'] } });
  const p = await open(browser, server.address().port, { width, height, save });
  const { page } = p;
  const wait = (ms) => page.waitForTimeout(ms);
  const shot = async (n) => {
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${at} ${n}: no wider than the phone`);
    await page.screenshot({ path: `${OUT}/${n}-${width}.png` });
  };
  const party = await page.evaluate(() => window.__game.meta.party);
  check(party.length === 4 && party.join() === FIVE.slice(0, 4).join(), `${at} the saved five opens as its first four (${party})`);
  await page.evaluate(() => document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await page.evaluate(() => window.__game.home.open());
  await wait(1500);
  await shot('camp');
  await page.evaluate(() => window.__game.party.open('start', () => {}, { army: 'undead', tier: 0 }));
  await wait(3800);
  await page.evaluate(() => document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await wait(400);
  await shot('council');
  await page.evaluate(() => { document.getElementById('party').hidden = true; });
  await page.evaluate(() => document.getElementById('hmDaily')?.click());
  await wait(900);
  await shot('daily');
  await page.evaluate(CLOSE);
  await wait(300);
  for (const size of [4, 5]) {
    await page.evaluate(([n, kinds]) => {
      const g = window.__game;
      const run = JSON.parse(JSON.stringify(g.run));
      Object.assign(run, { seed: 4242, mode: { kind: 'army', army: 'undead' }, stage: 6, over: false, cleared: false, gold: 120, event: undefined, duel: undefined, area: undefined, castle: { ...g.meta.castle }, lives: 1, falls: undefined, lastWave: undefined, pool: kinds.slice(0, n), field: n === 5 ? undefined : n,
        roster: kinds.map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200 });
      run.runes ??= { bag: [], worn: {}, next: 1 };
      document.getElementById('home').hidden = true;
      g.startRun(run);
    }, [size, FIVE]);
    await wait(900);
    await page.evaluate(() => { const g = window.__game; g.endIntro?.(); g.autoArrange(true); });
    await wait(1500);
    const stood = await page.evaluate(() => window.__game.b.units.filter((u) => u.side === 'hero').length);
    check(stood === size, `${at} a run ${size === 5 ? 'saved with five' : 'of four'} fields ${stood}`);
    await shot(size === 5 ? 'old-five-deploy' : 'deploy');
    if (size === 4) {
      await page.evaluate(() => { window.__game.begin(); window.__run?.(4000); });
      await wait(900);
      await shot('fight');
    }
  }
  await p.context.close();
}));
await browser.close();
server.close();
console.log(faults ? `${faults} fault(s)` : 'all good');
process.exit(faults ? 1 : 0);
