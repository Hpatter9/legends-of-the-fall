// FIX-UI (docs/notes/fix-ui.md): the shared bits of the layout pass: a page of the built game at a phone's size with a save of a kind
// (new, mid, late), the cards a moment raises sent away, a picture taken, and the page's own layout checked (`audit`): words cut off,
// things off the screen, small or covered buttons, a body that scrolls, a picture that failed, an emoji standing in for an icon.
//
//   npm run web && node tools/fix-ui/walk.mjs [scene ...] [--w 393]
import * as esbuild from 'esbuild';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { serve } from '../audit/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
import { chromiumPath } from '../lib/browser.mjs';
import { eyes } from '../fix-eyes/eyes.mjs';

const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
export const SIZES = [[393, 852], [360, 780], [412, 915]];
export const OUT = process.env.FIXUI_OUT ?? 'out/fix-ui';
mkdirSync(OUT, { recursive: true });
mkdirSync('out/shots', { recursive: true });
await esbuild.build({ entryPoints: ['tools/store-ready/saves.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'out/shots/fixUiSaves.mjs', logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty' } });
const S = await import('../../out/shots/fixUiSaves.mjs');

export const srv = serve(process.env.FIXUI_ROOT ?? 'out/web');
export const base = `http://localhost:${srv.address().port}/`;
export const browser = await chromium.launch({ executablePath: chromiumPath(), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
export const errors = [];
// (FIX-EYES: `REDUCED=1` is a phone with animations removed; `EYES=1` measures contrast, names and motion at each picture)
if (process.env.REDUCED) { const make = browser.newContext.bind(browser); browser.newContext = (o) => make({ reducedMotion: 'reduce', ...o }); }
const WEEK = new Date(Date.UTC(2026, 9, 21, 16, 0));

/** The save of a kind: 'new' is none at all; 'mid' a few heroes and a young castle; 'late' the collector with the War's Council. */
export function saveOf(kind, extra = {}) {
  if (kind === 'new') return null;
  let m;
  if (kind === 'mid') {
    const heroes = ['knight', 'samurai', 'kunoichi', 'archer', 'wizard', 'paladin', 'cleric'];
    m = { seed: 7, crowns: 1200, stones: 12, unlocked: heroes, party: heroes.slice(0, 5), pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1 }, shards: {}, stars: {}, xp: { knight: 5000, samurai: 5000 }, bestStage: 14, tower: 0, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [] };
  } else {
    m = S.meta();
  }
  Object.assign(m, settled(m), extra);
  return m;
}

export async function open(w, h, kind = 'late', { extra = {}, settings = {}, fixed = true, tips = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors.push(e.message); console.log('PAGE ERROR', e.message); });
  if (fixed) await page.clock.setFixedTime(WEEK);
  const m = saveOf(kind, extra);
  await page.addInitScript(([m, settings, tips]) => {
    if (sessionStorage.getItem('fixui-set')) return;
    sessionStorage.setItem('fixui-set', '1');
    localStorage.clear();
    if (!m) return;
    localStorage.setItem('legends.meta', JSON.stringify(m));
    if (tips) {
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.tips', JSON.stringify(['home', 'deploy', 'fight', 'mana', 'skill', 'ult', 'summon', 'crowns', 'talents', 'castle', 'spellbook', 'stash', 'equipment', 'recycle', 'retry', 'autoReplay']));
    }
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, ruler: 'iron_stag', ...settings }));
  }, [m, settings, tips]);
  // (a page that will not open is shut again: left open, each one slowed the next until none would)
  try {
    await page.goto(base);
    if (m) {
      await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
      await page.waitForTimeout(1500);
      await clear(page);
    }
  } catch (e) {
    await ctx.close().catch(() => {});
    throw e;
  }
  page.__size = `${w}`;
  return { ctx, page };
}

