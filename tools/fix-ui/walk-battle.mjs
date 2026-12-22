// FIX-UI (docs/notes/fix-ui.md): the walk of a run from the War Council to its end: the party screen, the deploy screen, the fight's
// HUD, every wave-end card, the camp between halves, a duel, the win and loss cards, the Long Road's and the daily's cards.
//
//   FIXUI_ROOT=out/web-base FIXUI_OUT=out/fix-ui/battle timeout 280 node tools/fix-ui/walk-battle.mjs [scene ...] [--w 393]
import * as esbuild from 'esbuild';
import { readFileSync } from 'node:fs';
import { open, clear, shot, audit, finish, SIZES } from './lib.mjs';

// (the runs other tools made saves of: a run with the Nemesis War's foes in its waves, an army run with a road card waiting)
await esbuild.build({ stdin: { contents: "export { run as nemRun, meta as nemMeta } from './tools/nemesis/saves'; export { cardRun } from './tools/mid-events/cards';", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', outfile: 'out/shots/fixUiBattle.mjs', logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty' } });
const B = await import('../../out/shots/fixUiBattle.mjs');

const args = process.argv.slice(2);
const wAt = args.indexOf('--w');
const W = wAt >= 0 ? +args[wAt + 1] : 393;
const [, H] = SIZES.find(([w]) => w === W) ?? [393, 852];
// (`--css <file>`: a stylesheet laid over the page, to try a fix before it is made; `--tag <word>` names its pictures apart)
const cssAt = args.indexOf('--css');
const CSS = cssAt >= 0 ? readFileSync(args[cssAt + 1], 'utf8') : '';
const tagAt = args.indexOf('--tag');
const TAG = tagAt >= 0 ? args[tagAt + 1] : '';
const only = args.filter((a, i) => !a.startsWith('--') && !(wAt >= 0 && i === wAt + 1) && !(cssAt >= 0 && i === cssAt + 1) && !(tagAt >= 0 && i === tagAt + 1));
const want = (n) => !only.length || only.includes(n);
const sleep = (page, ms) => page.waitForTimeout(ms);

const LONG = ['samuraiCommander', 'corsairSurgeon', 'demonSwordsman', 'yamabushi', 'lightningMage'];
const PARTY = ['knight', 'samurai', 'wizard', 'archer', 'cleric'];

