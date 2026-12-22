// NEW-PLAYER-REVIEW (docs/notes/new-player-review-1.md): a phone at 393x852 holding one save across runs (a browser profile kept in
// PROFILE), for playing the game a phase at a time the way a player does: real taps and drags on what is on the screen, no game hooks.
// Each phase script opens the page, plays, shoots docs/samples/new-player-1/<nn>-<name>.jpg and closes.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { serve } from '../lib/shots.mjs';
import { chromiumPath } from '../lib/browser.mjs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');

export const OUT = process.env.OUT ?? 'docs/samples/new-player-1';
/** The phone's size, as SIZE=360x780 (393x852 when unset). */
/** The page's port (8401 when unset): a save is kept per origin, so a walked profile opens on the port it was played on. */
export const PORT = Number(process.env.PORT ?? 8401);
export const [VW, VH] = (process.env.SIZE ?? '393x852').split('x').map(Number);
mkdirSync(OUT, { recursive: true });

export async function open({ fresh = false } = {}) {
  const profile = process.env.PROFILE ?? 'out/new-player-profile';
  // (WEB: another build's folder, a copy, so a long walk is not disturbed by the next build)
  const server = serve(process.env.WEB ?? 'out/web', PORT);
  const ctx = await chromium.launchPersistentContext(profile, {
    executablePath: chromiumPath(), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    viewport: { width: VW, height: VH }, deviceScaleFactor: 2, hasTouch: true, isMobile: true,
  });
  // (DAY=1: the page's clock so many days on, for a day with another Daily)
  const off = Number(process.env.DAY ?? 0) * 86400000;
  if (off) await ctx.addInitScript((off) => { const D = Date; window.Date = new Proxy(D, { construct: (t, a) => (a.length ? new t(...a) : new t(D.now() + off)), apply: () => new D(D.now() + off).toString(), get: (t, k) => (k === 'now' ? () => D.now() + off : Reflect.get(t, k)) }); }, off);
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  const errors = [];
  page.on('pageerror', (e) => errors.push(`PAGE ERROR ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`CONSOLE ${m.text()}`));
  await page.goto(`http://localhost:${PORT}/`);
  // (SAVE=file.json: a save taken from another walk, put in before the game starts)
  if (process.env.SAVE) {
    const save = JSON.parse(readFileSync(process.env.SAVE, 'utf8'));
    await page.route(/localhost/, (r) => r.fulfill({ contentType: 'text/html', body: '<p>' }));
    await page.goto(`http://localhost:${PORT}/put`);
    await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, save);
    await page.unroute(/localhost/);
    await page.goto(`http://localhost:${PORT}/`);
  }
  if (fresh) { await page.evaluate(() => localStorage.clear()); await page.goto(`http://localhost:${PORT}/`); }
  const p = {
    page, errors,
    wait: (ms) => page.waitForTimeout(ms),
    shot: async (name) => { await page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 80 }); },
    tap: (x, y) => page.touchscreen.tap(x, y),
    async tapText(t, n = 0) {
      const el = page.getByText(t, { exact: false }).filter({ visible: true }).nth(n);
      const b = await el.boundingBox({ timeout: 2000 }).catch(() => null);
      if (!b) { console.log(`  (no "${t}" on screen)`); return false; }
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
      console.log(`  tapped "${t}" at ${Math.round(b.x + b.width / 2)},${Math.round(b.y + b.height / 2)}`);
      return true;
    },
    /** A finger's drag: touch events through the browser's own input, as a phone sends them. */
    async drag(x0, y0, x1, y1, steps = 16) {
      const cdp = await ctx.newCDPSession(page);
      const at = (x, y) => [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(x0, y0) });
      await page.waitForTimeout(120);
      for (let i = 1; i <= steps; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps) }); await page.waitForTimeout(24); }
      await page.waitForTimeout(80);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
    },
    /** The words on the screen, each with its centre. */
    texts: () => page.evaluate(() => {
      const out = [];
      const walk = (n) => { for (const c of n.childNodes) { if (c.nodeType === 3) { const t = c.textContent.trim(); const e = c.parentElement; if (t && e) { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); if (r.width && r.height && s.visibility !== 'hidden' && +s.opacity !== 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && e.checkVisibility?.()) out.push(`${Math.round(r.x + r.width / 2)},${Math.round(r.y + r.height / 2)} ${t}`); } } else if (c.nodeType === 1) walk(c); } };
      walk(document.body);
      return out.join('\n');
    }),
    async close() { if (errors.length) console.log(errors.join('\n')); await ctx.close(); server.close(); },
  };
  return p;
}
