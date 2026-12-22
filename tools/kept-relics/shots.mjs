// KEPT-RELICS 2 (docs/notes/kept-relics-2.md): the king's relics on the page, at 393x852, 360x780 and 412x915 (SIZES=393 for one):
//   council-<w>       the War Council with the Relics strip (three sockets) beside the Bonds
//   picker-<w>        a socket's picker: the relics held, their ranks, the combo marks
//   set-<w>           a relic just set: it drops into its socket with a flash
//   reliquary-<w>     the Reliquary, its first page (the Commons)
//   reliquary2-<w>    its second page (the Rares), reliquary3-<w> its third (Epics and Legendaries), reliquary4-<w> its fourth
//                     (the four Uniques, LONG-ROAD 3)
//   card-<w>          a relic's card
//   reveal-<w>        a relic just unlocked: its silhouette cracks to colour
//   rankup-<w>        a relic ranked up: HERO-RISE's plate
//   altar-<w>         the Relic Altar after ten pulls
//   stall-<w>         Hester's Relic shelf
//   building-<w>      the Reliquary's card on the Castle map (the Armoury's plot)
//   fight-<w>         a fight: no relic shown, one acting popping up by the king's disc (KEPT-RELICS 4)
// Checks: each is on the screen; the War Council, the picker and the Reliquary never scroll; a relic's flourish pops up by the disc, inside the
// screen; no sideways scroll; no page error. CLIP=1 also films the 393 walk-through (set, reveal, altar, a fight's pulses) as an mp4; CLIP_ONLY=1 films it alone.
//
//   npm run web && node tools/kept-relics/shots.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { serve, launch } from '../lib/shots.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/kept-relics';
const PORT = Number(process.env.PORT ?? 8231);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
const CLIP = !!process.env.CLIP;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const TUTORIALS = ['pause', 'decree', 'relics', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'shop', 'quests', 'eidolonMarks'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 } }]));
// (a save part way: a few relics held at a few ranks, some shards towards others, three set)
const RELIQUARY = {
  ranks: { squireSignet: 2, barracksQuilt: 1, scribeInkwell: 3, scoutLedger: 1, runeLoupe: 2, heraldHorn: 1, weakCodex: 1, phoenixFeather: 1 },
  shards: { astroLens: 4, graveBell: 2, kinshipCord: 6, greatEmber: 5, scoutLedger: 2 },
  set: ['scoutLedger', 'squireSignet', 'phoenixFeather'],
  pulls: 7,
  draws: 0,
  seen: { squireSignet: 2, barracksQuilt: 1, scribeInkwell: 3, scoutLedger: 1, runeLoupe: 2, heraldHorn: 1, weakCodex: 1, phoenixFeather: 1 },
};
const META = { seed: 7, crowns: 20000, stones: 30, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 999999])), armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS, castle: { treasury: 3, barracks: 4, armoury: 2, mageTower: 1, stable: 0, library: 2, chapel: 2 }, reliquary: RELIQUARY };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #coachCard { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const shot = (page, name, w) => page.screenshot({ path: `${OUT}/${name}-${w}.jpg`, type: 'jpeg', quality: 85 });

async function open(w, h, video) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: video ? 1 : 2, hasTouch: true, ...(video ? { recordVideo: { dir: `${OUT}/raw`, size: { width: w, height: h } } } : {}) });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((meta) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
    localStorage.setItem('legends.meta', JSON.stringify(meta));
  }, META);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await wait(page, 1200);
  await page.addStyleTag({ content: QUIET });
  return { ctx, page };
}
const boxOf = (page, sel) => page.evaluate((sel) => { const e = [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; }, sel);
const scrolls = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); return !!e && e.scrollHeight > e.clientHeight + 2; }, sel);
const onScreen = (b, w, h) => !!b && b.l >= -0.5 && b.r <= w + 0.5 && b.t >= -0.5 && b.b <= h + 0.5;
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
const closeMenus = (page) => page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose')) || v.remove()));
const openCouncil = (page) => page.evaluate(() => { const g = window.__game; document.getElementById('home').hidden = true; g.party.open('start', () => {}, { army: 'orcs', tier: 0 }); });

