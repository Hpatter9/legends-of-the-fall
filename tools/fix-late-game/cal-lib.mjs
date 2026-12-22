// FIX-LATE-GAME (docs/notes/fix-late-game.md): the built page on a late save with the phone's clock in our hands (Playwright's clock) and
// its time zone chosen, for the calendar walks (`calendar.mjs`).
//
//   node build.mjs --out out/late-cal && node tools/fix-late-game/calendar.mjs
import * as esbuild from 'esbuild';
import { mkdirSync } from 'node:fs';
import { serve } from '../audit/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
import { launchChromium } from '../lib/browser.mjs';

export const OUT = process.env.LATE_OUT ?? 'out/fix-late-game/calendar';
mkdirSync(OUT, { recursive: true });
mkdirSync('out/shots', { recursive: true });
await esbuild.build({ entryPoints: ['tools/store-ready/saves.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'out/shots/lateCalSaves.mjs', logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty' } });
const S = await import('../../out/shots/lateCalSaves.mjs');

export const srv = serve(process.env.LATE_ROOT ?? 'out/late-cal');
export const base = `http://localhost:${srv.address().port}/`;
export const browser = await launchChromium({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
export const faults = [];

/** The late save the walks start from (the listing's collector, settled), with whatever a walk adds. */
export function lateSave(extra = {}) {
  const m = S.meta();
  return { ...m, ...settled(m), ...extra };
}

const TIPS = ['home', 'deploy', 'fight', 'mana', 'skill', 'ult', 'summon', 'crowns', 'talents', 'castle', 'spellbook', 'stash', 'equipment', 'recycle', 'retry', 'autoReplay'];

/**
 * A phone: its own storage (kept from one opening to the next), its time zone, and its clock. `open(when)` loads the game with the
 * clock at `when` (a local time in the phone's zone, "2026-12-31T23:59:30"); `close()` shuts the page and keeps the storage, as putting
 * the phone down does.
 */
export async function phone({ zone = 'America/Denver', save = lateSave(), w = 393, h = 852, name = 'phone', query = '' } = {}) {
  let store = { 'legends.meta': JSON.stringify(save), 'lotf-tips-off': '1', 'legends.tips': JSON.stringify(TIPS), 'legends.settings': JSON.stringify({ cinematics: false, speed: 1, quips: false, ruler: 'iron_stag' }) };
  let ctx = null;
  let page = null;
  const self = {
    name,
    get page() { return page; },
    /** Open the game at a local time; `zone` moves the phone to another time zone first. */
    async open(when, o = {}) {
      if (ctx) await self.close();
      if (o.zone) zone = o.zone;
      ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, timezoneId: zone });
      page = await ctx.newPage();
      page.on('pageerror', (e) => { faults.push(`${name}: ${e.message}`); console.log('  PAGE FAULT', name, e.message); });
      page.on('console', (m) => { if (m.type() === 'error' && !/favicon|ERR_|Failed to load resource/.test(m.text())) { faults.push(`${name}: console: ${m.text().slice(0, 200)}`); console.log('  CONSOLE', m.text().slice(0, 200)); } });
      await page.clock.install({ time: new Date(when) });
      await page.addInitScript((store) => {
        if (sessionStorage.getItem('late-set')) return;
        sessionStorage.setItem('late-set', '1');
        localStorage.clear();
        for (const [k, v] of Object.entries(store)) localStorage.setItem(k, v);
      }, store);
      // (the context's zone decides what "local" means: the time is set again inside the page, by its own calendar)
      await page.goto(base + query);
      await page.evaluate(() => 0);
      await self.set(when, true);
      await page.reload();
      await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
      await page.waitForTimeout(1200);
      await self.clear();
    },
    /** Set the phone's clock to a local time (in its own zone), as Settings would: the page is not told. */
    async set(when, quiet = false) {
      const ms = await page.evaluate((w) => { const [d, t] = w.split('T'); const [y, mo, da] = d.split('-').map(Number); const [hh, mm, ss] = (t ?? '12:00:00').split(':').map(Number); return new Date(y, mo - 1, da, hh, mm, ss || 0).getTime(); }, when);
      await page.clock.setSystemTime(ms);
      if (!quiet) await page.waitForTimeout(300);
    },
    /** Let the clock run on by `ms` at once (every timer due fires). */
    async pass(ms) { await page.clock.fastForward(ms); await page.waitForTimeout(600); },
    async clear(rounds = 24) {
      for (let i = 0, quiet = 0; i < rounds && quiet < 3; i++) {
        const had = await page.evaluate(() => {
          if (document.getElementById('tipSkip')?.offsetParent) return document.getElementById('tipSkip').click(), true;
          const card = [...document.querySelectorAll('#tutorialCard, #gateSettled, .om')].find((e) => e.offsetParent || getComputedStyle(e).position === 'fixed');
          if (!card) return false;
          const btns = [...card.querySelectorAll('button')].filter((b) => b.offsetParent);
          const b = btns.find((x) => /^(Close|Got it|Skip|‹ Back)$/.test(x.textContent?.trim() ?? '')) ?? btns.find((x) => x.classList.contains('omPrimary'));
          b?.click();
          return !!b;
        });
        quiet = had ? 0 : quiet + 1;
        await page.waitForTimeout(250);
      }
    },
    /** What the save and the page say now. */
    state() {
      return page.evaluate(() => {
        const g = window.__game;
        const m = g.meta;
        const d = new Date();
        const txt = document.body.innerText;
        return {
          local: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
          dailyPlate: document.getElementById('hmDaily')?.title ?? null,
          daily: Object.fromEntries(Object.entries(m.daily).slice(-4)),
          stocked: m.quests?.stocked, questDay: m.quests?.day,
          tickets: m.autoTickets ?? null,
          works: m.works ? { ...m.works, left: m.works.doneAt - Date.now() } : null,
          warDay: m.war?.day ?? null,
          stall: m.stall ? { day: m.stall.day, seen: m.stall.seen } : null,
          shop: m.shop ?? null,
          freeWeek: m.king?.freeWeek ?? null,
          bad: (txt.match(/[^\n]*(undefined|NaN|Infinity|\[object|Invalid Date)[^\n]*/g) ?? []).slice(0, 5),
        };
      });
    },
    async shot(file) { await page.screenshot({ path: `${OUT}/${file}.png` }); },
    /** Put the phone down: the page goes, the storage stays. */
    async close() {
      if (!ctx) return;
      store = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
      await ctx.close();
      ctx = null;
      page = null;
    },
    /** Change the save where it lies (the phone must be down). */
    edit(fn) { const m = JSON.parse(store['legends.meta']); fn(m); store['legends.meta'] = JSON.stringify(m); },
    meta() { return JSON.parse(store['legends.meta']); },
  };
  return self;
}

export async function done() {
  await browser.close();
  srv.close();
}