/** What is on the screen, for finding one's way (not a check). */
export const dump = (page) =>
  page.evaluate(() => [...document.querySelectorAll('button, [role=button], .om, .card, [id]')].filter((e) => e.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().top < innerHeight).map((e) => { const r = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : ''} [${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}] ${e.children.length ? '' : (e.textContent ?? '').trim().slice(0, 30)}`; }).join('\n'));

/** Into the deploy screen of an army's wave with a made run (tools/store-ready/shots.mjs `fightOf`). */
async function deployOf(page, { army = 'orcs', stage = 1, party = PARTY, tier = 0, grade = 3, gold = 0, mode, extra = {}, arrange = true } = {}) {
  await page.evaluate(([army, stage, party, tier, grade, gold, mode, extra, arrange]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: mode ?? (tier ? { kind: 'army', army, tier } : { kind: 'army', army }), stage, over: false, cleared: false, gold, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade, paid: 30 })), squad: [], nextId: 200 }, extra);
    document.getElementById('home').hidden = true;
    g.startRun(r);
    if (arrange) g.autoArrange(true);
  }, [army, stage, party, tier, grade, gold, mode, extra, arrange]);
  await sleep(page, 900);
  // (an army's film on its first meeting is not this walk's: skipped)
  for (let i = 0; i < 3; i++) if (await page.locator('.efSkip').isVisible().catch(() => false)) { await page.locator('.efSkip').click().catch(() => {}); await sleep(page, 900); }
  await sleep(page, 600);
}
const startFight = async (page) => { await page.evaluate(() => document.getElementById('fight').click()); await sleep(page, 900); };
const holdFoes = (page) => page.evaluate(() => { const g = window.__game; for (const u of g.b.units) if (u.side === 'foe') { u.maxHp = u.hp = 1e9; } });
const killFoes = (page) => page.evaluate(() => { const g = window.__game; for (const u of g.b.units) if (u.side === 'foe') u.hp = 0; });
const killHeroes = (page) => page.evaluate(() => { const g = window.__game; g.run.retries = 2; if (g.b.lives) g.b.lives.left = 0; for (const u of g.b.units) if (u.side === 'hero') { u.hp = 0; u.alive = false; } });
const vis = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }); }, sel);

const SCENES = {};
const scene = (name, kind, fn, opts = {}) => { SCENES[name] = { kind, fn, opts }; };

// ---- the War Council by the real route: the War Room, an army, Prepare, the party screen and its cards
scene('party', 'late', async (page) => {
  await page.evaluate(() => window.__game.home.openArmies('undead'));
  await sleep(page, 1500);
  await shot(page, 'party-00-army-page');
  await page.locator('#armyPage .asFight').click();
  await page.locator('#ptGo').waitFor({ state: 'visible' });
  await sleep(page, 1800);
  await shot(page, 'party-01');
  // (each role chip, the last page, the search with and without an answer)
  const chips = await page.locator('#plRoles button').count();
  for (let i = 1; i < chips; i++) { await page.locator('#plRoles button').nth(i).click(); await sleep(page, 400); if (i === 1 || i === chips - 1) await shot(page, `party-02-role${i}`); }
  await page.locator('#plRoles button').first().click();
  await page.locator('#plNext').click().catch(() => {});
  await sleep(page, 600);
  await shot(page, 'party-03-page2');
  await page.fill('#ptSearch', 'samurai');
  await sleep(page, 500);
  await shot(page, 'party-04-search');
  await page.fill('#ptSearch', 'zzzzzzzzzzzzzzzzzzzzzzzz');
  await sleep(page, 500);
  await shot(page, 'party-05-search-none');
  await page.fill('#ptSearch', '');
  await sleep(page, 500);
  await shot(page, 'party-05b-after-empty-search');
  await page.locator('#ptBonds').click();
  await sleep(page, 700);
  await shot(page, 'party-06-bonds');
  await page.locator('#ptBondsCard .omBack').click();
  await sleep(page, 400);
  for (const [i, sel] of ['#plMatch', '#plHead .plFoe', '#plExtras button', '.plSort, #plSort'].entries()) {
    if (!(await page.locator(sel).first().isVisible().catch(() => false))) { console.log('  (not shown)', sel); continue; }
    await page.locator(sel).first().click({ timeout: 2000 }).catch((e) => console.log('  no tap', sel));
    await sleep(page, 700);
    await shot(page, `party-07-card${i}`);
    await clear(page, 4);
  }
  console.log(await dump(page));
});


/** A step that may fail without ending its scene. */
let PAGE;
const step = async (name, fn) => { try { await fn(); } catch (e) { console.log(`  FAIL step ${name}: ${String(e?.message ?? e).split('\n')[0]}`); await PAGE?.screenshot({ path: `${process.env.FIXUI_OUT ?? 'out/fix-ui'}/_fail-${name}.png` }).catch(() => {}); } };

// ---- the deploy screen: bench, buttons, trait chips and cards, a hero's card, runes over the bench
/** Every card that is up sent away: the standard ones (`clear`), then any old card by its Close, the ask by its No, a hero's sheet. */
async function shut(page) {
  await clear(page, 4);
  await page.evaluate(() => {
    const seen = (e) => e && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    for (const b of [...document.querySelectorAll('button')].filter((b) => seen(b) && /^(Close|Not now|Cancel)$/.test(b.textContent.trim()))) b.click();
    const a = document.getElementById('askNo');
    if (seen(a)) a.click();
    document.querySelector('#unitInfo')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    for (const b of document.querySelectorAll('#deployLive .fhlBack, .fsClose')) if (seen(b)) b.click();
  });
  await sleep(page, 350);
}
/** Whatever card is up, pictured, then sent away. */
async function card(page, name, opener, { keep = false } = {}) {
  await step(name, async () => {
    await opener();
    await sleep(page, 800);
    await shot(page, name);
    if (!keep) await shut(page);
  });
}
const RUNES = [['ember', 1], ['ember', 1], ['hawk', 2], ['wellspring', 3], ['ember', 2], ['hawk', 1]];
const giveRunes = (page, bag, worn = {}) => page.evaluate(({ bag, worn }) => {
  const g = window.__game;
  let id = 1;
  const runes = { bag: bag.map(([kind, lv]) => ({ id: id++, kind, lv })), worn: {}, next: 0 };
  for (const [hero, list] of Object.entries(worn)) runes.worn[hero] = list.map(([kind, lv]) => ({ id: id++, kind, lv }));
  runes.next = id;
  g.run.runes = runes;
  g.refitRunes(Object.keys(worn));
}, { bag, worn });

scene('deploy', 'late', async (page) => {
  await deployOf(page, { army: 'undead', stage: 6, party: [...LONG, LONG[0], LONG[1], 'archer'], grade: 1, gold: 1234567, arrange: true });
  await sleep(page, 2500);
  await shot(page, 'deploy-01');
  await step('covered', async () => { const c = (await audit(page, { covered: true })).filter((f) => f[0] === 'covered'); for (const f of c) console.log('  covered:', f.join(' | ')); });
  await card(page, 'deploy-02-armychip', () => page.locator('#traits .trait.armyMatch').click());
  await card(page, 'deploy-03-trait', () => page.locator('#traits .trait:not(.armyMatch)').first().click());
  await card(page, 'deploy-04-trait-off', () => page.locator('#traits .trait:not(.on)').first().click());
  await card(page, 'deploy-05c-board-hero-tap', async () => { const p = await page.evaluate(() => { const g = window.__game; const u = g.b.units.find((x) => x.side === 'hero'); const q = g.sprites.get(u.id).root.getGlobalPosition(); const c = g.app.canvas.getBoundingClientRect(); return { x: c.left + q.x, y: c.top + q.y - 20 }; }); await page.mouse.click(p.x, p.y); });
  await step('merge-preview', async () => {
    const k = await page.evaluate(() => { const g = window.__game; const u = g.b.units.find((x) => x.tag === 100); const q = g.sprites.get(u.id).root.getGlobalPosition(); const c = g.app.canvas.getBoundingClientRect(); return { x: c.left + q.x, y: c.top + q.y }; });
    const c = await page.locator('#bench .card[data-id="105"]').boundingBox();
    await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await page.mouse.down();
    for (let i = 1; i <= 10; i++) { await page.mouse.move(c.x + c.width / 2 + (k.x + 30 - c.x - c.width / 2) * i / 10, c.y + c.height / 2 + (k.y - 30 - c.y - c.height / 2) * i / 10); await sleep(page, 40); }
    await sleep(page, 400);
    await shot(page, 'deploy-05d-merge-preview');
    await page.mouse.move(W / 2, 250); await sleep(page, 200); await page.mouse.up(); await sleep(page, 500);
  });
  await card(page, 'deploy-06-formation', () => page.locator('#formBtn').click());
  await card(page, 'deploy-07-seal', () => page.locator('#relicSeal').click({ timeout: 2000 }));
  await card(page, 'deploy-08-satchel', () => page.locator('#satchelBtn').click({ timeout: 2000 }));
  await card(page, 'deploy-09-hire', () => page.locator('#summon').click());
  await card(page, 'deploy-10-auto', () => page.locator('#auto').click());
  await card(page, 'deploy-12-settings', () => page.locator('#gear').click(), { keep: true });
  await step('settings', async () => { await page.locator('#settingsClose').click(); await sleep(page, 400); });
  await step('runes', async () => { await giveRunes(page, RUNES, { [LONG[0]]: [['ember', 3], ['hawk', 2]] }); await sleep(page, 3200); await shot(page, 'deploy-13-runes'); });
  await card(page, 'deploy-14-rune-tap', async () => { const r = await page.locator('#runeBand .rfRune').first().boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); });
  await step('rune-drag', async () => { const r = await page.locator('#runeBand .rfRune').first().boundingBox(); await page.mouse.move(r.x + 22, r.y + 22); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(r.x + 22 + i * 12, r.y + 22 - i * 14); await sleep(page, 40); } await sleep(page, 400); await shot(page, 'deploy-14b-rune-held'); await page.mouse.up(); await sleep(page, 400); });
  await card(page, 'deploy-14c-inspect-with-runes', async () => { const p = await page.evaluate(() => { const g = window.__game; const u = g.b.units.find((x) => x.tag === 100); const q = g.sprites.get(u.id).root.getGlobalPosition(); const c = g.app.canvas.getBoundingClientRect(); return { x: c.left + q.x, y: c.top + q.y - 20 }; }); await page.mouse.click(p.x, p.y); });
  await step('fullbench', async () => { await page.evaluate(() => { const g = window.__game; g.run.gold = 9999999; g.refresh(); }); for (let i = 0; i < 6; i++) { await page.locator('#summon').click(); await sleep(page, 250); } await sleep(page, 600); await shot(page, 'deploy-15-fullbench'); });
  await step('rises', async () => { await page.locator('#mergeAll').click(); await sleep(page, 700); await shot(page, 'deploy-16-auto-merge-rises', { wait: 0 }); await sleep(page, 1200); await shot(page, 'deploy-17-after-merge'); });
});

const EIDOLONS = { eidolons: { horn: 1000, bound: ['askel'], chosen: 'askel', confirmed: true, seen: [] } };
/** Every hero given many buffs and ailments (and, with `full`, a full ultimate). */
const loadUp = (page, full = false) => page.evaluate((full) => {
  const g = window.__game, b = g.b;
  b.spells.mana = 10;
  for (const k of Object.keys(b.spells.ready)) b.spells.ready[k] = 0;
  for (const u of b.units) if (u.side === 'hero') {
    const t = b.t + 600000;
    Object.assign(u, { hasteUntil: t, shield: { hp: 1234567, until: t }, guardUntil: t, rallyUntil: t, wardUntil: t, hideUntil: t, safeUntil: t, electrifiedUntil: t, frenzy: { n: 9, until: t }, hot: { until: t, amount: 123456, every: 1000 }, slowUntil: t, weakUntil: t, auraAtk: { until: t, mult: 1.5 }, auraGuard: { until: t, share: 0.3 }, banner: { until: t } });
    u.ail = ['burn', 'poison', 'bleed', 'curse', 'shock'].map((kind) => ({ kind, until: t, stacks: 9 }));
    if (full) u.charge2 = 1e6;
  }
  g.hud.refresh(b);
}, full);

// ---- real taps on the live panel's effect chips: near each one's top and foot, and just outside the block's top row
scene('fx-taps', 'late', async (page) => {
  await deployOf(page, { army: 'undead', stage: 15, party: LONG, tier: 4, grade: 3, gold: 7654321 });
  await sleep(page, 1500); await startFight(page); await shut(page); await holdAll(page);
  await page.locator('.fhRow .fhPic').nth(2).click(); await sleep(page, 600); await loadUp(page); await sleep(page, 600);
  await page.addStyleTag({ content: '.toast { display: none !important; }' });
  const keys = await page.evaluate(() => [...document.querySelectorAll('.fhlEff')].map((e) => e.dataset.fx));
  const n = keys.length;
  let bad = 0, tried = 0;
  const look = () => page.evaluate(() => document.querySelector('.fhlEff.on')?.dataset.fx ?? null);
  for (let i = 0; i < n; i++) for (const where of ['top', 'foot', ...(i === 0 ? ['over'] : [])]) {
    if (await look()) { await page.evaluate(() => document.querySelector('.fhlEff.on').click()); await sleep(page, 60); }
    const key = keys[i];
    // (found afresh each time: a tap draws the row again)
    const box = await page.evaluate(async (key) => {
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const chip = () => document.querySelector(`.fhlEff[data-fx="${key}"]`);
      const p = document.querySelector('.fhLive') ?? document.querySelector('.fhlFx').parentElement;
      await frame();
      p.scrollTop += chip().getBoundingClientRect().top - p.getBoundingClientRect().top - p.clientHeight / 2;
      await frame();
      const b = chip().getBoundingClientRect();
      return { x: b.x, y: b.y, w: b.width, h: b.height };
    }, key);
    await page.touchscreen.tap(box.x + box.w / 2, where === 'over' ? box.y - 6 : where === 'top' ? box.y + 3 : box.y + box.h - 3); await page.waitForFunction(() => document.querySelector('.fhlEff.on'), null, { timeout: 700 }).catch(() => {});
    const got = await look(); tried++;
    if (got !== key) { bad++; const at = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && `${e.className} in ${e.parentElement?.className}`; }, [box.x + box.w / 2, where === 'over' ? box.y - 6 : where === 'top' ? box.y + 3 : box.y + box.h - 3]); console.log(`  FAIL tap ${where} of ${key}: ${got} (there: ${at})`); }
  }
  console.log(`  effect chips: ${tried - bad} of ${tried} taps landed (${n} chips)`);
});

// ---- the fight's HUD: rows, speed, mute, gear; the spell fan; a hero's live stats; the ult dock, the horn, Advance; the pause card
/** Both sides made too strong to fall, the numbers in the millions. */
const holdAll = (page) => page.evaluate(() => { const g = window.__game; for (const u of g.b.units) { u.maxHp = u.side === 'foe' ? 1e9 : 3456789; u.hp = u.maxHp; } });
scene('fight', 'late', async (page) => {
  await deployOf(page, { army: 'undead', stage: 15, party: LONG, tier: 4, grade: 3, gold: 7654321 });
  await sleep(page, 2000);
  await shot(page, 'fight-00-deploy-boss');
  await startFight(page);
  await shut(page);
  await holdAll(page);
  await sleep(page, 2500);
  await holdAll(page);
  await shot(page, 'fight-01-hud');
  await card(page, 'fight-01b-seal', () => page.locator('#relicSeal').click());
  await step('live', async () => { await holdAll(page); await page.locator('.fhRow .fhPic').nth(2).click(); await sleep(page, 800); await shot(page, 'fight-02-live'); });
  await step('live-buffs', async () => { await loadUp(page); await sleep(page, 700); await shot(page, 'fight-03-live-buffs'); await page.locator('.fhlEff').first().click(); await sleep(page, 400); await shot(page, 'fight-04-live-tip'); await page.locator('.fhlBack').first().click(); await sleep(page, 400); });
  await card(page, 'fight-04b-skill-sheet', () => page.locator('.fhRow .fhChip').first().click());
  await step('ult-sheet', async () => { await page.evaluate(() => window.__game.hud.openInfo(window.__game.b.units.find((u) => u.side === 'hero').id, 'ult')); await sleep(page, 600); await shot(page, 'fight-04c-ult-sheet'); await shut(page); });
  await step('fan', async () => { await holdAll(page); await page.locator('#spellBtn').click(); await sleep(page, 700); await shot(page, 'fight-05-fan'); });
  await step('aim', async () => { const n = await page.locator('.sfNodes .sfNode:not(.dim)').first().boundingBox(); await page.mouse.click(n.x + n.width / 2, n.y + n.height / 2); await sleep(page, 600); await shot(page, 'fight-06-aim'); await page.mouse.move(W / 2, 330); await sleep(page, 300); await page.locator('#spellBtn').click(); await sleep(page, 400); });
  await card(page, 'fight-08-advance', () => page.locator('#tacticBtn').click());
  await card(page, 'fight-09-ultdock', () => page.locator('#ultDock button').click());
  await step('speed', async () => { await page.locator('#speed').click(); await sleep(page, 300); await page.locator('#mute').click(); await shot(page, 'fight-10-speed-mute'); await page.locator('#mute').click(); });
  await card(page, 'fight-11-pause', () => page.locator('#pause').click(), { keep: true });
  await step('pause-settings', async () => { await page.locator('#fightPause .omChoice').first().click(); await sleep(page, 700); await shot(page, 'fight-12-settings'); await page.locator('#settingsClose').click(); await sleep(page, 500); await page.locator('#fightPause .omPrimary').click(); await sleep(page, 400); });
  await step('horn', async () => { await holdAll(page); await page.locator('.ehFight').click(); await sleep(page, 1500); await shot(page, 'fight-13-horn'); await page.locator('.hfNode').first().click(); for (const [i, ms] of [1200, 2500, 4000].entries()) { await sleep(page, i ? 1400 : ms); await shot(page, `fight-14-call-${i}`, { wait: 0 }); } await sleep(page, 12000); });
  await step('ult', async () => { await holdAll(page); await loadUp(page, true); await sleep(page, 600); await shot(page, 'fight-15-ult-ready'); await page.evaluate(() => { const g = window.__game; g.hud.tapUlt(g.b.units.find((u) => u.side === 'hero' && u.alive).id); }); await sleep(page, 900); await shot(page, 'fight-16-ult-show'); await sleep(page, 1500); await shot(page, 'fight-17-ult-show-b'); });
  console.log(await dump(page));
}, { extra: EIDOLONS });

const resultUp = (page, t = 60000) => page.waitForFunction(() => !document.getElementById('result').hidden, null, { timeout: t });
const win = async (page) => { await startFight(page); await shut(page); await killFoes(page); await resultUp(page); await sleep(page, 1100); };
const toDeploy = async (page) => {
  for (let i = 0; i < 30; i++) {
    if (await page.evaluate(() => document.getElementById('result').hidden && document.body.dataset.phase === 'deploy' && window.__game.b.phase === 'deploy')) break;
    await page.evaluate(() => { window.__game.earned = []; const r = document.getElementById('result'); if (!r.hidden) (document.getElementById('next').offsetParent ? document.getElementById('next') : r).click(); });
    await sleep(page, 700);
    if (await vis(page, '#events')) await page.evaluate(() => { const g = window.__game; g.run.event = undefined; document.getElementById('events').hidden = true; g.refresh(); });
    await shut(page);
  }
  await sleep(page, 600);
};

// ---- a run by the real route with a young save: the army's page, the War Council, the march, wave 1, the cards between waves, a loss
scene('waves', 'mid', async (page) => {
  await page.evaluate(() => window.__game.home.openArmies('orcs'));
  await sleep(page, 1500);
  await page.locator('#armyPage .asFight').click();
  await page.locator('#ptGo').waitFor({ state: 'visible' });
  await sleep(page, 1800);
  await shot(page, 'waves-01-party-mid');
  await card(page, 'waves-02-party-hold-card', async () => { const t = await page.locator('#ptGrid .plTile').first().boundingBox(); await page.mouse.move(t.x + 30, t.y + 40); await page.mouse.down(); await sleep(page, 900); await page.mouse.up(); }, { keep: true });
  await step('hero-back', async () => { await page.locator('button:visible', { hasText: /Back$/ }).last().click(); await sleep(page, 600); });
  await page.locator('#ptGo').click();
  await sleep(page, 3500);
  await shot(page, 'waves-03-deploy-1', { wait: 200 });
  await shut(page);
  await step('hire', async () => { for (let i = 0; i < 2; i++) { await page.locator('#summon').click(); await sleep(page, 400); } await shot(page, 'waves-04-hired'); });
  await card(page, 'waves-05-bench-info', async () => { const c = await page.locator('#bench .card').first().boundingBox(); await page.mouse.move(c.x + 30, c.y + 30); await page.mouse.down(); await sleep(page, 800); await page.mouse.up(); });
  await step('place', async () => { await page.evaluate(() => window.__game.autoArrange(true)); await sleep(page, 900); await shot(page, 'waves-06-placed'); });
  await step('home', async () => { await page.locator('#homeBtn').click(); await sleep(page, 1500); await shot(page, 'waves-08-home'); await shut(page); await page.locator('.hmCont').click(); await sleep(page, 2500); await shut(page); await shot(page, 'waves-09-continued'); });
  // wave 1 won, three heroes a level up
  await step('w1', async () => { await win(page); await shot(page, 'waves-10-between'); await sleep(page, 1500); await shot(page, 'waves-11-between-b'); });
  await toDeploy(page);
  await shot(page, 'waves-12-deploy-2');
  // wave 2 won with a big haul
  await step('w2', async () => {
    await page.evaluate(() => {
      const g = window.__game;
      window.__forceDrop = 'both';
      g.run.gold = 9876543;
      const orig = g.noteRecap;
      g.noteRecap = function (...a) {
        const m = this.meta;
        if (!m.unlocked.includes('reaper')) m.unlocked.push('reaper');
        m.stash.push({ army: 'orcs', at: 5, tier: 0, seed: 11 }, { army: 'orcs', at: 3, tier: 0, seed: 12 });
        m.shards.samuraiCommander = (m.shards.samuraiCommander ?? 0) + 5;
        m.tomes = { small: 2, medium: 1 };
        m.stones = (m.stones ?? 0) + 1;
        this.noteRecap = orig;
        return orig.apply(this, a);
      };
    });
    await win(page);
    await shot(page, 'waves-13-between-haul');
    await page.evaluate(() => { window.__forceDrop = undefined; });
  });
  await toDeploy(page);
  await step('king', async () => { await page.evaluate(() => window.__kingMoment(4, 5)); await sleep(page, 1200); await shot(page, 'waves-14-king-moment'); await sleep(page, 2200); await shot(page, 'waves-15-king-moment-b'); await sleep(page, 5000); await shut(page); });
  // wave 3 lost with no life left: the last card, then the run's recap
  await step('loss', async () => {
    await startFight(page); await shut(page);
    await sleep(page, 600);
    await killHeroes(page);
    await page.locator('#next').waitFor({ state: 'visible', timeout: 60000 });
    await sleep(page, 1200);
    await shot(page, 'waves-16-loss-card');
    await page.locator('#next').click();
    await page.locator('.rcSheet').waitFor({ state: 'visible' });
    await sleep(page, 1500);
    await shot(page, 'waves-17-recap');
    await page.locator('.rcSheet .jrTitle').click().catch(() => {});
    await sleep(page, 600);
    await shot(page, 'waves-18-recap-done');
    await page.evaluate(() => { const r = document.querySelector('#recap'); r.scrollTop = 99999; document.querySelector('.rcSheet').scrollTop = 99999; });
    await shot(page, 'waves-19-recap-end');
  });
  console.log(await dump(page));
});

// ---- an ultimate's show, with heroes old enough to have one (the save's own party), and the row's "ULT" ring
scene('ult', 'late', async (page) => {
  const party = await page.evaluate(() => window.__game.meta.party);
  await deployOf(page, { army: 'ogres', stage: 12, party, tier: 2, grade: 3, gold: 500 });
  await startFight(page); await shut(page); await holdAll(page);
  await sleep(page, 1500);
  await loadUp(page, true);
  await sleep(page, 500);
  await shot(page, 'ult-0-ready', { wait: 100 });
  await page.evaluate(() => { const g = window.__game; g.hud.tapUlt(g.b.units.find((u) => u.side === 'hero' && u.alive).id); });
  for (const [i, ms] of [500, 1200, 2200, 3500].entries()) { await sleep(page, i ? ms - [500, 1200, 2200, 3500][i - 1] : ms); await shot(page, `ult-1-show-${i}`, { wait: 0 }); }
});

/** A won or lost run's cards to their end: the last card, the recap (begun, done, its foot), then home. */
const skipFilm = async (page) => {
  // (with animations removed, a film's card stands in its place: its way on)
  if (process.env.REDUCED) { const go = page.locator('.om .omPrimary', { hasText: 'Set out' }); if (await go.isVisible().catch(() => false)) { await go.click(); await sleep(page, 1000); } }
  for (let i = 0; i < 4; i++) if (await page.locator('.efSkip').isVisible().catch(() => false)) { await page.locator('.efSkip').click().catch(() => {}); await sleep(page, 1000); } };
/** An unlock's card (an army, a mode opened by the win), pictured and sent on. */
async function unlocks(page, name) {
  for (let i = 0; i < 4; i++) {
    const find = () => page.evaluate((go) => { const b = [...document.querySelectorAll('button')].find((b) => b.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && /^Continue$/.test(b.textContent.trim()) && !b.closest('#recap, #result, #events')); if (b && go) b.click(); return !!b; }, false);
    if (!(await find())) return;
    await shot(page, `${name}-unlock-${i}`);
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((b) => b.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && /^Continue$/.test(b.textContent.trim()) && !b.closest('#recap, #result, #events')); b?.click(); });
    await sleep(page, 900);
  }
}
async function endCards(page, name) {
  for (let i = 0; i < 50 && !(await vis(page, '#next')); i++) { await sleep(page, 1000); await skipFilm(page); await unlocks(page, name); if (await page.evaluate(() => window.__game.b.phase === 'fight')) await killFoes(page); }
  await sleep(page, 1500);
  await shot(page, `${name}-1-card`);
  await sleep(page, 2500);
  await shot(page, `${name}-2-card-b`);
  await page.locator('#next').click();
  await sleep(page, 1800);
  await skipFilm(page);
  await unlocks(page, name);
  await shot(page, `${name}-3-after`);
  if (await vis(page, '.rcSheet')) {
    await page.locator('.rcSheet .jrTitle').click().catch(() => {});
    await sleep(page, 700);
    await shot(page, `${name}-4-recap`);
    for (const [i, f] of [0.33, 0.66, 1].entries()) {
      await page.evaluate((f) => { for (const e of [document.querySelector('#recap'), document.querySelector('.rcSheet')]) if (e) e.scrollTop = (e.scrollHeight - e.clientHeight) * f; }, f);
      await shot(page, `${name}-5-recap-${i}`);
    }
    await page.locator('#recap .rcFoot button').first().click().catch(() => {});
    await sleep(page, 1800);
    await skipFilm(page);
    await unlocks(page, name);
    await shot(page, `${name}-6-home`);
  }
}

// ---- an army's last wave won: Mythic's first clear with a save that has cleared Normal, and Normal's first with a young save
scene('win-mythic', 'late', async (page) => {
  await deployOf(page, { army: 'undead', stage: 15, party: LONG, tier: 4, grade: 3, gold: 7654321 });
  await sleep(page, 1500);
  await startFight(page); await shut(page); await holdAll(page);
  await sleep(page, 1500);
  await shot(page, 'win-mythic-0-boss');
  await page.evaluate(() => { const g = window.__game; g.run.gold = 12345678; for (const u of g.b.units) if (u.side === 'hero') { u.dealt = 23456789; u.healed = 3456789; u.taken = 9876543; u.kills = 1234; } });
  await killFoes(page);
  await endCards(page, 'win-mythic');
});
scene('win-normal', 'mid', async (page) => {
  await deployOf(page, { army: 'orcs', stage: 15, party: ['knight', 'samurai', 'kunoichi', 'archer', 'wizard'], grade: 2, gold: 321 });
  await sleep(page, 1500);
  await startFight(page); await shut(page); await holdAll(page);
  await sleep(page, 1200);
  await killFoes(page);
  await endCards(page, 'win-normal');
});
// ---- the ways out of a run's recap: the phone's Back, Escape, and a pointer's own button; each once, the recap gone and home up
for (const [way, go] of [['Back', (page) => page.goBack().catch(() => {})], ['Escape', (page) => page.keyboard.press('Escape')], ['Talents', (page) => page.locator('#recap .rcTip button').first().click()]])
  scene(`recap-${way}`, 'late', async (page) => {
    await deployOf(page, { army: 'infernal', stage: 4, party: LONG, tier: 0, grade: 3, gold: 99 });
    await startFight(page); await shut(page); await sleep(page, 800);
    await killHeroes(page);
    for (let i = 0; i < 40 && !(await vis(page, '#next')); i++) await sleep(page, 700);
    await sleep(page, 1200);
    await page.locator('#next').click();
    await page.waitForSelector('#recap .jrTitle', { timeout: 15000 });
    await sleep(page, 1200);
    // (the count still running, Back's first press hurries it, as Skip does; the next goes on)
    if (way !== 'Talents' && (await vis(page, '#recap .jrSkip'))) { await go(page); await sleep(page, 900); }
    await go(page);
    await sleep(page, 2500);
    const s = await page.evaluate(() => ({ recap: !!document.getElementById('recap') && !document.getElementById('recap').hidden, result: !document.getElementById('result').hidden, home: !document.getElementById('home').hidden, screens: window.__screens?.(), top: document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('[id]')?.id }));
    console.log(`   RECAP ${!s.recap && !s.result && s.home ? 'ok' : 'FAIL'} by ${way}: ${JSON.stringify(s)}`);
    await shot(page, `recap-left-${way}`);
  });
// ---- the ways on from a fight's full card (`#resultCard`): its own button, Back, Escape; a quest battle's card, lost (Leave, Try again) and won
for (const [way, go] of [['Button', (page) => page.locator('#next').click()], ['Back', (page) => page.goBack().catch(() => {})], ['Escape', (page) => page.keyboard.press('Escape')]])
  scene(`result-${way}`, 'late', async (page) => {
    await deployOf(page, { army: 'infernal', stage: 4, party: LONG, tier: 0, grade: 3, gold: 99 });
    await startFight(page); await shut(page); await sleep(page, 800);
    await killHeroes(page);
    await page.waitForSelector('#resultCard #next', { timeout: 40000 });
    await sleep(page, 1300);
    // (a tap beside the card does nothing)
    await page.mouse.click(4, 200); await sleep(page, 500);
    const up = await vis(page, '#resultCard');
    await go(page); await sleep(page, 2000);
    const s = await page.evaluate(() => ({ frame: !!document.getElementById('resultCard'), result: !document.getElementById('result').hidden, home: !!document.querySelector('#result > #banner') && !!document.querySelector('#result > .row > #next'), screens: window.__screens?.() }));
    console.log(`   RESULT ${up && !s.frame && !s.result && s.home && s.screens.join() === 'recap' ? 'ok' : 'FAIL'} by ${way}: ${JSON.stringify({ up, ...s })}`);
  });
scene('result-quest', 'late', async (page) => {
  for (const [end, stage] of [['lost', 1], ['won', 9]]) await step(`quest-${end}`, async () => {
    const waves = await page.evaluate(([party, stage]) => { const g = window.__game; const r = JSON.parse(JSON.stringify(g.run)); Object.assign(r, { seed: 4242, mode: { kind: 'quest', quest: 'kbRoseCentre', cast: party }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 3, paid: 30 })), squad: [], nextId: 200 }); document.getElementById('home').hidden = true; g.startRun(r); g.autoArrange(true); return g.run.stage; }, [LONG, stage]).catch((e) => String(e).slice(0, 200));
    console.log('   quest stage', waves);
    await sleep(page, 2500); await skipFilm(page); await shut(page);
    await startFight(page); await shut(page); await sleep(page, 900);
    if (end === 'lost') await killHeroes(page); else { await page.evaluate(() => { window.__game.run.stage = Math.max(window.__game.run.stage, 1); }); await killFoes(page); }
    for (let i = 0; i < 40 && !(await vis(page, '#resultCard')); i++) { await sleep(page, 700); if (end === 'won') await killFoes(page); }
    await sleep(page, 1500);
    await shot(page, `result-quest-${end}`);
    await page.locator('#jrBody .jrHeading').first().click({ timeout: 2000 }).catch(() => {}); await sleep(page, 900);
    await shot(page, `result-quest-${end}-b`);
    console.log('   QUEST', end, JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('#resultCard .omFoot button')].filter((b) => b.checkVisibility()).map((b) => { const r = b.getBoundingClientRect(); return [b.id, b.textContent, Math.round(r.width), Math.round(r.height)]; }))));
  });
});
// ---- Back from a hero's sheet over the War Council: the sheet goes and the council stays
scene('partySheet', 'late', async (page) => {
  await page.evaluate(() => { document.getElementById('home').hidden = false; window.__game.party.open?.({ kind: 'army', army: 'orcs', tier: 0 }); });
  await sleep(page, 1500);
  await page.evaluate(() => { const p = window.__game.party; document.getElementById('party').hidden = false; p.openSheet('knight'); });
  await sleep(page, 1200); await shot(page, 'party-sheet');
  const s = () => page.evaluate(() => ({ party: !document.getElementById('party').hidden, sheet: !document.getElementById('ptSheet').hidden }));
  const was = await s(); await page.goBack().catch(() => {}); await sleep(page, 900); const now = await s();
  console.log(`   SHEET ${was.sheet && !now.sheet && now.party ? 'ok' : 'FAIL'}: ${JSON.stringify([was, now])}`);
});
// ---- the first blow of the War Horn: the ask, left by Not now and by Back (the horn still full), then blown
scene('hornAsk', 'late', async (page) => {
  await deployOf(page, { army: 'orcs', stage: 6, party: LONG, grade: 3 });
  await startFight(page); await shut(page); await holdAll(page); await sleep(page, 1200);
  const up = () => vis(page, '#hornAsk, .ehSheet:not([hidden])');
  for (const [way, go] of [['Not now', () => page.locator('#hornAsk .omBack, .ehSheet .ehRow button:not(.primary)').first().click()], ['Back', () => page.goBack().catch(() => {})], ['blown', () => page.locator('#hornAsk .omPrimary, .ehSheet .primary').first().click()]]) {
    await page.locator('.ehFight').click(); await sleep(page, 1300);
    if (!(await up())) { await page.locator('.hfNode').first().click().catch(() => {}); await sleep(page, 900); }
    const was = await up(); const held = await page.evaluate(() => window.__game.eid.sheetOpen);
    if (way === 'Not now') await shot(page, 'horn-ask');
    await go(); await sleep(page, 900);
    console.log(`   HORN ${was && held && !(await up()) && !(await page.evaluate(() => window.__game.eid.sheetOpen)) ? 'ok' : 'FAIL'} by ${way}; called ${await page.evaluate(() => window.__game.b.eidolon?.called !== undefined || !!window.__game.eid.p)}`);
  }
}, { extra: { eidolons: { ...EIDOLONS.eidolons, confirmed: false } } });
// ---- the ask before a recycle, and the auto-replay's summary (each way it ends): pictured, and left by its buttons and by Back
scene('askAuto', 'late', async (page) => {
  await deployOf(page, { army: 'undead', stage: 6, party: LONG, grade: 3, gold: 99 });
  const up = (id) => page.evaluate((id) => { const e = document.getElementById(id); return !!e && !e.hidden; }, id);
  const n = () => page.evaluate(() => window.__game.run.roster.length);
  for (const [way, go, left] of [['Retain', () => page.locator('#askNo').click(), 0], ['Back', () => page.goBack().catch(() => {}), 0], ['Recycle', () => page.locator('#askYes').click(), 1]]) {
    const had = await n();
    await page.evaluate(() => { const g = window.__game; g.recycleDropped(String(g.run.roster.at(-1).id)); });
    await sleep(page, 700);
    if (way === 'Retain') await shot(page, 'ask');
    const was = await up('ask'); await go(); await sleep(page, 700);
    console.log(`   ASK ${was && !(await up('ask')) && had - (await n()) === left ? 'ok' : 'FAIL'} by ${way}`);
  }
  for (const [why, go] of [['stopped', () => page.locator('#asumOk').click()], ['tickets', () => page.goBack().catch(() => {})], ['loss', () => page.locator('#asumOk').click()]]) {
    await page.evaluate((why) => { const g = window.__game; g.auto = { army: 'undead', tier: 1, count: 10, lostAt: 12, totals: { runs: 7, crowns: 12345, xp: 1234567, chests: 14, gear: 0, ores: 21, drops: 3 } }; g.endAuto(why); }, why);
    await sleep(page, 900);
    await shot(page, `autoSum-${why}`);
    const was = await up('autoSum'); await go(); await sleep(page, 1200);
    const s = await page.evaluate(() => ({ home: !document.getElementById('home').hidden, screens: window.__screens?.() }));
    console.log(`   AUTO ${was && !(await up('autoSum')) && s.home === (why === 'loss') ? 'ok' : 'FAIL'} ${why} ${JSON.stringify(s)}`);
  }
});
// ---- a boss wave's entrance and the stage before it (a mid stage), the loss of a late save's run with big numbers
scene('boss', 'late', async (page) => {
  await deployOf(page, { army: 'golems', stage: 8, party: LONG, tier: 4, grade: 3, gold: 99 });
  await sleep(page, 1200);
  await shot(page, 'boss-0-mid-deploy');
  await startFight(page);
  await shot(page, 'boss-1-mid-start', { wait: 100 });
  await killFoes(page); await resultUp(page); await sleep(page, 1200);
  await shot(page, 'boss-2-mid-won');
  await deployOf(page, { army: 'infernal', stage: 15, party: LONG, tier: 0, grade: 3, gold: 99 });
  await page.evaluate(() => document.getElementById('fight').click());
  for (const [i, ms] of [300, 900, 1500, 2500].entries()) { await sleep(page, i ? ms - [300, 900, 1500, 2500][i - 1] : ms); await shot(page, `boss-3-entrance-${i}`, { wait: 0 }); }
  await shut(page);
  await sleep(page, 2500);
  await shot(page, 'boss-4-bossbar');
  await step('lose', async () => { await page.evaluate(() => { const g = window.__game; g.run.gold = 12345678; }); await killHeroes(page); await endCards(page, 'boss-5-loss'); });
});

