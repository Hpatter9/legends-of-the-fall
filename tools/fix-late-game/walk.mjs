// FIX-LATE-GAME (docs/notes/fix-late-game-saves.md): the walk of every page on a late save. Each save of `saves.ts` (the ladder's days and
// the two maxed ones) is put into the built game at a phone's size, and every page and card the home screen reaches is opened, pictured
// and read: the words on show scanned for what a late save breaks ("undefined", "NaN", "0 of 0", a negative countdown), each line of
// words measured against its box, the console and the page's errors kept, the dots and badges on the home screen listed before and after.
//
//   node build.mjs --out out/late-walk
//   node tools/fix-late-game/walk.mjs [--save day30,maxed] [--w 393] [--only king,quests] [--dump] [--root out/late-walk]
//
// Pictures and a report go to out/fix-late-game/<save>-<width>/ (report.json; `--sum` prints every report there, grouped).
// The scan is a net, not the judge: look at the pictures.
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { chromiumPath, playwright } from '../lib/browser.mjs';
import { loadSaves } from './build.mjs';

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const ROOT = opt('--root', 'out/late-walk');
const OUT = opt('--out', 'out/fix-late-game');
const W = Number(opt('--w', 393));
const H = { 393: 852, 360: 780, 412: 915 }[W] ?? 852;
const ONLY = opt('--only', '').split(',').filter(Boolean);
/** The longest one scene may take (`--limit` seconds). */
const LIMIT = 1000 * Number(opt('--limit', '150'));
const DUMP = args.includes('--dump');

/* ------------------------------------------------------------------------------------------------ the report of every walk so far */
if (args.includes('--sum')) {
  const seen = new Map();
  for (const dir of readdirSync(OUT)) {
   if (!existsSync(`${OUT}/${dir}`) || !statSync(`${OUT}/${dir}`).isDirectory()) continue;
   for (const f of readdirSync(`${OUT}/${dir}`).filter((x) => /^report.*\.json$/.test(x))) {
    const r = JSON.parse(readFileSync(`${OUT}/${dir}/${f}`, 'utf8'));
    for (const s of r.shots) for (const h of s.hits) {
      const key = `${h[0]}|${h[1]}|${String(h[2]).replace(/\d+/g, '#')}`;
      const e = seen.get(key) ?? seen.set(key, { hit: h, at: [] }).get(key);
      e.at.push(`${dir}/${s.name}`);
    }
    for (const e of r.errors) console.log(`ERROR ${dir}: ${e}`);
    for (const e of r.fails) console.log(`FAIL  ${dir}: ${e}`);
    if (r.dots?.after.length) console.log(`DOTS  ${dir}: before [${r.dots.before.join(', ')}]  after [${r.dots.after.join(', ')}]`);
   }
  }
  for (const { hit, at } of [...seen.values()].sort((a, b) => a.hit[0].localeCompare(b.hit[0]))) console.log(`${hit[0].padEnd(9)} ${hit[1]}  "${hit[2]}"  x${at.length}  ${at.slice(0, 3).join(' ')}`);
  process.exit(0);
}

const S = await loadSaves();
const SAVES = {
  ...Object.fromEntries(S.DAYS.map((d) => [`day${d}`, () => S.ladder(d)])),
  maxed: () => S.maxed(),
  rich: () => S.maxed(999_999_999, 999_999),
  // (the maxed save with the Long Road walked twelve laps: stage 1,117, its hundred and eleventh waystone)
  far: () => S.far(),
};
const which = opt('--save', Object.keys(SAVES).filter((n) => n !== 'far').join(',')).split(',');

