// FIX-SAVES 3 (docs/notes/fix-saves.md): the storage gone wrong under the game, on the built page:
//   full-last-wave   the storage full as an army's last wave is won: loaded again, the clear and its pay are there, or the wave is still to fight
//   full-log         full but for the device's own log of stops: the keep takes the log's room and is saved
//   full-freed       full, then room made: what was done meanwhile is kept
//   refused          every write refused from the first: the game starts, says so once, and a wave plays to its end
//   none             the storage out of reach altogether: the same
//   cut-keep, cut-run, cut-rest   a save cut off half written: the keep's, the run's, every other key's at once
//   version-forward, version-back   (with FROM=<folder of another version's build>) a run begun under one version, carried on under the other
//   newer-start      a keep and a run written by a later version: nothing loaded or written, the card, and every text byte for byte as it was
//   newer-code       such a keep in a save code: refused before anything is written, the keep here played on
//   newer-unnumbered a later version's keep with no number to say so (a version from before 0.804.0): what this one drops of it
//
//   npm run web && node tools/fix-saves/storage.mjs [--only name] [--size 360]      (ROOT=<folder> for another build)
import { existsSync } from 'node:fs';
import { serve, launch, phone, SAVES } from '../fix-fingers/lib.mjs';
import { ready, clearCards, openSaveSettings } from './lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ONLY = opt('--only', '');
const W = Number(opt('--size', '360'));
const server = serve(process.env.ROOT || 'out/web');
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();
let bad = 0;

/** An army's run begun at a wave with five hired and set out. */
async function begin(p, army, stage) {
  await p.page.evaluate(([army, stage]) => { const g = window.__game; const r = JSON.parse(JSON.stringify(g.run)); Object.assign(r, { seed: 1001, mode: { kind: 'army', army }, stage, gold: 900 }); g.home.go(() => g.startRun(r)); }, [army, stage]);
  await p.wait(1500);
  await p.page.evaluate(() => { for (let i = 0; i < 5; i++) document.getElementById('summon').click(); window.__game.autoArrange(true); document.getElementById('bossCard')?.click(); });
  await p.wait(600);
}
/** Win the wave through the game's own flow: every foe at a touch of death. True once its card is up. */
const win = (p) => p.page.evaluate(async () => {
  const g = window.__game;
  for (let i = 0; i < 400; i++) {
    if (g.intro) document.getElementById('bossCard')?.click();
    if (g.b.phase === 'deploy') document.getElementById('fight').click();
    if (g.b.phase === 'fight') for (const u of g.b.units) { if (u.side === 'foe' && u.alive) u.hp = Math.min(u.hp, 1); else if (u.side === 'hero') u.hp = u.maxHp; }
    document.querySelector('.csSkip, .efSkip, #cutscene .pmSkip')?.click();
    if (g.b.phase === 'won' && g.settled) return true;
    await new Promise((r) => setTimeout(r, 120));
  }
  return `${g.b.phase} at ${g.b.t}`;
});
/** Fill the storage to its last byte, under keys of another game's. */
const fill = (p) => p.page.evaluate(() => { let n = 0; for (let size = 1 << 20; size >= 1; ) { try { localStorage.setItem(`other.${n}`, 'x'.repeat(size)); n++; } catch { size = Math.floor(size / 2); } } return n; });
const empty = (p) => p.page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('other.')) localStorage.removeItem(k); });
const keep = (p) => p.page.evaluate(() => { const m = window.__game.meta; return { crowns: m.crowns, stones: m.stones, clears: m.armies.undead?.clears ?? 0, stash: m.stash?.length ?? 0, xp: Object.values(m.xp).reduce((a, b) => a + b, 0) }; });
const runNow = (p) => p.page.evaluate(() => { const r = JSON.parse(localStorage.getItem('legends.run') ?? 'null'); return r && { army: r.mode?.army, stage: r.stage, over: !!r.over, cleared: !!r.cleared }; });
/** What the "progress may not be kept here" card said as the game loaded, if it came up. */
const reload = async (p) => { await p.page.goto('about:blank'); await p.page.goto(base); return start(p); };
/** Wait for the start; the card that holds it up ("may not be kept here") is read and closed, as a player does. */
async function start(p, title = false) {
  let said = '';
  for (let i = 0; i < 150; i++) {
    const s = await p.page.evaluate(() => {
      if (window.__game?.home && typeof window.__game?.meta?.crowns === 'number') return { up: true };
      // (the opening tale's Begin: a new keep)
      if ([...document.querySelectorAll('button')].some((b) => /^begin$/i.test(b.textContent.trim()) && b.getBoundingClientRect().height > 0)) return { title: true };
      const v = [...document.querySelectorAll('.omVeil')].pop();
      if (!v) return {};
      const t = v.querySelector('.omTitle, h2')?.textContent ?? v.id;
      [...v.querySelectorAll('button')].find((b) => /close|begin afresh|carry on/i.test(b.textContent))?.click();
      return { said: t };
    }).catch(() => ({}));
    if (s.said && !said.includes(s.said)) said += `${said ? ', then ' : ''}${s.said}`;
    if (s.up) break;
    if (title && s.title) return said;
    await p.wait(300);
  }
  await ready(p.page);
  return said;
}
const cards = (p) => p.page.evaluate(() => [...document.querySelectorAll('.omVeil')].map((v) => v.id));