// ---- a boss met for the first time (a young save): its card over the deploy, the entrance as the fight starts
scene('bosscard', 'mid', async (page) => {
  for (const [army, stage] of [['orcs', 5], ['orcs', 15], ['golems', 15]]) await step(`bosscard-${army}-${stage}`, async () => {
    await deployOf(page, { army, stage, party: ['knight', 'samurai', 'kunoichi', 'archer', 'wizard'], grade: 2, gold: 50 });
    await shot(page, `bosscard-${army}-${stage}-0`, { wait: 200 });
    await sleep(page, 1500);
    await shot(page, `bosscard-${army}-${stage}-1`);
    await page.evaluate(() => { const c = document.getElementById('bossCard'); if (c && !c.hidden) c.click(); });
    await shut(page);
    await page.evaluate(() => document.getElementById('fight').click());
    await sleep(page, 500); await skipFilm(page);
    for (const i of [0, 1, 2, 3]) { await sleep(page, 700); await shot(page, `bosscard-${army}-${stage}-2-entrance-${i}`, { wait: 0 }); }
    await shut(page);
  });
}, { settings: { cinematics: true } });

// ---- the camp between an army's halves: each road card, the passing cart
const ROAD = ['market', 'scout', 'pact', 'deserters', 'cardsharp', 'ambush', 'healer', 'temper', 'crown', 'refugees', 'duel', 'storm', 'stranger', 'witch', 'ladyDue', 'refugeesReturn'];
scene('events', 'late', async (page) => {
  for (const kind of ROAD) await step(`event-${kind}`, async () => {
    let json;
    try { json = B.cardRun(kind, kind === 'storm' ? 'beasts' : 'orcs', kind === 'crown' ? 10 : 4); } catch (e) { return console.log(`  (no road card "${kind}")`); }
    await page.evaluate((json) => { localStorage.setItem('legends.run', json); const g = window.__game; g.home.go(() => g.resume()); }, json);
    await sleep(page, 1900);
    if (!(await vis(page, '#events'))) return console.log(`  (the card "${kind}" did not open)`);
    await shot(page, `events-${kind}`);
    const opts = await page.locator('#events .opt:not(:disabled)').count();
    if (opts) { await page.locator('#events .opt:not(:disabled)').first().click(); await sleep(page, 700); await shot(page, `events-${kind}-b`); }
    await page.evaluate(() => { const g = window.__game; g.run.event = undefined; document.getElementById('events').hidden = true; g.refresh(); });
    await shut(page);
  });
});