/** When the clip's walk-through began, after the page loaded (seconds into the recording): the clip is cut from there. */
let clipFrom = 0;
async function walk(w, h, video) {
  const t0 = Date.now();
  const { ctx, page } = await open(w, h, video);
  if (video) clipFrom = Math.max(0, (Date.now() - t0) / 1000 - 0.5);
  const tag = video ? 'clip' : w;
  // ---- the War Council
  // (LONG-ROAD 3: the camp's owed cards first (QUIET-NOTICES: this save is owed CASTLE-GATES' "Each feature has its building"), each closed
  // as it shows: the tool opens the War Council by hiding the camp, which a player never does, so the page would still count itself on the
  // menus and put a notice up over the Council, under the tap on a socket)
  for (let i = 0; i < 8; i++) {
    await wait(page, 900);
    if (!(await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').length))) break;
    await closeMenus(page);
  }
  // (and every relic the save holds already seen: its Undead Legion on Legendary owes it the Lich King's Phylactery, which the Reliquary
  // would reveal before it opens, over the page this walks to)
  await page.evaluate(() => { const r = window.__game.meta.reliquary; if (r) r.seen = { ...r.ranks }; });
  await openCouncil(page);
  await wait(page, 1500);
  const row = await boxOf(page, '#ptRelics');
  if (!video) await shot(page, 'council', w);
  check(onScreen(row, w, h) && row.h >= 30, `${tag}: the Relics strip is on the War Council (${row && `${Math.round(row.w)}x${Math.round(row.h)}`})`);
  check(!(await scrolls(page, '#ptBody')), `${tag}: the War Council does not scroll`);
  const sockets = await page.evaluate(() => [...document.querySelectorAll('#ptRelics .krSocket')].map((s) => s.querySelector('.krIcon')?.dataset.relic ?? null));
  check(sockets.length === 3 && sockets.join() === 'scoutLedger,squireSignet,phoenixFeather', `${tag}: three sockets, the save's three set (${sockets.join(', ')})`);
  check(await page.evaluate(() => !!document.querySelector('#ptRelics .krSocket .krCombo')), `${tag}: the Scout's Ledger wears its combo mark against the Orcs with a Knight and an Archer`);
  // ---- a socket's picker
  const s0 = await boxOf(page, '#ptRelics .krSocket[data-socket="1"]');
  await page.touchscreen.tap(s0.x, s0.y);
  // (the drawer slides up: a tap waits till it stands)
  await wait(page, video ? 1400 : 700);
  if (!video) await shot(page, 'picker', w);
  check(!!(await boxOf(page, '#krPicker .krGrid')), `${tag}: a tap on a socket opens its picker`);
  check(!(await scrolls(page, '#krPicker .omBody')), `${tag}: the picker does not scroll`);
  // (set the Rune-Setter's Loupe in the second socket: it drops in)
  const loupe = await boxOf(page, '#krPicker .krCell:has([data-relic="runeLoupe"])');
  await page.touchscreen.tap(loupe.x, loupe.y);
  await wait(page, 180);
  if (!video) await shot(page, 'set', w);
  check(await page.evaluate(() => !!document.querySelector('.rfMoment')), `${tag}: the socket flashes as the relic is set (RELIC-FX's set)`);
  await wait(page, video ? 900 : 500);
  const after = await page.evaluate(() => [...document.querySelectorAll('#ptRelics .krSocket')].map((s) => s.querySelector('.krIcon')?.dataset.relic ?? null).join());
  check(after === 'scoutLedger,runeLoupe,phoenixFeather', `${tag}: the Loupe is set in socket 2 (${after})`);
  // ---- the Reliquary
  const name = await boxOf(page, '#ptRelics .krRowName');
  await page.touchscreen.tap(name.x, name.y);
  await wait(page, 800);
  if (!video) await shot(page, 'reliquary', w);
  check((await page.evaluate(() => document.querySelectorAll('#krReliquary .krCell').length)) === 5, `${tag}: the Reliquary's first page holds the five Commons`);
  check(!(await scrolls(page, '#krReliquary .omBody')), `${tag}: the Reliquary does not scroll`);
  // (LONG-ROAD 3: the four Uniques, Gravesong the fourth, have a page of their own; the Phoenix's card is opened from page 3, gone back to)
  for (const [n, count, what] of [[2, 6, 'the six Rares'], [3, 6, 'the four Epics and two Legendaries'], [4, 4, 'the four Uniques']]) {
    const next = await boxOf(page, '#krReliquary .krPager button:last-child');
    await page.touchscreen.tap(next.x, next.y);
    await wait(page, 700);
    if (!video) await shot(page, `reliquary${n}`, w);
    check((await page.evaluate(() => document.querySelectorAll('#krReliquary .krCell').length)) === count, `${tag}: its page ${n} holds ${what}`);
    check(!(await scrolls(page, '#krReliquary .omBody')), `${tag}: page ${n} does not scroll`);
  }
  const prev = await boxOf(page, '#krReliquary .krPager button:first-child');
  await page.touchscreen.tap(prev.x, prev.y);
  await wait(page, 700);
  const phoenix = await boxOf(page, '#krReliquary .krCell[data-relic="phoenixFeather"]');
  await page.touchscreen.tap(phoenix.x, phoenix.y);
  await wait(page, 700);
  if (!video) await shot(page, 'card', w);
  check(!!(await boxOf(page, '#krCard .krRule')), `${tag}: a relic's card opens with its rule`);
  check(!(await scrolls(page, '#krCard .omBody')), `${tag}: the card does not scroll: its sockets are in sight`);
  check(await page.evaluate(() => { const i = document.querySelector('#krCard .krCard > .krIcon .rfFrame')?.getBoundingClientRect(); const t = document.querySelector('#krCard .krCardText')?.getBoundingClientRect(); return !!i && !!t && i.right <= t.left + 1; }), `${tag}: the card's frame stands clear of its words`);
  check(!(await page.evaluate(() => getComputedStyle(document.getElementById('recycleZone')).display !== 'none')), `${tag}: no recycle medallion with no hero held`);
  await closeMenus(page);
  // ---- a reveal: shards unlock the Astrologer's Lens (cracks to colour), then rank the Loupe up (the rise plate)
  await page.evaluate(() => { const g = window.__game; const r = g.meta.reliquary; r.ranks.astroLens = 1; delete r.shards.astroLens; r.ranks.runeLoupe = 3; g.home.openReliquary(); });
  // (the reveals come in the collection's order: the Loupe's rank-up, then the Lens's unlock)
  await wait(page, video ? 2200 : 1100);
  if (!video) await shot(page, 'rankup', w);
  check(!!(await boxOf(page, '#krRevealCard .rsPlate')), `${tag}: a rank-up shows HERO-RISE's plate`);
  const clearWord = () => page.evaluate(() => { const f = document.querySelector('#krRevealCard .krStage .rfFrame').getBoundingClientRect(); const wd = document.querySelector('#krRevealCard .krWord').getBoundingClientRect(); return f.bottom <= wd.top + 1; });
  check(await clearWord(), `${tag}: "Rank II → Rank III" has its own line under the frame`);
  await page.evaluate(() => document.querySelector('#krRevealCard .omPrimary')?.click());
  await wait(page, video ? 2200 : 1100);
  if (!video) await shot(page, 'reveal', w);
  check(!!(await boxOf(page, '#krRevealCard .krStage.krUnlock.lit .krIcon:not(.krLocked)')), `${tag}: a relic unlocked cracks from its silhouette to its colours (RELIC-FX's unlock)`);
  check(await clearWord(), `${tag}: "Unlocked!" has its own line under the frame`);
  await page.evaluate(() => document.querySelector('#krRevealCard .omPrimary')?.click());
  await wait(page, 600);
  await closeMenus(page);
  // ---- the Relic Altar: ten pulls
  await page.evaluate(() => { const g = window.__game; g.home.openReliquary(); });
  await wait(page, 500);
  await page.evaluate(() => document.querySelector('#krReliquary .omPrimary')?.click());
  await wait(page, 500);
  await page.evaluate(() => document.querySelector('#krAltar .omPrimary')?.click());
  await wait(page, video ? 2600 : 1600);
  if (!video) await shot(page, 'altar', w);
  check((await page.evaluate(() => document.querySelectorAll('#krAltar .krPull').length)) === 10, `${tag}: ten pulls land on the altar`);
  check(!(await scrolls(page, '#krAltar .omBody')), `${tag}: the altar does not scroll`);
  await page.evaluate(() => document.querySelector('#krAltar .omBack')?.click());
  await wait(page, 400);
  // (the altar's reveals, if any, are closed one by one)
  for (let i = 0; i < 12 && (await page.evaluate(() => !!document.getElementById('krRevealCard'))); i++) {
    await page.evaluate(() => document.querySelector('#krRevealCard .omPrimary')?.click());
    await wait(page, 300);
  }
  await closeMenus(page);
  if (!video) {
    // ---- Hester's Relic shelf
    await page.evaluate(() => { document.getElementById('party').hidden = true; window.__game.home.open(); window.__game.home.show('castle'); window.__game.home.openShop(); });
    await wait(page, 900);
    await page.evaluate(() => [...document.querySelectorAll('#stall button')].find((b) => /Relics/.test(b.textContent ?? '') || b.getAttribute('aria-label') === 'Relics')?.click());
    await wait(page, 900);
    await shot(page, 'stall', w);
    check((await page.evaluate(() => document.querySelectorAll('#stall .hsWare .krIcon').length)) >= 4, `${w}: Hester's Relic shelf shows its bundles`);
    check(await page.evaluate(() => [...document.querySelectorAll('#stall .hsWare')].filter((c) => c.querySelector('.krIcon')).every((c) => { const f = c.querySelector('.rfFrame').getBoundingClientRect(); const n = c.querySelector('.hsWareName').getBoundingClientRect(); return f.bottom <= n.top + 1; })), `${w}: each bundle's name shows in full, clear of its frame`);
    await page.evaluate(() => document.getElementById('stall')?.remove());
    // ---- the Reliquary's card on the Castle map
    await page.evaluate(() => window.__game.home.drawBuildingCard?.('armoury'));
    await wait(page, 800);
    await shot(page, 'building', w);
    check(await page.evaluate(() => /Reliquary/.test(document.querySelector('.omVeil .omTitle')?.textContent ?? '') && !!document.querySelector('.omVeil .krOpen')), `${w}: the Armoury's card is the Reliquary's, with Open the Reliquary`);
    check(await page.evaluate(() => { const b = document.querySelector('.omVeil .krOpen').getBoundingClientRect(); const body = document.querySelector('.omVeil .omBody').getBoundingClientRect(); return b.top >= body.top && b.bottom <= body.bottom; }), `${w}: Open the Reliquary is in sight without a scroll`);
    await closeMenus(page);
    await page.evaluate(() => { document.getElementById('home').hidden = true; });
  }
  // ---- a fight: no relic shown; one acting pops up by the king's disc
  await page.evaluate(async () => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, keptRelics: undefined, roster: ['knight', 'cleric', 'archer', 'wizard', 'samurai'].map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    document.getElementById('party').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 600));
    g.autoArrange(true);
  });
  await wait(page, 1500);
  // (KEPT-RELICS 4: the relics are not shown on the field; RELIC-PULSE: one acting pulses the king's seal and its count rises)
  check((await page.evaluate(() => document.querySelectorAll('#relicFlourish, .krFlourish, .krMedal').length)) === 0, `${tag}: no relic shows on the deploy`);
  check(await page.evaluate(() => (window.__game.run.keptRelics ?? []).map((r) => r.id).join() === 'scoutLedger,runeLoupe,phoenixFeather'), `${tag}: the run carries the three set`);
  await page.evaluate(() => window.__game.begin?.() ?? document.getElementById('fight')?.click());
  await wait(page, 450);
  // (the Phoenix Feather acts: the seal pulses, the badge rises, nothing on the board)
  const pulsed = await page.evaluate(() => { const g = window.__game; const before = Number(document.querySelector('#relicSeal .krSealPip')?.textContent ?? 0); g.seal.events([{ kind: 'kept', id: 'phoenixFeather' }]); return { before, after: Number(document.querySelector('#relicSeal .krSealPip')?.textContent ?? 0), pulse: document.getElementById('relicSeal')?.classList.contains('krSealPulse') }; });
  await wait(page, 160);
  if (!video) await shot(page, 'fight', w);
  check(pulsed.pulse && pulsed.after === pulsed.before + 1, `${tag}: a relic acting pulses the seal and its count rises (${JSON.stringify(pulsed)})`);
  check((await page.evaluate(() => document.querySelectorAll('#relicFlourish, .krFlourish, .rfMoment').length)) === 0, `${tag}: nothing of it on the board`);
  check(await page.evaluate(() => window.__game.b.phase === 'fight'), `${tag}: the fight has begun`);
  if (video) await wait(page, 6000);
  check(!(await sideways(page)), `${tag}: no sideways scroll`);
  await ctx.close();
}

if (!process.env.CLIP_ONLY) for (const [w, h] of SIZES) await walk(w, h, false);
if (CLIP || process.env.CLIP_ONLY) {
  rmSync(`${OUT}/raw`, { recursive: true, force: true });
  await walk(393, 852, true);
  const raw = readdirSync(`${OUT}/raw`).filter((f) => f.endsWith('.webm'));
  if (raw.length) {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(clipFrom), '-i', `${OUT}/raw/${raw[0]}`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '28', '-preset', 'slow', '-movflags', '+faststart', `${OUT}/kept-relics-393.mp4`]);
    console.log(`${OUT}/kept-relics-393.mp4`);
  }
  rmSync(`${OUT}/raw`, { recursive: true, force: true });
}
await browser.close();
srv.close();
console.log(errors ? `${errors} page error(s)` : 'no page errors');
if (bad || errors) process.exit(1);
