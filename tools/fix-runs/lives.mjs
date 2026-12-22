// LIVES-KEPT (docs/notes/lives-kept.md), in the built page: lives spent in a fight stay spent when the page is killed mid-fight, the wave
// begins again as it was, Last Rites comes once, and a fight lost as the page closed ends its run. In each mode with lives.
//
//   npm run web && node tools/fix-runs/lives.mjs [--sizes 393x852,360x780,412x915] [--modes army,daily,road] [--shots dir]
//
// The page is killed as a phone kills it: its context is closed with nothing said to it, and what its storage held opens a new one.
// Prints a line a mode and fails (exit 1) on any fault.
import { mkdirSync } from 'node:fs';
import { serve, launch, open, richSave, facts } from './lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const SIZES = opt('--sizes', '393x852').split(',').map((s) => s.split('x').map(Number));
const SHOTS = opt('--shots', '');
const ONLY = opt('--modes', 'army,daily,road').split(',');
const note = (t) => process.env.V && console.log(`  ${((Date.now() - T0) / 1000).toFixed(0)}s ${t}`);
const T0 = Date.now();
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const castle = { ...facts().maxed(), chapel: 3 };
const server = await serve();
const browser = await launch();
let faults = 0;
const say = (name, bad, line) => (bad.length && faults++, console.log(`${name}: ${bad.length ? `FAULT ${bad.join('; ')}` : 'ok'} · ${line}`));

