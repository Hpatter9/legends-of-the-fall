// FIX-SPEED 2 (docs/notes/fix-speed.md): the memory the game holds at the camp, as the Android app would (no network wait): the resident
// memory of the browser's processes (the page's and the graphics card's; the software card here keeps its pictures in it), with the camp just up, and again once everything
// loading behind is in and half a minute has passed. Chromium's own baseline (a blank page) is taken off.
//   npm run web && node tools/fix-speed/campmem.mjs     ROOT=<another build> for the "before"
import { readFileSync } from 'node:fs';
import { serve, launch, phone } from './lib.mjs';
const srv = serve();
const browser = await launch();
const { page } = await phone(browser);
const session = await browser.newBrowserCDPSession();
const mb = async () => {
  const { processInfo } = await session.send('SystemInfo.getProcessInfo');
  // (Pss: shared pages are split between the processes that share them, so the sum counts nothing twice)
  return Math.round(processInfo.filter((p) => /renderer|GPU/i.test(p.type)).reduce((n, p) => n + Number(/^Pss:\s+(\d+)/m.exec(readFileSync(`/proc/${p.id}/smaps_rollup`, 'utf8'))?.[1] ?? 0), 0) / 1024);
};
await page.goto('about:blank');
const base = await mb();
const t0 = Date.now();
await page.goto(`http://localhost:${srv.port()}/`, { timeout: 120000 });
await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('loading'), null, { timeout: 120000 });
const up = ((Date.now() - t0) / 1000).toFixed(1);
await page.waitForTimeout(1000);
const first = (await mb()) - base;
await page.waitForFunction(() => !window.__sheets || window.__sheets().behind === 0, null, { timeout: 120000 });
await page.waitForTimeout(25000);
console.log(JSON.stringify({ campUpS: Number(up), MBcampJustUp: first, MBsettled: (await mb()) - base }));
await browser.close();
srv.server.close();
