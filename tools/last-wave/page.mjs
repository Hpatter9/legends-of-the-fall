// LAST-WAVE RETRY in the built page (docs/notes/last-wave-retry.md):   npm run web && node tools/last-wave/page.mjs [--sizes 393x852,360x780,412x915] [--shots docs/samples/last-wave]
// An army run is lost on its last wave: the loss card's choice, nothing paid or recorded while it stands; the page killed on it and opened again; the
// camp's Continue asking it; the wave fought again as it opened, for three ravens; lost again, the ordinary card, settled once. Then the choice
// declined, and a run left waiting on it written over by another.
import { mkdirSync } from 'node:fs';
import { serve, launch, open, richSave, facts } from '../fix-runs/lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const SIZES = opt('--sizes', '393x852,360x780,412x915').split(',').map((s) => s.split('x').map(Number));
const SHOTS = opt('--shots', 'docs/samples/last-wave');
mkdirSync(SHOTS, { recursive: true });
const server = await serve();
const browser = await launch();
let faults = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) faults++; };
// (an army's film card, or a tutorial's, is put away as it comes: they are not what is looked at)
const on = async (p) => (await p.page.evaluate(() => { setInterval(() => document.querySelectorAll('.omVeil:not(#resultCard):not(#lastWaveCard)').forEach((v) => v.dispatchEvent(new Event('omclose'))), 60); }), p);
const start = async (size) => on(await open(browser, server.address().port, { ...size, save: richSave({ level: 40, extra: { castle: { ...facts().maxed(), chapel: 0 }, stamina: { n: 120, at: Date.now(), king: 30, forgiven: true }, films: ['intro', 'orcs-warlord', 'army-broken-orcs', 'the-ending'] } }) }));
async function killed(p, size) {
  const kept = await p.page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
  await p.context.close();
  const save = JSON.parse(kept['legends.meta']);
  delete kept['legends.meta'];
  delete kept['legends.settings'];
  return on(await open(browser, server.address().port, { ...size, save, slots: kept }));
}
/** An army run at its last wave's deploy, the warband hired, three lives spent. */
const toLast = (p) => p.page.evaluate(() => {
  const g = window.__game;
  const run = JSON.parse(JSON.stringify(g.run));
  Object.assign(run, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 15, over: false, cleared: false, gold: 120, event: undefined, duel: undefined, area: undefined, nemesis: undefined, castle: { ...g.meta.castle }, ritesUsed: undefined, lives: 3, falls: undefined, lastWave: undefined, again: undefined, fell: undefined,
    roster: g.meta.party.slice(0, 5).map((kind, i) => ({ id: 100 + i, kind, grade: 3, paid: 30 })), squad: [], nextId: 200 });
  run.runes ??= { bag: [], worn: {}, next: 1 };
  document.getElementById('home').hidden = true;
  g.startRun(run);
});
/** The wave fought, and lost with every life. */
const lose = (p) => p.page.evaluate(async () => {
  const g = window.__game;
  await new Promise((r) => setTimeout(r, 700));
  g.endIntro?.();
  g.autoArrange(true);
  window.__run(1500);
  g.begin();
  window.__run(600);
  g.b.lives.left = 0;
  g.b.lives.spent = 7;
  for (const u of g.b.units) if (u.side === 'hero') { u.alive = false; u.hp = 0; u.diedAt = g.b.t; }
  for (let i = 0; i < 90 && document.getElementById('result').hidden; i++) { window.__run(100); await new Promise((r) => setTimeout(r, 5)); }
});
const read = (p) => p.page.evaluate(() => {
  const g = window.__game;
  const r = JSON.parse(localStorage.getItem('legends.run') ?? 'null');
  const vis = (e) => e && e.getClientRects().length > 0;
  return {
    crowns: g.meta.crowns, xp: Object.values(g.meta.xp).reduce((a, b) => a + b, 0), king: g.meta.king?.xp ?? 0, best: g.meta.armies.orcs?.best ?? 0, stamina: g.meta.stamina?.n, ravens: g.meta.stones,
    run: { stage: g.run.stage, gold: g.run.gold, over: !!g.run.over, again: !!g.run.again, roster: g.run.roster.length, left: 10 - (g.run.lives ?? 0) }, saved: r && { fell: !!r.fell, over: !!r.over, again: !!r.again, last: !!r.lastWave },
    phase: g.b.phase, buttons: [...document.querySelectorAll('.omFoot button')].filter(vis).map((b) => b.textContent.trim()), cards: [...document.querySelectorAll('.omVeil')].filter(vis).map((v) => v.id),
    words: document.getElementById('summary').textContent, cont: document.querySelector('.hmCont')?.innerText.replace(/\s+/g, ' ') ?? '',
  };
});
const spread = (a, b) => JSON.stringify([a.crowns - b.crowns, a.xp - b.xp, a.king - b.king]);
for (const [width, height] of SIZES) {
  const size = { width, height };
  const at = `${width}:`;
  let p = await start(size);
  const shot = (n) => p.page.screenshot({ path: `${SHOTS}/${n}-${width}.png` });
  const wait = (ms) => p.page.waitForTimeout(ms);
  await toLast(p);
  const opened = await read(p);
  // (the deploy spends its gold: the try puts it back)
  await p.page.evaluate(() => { window.__game.run.gold = 7; });
  await lose(p);
  await wait(700);
  const a = await read(p);
  check(a.buttons[0]?.startsWith('Fight the last wave again') && a.buttons[1] === 'End the run', `${at} the loss card's buttons (${a.buttons.join(' / ')})`);
  check(a.cards.length === 1 && a.cards[0] === 'resultCard', `${at} the one card (${a.cards})`);
  check(spread(a, opened) === '[0,0,0]' && a.best === opened.best && a.saved.fell && !a.saved.over, `${at} nothing paid or recorded while it stands (${spread(a, opened)}, "${a.words}")`);
  const fits = await p.page.evaluate(() => [...document.querySelectorAll('#resultCard .omFoot button')].filter((b) => b.getClientRects().length).every((b) => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().bottom <= innerHeight && b.getBoundingClientRect().height >= 44));
  check(fits, `${at} its buttons fit`);
  await shot('loss-card');
  p = await killed(p, size);
  await wait(900);
  const b = await read(p);
  check(/lost · once more/i.test(b.cont) && b.best === opened.best && spread(b, opened) === '[0,0,0]', `${at} the page killed and opened: the camp says "${b.cont}"`);
  await shot('camp');
  await p.page.evaluate(() => document.querySelector('.hmCont').click());
  await wait(900);
  const c = await read(p);
  check(c.cards.includes('lastWaveCard') && c.buttons.some((x) => x.startsWith('Fight the last wave again')), `${at} Continue asks again (${c.buttons.join(' / ')})`);
  await shot('asked-again');
  await p.page.keyboard.press('Escape');
  await wait(300);
  check((await read(p)).saved.fell, `${at} put away unanswered, it waits`);
  await p.page.evaluate(() => document.querySelector('.hmCont').click());
  await wait(600);
  await p.page.goBack().catch(() => null);
  await wait(400);
  check((await read(p)).saved.fell && !(await read(p)).cards.includes('lastWaveCard'), `${at} nor does the phone's Back answer it`);
  await p.page.evaluate(() => document.querySelector('.hmCont').click());
  await wait(600);
  await p.page.evaluate(() => [...document.querySelectorAll('#lastWaveCard button')].find((x) => /last wave again/.test(x.textContent)).click());
  await wait(1500);
  const d = await read(p);
  check(d.phase === 'deploy' && d.run.stage === 15 && d.run.gold === opened.run.gold && d.run.roster === 5 && d.run.left === 7 && d.run.again && !d.saved.fell && !d.saved.last, `${at} the wave opens as it did (${JSON.stringify(d.run)})`);
  await shot('again-deploy');
  await lose(p);
  await wait(700);
  const e = await read(p);
  check(!e.buttons.some((x) => /last wave/.test(x)) && e.run.over && e.saved.over && e.best === 15, `${at} lost again: the ordinary card (${e.buttons.join(' / ')}), the run over`);
  check(e.stamina === opened.stamina - 1 && e.ravens === opened.ravens - 3, `${at} the try costs three ravens and no stamina (${opened.ravens} to ${e.ravens} ravens, ${opened.stamina} to ${e.stamina} stamina)`);
  await shot('lost-again');
  await p.context.close();
  // (declined on the card: settled once, as a loss without the choice is)
  p = await start(size);
  await toLast(p);
  await lose(p);
  await p.page.evaluate(() => document.getElementById('next').click());
  await wait(900);
  const f = await read(p);
  check(f.run.over && f.saved.over && f.best === 15 && spread(f, opened) === spread(e, opened), `${at} ended there: settled once, the pay of one loss (${spread(f, opened)} and ${spread(e, opened)})`);
  await shot('ended-recap');
  await p.context.close();
  // (too few ravens: the button says how many more, and a tap leaves the run waiting at the camp, nothing taken)
  p = await start(size);
  await toLast(p);
  await p.page.evaluate(() => { window.__game.meta.stones = 1; });
  await lose(p);
  await wait(700);
  await shot('too-few');
  const s1 = await read(p);
  check(s1.buttons[0]?.startsWith('2 more ravens needed'), `${at} too few ravens (${s1.buttons.join(' / ')})`);
  await p.page.evaluate(() => document.getElementById('lastWave').click());
  await wait(700);
  const s2 = await read(p);
  check(s2.saved.fell && !s2.saved.over && s2.ravens === 1 && !s2.cards.length, `${at} the run waits at the camp, nothing taken`);
  await p.context.close();
  // (closed with Escape: it waits at the camp; another run begun in its place lets it go)
  p = await start(size);
  await toLast(p);
  await lose(p);
  await p.page.keyboard.press('Escape');
  await wait(700);
  const h = await read(p);
  check(h.saved.fell && !h.saved.over && h.best === opened.best, `${at} the card put away: it waits at the camp`);
  await toLast(p);
  const i = await read(p);
  check(i.best === 15 && !i.saved.fell && i.phase === 'deploy', `${at} another run in its place settles it`);
  await p.context.close();
}
await browser.close();
server.close();
console.log(faults ? `${faults} fault(s)` : 'all good');
process.exit(faults ? 1 : 0);