const CASES = {
  'full-last-wave': { async play(p) {
    await begin(p, 'undead', 15);
    const was = await keep(p);
    await fill(p);
    const won = await win(p);
    if (won !== true) return `the last wave was not won (${won}; the case proves nothing)`;
    await p.wait(1500);
    const now = await keep(p);
    if (now.clears !== was.clears + 1) return `the clear was not counted in memory (${JSON.stringify([was, now])}; the case proves nothing)`;
    const run = await runNow(p);
    const said = await reload(p);
    if (/may not be kept/i.test(said)) return `loaded with the storage full, the game says "${said}"`;
    const after = await keep(p);
    console.log(`  before ${JSON.stringify(was)}; won ${JSON.stringify(now)}; loaded again ${JSON.stringify(after)}; the run kept ${JSON.stringify(run)}`);
    if (after.clears === now.clears && after.crowns >= now.crowns) return;
    if (run && !run.over && !run.cleared && run.stage === 15) return;
    return 'the clear and its pay are gone, and the run with them';
  } },
  'full-log': { async play(p) {
    await p.page.evaluate(() => localStorage.setItem('legends.diag', JSON.stringify(Array.from({ length: 20 }, (_, i) => ({ at: 1e12 + i, ms: 900, phase: 'fight', v: '0', doing: 'the next board built '.repeat(8) })))));
    await begin(p, 'orcs', 1);
    await fill(p);
    const won = await win(p);
    if (won !== true) return `the wave was not won (${won}; the case proves nothing)`;
    await p.wait(1500);
    const now = await keep(p);
    await reload(p);
    const after = await keep(p);
    if (after.xp < now.xp || after.crowns < now.crowns) return `lost: ${JSON.stringify(now)} came back ${JSON.stringify(after)}`;
  } },
  'full-freed': { async play(p) {
    await begin(p, 'orcs', 1);
    await fill(p);
    if ((await win(p)) !== true) return 'the wave was not won (the case proves nothing)';
    await p.wait(2500);
    if (!(await cards(p)).includes('saveTrouble')) return `the player was not told (cards: ${await cards(p)})`;
    const now = await keep(p);
    await empty(p);
    await p.page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await reload(p);
    const after = await keep(p);
    if (after.xp < now.xp || after.crowns < now.crowns) return `lost: ${JSON.stringify(now)} came back ${JSON.stringify(after)}`;
  } },
  refused: { init: () => { Storage.prototype.setItem = function () { throw new DOMException('refused', 'SecurityError'); }; }, play: noStorage },
  none: { init: () => { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('The operation is insecure.', 'SecurityError'); }, configurable: true }); }, bare: true, async play(p) {
    // (a storage out of reach holds no save: the title as a new player meets it, then, before the game, the card)
    for (let i = 0; i < 60 && !/may not be kept/i.test(p.said); i++) {
      p.said += await p.page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((b) => /^(begin|skip.*)$/i.test(b.textContent.trim()) && b.getBoundingClientRect().height > 0); const t = [...document.querySelectorAll('.omVeil .omTitle, .omVeil h2')].map((e) => e.textContent).join(', '); if (!/not be kept/i.test(t)) b?.click(); return t; });
      await p.wait(500);
    }
    if (!/may not be kept/i.test(p.said)) return `the player was not told (${p.said || 'no card'})`;
  } },
  'cut-keep': { tale: true, cut: ['legends.meta'], async play(p, was) {
    if (!/could not be read/i.test(p.said)) return `the player was not told (${p.said || 'no card'})`;
    const s = await p.page.evaluate(() => ({ aside: localStorage.getItem('legends.meta.unreadable') }));
    if (s.aside !== was['legends.meta']) return `the cut keep was not kept aside whole (${s.aside?.length} of ${was['legends.meta'].length})`;
  } },
  'cut-run': { cut: ['legends.run'], async play(p, was) {
    const s = await p.page.evaluate(() => ({ aside: localStorage.getItem('legends.run.unreadable'), crowns: window.__game.meta.crowns }));
    if (s.aside !== was['legends.run']) return 'the cut run was not kept aside whole';
    if (s.crowns !== JSON.parse(was['legends.meta']).crowns) return `the keep's crowns read ${s.crowns}`;
  } },
  'cut-rest': { cut: null, async play(p, was) {
    const crowns = await p.page.evaluate(() => window.__game.meta.crowns);
    if (crowns !== JSON.parse(was['legends.meta']).crowns) return `the keep's crowns read ${crowns}`;
    for (const t of ['battle', 'heroes', 'recruit', 'spells', 'castle']) { await p.page.evaluate((t) => window.__game.home.show(t), t); await p.wait(700); }
    await p.page.evaluate(() => window.__game.home.openQuests('board'));
    await p.wait(700);
    await clearCards(p.page);
    await begin(p, 'orcs', 1);
    if ((await win(p)) !== true) return 'a wave would not play to its end';
  } },
  'newer-start': { newer: 99, held: true, async play(p, was) {
    const now = () => p.page.evaluate(() => ({ store: { ...localStorage }, card: document.querySelector('#newerSave .omTitle')?.textContent, buttons: [...document.querySelectorAll('#newerSave button')].map((b) => b.textContent.trim()), home: !!window.__game?.home }));
    let s = await now();
    if (!s.card) return 'the card did not come up';
    await p.page.screenshot({ path: `out/fix-saves/newer-start-${W}.png` });
    // (every way a player has of getting rid of it, and the page put away)
    for (const way of ['Escape', 'Back', 'veil', 'hide', 'copy']) {
      if (way === 'Escape') await p.page.keyboard.press('Escape');
      if (way === 'Back') await p.page.evaluate(() => window.__phoneBack?.());
      if (way === 'veil') await p.fingers.tap({ x: 20, y: 20 });
      if (way === 'hide') await p.page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pagehide')); });
      if (way === 'copy') { await p.page.evaluate(() => document.querySelector('#newerSave .omChoice').click()); await p.wait(800); if (!(await p.page.evaluate(() => /^LOTK/.test(document.querySelector('#saveCodeCopy textarea')?.value ?? '')))) return 'Copy save code gave no code'; await p.page.evaluate(() => document.querySelector('#saveCodeCopy .omBack').click()); }
      await p.wait(500);
      s = await now();
      if (!s.card || s.home) return `after ${way}: ${JSON.stringify({ card: s.card, home: s.home })}`;
    }
    for (const k of ['legends.meta', 'legends.run']) if (s.store[k] !== was[k]) return `${k} was changed`;
  } },
  'newer-code': { async play(p) {
    const code = await p.page.evaluate(() => { const m = JSON.parse(localStorage.getItem('legends.meta')); m.format = 99; m.unlocked.push('futurehero'); const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, keys: { 'legends.meta': JSON.stringify(m) } })); let s = ''; for (const b of bytes) s += String.fromCharCode(b); return `LOTK0${btoa(s)}`; });
    const was = await p.page.evaluate(() => localStorage.getItem('legends.meta'));
    await openSaveSettings(p.page);
    await p.page.evaluate(() => [...document.querySelectorAll('#settingsBody button')].find((b) => /load/i.test(b.textContent)).click());
    await p.wait(500);
    await p.page.evaluate((code) => { document.querySelector('#saveCodeLoad textarea').value = code; document.querySelector('#saveCodeLoad .omPrimary').click(); }, code);
    await p.wait(900);
    const s = await p.page.evaluate(() => ({ card: document.querySelector('#newerSave .omTitle')?.textContent, confirm: !!document.querySelector('#saveCodeConfirm'), stay: document.querySelector('#newerSave .omBack')?.textContent.trim() }));
    if (!s.card || s.confirm) return JSON.stringify(s);
    await p.page.screenshot({ path: `out/fix-saves/newer-code-${W}.png` });
    await p.page.evaluate(() => document.querySelector('#newerSave .omBack').click());
    await p.wait(500);
    await p.page.evaluate(() => document.querySelector('#saveCodeLoad .omBack')?.click());
    if (await p.page.evaluate(() => !!document.querySelector('#newerSave'))) return 'the card would not close';
    if ((await p.page.evaluate(() => localStorage.getItem('legends.meta'))) !== was) return 'the keep here was changed';
    await p.page.evaluate(() => { window.__game.meta.crowns += 5; });
    await reload(p);
    if ((await p.page.evaluate(() => window.__game.meta.crowns)) !== JSON.parse(was).crowns + 5) return 'the keep here no longer saves';
  } },
  'newer-unnumbered': { newer: 0, async play(p) {
    await p.page.evaluate(() => { window.__game.meta.crowns += 1; });
    await begin(p, 'orcs', 1);
    if ((await win(p)) !== true) return 'a wave would not play to its end';
    await p.wait(1200);
    const m = await p.page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta')));
    const lost = [];
    if (!m.unlocked.includes('futurehero')) lost.push('the hero');
    if (m.xp.futurehero !== 900) lost.push('its XP');
    if (m.shards.futurehero !== 12) lost.push('its shards');
    if (m.castle.futureforge !== 4) lost.push('the building');
    if (m.armies.futurearmy?.clears !== 2) lost.push('the army\'s record');
    if (m.futureField?.x !== 1) lost.push('the new field');
    console.log(`  a later version's keep, played and saved by this one, loses: ${lost.join(', ') || 'nothing'}`);
  } },
};
// (`FROM=<folder>`: another version's build; a wave won and a second deploy laid under one, carried on under the other)
if (process.env.FROM) for (const [name, back] of [['version-forward', false], ['version-back', true]]) CASES[name] = { other: !back, async play(p) {
  await begin(p, 'orcs', 1);
  if ((await win(p)) !== true) return 'the wave was not won (the case proves nothing)';
  await p.page.evaluate(async () => { const g = window.__game; for (let i = 0; i < 80 && g.b.phase !== 'deploy'; i++) { if (g.passing) g.passOn(); else document.getElementById('next')?.click(); await new Promise((ok) => setTimeout(ok, 250)); } });
  const whole = () => p.page.evaluate(() => { const g = window.__game; return { v: document.body.textContent.match(/Version [\d.]+/)?.[0], meta: JSON.parse(JSON.stringify(g.meta)), run: JSON.parse(localStorage.getItem('legends.run')) }; });
  await p.page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const a = await whole();
  if (a.run?.stage !== 2) return `the run stands at wave ${a.run?.stage} (the case proves nothing)`;
  if (back) await under(p, process.env.FROM); else await p.context.unroute('**/*');
  await reload(p);
  const b = await whole();
  const off = [];
  const walk = (x, y, at) => { if (off.length > 12) return; if (x && y && typeof x === 'object' && typeof y === 'object') { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], `${at}.${k}`); } else if (x !== y) off.push(`${at}: ${JSON.stringify(x)} to ${JSON.stringify(y)}`); };
  walk(a.meta, b.meta, 'keep'); walk(a.run, b.run, 'run');
  console.log(`  ${name}: ${off.length ? `changed: ${off.join('; ')}` : 'keep and run the same to the last field'}`);
  if (b.meta.crowns < a.meta.crowns || b.run?.stage !== 2 || b.run.gold !== a.run.gold || b.run.roster.length !== a.run.roster.length) return 'the run or the keep came back short';
  await p.page.evaluate(() => window.__game.home.go(window.__game.home.hooks.onContinue));
  await p.wait(1500);
  if ((await win(p)) !== true) return 'the next wave would not play to its end';
} };
/** The page's files from another build's folder. */
async function under(p, root) {
  await p.context.route('**/*', (r) => { const f = `${root}/${decodeURIComponent(new URL(r.request().url()).pathname).slice(1) || 'index.html'}`; return existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); });
}
async function noStorage(p) {
  if (await p.page.evaluate(() => /Could not start/.test(document.querySelector('#loading')?.textContent ?? ''))) return 'the game did not start';
  const told = await p.page.evaluate(() => window.__seen ?? []);
  await p.page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^skip/i.test(x.textContent.trim())); b?.click(); });
  await begin(p, 'orcs', 1);
  if ((await win(p)) !== true) return 'a wave would not play to its end';
  await p.wait(2500);
  const all = [...told, ...(await p.page.evaluate(() => window.__seen ?? []))].filter((c, i, a) => a.indexOf(c) === i);
  if (!p.said && !all.some((c) => /saveTrouble|storage/i.test(c))) return `the player was never told (cards seen: ${all.join(', ')})`;
}