const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', json: 'application/json', opus: 'audio/ogg', webmanifest: 'application/manifest+json' };
const server = await new Promise((ok) => {
  const s = createServer((q, r) => {
    let path = `${ROOT}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
    if (existsSync(path) && statSync(path).isDirectory()) path += '/index.html';
    if (!existsSync(path)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': types[path.split('.').pop()] || 'application/octet-stream' });
    r.end(readFileSync(path));
  }).listen(0, () => ok(s));
});
const base = `http://localhost:${server.address().port}/`;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

/** The moment every save is "today" at: the saves' own day (`TODAY`), six in the evening (past every quest place's wait). */
const NOW = new Date(Date.UTC(2026, 11, 21, 18, 0));
const TIPS = ['home', 'deploy', 'fight', 'mana', 'skill', 'ult', 'summon', 'crowns', 'talents', 'castle', 'spellbook', 'stash', 'equipment', 'recycle', 'retry', 'autoReplay'];

/* ------------------------------------------------------------------------------------------------ the scan, run in the page */
/** What the words on show hold that a late save breaks, and each line of words measured against its box. A list of [kind, element, words]. */
function scanPage() {
  const vw = innerWidth, vh = innerHeight;
  const out = [];
  const name = (e) => {
    let s = e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
    const p = e.parentElement;
    if (p && p !== document.body) s = (p.id ? '#' + p.id : typeof p.className === 'string' && p.className ? '.' + p.className.trim().split(/\s+/)[0] : p.tagName.toLowerCase()) + ' > ' + s;
    return s;
  };
  const seen = (e) => {
    if (!e.isConnected || (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }))) return false;
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
  };
  /** Whether the element is the top thing at its middle (what lies under a veil is not on show). */
  const onTop = (e) => {
    const r = e.getBoundingClientRect();
    const x = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(vh - 1, Math.max(0, r.top + r.height / 2));
    const t = document.elementFromPoint(x, y);
    return !t || e.contains(t) || t.contains(e);
  };
  const BAD = /\bundefined\b|\bNaN\b|\bnull\b|Infinity|\[object|\b0 of 0\b|\b0 ?\/ ?0\b|(^|[\s(])-\d+ ?(d|h|m|s|min|days?|hours?)\b|\bin -\d/;
  for (const e of document.querySelectorAll('body *')) {
    if (e.tagName === 'SCRIPT' || e.tagName === 'STYLE') continue;
    const own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
    const label = e.getAttribute('aria-label') ?? e.getAttribute('title') ?? '';
    if (!own && !label) continue;
    if (!seen(e) || !onTop(e)) continue;
    if (BAD.test(own)) out.push(['bad-word', name(e), own.slice(0, 90)]);
    if (label && BAD.test(label)) out.push(['bad-label', name(e), label.slice(0, 90)]);
    if (!own) continue;
    const cs = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    // (the words' own box: where the glyphs are laid, whatever the element's box says)
    const range = document.createRange();
    range.selectNodeContents(e);
    const t = range.getBoundingClientRect();
    if (/hidden|clip/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 1) out.push([cs.textOverflow === 'ellipsis' ? 'ellipsis' : 'clip-x', name(e), `${e.scrollWidth}>${e.clientWidth} ${own.slice(0, 60)}`]);
    else if (t.width > r.width + 2 && cs.display !== 'inline' && cs.whiteSpace.includes('nowrap')) out.push(['spill-x', name(e), `${Math.round(t.width)}>${Math.round(r.width)} ${own.slice(0, 60)}`]);
    if (/hidden|clip/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 3 && !/\d/.test(cs.webkitLineClamp ?? '')) out.push(['clip-y', name(e), `${e.scrollHeight}>${e.clientHeight} ${own.slice(0, 60)}`]);
    // (off the screen's sides, unless a scroller or a panned map holds it)
    if (t.right > vw + 2 || t.left < -2) {
      let p = e.parentElement, held = false;
      for (; p && p !== document.body; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) { held = true; break; }
      if (!held) out.push(['off-x', name(e), `${Math.round(t.left)}..${Math.round(t.right)} ${own.slice(0, 60)}`]);
    }
    // (a box of its own that its neighbour's words run into: a chip's number over the next chip)
    const big = own.match(/\d[\d,. ]{6,}\d/);
    if (big) out.push(['big-num', name(e), `${Math.round(r.width)}px ${own.slice(0, 60)}`]);
  }
  // (a list on show with nothing in it and no word)
  for (const e of document.querySelectorAll('.omBody, #hmSubBody, [class*=List], [class*=Grid], ul')) {
    if (!seen(e) || !onTop(e)) continue;
    if (!e.children.length && !(e.textContent ?? '').trim()) out.push(['empty', name(e), `${Math.round(e.getBoundingClientRect().height)}px tall`]);
  }
  const uniq = new Map();
  for (const o of out) uniq.set(o.join('|'), o);
  return [...uniq.values()];
}
/** The dots, badges and "New" marks on show on the home screen. */
function dotsOnPage() {
  const out = [];
  for (const e of document.querySelectorAll('#home *')) {
    const c = typeof e.className === 'string' ? e.className : '';
    const mark = /(^|[\s-])(dot|pip|badge|new|alert|bang|due|glow|ready|waiting|shop|caravan|quest|hasNews|qbadge)(\s|$)/i.test(c) || e.hasAttribute('data-dot') || e.hasAttribute('data-new') || /^(!|New|NEW)$/.test((e.textContent ?? '').trim());
    if (!mark || !e.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const r = e.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) out.push(`${e.id ? '#' + e.id : ''}.${c.trim().split(/\s+/).join('.')}${e.parentElement?.id ? ' in #' + e.parentElement.id : ''} "${(e.textContent ?? '').trim().slice(0, 16)}"`);
  }
  return [...new Set(out)];
}

/* ------------------------------------------------------------------------------------------------ a walk's page */
async function openSave(name, extraStore = {}) {
  const dir = `${OUT}/${name}-${W}`;
  if (!ONLY.length) rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, timezoneId: 'UTC', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const w = { name, dir, ctx, page, shots: [], errors: [], fails: [], dots: null, n: 0 };
  page.on('pageerror', (e) => w.errors.push(`pageerror @${w.at ?? ''}: ${e.message} ${(e.stack ?? '').split('\n').slice(1, 3).join(' ')}`));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|net::ERR|GL Driver|WebGL/.test(m.text()) && w.errors.push(`console @${w.at ?? ''}: ${m.text().slice(0, 400)}`));
  page.on('requestfailed', (r) => !/\.opus$/.test(r.url()) && w.errors.push(`request failed @${w.at ?? ''}: ${r.url().replace(base, '')}`));
  page.on('response', (r) => r.status() === 404 && w.errors.push(`404 @${w.at ?? ''}: ${r.url().replace(base, '')}`));
  await page.clock.setFixedTime(NOW);
  const meta = SAVES[name]();
  w.meta = meta;
  await page.addInitScript(([m, tips, store]) => {
    if (sessionStorage.getItem('late-set')) return;
    sessionStorage.setItem('late-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(m));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.tips', JSON.stringify(tips));
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false, speed: 1, ruler: 'iron_stag', rulerPicked: true }));
    for (const [k, v] of Object.entries(store)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, [meta, TIPS, extraStore]);
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1800);
  return w;
}
const wait = (w, ms) => w.page.waitForTimeout(ms);
const ev = (w, fn, arg) => w.page.evaluate(fn, arg);
/** A picture and a scan, under `name`. */
async function shot(w, name, { ms = 450, scan = true } = {}) {
  await wait(w, ms);
  const file = `${w.scene ?? '00'}${String(++w.n).padStart(2, '0')}-${name}`;
  w.at = name;
  await w.page.screenshot({ path: `${w.dir}/${file}.png` }).catch((e) => w.fails.push(`${name}: no picture (${e.message.split('\n')[0]})`));
  const hits = scan ? await ev(w, scanPage).catch(() => []) : [];
  w.shots.push({ name: file, hits });
  const loud = hits.filter((h) => !/big-num|ellipsis/.test(h[0]));
  console.log(`  ${file}${loud.length ? '  ' + loud.map((h) => `[${h[0]} ${h[1]} "${h[2]}"]`).join(' ') : ''}`);
  return hits;
}
/** The words on show in the topmost card or page, for the log (what a card says when everything is done). */
const words = (w, sel) => ev(w, (sel) => { const e = [...document.querySelectorAll(sel)].filter((x) => x.checkVisibility?.()).pop(); return (e?.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 700); }, sel);
/** The buttons on show (with --dump), to find the way. */
async function dump(w, sel = 'body') {
  if (!DUMP) return;
  console.log(await ev(w, (sel) => [...document.querySelectorAll(sel + ' button, ' + sel + ' [role=button], ' + sel + ' [data-tab]')].filter((e) => e.checkVisibility?.()).map((e) => { const r = e.getBoundingClientRect(); return `    ${e.tagName}#${e.id}.${String(e.className).replace(/\s+/g, '.')} "${(e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)}" ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}${e.disabled ? ' DISABLED' : ''}`; }).join('\n'), sel));
}
/** Every card a moment raises sent away (a notice, a tutorial, a reveal). Returns the words of each, for the log. */
async function clear(w, rounds = 30, keep = null) {
  const said = [];
  for (let i = 0, quiet = 0; i < rounds && quiet < 3; i++) {
    const had = await ev(w, (keep) => {
      if (document.getElementById('tipSkip')?.offsetParent) return document.getElementById('tipSkip').click(), 'tip';
      const card = [...document.querySelectorAll('#tutorialCard, #gateSettled, .omVeil, .om')].filter((e) => e.checkVisibility?.() && (e.offsetParent || getComputedStyle(e).position === 'fixed')).pop();
      if (!card) return null;
      // (the page being walked is not a notice: it stays)
      if (keep && (card.matches(keep) || card.querySelector(keep) || card.closest(keep))) return null;
      const btns = [...card.querySelectorAll('button')].filter((b) => b.offsetParent && !b.disabled);
      const b = btns.find((x) => /^(Close|Got it|Skip|Later|Not now|Continue|OK|Done|‹ Back)$/.test(x.textContent?.trim() ?? '')) ?? btns.find((x) => x.classList.contains('omPrimary')) ?? btns.find((x) => x.classList.contains('omBack'));
      const text = (card.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 160);
      b?.click();
      return b ? text : null;
    }, keep);
    if (had) said.push(had);
    quiet = had ? 0 : quiet + 1;
    await wait(w, 350);
  }
  return said;
}
/** The topmost card or page shut. */
async function shut(w) {
  await ev(w, () => {
    const v = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter((e) => e.checkVisibility?.()).pop();
    const b = v && [...v.querySelectorAll('button')].find((x) => /^(Close|‹ Back|Got it|Done)$/.test(x.textContent?.trim() ?? ''));
    if (b) return b.click();
    (v?.querySelector('.omBack') ?? v?.querySelector('.omPrimary'))?.click();
  });
  await wait(w, 350);
}
/** Back on the home screen's first page, everything shut. */
async function home(w) {
  for (let i = 0; i < 6; i++) {
    const up = await ev(w, () => [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].some((e) => e.checkVisibility?.()));
    if (!up) break;
    await shut(w);
  }
  await ev(w, () => {
    const g = window.__game;
    document.querySelector('#stall .hsBack')?.click();
    for (const id of ['settings', 'gacha', 'party']) { const e = document.getElementById(id); if (e && !e.hidden) (e.querySelector('.setBack, #gachaClose, #ptBack') ?? e.querySelector('button'))?.click(); }
    if (!document.getElementById('hmSub').hidden) document.getElementById('hmSubBack').click();
    g.home.closeSheet?.();
    g.home.open();
    g.home.show('battle');
  }).catch(() => {});
  await wait(w, 500);
  await clear(w, 6);
}
/** A real tap at an element's middle; false when it is not on show. */
async function tap(w, sel, nth = 0) {
  const l = w.page.locator(sel).nth(nth);
  if (!(await l.count()) || !(await l.isVisible().catch(() => false))) return false;
  await l.scrollIntoViewIfNeeded().catch(() => {});
  const b = await l.boundingBox();
  if (!b) return false;
  await w.page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await wait(w, 500);
  return true;
}
/** The topmost scroller on show moved to its foot; true when it moved. */
const toFoot = (w, scope = 'body') => ev(w, (scope) => {
  const e = [...document.querySelectorAll(scope + ' *')].filter((x) => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 8 && x.checkVisibility?.()).pop();
  if (!e) return false;
  const at = e.scrollTop;
  e.scrollTop = e.scrollHeight;
  return e.scrollTop > at + 4;
}, scope);
const say = (label, text) => console.log(`    ${label}: ${text}`);

/* ------------------------------------------------------------------------------------------------ the scenes */
const SCENES = {
  /** The Overlook: what the camp says and shows as the save opens. */
  async overlook(w) {
    await shot(w, 'overlook-as-opened', { ms: 200 });
    const said = await clear(w);
    for (const s of said) say('told on load', s);
    w.told = said;
    w.dots = { before: await ev(w, dotsOnPage), after: [] };
    await shot(w, 'overlook');
    say('top bar', await words(w, '#hmTop'));
    await dump(w, '#home');
  },
  async daily(w) {
    if (!(await tap(w, '#hmDaily'))) return w.fails.push('daily: no #hmDaily');
    await wait(w, 600);
    await shot(w, 'daily-card');
    say('daily', await words(w, '.omVeil'));
    await dump(w, '.omVeil');
    await shut(w);
  },
  async road(w) {
    if (!(await tap(w, '#hmRoad'))) return w.fails.push('road: no #hmRoad');
    await wait(w, 1500);
    for (const s of await clear(w, 6, '#roadPage')) say('road told', s);
    await shot(w, 'road');
    say('road', await words(w, '#roadPage, .omVeil'));
    await dump(w, '#roadPage');
    // (the map panned towards the furthest, then pinched out)
    const m = await w.page.locator('#roadPage .roadMap, #roadPage canvas').first().boundingBox().catch(() => null);
    if (m) {
      for (let i = 0; i < 3; i++) {
        await w.page.mouse.move(m.x + m.width / 2, m.y + m.height * 0.25);
        await w.page.mouse.down();
        await w.page.mouse.move(m.x + m.width / 2, m.y + m.height * 0.95, { steps: 6 });
        await w.page.mouse.up();
      }
      await shot(w, 'road-panned-up');
      await w.page.mouse.wheel(0, 900);
      await shot(w, 'road-pinched-out', { ms: 700 });
    }
  },
  async chests(w) {
    const n = await w.page.locator('.csStash .csChest').count();
    say('stash', `${n} chests; ${await words(w, '.csStash')}`);
    if (!n) return shot(w, 'chests-none');
    await tap(w, '.csStash .csChest');
    await wait(w, 3200);
    await w.page.touchscreen.tap(W / 2, H / 2);
    await wait(w, 2800);
    await shot(w, 'chest-opened');
    say('chest', await words(w, '.chestCard, #chestCard, .omVeil, [class*=chest]'));
    await dump(w, 'body > :not(#home):not(#app)');
    for (let i = 0; i < 6 && !(await w.page.locator('.chestGo').count()); i++) { await w.page.touchscreen.tap(W / 2, H / 2); await wait(w, 1200); }
    await w.page.locator('.chestGo').first().click().catch(() => {});
    await wait(w, 800);
    await clear(w, 6);
    if (await w.page.locator('.csAll').count()) {
      await tap(w, '.csAll');
      for (let i = 0; i < 10 && !(await w.page.locator('.chestGo').count()); i++) { await w.page.touchscreen.tap(W / 2, H / 2); await wait(w, 1500); }
      await wait(w, 1200);
      await shot(w, 'chest-open-all');
      say('open all', await words(w, '.chestCard, #chestCard, .omVeil, [class*=chest]'));
      if (await toFoot(w, 'body')) await shot(w, 'chest-open-all-foot');
      await w.page.locator('.chestGo').first().click().catch(() => {});
      await wait(w, 800);
      await clear(w, 6);
    }
    await shot(w, 'chests-after');
  },
  async armies(w) {
    if (!(await tap(w, '#hmBattle'))) return w.fails.push('armies: no #hmBattle');
    await w.page.waitForSelector('.wtCanvas', { timeout: 20000 }).catch(() => {});
    await w.page.waitForFunction(() => { const t = document.querySelector('.wtRoot')?.table; return t && t.frames > 2 && [...t.pics.values()].every(Boolean); }, null, { timeout: 60000 }).catch(() => {});
    await wait(w, 900);
    for (const s of await clear(w, 8)) say('war room told', s);
    await shot(w, 'war-room');
    await ev(w, () => document.querySelector('.wtRoot').table.view('whole'));
    await shot(w, 'war-room-whole', { ms: 800 });
    say('table states', await ev(w, () => document.querySelector('.wtRoot').table.states?.join(',')));
    const ids = await ev(w, () => window.__game.home.meta.armySeen.slice());
    const all = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems'];
    for (const id of W === 393 ? all : ['orcs', 'ogres', 'golems']) {
      await ev(w, (id) => document.querySelector('.wtRoot').open(id), id);
      await wait(w, 800);
      if (!(await w.page.locator('#armyPage').count())) { say('army', `${id}: no page (${ids.includes(id) ? 'seen' : 'not met'})`); await clear(w, 3); continue; }
      await shot(w, `army-${id}-overview`);
      if (id === 'orcs' || id === 'golems') say(`army ${id}`, await words(w, '#armyPage'));
      const tiers = w.page.locator('#armyPage [data-tab="tiers"]');
      if (await tiers.count()) {
        await tiers.click();
        await shot(w, `army-${id}-tiers`);
        if (id === 'orcs' || id === 'golems') say(`army ${id} tiers`, await words(w, '#armyPage'));
        // (each tier picked: what its row and the Overview then say)
        const n = await w.page.locator('#armyPage .asTier').count();
        if (id === 'golems' || id === 'orcs') for (let i = 0; i < n; i++) {
          await w.page.locator('#armyPage [data-tab="tiers"]').click();
          await w.page.locator('#armyPage .asTier').nth(i).click({ force: true }).catch(() => {});
          await w.page.locator('#armyPage [data-tab="overview"]').click().catch(() => {});
          await shot(w, `army-${id}-tier${i}-overview`, { ms: 300 });
        }
      }
      await dump(w, '#armyPage');
      await w.page.locator('#armyPage .omBack').click().catch(() => {});
      await wait(w, 400);
    }
  },
  async castle(w) {
    await ev(w, () => { const g = window.__game; g.home.open(); g.home.show('castle'); });
    await w.page.waitForFunction(() => { const m = window.__game.home.castle?.map; return m && m.frames > 2; }, null, { timeout: 60000 }).catch(() => {});
    await wait(w, 1800);
    for (const s of await clear(w, 8)) say('castle told', s);
    await shot(w, 'castle-map');
    await dump(w, '#home .hmPage:not([hidden])');
    for (const id of ['treasury', 'barracks', 'armoury', 'mageTower', 'stable', 'library', 'chapel', 'hall', 'shrine', 'sanctum', 'heroHall']) {
      await ev(w, (id) => { const h = window.__game.home; id === 'chapel' && !h.meta.chapel ? h.openChapel() : h.openBuilding(id); }, id).catch((e) => w.fails.push(`castle ${id}: ${e.message.split('\n')[0]}`));
      await wait(w, 500);
      if (!(await ev(w, () => [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].some((e) => e.checkVisibility?.())))) { say('building', `${id}: no card`); continue; }
      await shot(w, `building-${id}`);
      say(`building ${id}`, (await words(w, '.omVeil')).slice(0, 260));
      if (await toFoot(w, '.omVeil')) await shot(w, `building-${id}-foot`);
      await dump(w, '.omVeil');
      await shut(w);
      await ev(w, () => window.__game.home.castleMenu?.close?.());
    }
    // (an open plot's drawer, if any plot is open)
    const free = await ev(w, () => { const k = window.__game.home.meta.keep?.plots ?? {}; return ['N1', 'NE1', 'SE1', 'SW1', 'NW1', 'N2', 'NE2', 'SE2', 'SW2', 'NW2'].filter((p) => !k[p]); });
    say('free plots', free.join(' ') || 'none');
    if (free[0]) {
      await ev(w, (p) => window.__game.home.openBuildList(p), free[0]).catch(() => {});
      await shot(w, 'castle-build-drawer', { ms: 900 });
      await shut(w);
    }
  },
  async heroes(w) {
    await ev(w, () => { const g = window.__game; g.home.open(); g.home.show('heroes'); });
    await wait(w, 2200);
    for (const s of await clear(w, 8)) say('heroes told', s);
    await shot(w, 'heroes-field');
    await dump(w, '#home .hmPage:not([hidden])');
    const kinds = await ev(w, () => { const m = window.__game.home.meta; return { owned: m.unlocked.slice(), party: m.party.slice() }; });
    const pick = [...new Set([kinds.party[0], kinds.owned[kinds.owned.length - 1], kinds.owned.find((k) => /vael|mythic/i.test(k)) ?? kinds.owned[Math.floor(kinds.owned.length / 2)]])].filter(Boolean);
    for (const kind of W === 393 ? pick : pick.slice(0, 1)) {
      await ev(w, (k) => window.__game.home.openSheet(k), kind);
      await wait(w, 1200);
      await clear(w, 3);
      const tabs = await w.page.locator('#hmSheet .heroTabs button').count();
      if (!tabs) { await shot(w, `hero-${kind}-nosheet`); continue; }
      for (let i = 0; i < tabs; i++) {
        await w.page.locator('#hmSheet .heroTabs button').nth(i).click();
        await wait(w, 500);
        const tab = ['overview', 'progression', 'skills'][i] ?? `tab${i}`;
        await ev(w, () => { for (const e of document.querySelectorAll('#hmSheetBox, #hmSheetBox *')) if (e.scrollTop) e.scrollTop = 0; });
        await shot(w, `hero-${kind}-${tab}`);
        say(`hero ${kind} ${tab}`, (await words(w, '#hmSheetBox')).slice(0, 500));
        await dump(w, '#hmSheetBox');
        for (let k = 0; k < 4; k++) {
          const more = await ev(w, () => { const e = [...document.querySelectorAll('#hmSheetBox, #hmSheetBox *')].filter((x) => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 8).pop(); if (!e) return false; const at = e.scrollTop; e.scrollTop = at + e.clientHeight - 40; return e.scrollTop > at + 4; });
          if (!more) break;
          await shot(w, `hero-${kind}-${tab}-${k + 2}`);
        }
      }
      // (the buttons of a hero page that open a card: each tapped once, its card pictured)
      for (const label of ['Rank up', 'Awaken', 'Talents', 'Use tome', 'Read a tome', 'Auto talents', 'Respec', 'Letters', 'Title']) {
        const b = w.page.locator('#hmSheetBox button', { hasText: label }).first();
        if (!(await b.count()) || !(await b.isVisible().catch(() => false))) continue;
        const off = await b.isDisabled();
        await b.click({ force: true }).catch(() => {});
        await shot(w, `hero-${kind}-btn-${label.toLowerCase().replace(/\W+/g, '-')}${off ? '-disabled' : ''}`, { ms: 700 });
        if (await ev(w, () => [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].some((e) => e.checkVisibility?.()))) { say(`hero ${kind} ${label}`, (await words(w, '.omVeil')).slice(0, 300)); await shut(w); }
      }
      await ev(w, () => window.__game.home.closeSheet?.());
      await wait(w, 300);
    }
  },
  async hall(w) {
    await ev(w, () => window.__game.home.openHall());
    await wait(w, 900);
    for (const s of await clear(w, 3, '#hallPage, .hallPage, [id*=hall]')) say('hall told', s);
    await shot(w, 'hall');
    say('hall', await words(w, '.omVeil, #hallPage'));
    await dump(w, '.omVeil');
    for (let k = 0; k < 3 && (await toFoot(w, '.omVeil')); k++) await shot(w, `hall-foot${k}`);
    for (const t of await w.page.locator('.omVeil [data-tab], .omVeil .omTab').all()) {
      await t.click().catch(() => {});
      await shot(w, `hall-tab-${(await t.textContent())?.trim().toLowerCase().replace(/\W+/g, '-')}`);
    }
    await shut(w);
  },
  async rookery(w) {
    await ev(w, () => { const g = window.__game; g.home.open(); g.home.show('recruit'); });
    await wait(w, 1800);
    for (const s of await clear(w, 6)) say('rookery told', s);
    await shot(w, 'rookery');
    const page = '#hmPages > :not([hidden])';
    say('rookery', (await ev(w, () => [...document.querySelectorAll('#hmPages > *')].map((e) => (e.getBoundingClientRect().left === 0 ? e.innerText : '')).join(' ').replace(/\s+/g, ' ').trim())).slice(0, 500));
    // (the odds, the heroes' list, the summoner's chains: each card the page's buttons open)
    for (const [name, sel] of [['odds', '.hlOddsBtn'], ['heroes', '.hlOdds'], ['pacts', '.hlGallery']]) {
      if (!(await tap(w, sel))) continue;
      await shot(w, `rookery-${name}`, { ms: 700 });
      say(`rookery ${name}`, (await words(w, '.omVeil, #gacha')).slice(0, 500));
      if (await toFoot(w, '.omVeil, #gacha')) await shot(w, `rookery-${name}-foot`);
      await home(w);
      await ev(w, () => window.__game.home.show('recruit'));
      await wait(w, 600);
    }
    // (a draw of one raven, then of ten, each watched to its end: what a raven brings)
    for (const [name, text] of [['one', 'Send 1 raven'], ['ten', 'Send 10 ravens']]) {
      const before = await ev(w, () => { const m = window.__game.home.meta; return { crowns: m.crowns, stones: m.stones, owned: m.unlocked.length, shards: Object.values(m.shards).reduce((n, x) => n + x, 0) }; });
      const b = w.page.locator('#hmPages button', { hasText: text }).first();
      if (!(await b.count()) || (await b.isDisabled())) { say(`draw ${name}`, 'no button, or it is off'); continue; }
      await b.click({ force: true });
      await shot(w, `draw-${name}-flight`, { ms: 2500 });
      for (let i = 0; i < 40; i++) {
        const skip = w.page.locator('#revealAll');
        if (await skip.isVisible().catch(() => false)) await skip.click({ force: true }).catch(() => {});
        await wait(w, 900);
        const state = await ev(w, () => ({ gacha: !document.getElementById('gacha').hidden, close: !!document.getElementById('gachaClose')?.offsetParent, skip: !!document.getElementById('revealAll')?.offsetParent, text: (document.getElementById('gacha')?.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 600) }));
        if (state.close && !state.skip) break;
      }
      await shot(w, `draw-${name}-result`, { ms: 1200 });
      const after = await ev(w, () => { const m = window.__game.home.meta; return { crowns: m.crowns, stones: m.stones, owned: m.unlocked.length, shards: Object.values(m.shards).reduce((n, x) => n + x, 0) }; });
      say(`draw ${name}`, `crowns ${before.crowns} -> ${after.crowns}, ravens ${before.stones} -> ${after.stones}, heroes ${before.owned} -> ${after.owned}, rank shards ${before.shards} -> ${after.shards}`);
      say(`draw ${name} says`, (await words(w, '#gacha')).slice(0, 700));
      if (await toFoot(w, '#gacha')) await shot(w, `draw-${name}-result-foot`);
      await dump(w, '#gacha');
      await w.page.locator('#gachaClose').click({ force: true }).catch(() => {});
      await wait(w, 1200);
      for (const s of await clear(w, 6)) say('after draw told', s);
    }
  },
  async king(w) {
    if (!(await tap(w, '#hmKing'))) return w.fails.push('king: no #hmKing');
    await wait(w, 1200);
    
    await shot(w, 'king');
    say('king', (await words(w, '#home .hmPage:not([hidden]), #kingPage, .omVeil')).slice(0, 500));
    await dump(w, 'body');
    const nodes = await w.page.locator('.kgNode').count();
    for (let i = 0; i < nodes; i++) {
      const node = w.page.locator('.kgNode').nth(i);
      await node.evaluate((e) => e.scrollIntoView({ inline: 'center', block: 'nearest' })).catch(() => {});
      await wait(w, 150);
      await node.click({ force: true }).catch(() => {});
      await wait(w, 450);
      if (!(await w.page.locator('#kgNodeCard').count())) continue;
      if (i % 3 === 0 || i === nodes - 1) { await shot(w, `king-node-${String(i).padStart(2, '0')}`); if (i === 0 || i === nodes - 1) say(`king node ${i}`, (await words(w, '#kgNodeCard')).slice(0, 500)); }
      else { w.at = `king-node-${i}`; const hits = (await ev(w, scanPage)).filter((h) => !/big-num|ellipsis/.test(h[0])); if (hits.length) await shot(w, `king-node-${String(i).padStart(2, '0')}`); }
      await shut(w);
    }
    for (const [name, sel] of [['passive', '.kgPassive'], ['key', '.kgKey'], ['decree', '.kgDecree'], ['slot', '.kgSlot']]) {
      const e = w.page.locator(sel).first();
      if (!(await e.count())) continue;
      await e.evaluate((x) => x.scrollIntoView({ inline: 'center', block: 'nearest' })).catch(() => {});
      await e.click({ force: true }).catch(() => {});
      await shot(w, `king-${name}`, { ms: 600 });
      if (await ev(w, () => [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].some((x) => x.checkVisibility?.()))) { say(`king ${name}`, (await words(w, '.omVeil')).slice(0, 300)); await shut(w); }
    }
  },
  async spells(w) {
    await ev(w, () => { const g = window.__game; g.home.open(); g.home.show('spells'); });
    await wait(w, 1500);
    for (const s of await clear(w, 6)) say('spells told', s);
    await shot(w, 'spells-tab');
    if (await toFoot(w, '#home')) await shot(w, 'spells-tab-foot');
  },
  async quests(w) {
    await ev(w, () => window.__game.home.openQuests('board'));
    await wait(w, 1500);
    await shot(w, 'quest-board');
    say('board', await words(w, '#questBoard'));
    await dump(w, '#questBoard');
    const papers = await w.page.locator('#questBoard .qbPaper').count();
    for (let i = 0; i < Math.min(papers, 6); i++) {
      const p = w.page.locator('#questBoard .qbPaper').nth(i);
      if (!(await p.isVisible().catch(() => false))) continue;
      await p.click({ force: true }).catch(() => {});
      await wait(w, 1700);
      await shot(w, `quest-paper-${i}`);
      if (i < 2) say(`paper ${i}`, (await words(w, '#questBoard')).slice(0, 400));
      await w.page.locator('#questBoard .omBack').click().catch(() => {});
      await wait(w, 500);
    }
    for (const t of ['done', 'eidolons']) {
      await ev(w, (t) => window.__game.home.openQuests(t), t);
      await wait(w, 900);
      await shot(w, `quest-ledger-${t}`);
      say(`ledger ${t}`, (await words(w, '#questLog')).slice(0, 400));
      if (await toFoot(w, '#questLog')) await shot(w, `quest-ledger-${t}-foot`);
      await dump(w, '#questLog');
    }
  },
  async codex(w) {
    await ev(w, () => window.__game.home.openCodex());
    await wait(w, 1000);
    const tabs = await w.page.locator('.cxTab').count();
    for (let i = 0; i < tabs; i++) {
      const name = ((await w.page.locator('.cxTab').nth(i).textContent()) ?? '').trim().split(/\s+/)[0].toLowerCase();
      await w.page.locator('.cxTab').nth(i).click();
      await wait(w, 700);
      await shot(w, `codex-${name}`);
      say(`codex ${name}`, (await words(w, '#hmSub')).slice(0, 260));
      await ev(w, () => { for (const e of [document.getElementById('hmSubBody'), document.getElementById('hmSub')]) if (e.scrollHeight > e.clientHeight + 4) e.scrollTop = e.scrollHeight; });
      await shot(w, `codex-${name}-foot`);
      await ev(w, () => { for (const e of [document.getElementById('hmSubBody'), document.getElementById('hmSub')]) e.scrollTop = 0; });
      const cards = w.page.locator('#hmSub .cxCard:not(.dark):not(.secret)');
      const n = await cards.count();
      for (const [k, at] of (n ? [...new Set([0, n - 1])] : []).entries()) {
        await cards.nth(at).scrollIntoViewIfNeeded().catch(() => {});
        await cards.nth(at).click({ force: true }).catch(() => {});
        await wait(w, 700);
        if (!(await w.page.locator('.cxOverlay, .omVeil').count())) break;
        await shot(w, `codex-${name}-entry${k}`);
        await ev(w, () => { const o = document.querySelector('.cxOverlay'); if (o) [...o.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Close')?.click(); else { const v = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].pop(); v?.querySelector('.omBack')?.click(); } });
        await wait(w, 300);
      }
    }
  },
  async council(w) {
    const has = await ev(w, () => !!window.__game.home.meta.war);
    await ev(w, () => window.__game.home.openCouncil()).catch((e) => w.fails.push(`council: ${e.message.split('\n')[0]}`));
    await wait(w, 900);
    await shot(w, 'council');
    say('council', `war in save: ${has}; ${(await words(w, '.omVeil, #hmSub')).slice(0, 300)}`);
  },
  async reliquary(w) {
    await ev(w, () => window.__game.home.openReliquary());
    await wait(w, 1000);
    
    await shot(w, 'reliquary');
    say('reliquary', (await words(w, '.omVeil')).slice(0, 500));
    await dump(w, '.omVeil');
    if (await toFoot(w, '.omVeil')) await shot(w, 'reliquary-foot');
    // (a relic's card, then the altar and a pull at it)
    const cards = w.page.locator('.omVeil [class*=Relic], .omVeil [class*=relic]').filter({ has: w.page.locator('img, canvas') });
    if (await cards.count()) { await cards.first().click({ force: true }).catch(() => {}); await shot(w, 'reliquary-relic-card', { ms: 700 }); await shut(w); }
    const altar = w.page.locator('.omVeil button', { hasText: /Altar/ }).first();
    if (await altar.count()) {
      await altar.click({ force: true }).catch(() => {});
      await shot(w, 'relic-altar', { ms: 900 });
      say('altar', (await words(w, '.omVeil')).slice(0, 500));
      await dump(w, '.omVeil');
      const pull = w.page.locator('.omVeil button', { hasText: /Offer|Pull|Draw|crowns/i }).first();
      if (await pull.count() && !(await pull.isDisabled())) {
        await pull.click({ force: true }).catch(() => {});
        await wait(w, 3500);
        await shot(w, 'relic-altar-pulled');
        say('altar pull', (await words(w, '.omVeil')).slice(0, 400));
        await clear(w, 6);
      }
    }
  },
  async gallery(w) {
    await ev(w, () => window.__game.home.openGallery());
    await wait(w, 1300);
    await shot(w, 'pact-gallery');
    say('gallery', (await words(w, 'body > :not(#home):not(#app)')).slice(0, 400));
    if (await toFoot(w, 'body')) await shot(w, 'pact-gallery-foot');
  },
  async shop(w) {
    await ev(w, () => window.__game.home.openShop());
    await wait(w, 1200);
    
    const tabs = await w.page.locator('.hsTab').count();
    if (!tabs) { await shot(w, 'stall'); say('stall', await words(w, '.omVeil, #stall')); }
    for (let i = 0; i < tabs; i++) {
      await w.page.locator('.hsTab').nth(i).click();
      await wait(w, 600);
      const name = ((await w.page.locator('.hsTab').nth(i).textContent()) ?? '').trim().toLowerCase().replace(/\W+/g, '-');
      await shot(w, `stall-${name}`);
      say(`stall ${name}`, (await words(w, '#stall, .omVeil')).slice(0, 600));
      if (await toFoot(w, 'body')) await shot(w, `stall-${name}-foot`);
      const wares = w.page.locator('.hsWare');
      const n = await wares.count();
      for (const [k, at] of (n ? [...new Set([0, n - 1])] : []).entries()) {
        await wares.nth(at).click({ force: true }).catch(() => {});
        await wait(w, 700);
        await shot(w, `stall-${name}-ware${k}`);
        if (await w.page.locator('#stallSheet').count()) { say(`ware ${k}`, (await words(w, '#stallSheet')).slice(0, 300)); await shut(w); }
      }
    }
    await dump(w, 'body');
  },
  async achievements(w) {
    if (!(await tap(w, '#hmTrophy'))) return w.fails.push('achievements: no #hmTrophy');
    await shot(w, 'achievements');
    say('achievements', (await words(w, '#hmSub')).slice(0, 400));
    for (let k = 0; k < 3; k++) {
      const more = await ev(w, () => { let moved = false; for (const e of [document.getElementById('hmSubBody'), document.getElementById('hmSub')]) { const at = e.scrollTop; e.scrollTop = at + e.clientHeight - 40; moved ||= e.scrollTop > at + 4; } return moved; });
      if (!more) break;
      await shot(w, `achievements-${k + 2}`);
    }
  },
  async trophies(w) {
    await ev(w, () => { const g = window.__game; g.home.open(); g.home.show('castle'); });
    await wait(w, 1500);
    await clear(w, 4);
    if (!(await tap(w, '.crTrophies'))) return say('trophies', 'no .crTrophies on the castle page');
    await shot(w, 'trophy-wall', { ms: 800 });
    say('trophies', (await words(w, '#trophyWall')).slice(0, 300));
    if (await toFoot(w, '#trophyWall')) await shot(w, 'trophy-wall-foot');
    const n = await w.page.locator('#trophyWall .twPlaque').count();
    if (n) { await w.page.locator('#trophyWall .twPlaque').nth(n - 1).click({ force: true }).catch(() => {}); await shot(w, 'trophy-last', { ms: 600 }); await shut(w); }
  },
  async settings(w) {
    if (!(await tap(w, '#hmGear'))) return w.fails.push('settings: no #hmGear');
    await shot(w, 'settings');
    const rows = await w.page.locator('#settingsBody .setMenu').count();
    for (let i = 0; i < rows; i++) {
      const name = ((await w.page.locator('#settingsBody .setMenu b').nth(i).textContent()) ?? '').trim().toLowerCase().replace(/\W+/g, '-');
      await tap(w, '#settingsBody .setMenu', i);
      await shot(w, `settings-${name}`);
      if (/update|save|diag|about/.test(name)) say(`settings ${name}`, (await words(w, '#settings, .omVeil')).slice(0, 400));
      for (let k = 0; k < 2 && (await toFoot(w, '#settings, .omVeil')); k++) await shot(w, `settings-${name}-foot${k}`);
      const om = w.page.locator('.omVeil .omBack');
      if (await om.count()) await om.last().click().catch(() => {});
      else await w.page.locator('#settings .setBack').click().catch(() => {});
      await wait(w, 300);
    }
  },
  /** A fight lost for good on the hardest army open (the heroes' health and the run's lives taken away by hand, only to reach the card):
   *  what the defeat card advises, and where each of its buttons leads. */
  async loss(w) {
    if (!(await tap(w, '#hmBattle'))) return w.fails.push('loss: no #hmBattle');
    await w.page.waitForSelector('.wtCanvas', { timeout: 20000 }).catch(() => {});
    await wait(w, 1500);
    await clear(w, 6);
    const army = await ev(w, () => { const m = window.__game.home.meta; return ['golems', 'yokai', 'infernal', 'ogres', 'labyrinth', 'wildwood', 'beasts', 'undead', 'orcs'].find((id) => m.armies[id]?.clears) ?? 'orcs'; });
    await ev(w, (id) => document.querySelector('.wtRoot').open(id), army);
    await wait(w, 800);
    await shot(w, 'loss-army-page');
    if (!(await tap(w, '#armyPage .asFight'))) return w.fails.push('loss: no Prepare Battle');
    await wait(w, 1500);
    for (let i = 0; i < 6; i++) {
      for (const s of await clear(w, 3, '#party')) say('before the march', s);
      if (await tap(w, '#ptGo')) break;
      await wait(w, 700);
    }
    await shot(w, 'loss-council', { ms: 200 });
    // (to the deploy: cards answered on the way, heroes hired and placed, then the fight)
    for (let i = 0; i < 40; i++) {
      const st = await ev(w, () => { const g = window.__game; const vis = (e) => !!e && !e.disabled && !!e.offsetParent; return { phase: g.b?.phase, home: !document.getElementById('home').hidden, placed: g.b?.units.filter((u) => u.side === 'hero').length ?? 0, hire: vis(document.getElementById('summon')), fight: vis(document.getElementById('fight')), auto: vis(document.getElementById('auto')), gold: g.run?.gold, go: vis(document.getElementById('ptGo')) }; });
      if (st.phase === 'fight') break;
      const told = await clear(w, 2, '#party');
      for (const s of told) say('on the way to the fight', s);
      if (st.go) await tap(w, '#ptGo');
      else if (st.phase === 'deploy' && st.placed < 3 && st.hire) { await w.page.locator('#summon').click({ force: true }).catch(() => {}); await wait(w, 500); await ev(w, () => { const g = window.__game; g.autoPlace?.(); if (!g.b.units.some((u) => u.side === "hero")) g.autoArrange?.(); }); }
      else if (st.phase === 'deploy' && st.fight) { await shot(w, 'loss-deploy', { ms: 200 }); await w.page.locator('#fight').click({ force: true }).catch(() => {}); }
      else if (st.phase === 'deploy' && st.auto) await w.page.locator('#auto').click({ force: true }).catch(() => {});
      await wait(w, 700);
    }
    say('fight', JSON.stringify(await ev(w, () => { const g = window.__game; return { phase: g.b?.phase, army: g.run?.mode?.army, tier: g.run?.mode?.tier, heroes: g.b?.units.filter((u) => u.side === 'hero').length, lives: g.b?.lives?.left }; })));
    // (the loss itself, by hand: no life left and the heroes at their last health)
    for (let i = 0; i < 80; i++) {
      const st = await ev(w, () => {
        const g = window.__game;
        const b = g.b;
        if (b?.phase === 'fight') {
          if (b.lives) b.lives.left = 0;
          for (const u of b.units) if (u.side === 'hero' && u.alive) u.hp = Math.min(u.hp, 1);
        }
        const vis = (e) => !!e && !e.hidden && e.getBoundingClientRect().width > 0;
        return { phase: b?.phase, result: vis(document.getElementById('result')), recap: vis(document.getElementById('recap')), over: !!g.run?.over, home: !document.getElementById('home').hidden };
      });
      if (st.recap || st.home) break;
      if (st.result) { await shot(w, 'loss-result', { ms: 600 }); say('result', (await words(w, '#result')).slice(0, 500)); await w.page.locator('#next').click({ force: true }).catch(() => {}); }
      for (const s of await clear(w, 1)) say('after the fall', s);
      await wait(w, 900);
    }
    await shot(w, 'loss-recap', { ms: 1200 });
    say('recap', (await words(w, '#recap')).slice(0, 1500));
    if (await toFoot(w, '#recap')) await shot(w, 'loss-recap-foot');
    await dump(w, '#recap');
    // (each pointer's button: where it leads)
    const tips = await ev(w, () => [...document.querySelectorAll('#recap button')].filter((b) => b.offsetParent).map((b) => (b.textContent ?? '').trim()));
    say('recap buttons', tips.join(' | '));
  },
  /** The home screen again, after every page has been opened: the dots that are still up. */
  async after(w) {
    await home(w);
    await shot(w, 'overlook-after');
    if (w.dots) w.dots.after = await ev(w, dotsOnPage);
    say('dots before', w.dots?.before.join(' | ') || 'none');
    say('dots after', w.dots?.after.join(' | ') || 'none');
    for (const t of ['recruit', 'heroes', 'castle', 'spells']) {
      await ev(w, (t) => window.__game.home.show(t), t);
      await wait(w, 900);
      await clear(w, 3);
    }
    await ev(w, () => window.__game.home.show('battle'));
    await shot(w, 'overlook-after-tabs');
    say('dots after tabs', (await ev(w, dotsOnPage)).join(' | ') || 'none');
  },
};

/* ------------------------------------------------------------------------------------------------ the run */
const names = Object.keys(SCENES).filter((n) => !ONLY.length || ONLY.includes(n) || n === 'overlook');
for (const save of which) {
  if (!SAVES[save]) { console.log(`no save ${save}`); continue; }
  console.log(`== ${save} at ${W}x${H}: ${S.summary(SAVES[save]())}`);
  let w;
  try {
    w = await openSave(save);
    for (const n of names) {
      console.log(` -- ${n}`);
      // (a picture's number: its scene's place in the walk, then its own in the scene, so a walk of some scenes keeps the others' pictures)
      w.scene = String(Object.keys(SCENES).indexOf(n)).padStart(2, '0');
      w.n = 0;
      try {
        await Promise.race([SCENES[n](w), new Promise((_, no) => setTimeout(() => no(new Error(`scene took over ${LIMIT / 1000} s`)), LIMIT))]);
      } catch (e) {
        w.fails.push(`${n}: ${String(e.message).split('\n')[0]}`);
        console.log(`  FAIL ${n}: ${String(e.message).split('\n')[0]}`);
        await shot(w, `${n}-FAILED`, { scan: false }).catch(() => {});
      }
      if (n !== 'after') await home(w).catch(() => {});
    }
  } catch (e) {
    console.log(`FAIL ${save}: ${e.message.split('\n')[0]}`);
    w?.fails.push(`open: ${e.message.split('\n')[0]}`);
  } finally {
    if (w) {
      const tag = ONLY.length ? `-${ONLY.join('+')}` : '';
      writeFileSync(`${w.dir}/report${tag}.json`, JSON.stringify({ save, w: W, shots: w.shots, errors: [...new Set(w.errors)], fails: w.fails, dots: w.dots, told: w.told }, null, 1));
      for (const e of [...new Set(w.errors)]) console.log(`  ERROR ${e}`);
      await Promise.race([w.ctx.close().catch(() => {}), new Promise((ok) => setTimeout(ok, 8000))]);
    }
  }
}
// (a context that will not shut must not hold the next walk up)
await Promise.race([browser.close(), new Promise((ok) => setTimeout(ok, 8000))]);
server.close();
process.exit(0);