/** Every card a new moment tells sent away. */
export async function clear(page, rounds = 24) {
  for (let i = 0, quiet = 0; i < rounds && quiet < 3; i++) {
    const had = await page.evaluate(() => {
      if (document.getElementById('tipSkip')?.offsetParent) return document.getElementById('tipSkip').click(), true;
      const card = [...document.querySelectorAll('#tutorialCard, #gateSettled, .om')].find((e) => e.offsetParent || getComputedStyle(e).position === 'fixed');
      if (!card) return false;
      const btns = [...card.querySelectorAll('button')].filter((b) => b.offsetParent);
      const b = btns.find((x) => /^(Close|Got it|Skip)$/.test(x.textContent?.trim() ?? '')) ?? btns.find((x) => x.classList.contains('omPrimary'));
      b?.click();
      return !!b;
    });
    quiet = had ? 0 : quiet + 1;
    await page.waitForTimeout(400);
  }
}

/** The page's layout looked over; a list of faults, each a kind, the element and a word of it. */
export const audit = (page, opts = {}) =>
  page.evaluate((opts) => {
    const vw = innerWidth, vh = innerHeight;
    const out = [];
    const name = (e) => {
      let s = e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : '');
      const p = e.parentElement;
      if (p && p !== document.body) s = (p.id ? '#' + p.id : typeof p.className === 'string' && p.className ? '.' + p.className.trim().split(/\s+/)[0] : p.tagName.toLowerCase()) + ' > ' + s;
      return s;
    };
    const seen = (e) => {
      if (!e.isConnected) return false;
      if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const word = (e) => (e.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 50);
    const onTop = (e) => {
      const r = e.getBoundingClientRect();
      const x = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(vh - 1, Math.max(0, r.top + r.height / 2));
      const t = document.elementFromPoint(x, y);
      return t ? (e.contains(t) || t.contains(e) ? null : t) : null;
    };
    // (the topmost layer only: what lies under a veil is not the player's to tap)
    const all = [...document.querySelectorAll('body *')].filter(seen);
    for (const e of all) {
      const cs = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      const tag = e.tagName;
      if (tag === 'IMG' && e.complete && !e.naturalWidth && e.getAttribute('src')) out.push(['img-broken', name(e), e.getAttribute('src').slice(0, 60)]);
      if (tag === 'IMG' && e.naturalWidth && cs.objectFit === 'fill') {
        const a = e.naturalWidth / e.naturalHeight, b = r.width / r.height;
        if (Math.abs(a / b - 1) > 0.12) out.push(['img-stretched', name(e), `${e.naturalWidth}x${e.naturalHeight} as ${Math.round(r.width)}x${Math.round(r.height)}`]);
      }
      const own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent).join('');
      if (own && /[★☆▲▼△▽◆◇●○✓✔✗✕✶❦◎⚒⚔☠✦✧♛♥▸▾▴⌂🔒]/u.test(own)) out.push(['glyph', name(e), own.trim().slice(0, 40)]);
      if (own && /\p{Extended_Pictographic}/u.test(own.replace(/[★☆▲▼✓✗✕×‹›←→↑↓♛♦◆●○•·⚔☠©®™]/g, ''))) out.push(['emoji', name(e), own.trim().slice(0, 40)]);
      const interactive = tag === 'BUTTON' || tag === 'A' || e.getAttribute('role') === 'button' || tag === 'INPUT' || tag === 'SELECT';
      if (interactive && cs.pointerEvents !== 'none' && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw) {
        const cover = onTop(e);
        if (cover) { if (opts.covered) out.push(['covered', name(e), word(e) + ' <- ' + name(cover)]); }
        else if (r.width < 38 || r.height < 38) out.push(['small', name(e), `${Math.round(r.width)}x${Math.round(r.height)} "${word(e)}"`]);
      }
      if (own || interactive) {
        // (off the screen: only what is laid on top, not what a scroller or a pan holds)
        if ((r.right > vw + 2 || r.left < -2) && r.left < vw && r.right > 0 && !onTop(e)) {
          let p = e.parentElement, held = false;
          while (p && p !== document.body) { const o = getComputedStyle(p); if (/auto|scroll|hidden|clip/.test(o.overflowX)) { const pr = p.getBoundingClientRect(); if (pr.right <= vw + 2 && pr.left >= -2) held = 'clip'; else held = held || false; if (/auto|scroll/.test(o.overflowX)) { held = 'scroll'; break; } } p = p.parentElement; }
          if (held !== 'scroll') out.push(['off-x' + (held ? '-clipped' : ''), name(e), `${Math.round(r.left)}..${Math.round(r.right)} "${word(e)}"`]);
        }
        if (own && r.bottom > vh + 2 && r.top < vh - 4 && !onTop(e) && cs.position !== 'static') out.push(['off-bottom', name(e), `${Math.round(r.top)}..${Math.round(r.bottom)} "${word(e)}"`]);
      }
      if (own && /hidden|clip/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 1 && cs.textOverflow !== 'ellipsis') out.push(['clip-x', name(e), `${e.scrollWidth}>${e.clientWidth} "${word(e)}"`]);
      if (own && /hidden|clip/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 3 && !cs.webkitLineClamp?.match(/\d/)) out.push(['clip-y', name(e), `${e.scrollHeight}>${e.clientHeight} "${word(e)}"`]);
      // (words squeezed in a flex column: taller than their box, with nothing to clip them, and running under the next thing)
      if (own && cs.overflowY === 'visible' && cs.display !== 'inline' && e.clientHeight > 0 && e.scrollHeight > e.clientHeight + 2 && !onTop(e)) {
        const nx = e.nextElementSibling;
        const nr = nx && seen(nx) ? nx.getBoundingClientRect() : null;
        const under = nr && nr.top < r.top + e.scrollHeight - 2 && nr.bottom > r.bottom && nr.left < r.right && nr.right > r.left;
        out.push([under ? 'squeezed-under' : 'squeezed', name(e), `${e.scrollHeight}>${e.clientHeight} "${word(e)}"`]);
      }
      if (/auto|scroll/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 4 && !onTop(e)) out.push(['scrolls', name(e), `${e.scrollHeight}>${e.clientHeight}`]);
      if (/auto|scroll/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 4 && !onTop(e)) out.push(['scrolls-x', name(e), `${e.scrollWidth}>${e.clientWidth}`]);
    }
    if (document.documentElement.scrollWidth > vw + 1) out.push(['page-wide', 'html', `${document.documentElement.scrollWidth}>${vw}`]);
    const uniq = new Map();
    for (const o of out) { const k = o[0] + '|' + o[1]; if (!uniq.has(k)) uniq.set(k, [...o, 1]); else uniq.get(k)[3]++; }
    return [...uniq.values()];
  }, opts);

const log = [];
export async function shot(page, name, { wait = 350, check = true } = {}) {
  await page.waitForTimeout(wait);
  const file = `${OUT}/${name}-${page.__size}.png`;
  await page.screenshot({ path: file });
  if (process.env.EYES) await eyes(page, `${name}-${page.__size}`, `${OUT}/eyes-${process.pid}.jsonl`).catch((e) => console.log('  EYES', String(e).split('\n')[0]));
  let faults = [];
  if (check) {
    faults = await audit(page);
    for (const f of faults) log.push(`${name}-${page.__size}\t${f.join('\t')}`);
  }
  console.log(`${file}  ${faults.length ? faults.length + ' marks' : ''}`);
  return faults;
}
export const marks = () => log;
export async function done() {
  await browser.close();
  srv.close();
}

/** The marks written beside the pictures (one file a walk), and everything shut. */
export async function finish(area) {
  const { writeFileSync } = await import('node:fs');
  writeFileSync(`${OUT}/marks-${area}.tsv`, log.join('\n') + '\n');
  console.log(`${log.length} marks -> ${OUT}/marks-${area}.tsv; ${errors.length} page errors`);
  await done();
}
