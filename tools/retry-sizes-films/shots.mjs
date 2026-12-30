// HERO-SIZES and ARMY-FILMS in the built page (docs/notes/retry-sizes-films.md):   npm run web && node tools/retry-sizes-films/shots.mjs sizes|films [--out dir]
// sizes: two parties on a real deploy, round the camp's fire and on the War Council's line (ROOT= another build, for before and after).
// films: an army opened by a tap plays its film once; its first run starts on the short version, once; an army met before plays neither.
import { mkdirSync } from 'node:fs';
import { serve, launch, open, richSave } from '../fix-runs/lib.mjs';

const what = process.argv[2] ?? 'sizes';
const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'docs/samples/retry-sizes-films';
mkdirSync(out, { recursive: true });
const server = await serve();
const browser = await launch();
const port = server.address().port;
let faults = 0;
const check = (ok, words) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}`); if (!ok) faults++; };

if (what === 'sizes') {
  const PARTIES = { a: ['banneret', 'knight', 'reaper', 'kunoichi', 'cleric'], b: ['lightningMage', 'karasu', 'samurai', 'peasant', 'siegeBot'] };
  await Promise.all(Object.entries(PARTIES).map(async ([name, party]) => {
    const p = await open(browser, port, { save: richSave({ extra: { party, films: ['intro', 'the-ending'] } }) });
    // (a long-played save is owed a card or two: put away as they come)
    await p.page.evaluate(() => setInterval(() => document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))), 60));
    const shot = (n) => p.page.screenshot({ path: `${out}/${n}-${name}.png` });
    await p.page.waitForTimeout(1500);
    await shot('camp');
    await p.page.evaluate(() => window.__game.party.open('start', () => {}, 'orcs'));
    await p.page.waitForTimeout(4500);
    await shot('council');
    await p.page.evaluate((party) => {
      const g = window.__game;
      const run = JSON.parse(JSON.stringify(g.run));
      Object.assign(run, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 2, over: false, cleared: false, gold: 20, event: undefined, duel: undefined, nemesis: undefined, lastWave: undefined, castle: { ...g.meta.castle }, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 3 })), squad: [], nextId: 200 });
      document.getElementById('party').hidden = true;
      document.getElementById('home').hidden = true;
      g.startRun(run);
    }, party);
    await p.page.waitForTimeout(2500);
    await p.page.evaluate(() => { window.__game.endIntro?.(); window.__game.autoArrange(true); window.__run(3000); });
    await shot('deploy');
    await p.page.evaluate(() => { window.__game.begin(); window.__run(2500); });
    await shot('fight');
    if (p.errors.length) check(false, p.errors.join('\n'));
    await p.context.close();
  }));
} else {
  // (every army but the Orcs beaten: the Orcs are new)
  const base = richSave();
  const armies = { ...base.armies };
  delete armies.orcs;
  const save = { ...base, armies, stamina: { n: 120, at: Date.now(), king: 30, forgiven: true }, films: ['intro', 'the-ending'], entrances: ['lichKing'] };
  const p = await open(browser, port, { save, stepped: false });
  await p.page.goto(`http://localhost:${port}/?films`);
  await p.page.waitForFunction(() => !!window.__game?.home);
  await p.page.waitForTimeout(1500);
  const film = () => p.page.evaluate(() => { const h = document.getElementById('filmHost'); const v = h?.querySelector('video'); return h && { name: h.dataset.film, at: v.currentTime, err: v.error?.message ?? null }; });
  const films = () => p.page.evaluate(() => window.__game.meta.films);
  const until = async (f, ms = 8000) => { for (let t = 0; t < ms; t += 100) { if (await f()) return true; await p.page.waitForTimeout(100); } return false; };
  const openArmy = async (id) => { await p.page.evaluate((id) => { const g = window.__game; g.home.openArmies(); document.querySelector('.wtRoot').open(id); }, id); };
  console.log('plays mp4:', await p.page.evaluate(() => document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"')));
  await openArmy('undead');
  await p.page.waitForTimeout(500);
  check(!(await film()), 'an army beaten before plays no film');
  await p.page.evaluate(() => document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await openArmy('orcs');
  check(await until(async () => (await film())?.name === 'orcs-warlord'), 'the Orcs opened the first time: their film');
  check(await until(async () => (await film())?.at > 0.3), `it plays (${JSON.stringify(await film())})`);
  check((await film())?.at < 6, 'from its beginning');
  await p.page.screenshot({ path: `${out}/film-select.png` });
  await p.page.click('.efSkip');
  await p.page.waitForTimeout(700);
  check(!(await film()) && await p.page.evaluate(() => !!document.querySelector('#armyPage')), 'Skip leaves the army’s page');
  await p.page.screenshot({ path: `${out}/film-after.png` });
  await p.page.evaluate(() => document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await openArmy('orcs');
  await p.page.waitForTimeout(500);
  check(!(await film()), 'opened again: no film');
  const go = () => p.page.evaluate(() => { const g = window.__game; const run = JSON.parse(JSON.stringify(g.run)); Object.assign(run, { seed: Math.floor(Math.random() * 1e6), mode: { kind: 'army', army: 'orcs' }, stage: 1, over: false, cleared: false, roster: [], squad: [], summons: 0, lastWave: undefined, event: undefined }); document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))); document.getElementById('home').hidden = true; g.startRun(run); });
  await go();
  const t0 = Date.now();
  check(await until(async () => (await film())?.at > 11.3, 15000), `the first run starts on the short version (${JSON.stringify(await film())})`);
  await p.page.waitForTimeout(900);
  await p.page.screenshot({ path: `${out}/film-run.png` });
  check(await until(async () => !(await film()), 15000), `it ends by itself (${((Date.now() - t0) / 1000).toFixed(1)} s from the start of the run)`);
  await p.page.waitForTimeout(800);
  await p.page.screenshot({ path: `${out}/film-run-after.png` });
  console.log(JSON.stringify(await films()));
  await go();
  await p.page.waitForTimeout(2500);
  check(!(await film()), 'the second run: none');
  check(!p.errors.length, `no errors ${p.errors.join('\n')}`);
}
await browser.close();
server.close();
process.exit(faults ? 1 : 0);