// ---- the Nemesis War in a run: the taunt's cut-in, the duel's challenge, the duel's HUD and end
scene('duel', 'late', async (page) => {
  await page.evaluate((r) => { localStorage.setItem('legends.run', JSON.stringify(r)); const g = window.__game; g.home.go(() => g.resume()); }, B.nemRun(5));
  for (let i = 0; i < 40 && !(await vis(page, '.tcLayer:not([hidden]) .tcCut')); i++) await sleep(page, 200);
  await shot(page, 'duel-0-taunt', { wait: 300 });
  await sleep(page, 1200);
  await shot(page, 'duel-0-taunt-b', { wait: 0 });
  await page.evaluate(() => window.__game.autoArrange(true));
  for (let i = 0; i < 4 && !(await vis(page, '#duelCard')); i++) { await page.evaluate(() => window.__game.taunts.end()); await sleep(page, 500); }
  // (OWNER-LIST B: the Nemesis War is switched off, `NEMESIS.on` in src/sim/nemesis.ts: no taunt, no duel, until it is on again)
  if (!(await vis(page, '#duelCard'))) return console.log('  (no duel card: the Nemesis War is off, NEMESIS.on)');
  await sleep(page, 600);
  await shot(page, 'duel-1-challenge');
  await step('duel-pick', async () => { await page.locator('#duelCard .omChoice, #duelCard .omPick').nth(1).click(); await sleep(page, 400); await shot(page, 'duel-2-challenge-picked'); });
  await page.locator('#duelCard .omPrimary').click();
  for (const [i, ms] of [600, 1500, 3000, 5000].entries()) { await sleep(page, i ? ms - [600, 1500, 3000, 5000][i - 1] : ms); await shot(page, `duel-3-ring-${i}`, { wait: 0 }); }
  await step('duel-end', async () => {
    await page.evaluate(() => { const g = window.__game; for (const u of g.b.units) if (u.side === 'foe') u.hp = 1; });
    for (let i = 0; i < 60 && !(await page.evaluate(() => window.__game.b.duel?.ended || window.__game.b.phase !== 'fight')); i++) await sleep(page, 250);
    for (const i of [0, 1, 2, 3]) { await sleep(page, 900); await shot(page, `duel-4-end-${i}`, { wait: 0 }); }
    await resultUp(page, 30000).catch(() => {});
    await sleep(page, 1200);
    await shot(page, 'duel-5-result');
  });
}, { extra: { war: B.nemMeta().war }, settings: { quips: true } });