const one = async ([name, c]) => {
  const p = await phone(browser, base, { w: W, h: { 393: 852, 360: 780, 412: 915 }[W], save: c.bare ? null : SAVES.rich() });
  // (every card put up, from the first)
  await p.page.addInitScript(() => { window.__seen = []; new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.classList?.contains('omVeil')) window.__seen.push(n.id); }).observe(document, { childList: true, subtree: true }); });
  let why;
  let was = {};
  try {
    if (c.other) await under(p, process.env.FROM);
    if (c.init) await p.page.addInitScript(c.init);
    await p.page.goto(base);
    p.said = await start(p, !!c.bare);
    if ('cut' in c || 'newer' in c) {
      // (a run in progress and every small key the game keeps, then the storage as a phone cut off in the middle of a write leaves it)
      await begin(p, 'orcs', 2);
      await p.page.evaluate(() => { for (const k of ['legends.notices', 'legends.heroStatues', 'legends.tableRanks', 'legends.boardStamps', 'legends.roadStones', 'legends.road', 'legends.questRun', 'legends.purchases', 'legends.diag', 'legends.tips', 'legends.updatesSeen', 'legends.settings', 'lotf-achievements-seen']) if (localStorage.getItem(k) === null) localStorage.setItem(k, '{"a":[1,2,3],"b":{"c":"some text"}}'); });
      await p.page.goto('about:blank');
      const q = await p.context.newPage();
      await q.route('**/*', (r) => r.fulfill({ body: '<p>', contentType: 'text/html' }));
      await q.goto(base);
      was = await q.evaluate(([cut, newer]) => {
        if (newer !== null) {
          const m = JSON.parse(localStorage.getItem('legends.meta'));
          m.unlocked.push('futurehero'); m.xp.futurehero = 900; m.shards.futurehero = 12; m.party[4] = 'futurehero'; m.castle.futureforge = 4;
          m.armies.futurearmy = { waves: 15, best: 15, won: 30, clears: 2, stars: {}, met: {} }; m.futureField = { x: 1 };
          if (newer) m.format = newer;
          else delete m.format;
          localStorage.setItem('legends.meta', JSON.stringify(m));
          const r = JSON.parse(localStorage.getItem('legends.run'));
          r.mode = { kind: 'army', army: 'futurearmy' }; r.roster.push({ id: 900, kind: 'futurehero', grade: 2, paid: 30 }); r.relics = [...(r.relics ?? []), 'futureBoon'];
          localStorage.setItem('legends.run', JSON.stringify(r));
        } else for (const k of Object.keys(localStorage)) if (cut ? cut.includes(k) : k !== 'legends.meta' && k !== 'legends.run') { const v = localStorage.getItem(k); localStorage.setItem(k, v.slice(0, Math.ceil(v.length / 2))); }
        return { ...localStorage };
      }, [c.cut ?? null, 'newer' in c ? c.newer : null]);
      await q.close();
      await p.page.goto(base);
      if (c.held) await p.wait(6000);
      else p.said = await start(p, !!c.tale);
    }
    why = await c.play(p, was);
    const l = await p.look().catch(() => null);
    const faults = (l?.errors ?? []).filter((e) => !/^console: Failed to load|Access is denied for this document/.test(e));
    if (!why && faults.length) why = `a fault: ${faults.slice(0, 3).join(' | ').slice(0, 500)}`;
  } catch (e) {
    why = `the case did not run: ${String(e).split('\n')[0]}`;
    await p.page.screenshot({ path: `out/fix-saves/storage-${name}.png` }).catch(() => {});
  }
  if (why) bad++;
  console.log(why ? `FAIL ${name}: ${why}` : `PASS ${name}`);
  await p.context.close().catch(() => {});
};
const todo = Object.entries(CASES).filter(([n]) => !ONLY || ONLY.split(',').some((o) => n.includes(o)));
// (three pages at once: a phone's page draws the whole board in software here)
await Promise.all([0, 1, 2].map(async () => { while (todo.length) await one(todo.shift()); }));
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
