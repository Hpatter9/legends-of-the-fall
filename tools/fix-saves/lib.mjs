// FIX-SAVES (docs/notes/fix-saves.md): the page tools' shared start: a built game served, a phone-sized page, cards closed until the
// screen is clear.
import { serve, playwright, chromiumPath, midSave } from '../hero-field/lib.mjs';
export { serve, playwright, chromiumPath, midSave };

export async function launch() {
  const exe = chromiumPath();
  return playwright.chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
}

/** A phone's page (393x852) whose storage is set once, before the game first loads, by `seed(args)` (run in the page). */
export async function phone(browser, seed, args) {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (seed) {
    await page.addInitScript(`if (!sessionStorage.getItem('fs-set')) { sessionStorage.setItem('fs-set', '1'); localStorage.clear(); (${seed})(${JSON.stringify(args ?? null)}); }`);
  }
  return { context, page, errors };
}

/** Close whatever cards are up (their Close, Continue, Later, OK, Done or Back), until the screen has been clear for two looks. */
export async function clearCards(page, tries = 14) {
  let clear = 0;
  for (let i = 0; i < tries && clear < 2; i++) {
    const up = await page.evaluate(() => {
      const veils = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter((v) => getComputedStyle(v).display !== 'none');
      const top = veils[veils.length - 1];
      if (!top) return false;
      [...top.querySelectorAll('button')].find((x) => /^(close|continue|later|ok|done|got it|‹ back)$/i.test((x.textContent ?? '').trim()))?.click();
      return true;
    });
    clear = up ? 0 : clear + 1;
    await page.waitForTimeout(900);
  }
}

/** What the storage holds: each key's text. */
export const storageOf = (page) => page.evaluate(() => Object.fromEntries(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).map((k) => [k, localStorage.getItem(k)])));

/** Open Settings on its Save and data page (the save code's rows and Start over). */
export async function openSaveSettings(page) {
  await page.locator('#hmGear').click();
  await page.waitForTimeout(500);
  await page.locator('.setMenu[data-page="data"]').click();
  await page.waitForTimeout(400);
}

/** Wait until the game has started on the page (its keep read, the tools' hook up), then close what cards it raised. */
export async function ready(page) {
  await page.waitForFunction(() => typeof window.__game?.meta?.crowns === 'number' && !!window.__game?.home, null, { timeout: 90000 });
  await page.waitForTimeout(1500);
  await clearCards(page);
}

/** A run as the game's own code makes and saves it: an army's first wave with four heroes hired (the sim bundled and asked). */
export async function simRun() {
  const esbuild = await import('esbuild');
  const { pathToFileURL } = await import('node:url');
  const out = 'out/fix-saves/sim-run.cjs';
  await esbuild.build({
    stdin: { contents: `import { armyRun, summon } from './src/sim/run'; import { newCastle } from './src/sim/castle';
      const r = armyRun(21, 'orcs', ['knight', 'samurai', 'kunoichi', 'archer', 'wizard'], newCastle()); for (let i = 0; i < 4; i++) summon(r);
      module.exports = JSON.parse(JSON.stringify(r));`, resolveDir: process.cwd(), loader: 'ts' },
    outfile: out, bundle: true, platform: 'node', format: 'cjs', logLevel: 'silent', loader: { '.png': 'empty', '.webp': 'empty' },
  });
  return (await import(`${pathToFileURL(out).href}?${Date.now()}`)).default;
}