// ---- the Long Road: its start, a stage, the pick of three Boons, a waystone passed, walk on, the loss card
scene('road', 'late', async (page) => {
  await page.locator('#hmRoad').click();
  await sleep(page, 1600);
  await shot(page, 'road-0-page');
  await page.locator('#roadPage .omChoice[data-road="beginning"], #roadPage .omChoice[data-road="waystone"]').first().click();
  await sleep(page, 1500);
  await skipFilm(page);
  await sleep(page, 800);
  await shot(page, 'road-1-party');
  await page.locator('#ptGo').click();
  await sleep(page, 2500);
  await skipFilm(page);
  await sleep(page, 1500);
  await shut(page);
  await shot(page, 'road-2-deploy');
  await step('road-hire', async () => { for (let i = 0; i < 2; i++) { await page.locator('#summon').click(); await sleep(page, 400); } await page.evaluate(() => window.__game.autoArrange(true)); await sleep(page, 700); await shot(page, 'road-2b-hired'); });
  await step('road-boons', async () => {
    await page.evaluate((offer) => { const g = window.__game; g.run.stage = 6; g.run.boons = offer; g.newBattle(); g.offerBoonsWhenClear(); }, ['cinderCollar', 'stormRing', 'mossBell']);
    await sleep(page, 2000);
    await shot(page, 'road-3-boons');
    for (const i of [0, 1, 2]) { await page.locator('#roadBoons .rbCard').nth(i).click(); await sleep(page, 700); await shot(page, `road-4-boon-${i}`); }
    await page.locator('#roadBoons .omPrimary').click();
    await sleep(page, 1200);
    await shot(page, 'road-5-boon-taken');
  });
  await step('road-waystone-win', async () => {
    await page.evaluate(() => { const g = window.__game; g.run.stage = 10; g.newBattle(); g.autoArrange(true); });
    await sleep(page, 1200);
    if (!(await page.evaluate(() => window.__game.b.units.some((u) => u.side === 'hero')))) { for (let i = 0; i < 4; i++) await page.locator('#summon').click().catch(() => {}); await page.evaluate(() => window.__game.autoArrange(true)); await sleep(page, 600); }
    await shot(page, 'road-6-stage10-deploy');
    await startFight(page); await shut(page); await sleep(page, 800);
    await shot(page, 'road-7-stage10-fight');
    await killFoes(page); await resultUp(page); await sleep(page, 1500);
    await shot(page, 'road-8-waystone-card');
    await sleep(page, 2500);
    await shot(page, 'road-8-waystone-card-b');
    await page.locator('#next').click().catch(() => {});
    for (const i of [0, 1, 2]) { await sleep(page, 900); await shot(page, `road-9-walked-on-${i}`, { wait: 0 }); }
    await shut(page);
  });
  await step('road-loss', async () => {
    await page.evaluate(() => { const g = window.__game; g.run.mode = { kind: 'road', leg: 3, from: 2 }; g.run.stage = 7; g.run.cleared = false; g.run.over = true; g.roadEnd(); });
    await sleep(page, 1200);
    await shot(page, 'road-10-loss');
  });
});

