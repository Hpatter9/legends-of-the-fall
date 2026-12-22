// FIX-SPEED 2 (docs/notes/fix-speed.md): a new player who reads the title for three seconds: when Begin can be tapped, when the intro's file
// is in, how long after Begin it plays, and when the king's pick is up; CPU x4, the whole line (the offline worker's part too) held to 20 Mbps.
//   npm run web && node tools/fix-speed/film.mjs     ROOT=<another build>
import { serve, launch, phone } from './lib.mjs';
const srv = serve({ mbps: 20 }); const browser = await launch(); const { page, cdp } = await phone(browser, { withSave: false, worker: true });
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await cdp.send('Network.enable');
const t0 = Date.now(); const at = () => +((Date.now() - t0) / 1000).toFixed(1); const urls = new Map(); let film = null, last = 0;
cdp.on('Network.requestWillBeSent', (e) => urls.set(e.requestId, e.request.url));
cdp.on('Network.loadingFinished', (e) => { if (/intro/.test(urls.get(e.requestId) ?? '')) film = at(); });
await page.goto(`http://localhost:${srv.port()}/`, { waitUntil: 'commit' });
await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Begin' && b.offsetParent), null, { timeout: 120000, polling: 50 });
const title = at(); await page.waitForTimeout(3000); // (three seconds to read the title)
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Begin').click()); const begin = at();
await page.waitForFunction(() => { const v = document.querySelector('video'); return v && v.currentTime > 0; }, null, { timeout: 120000, polling: 50 }); const plays = at();
await page.waitForFunction(() => document.querySelector('.omVeil#kingPick'), null, { timeout: 120000, polling: 100 }); const king = at();
console.log(JSON.stringify({ title, begin, filmFileIn: film, filmPlays: plays, waitAfterBegin: +(plays - begin).toFixed(1), kingPick: king }));
await browser.close(); process.exit(0);