/** Kill the page with no warning, and open what its storage held. */
async function killed(p, size) {
  const kept = await p.page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
  // (the pictures of what the storage holds, taken before any of the page's closing listeners could write)
  await p.context.close();
  const save = JSON.parse(kept['legends.meta']);
  delete kept['legends.meta'];
  delete kept['legends.settings'];
  return open(browser, server.address().port, { ...size, save, slots: kept });
}
const shot = (p, name) => (SHOTS ? p.page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
/** Begin a run of a mode at wave 3 with a party hired, and its fight. */
const begin = (p, mode, lives) => p.page.evaluate(([mode, lives]) => {
  const g = window.__game;
  const run = JSON.parse(JSON.stringify(g.run));
  const party = g.meta.party.slice(0, 5);
  Object.assign(run, { seed: 4242, mode, stage: 3, over: false, cleared: false, gold: 60, event: undefined, duel: undefined, area: undefined, nemesis: undefined, castle: { ...g.meta.castle }, ritesUsed: undefined, lives: lives || undefined, falls: undefined,
    roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  run.runes ??= { bag: [], worn: {}, next: 1 };
  document.getElementById('home').hidden = true;
  g.startRun(run);
  g.endIntro?.();
  g.autoArrange(true);
  window.__run(1500);
  document.getElementById('fight').click();
  window.__run(1200);
  // (the foes made hard to fell, so the wave is not won while the heroes are felled by hand)
  for (const u of g.b.units) if (u.side === 'foe') { u.maxHp *= 50; u.hp = u.maxHp; }
  return { phase: g.b.phase, left: g.b.lives?.left, rite: g.b.lives?.rite ?? null };
}, [mode, lives]);
/** Fell heroes in the fight going on (all, or the first `n`), and play `ms` on. */
const fell = (p, n, ms) => p.page.evaluate(([n, ms]) => {
  const g = window.__game;
  for (const u of g.b.units.filter((u) => u.side === 'hero' && u.alive && u.owner === undefined && u.def !== 'duchess').slice(0, n)) { u.alive = false; u.hp = 0; u.diedAt = g.b.t; }
  // (stopped at Last Rites' word, held still for the picture: the stepped clock runs slower than the word's own)
  for (let t = 0; t < ms && !document.querySelector('.wordUnder'); t += 99) window.__run(99);
  document.querySelector('.wordUnder')?.getAnimations().forEach((a) => ((a.currentTime = 800), a.pause()));
  return { phase: g.b.phase, left: g.b.lives.left, fly: [...document.querySelectorAll('body *')].filter((e) => !e.children.length && /Last Rites · /.test(e.textContent) && e.getBoundingClientRect().width).map((e) => e.textContent) };
}, [n, ms]);
const slot = (p, key) => p.page.evaluate((key) => { const r = JSON.parse(localStorage.getItem(key) ?? 'null'); return r && { lives: r.lives ?? 0, gold: r.gold, stage: r.stage, over: !!r.over, fell: !!r.fell, rites: !!r.ritesUsed, roster: r.roster.length }; }, key);

const day = Number(new Date().toISOString().slice(0, 10).replace(/-/g, ''));
const MODES = [['army', { kind: 'army', army: 'ogres' }, 'legends.run'], ['daily', { kind: 'daily', date: day }, 'legends.run'], ['road', { kind: 'road', leg: 1 }, 'legends.road']];
for (const [width, height] of SIZES) {
  const size = { width, height };
  for (const [name, mode, key] of MODES.filter((m) => ONLY.includes(m[0]))) {
    const at = `${name} ${width}`;
    let p = await open(browser, server.address().port, { ...size, save: richSave({ level: 40, extra: { castle } }) });
    const bad = [];
    const need = (ok, what) => ok || bad.push(what);
    const b0 = await begin(p, mode, 0);
    note('step');
    const was = await slot(p, key);
    need(b0.phase === 'fight' && b0.left === 10, `began ${JSON.stringify(b0)}`);
    need(was && was.lives === 0, `saved as the wave began ${JSON.stringify(was)}`);
    // (one falls and is raised: with Last Rites, in an army run, for no life)
    let one = await fell(p, 1, 5400);
    if (name === 'army') {
      need(one.left === 10, `Last Rites: ${one.left} left`);
      need(one.fly.length, 'no word of Last Rites');
      await shot(p, `rites-${width}`);
      need((await slot(p, key)).rites, 'Last Rites not kept');
      await p.page.evaluate(() => document.querySelector('.wordUnder')?.remove());
    } else need(one.left === 9, `${one.left} left after one`);
    note('step');
    const two = await fell(p, 9, 300);
    const spent = 10 - two.left;
    need(spent >= 4, `${spent} spent on a party's fall`);
    const mid = await slot(p, key);
    need(mid.lives === spent && mid.gold === was.gold && mid.stage === was.stage && mid.roster === was.roster, `kept ${JSON.stringify(mid)} of ${spent} spent, began ${JSON.stringify(was)}`);
    note('step');
    p = await killed(p, size);
    await p.page.waitForTimeout(600);
    let words = '';
    if (name === 'road') {
      await p.page.evaluate(() => window.__game.openRoad());
      await p.page.waitForTimeout(900);
      words = await p.page.evaluate(() => [...document.querySelectorAll('.omVeil button')].map((b) => b.innerText.replace(/\s+/g, ' ')).find((t) => /^continue · /i.test(t)) ?? '');
    } else words = await p.page.evaluate(() => document.querySelector('.hmCont')?.innerText.replace(/\s+/g, ' ') ?? '');
    need(words.includes(`${two.left} li`), `the way back in says "${words}"`);
    await shot(p, `continue-${name}-${width}`);
    if (name === 'road') await p.page.evaluate(() => [...document.querySelectorAll('.omVeil button')].find((b) => /^continue · /i.test(b.innerText)).click());
    else await p.page.evaluate(() => document.querySelector('.hmCont').click());
    await p.page.waitForTimeout(600);
    note('step');
    const again = await p.page.evaluate(() => { window.__run(3000); const g = window.__game; return { phase: g.b.phase, stage: g.run.stage, gold: g.run.gold, left: g.b.lives.left, rite: g.b.lives.rite ?? null, roster: g.run.roster.length }; });
    need(again.phase === 'deploy' && again.stage === 3 && again.gold === was.gold && again.left === two.left && again.rite === null, `again ${JSON.stringify(again)}`);
    say(at, bad, `${spent} spent, "${words}", again with ${again.left}`);
    const errs = p.errors.splice(0);
    if (errs.length) say(`${at} errors`, errs, '');
    await p.context.close();

    // (killed inside a fallen hero's five seconds: its life is charged; then with one life left and two down, the second stands out)
    const owed = [];
    const must = (ok, what) => ok || owed.push(what);
    p = await open(browser, server.address().port, { ...size, save: richSave({ level: 40, extra: { castle: { ...castle, chapel: 2 } } }) });
    await begin(p, mode, 0);
    await fell(p, 1, 200);
    must((await slot(p, key)).lives === 1, `one down: ${JSON.stringify(await slot(p, key))}`);
    await p.context.close();
    p = await open(browser, server.address().port, { ...size, save: richSave({ level: 40, extra: { castle: { ...castle, chapel: 2 } } }) });
    await begin(p, mode, 9);
    await fell(p, 2, 200);
    const gone = await p.page.evaluate((key) => JSON.parse(localStorage.getItem(key)).down, key);
    must((await slot(p, key)).lives === 10 && gone?.length === 1, `two down, one life: ${JSON.stringify(gone)}`);
    p = await killed(p, size);
    await p.page.waitForTimeout(600);
    await p.page.evaluate(() => { const g = window.__game; document.getElementById('home').hidden = true; });
    if (name === 'road') {
      await p.page.evaluate(() => window.__game.openRoad());
      await p.page.waitForTimeout(700);
      await p.page.evaluate(() => [...document.querySelectorAll('.omVeil button')].find((b) => /^continue · /i.test(b.innerText)).click());
    } else await p.page.evaluate(() => window.__game.resume());
    await p.page.waitForTimeout(400);
    const stand = await p.page.evaluate((id) => {
      window.__run(3000);
      const g = window.__game;
      const on = () => g.b.units.filter((u) => u.side === 'hero' && u.tag !== undefined).map((u) => u.tag);
      const card = document.querySelector(`#bench .card[data-id="${id}"]`);
      const before = on();
      g.autoArrange(true);
      window.__run(300);
      return { before, after: on(), mark: card?.innerText.replace(/\s+/g, ' '), seen: !!card?.querySelector('.twinMark')?.checkVisibility(), fight: !document.getElementById('fight').disabled };
    }, gone?.[0]);
    must(stand.before.length === 4 && !stand.after.includes(gone[0]) && stand.seen && /Fallen/.test(stand.mark) && stand.fight, `the fallen in the deploy ${JSON.stringify(stand)}`);
    await shot(p, `down-${name}-${width}`);
    say(`${at} down`, [...owed, ...p.errors], `${stand.before.length} back on the field, the fallen's card "${stand.mark}"`);
    await p.context.close();

    // (no lives left and the party down: killed before the result shows)
    const lost = [];
    const want = (ok, what) => ok || lost.push(what);
    p = await open(browser, server.address().port, { ...size, save: richSave({ level: 40, extra: { castle: { ...castle, chapel: 2 } } }) });
    await begin(p, mode, 10);
    const end = await fell(p, 9, 300);
    want(end.phase === 'lost', `phase ${end.phase}`);
    want((await slot(p, key)).fell, 'not marked');
    p = await killed(p, size);
    await p.page.waitForSelector('#runFallen', { timeout: 20000 }).catch(() => undefined);
    const camp = await p.page.evaluate(() => ({ cont: !!document.querySelector('.hmCont'), text: document.getElementById('runFallen')?.innerText.replace(/\s+/g, ' ') ?? '', home: !document.getElementById('home').hidden, daily: window.__game.meta.daily }));
    want(camp.home && !camp.cont && camp.text, `camp ${JSON.stringify(camp)}`);
    want((await slot(p, key)).over, 'not over');
    if (name === 'daily') want(camp.daily[day]?.over, 'the day not ended');
    await shot(p, `over-${name}-${width}`);
    // (and the next run begins as any does)
    const next = await begin(p, mode, 0);
    want(next.phase === 'fight' && next.left === 10, `the next run ${JSON.stringify(next)}`);
    say(`${at} lost`, [...lost, ...p.errors], camp.text);
    await p.context.close();
  }
}
await browser.close();
server.close();
process.exit(faults ? 1 : 0);
