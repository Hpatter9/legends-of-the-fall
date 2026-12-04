// The tools' one way to find a browser (TOOLS-BROWSER). Many tools used to name a Chromium by its path in one container
// (`/opt/pw-browsers/chromium-1194/...`), and broke when the container's browsers moved on. They ask this instead:
//
//   import { chromiumPath, launchChromium } from '../lib/browser.mjs';
//   const browser = await chromium.launch({ executablePath: chromiumPath(), args: [...] });   // or: await launchChromium({ args })
//
// `chromiumPath()` is undefined (Playwright's own browser) when the browser bundled with this machine's Playwright is installed; else the
// path in CHROMIUM_PATH (or the older CHROMIUM and CHROME some tools read), if it exists; else the first known path that exists; else
// undefined again, so Playwright says plainly which browser it wants installed.
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';

/** Playwright: the one the repo resolves (`npm install` or NODE_PATH), else the machine's tools' copy. */
function loadPlaywright() {
  for (const from of [import.meta.url, '/opt/node-tools/node_modules/', '/usr/lib/node_modules/', '/usr/local/lib/node_modules/']) {
    try {
      return createRequire(from)('playwright');
    } catch {
      // (not there: the next)
    }
  }
  throw new Error('Playwright not found: run `npm install playwright`, or set NODE_PATH to where it is installed.');
}
export const playwright = loadPlaywright();

/** Chromiums a container has been known to keep, newest first. */
export const KNOWN_PATHS = [
  '/opt/pw-browsers/chromium',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
];

/** Whether the browser this Playwright was built for is installed (then no path need be given). */
export function bundledReady() {
  try {
    const p = playwright.chromium.executablePath();
    return !!p && existsSync(p);
  } catch {
    return false;
  }
}

/** The Chromium to launch: undefined for Playwright's own (installed), else CHROMIUM_PATH, else a known path that exists. */
export function chromiumPath() {
  if (bundledReady()) return undefined;
  for (const v of [process.env.CHROMIUM_PATH, process.env.CHROMIUM, process.env.CHROME]) if (v && existsSync(v)) return v;
  return KNOWN_PATHS.find((p) => existsSync(p));
}

/** Launch Chromium with these options, the browser found by `chromiumPath()` (an `executablePath` given here wins). */
export function launchChromium(options = {}) {
  const executablePath = options.executablePath ?? chromiumPath();
  return playwright.chromium.launch({ ...options, ...(executablePath ? { executablePath } : {}) });
}