// ---- the daily: its start card, its fight, its end
scene('daily', 'late', async (page) => {
  await page.locator('#hmDaily').click();
  await sleep(page, 1500);
  await shot(page, 'daily-0-start');
  await page.locator('.om button', { hasText: 'Fight!' }).first().click();
  await sleep(page, 2500);
  if (await vis(page, '#ptGo')) { await shot(page, 'daily-1-party'); await page.locator('#ptGo').click(); await sleep(page, 2500); }
  await shut(page);
  await shot(page, 'daily-2-deploy');
  await page.evaluate(() => { const g = window.__game; g.run.stage = 10; g.newBattle(); g.autoArrange(true); });
  await sleep(page, 1200);
  if (!(await page.evaluate(() => window.__game.b.units.some((u) => u.side === 'hero')))) { for (let i = 0; i < 4; i++) await page.locator('#summon').click().catch(() => {}); await page.evaluate(() => window.__game.autoArrange(true)); await sleep(page, 600); }
  await shot(page, 'daily-3-boss-deploy');
  await startFight(page); await shut(page); await sleep(page, 1500);
  await shot(page, 'daily-4-boss-fight');
  await killFoes(page);
  await endCards(page, 'daily-5-won');
});

// ---- the Warchief's Muster, if the Council's save opens it
scene('muster', 'late', async (page) => {
  await page.evaluate(() => window.__game.openMuster());
  await sleep(page, 1800);
  await shot(page, 'muster-0');
  if (await vis(page, '#ptGo')) { await page.locator('#ptGo').click(); await sleep(page, 3000); }
  await shut(page);
  await shot(page, 'muster-1-deploy');
  if (await page.evaluate(() => window.__game.run?.mode?.kind !== 'muster')) return console.log('  (the Muster is not open in this save)');
  await page.evaluate(() => window.__game.autoArrange(true));
  await startFight(page); await shut(page); await sleep(page, 1500);
  await shot(page, 'muster-2-fight');
  await killFoes(page); await resultUp(page); await sleep(page, 1500);
  await shot(page, 'muster-3-won');
}, { extra: { war: B.nemMeta().war } });

try {
  for (const [name, s] of Object.entries(SCENES)) {
    if (!want(name)) continue;
    let ctx;
    try {
      const o = await open(W, H, s.kind, s.opts);
      ctx = o.ctx;
      o.page.setDefaultTimeout(5000);
      PAGE = o.page;
      if (CSS) await o.page.addStyleTag({ content: CSS });
      if (TAG) o.page.__size = `${W}-${TAG}`;
      await s.fn(o.page);
    } catch (e) {
      console.log(`FAIL scene ${name}: ${String(e?.message ?? e).split('\n')[0]}`);
      await PAGE?.screenshot({ path: `${process.env.FIXUI_OUT ?? 'out/fix-ui'}/_fail-${name}.png` }).catch(() => {});
    }
    await ctx?.close().catch(() => {});
  }
} finally {
  await finish(`battle-${W}${only.length ? '-' + only.join('+') : ''}`);
}
