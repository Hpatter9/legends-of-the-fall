// NEXT-FIGHT (docs/notes/next-fight.md): the camp after the Orc Warband's Hard win, at one phone size (SIZE=393x852), from a copy of a
// walked save (PROFILE, a browser profile kept by tools/new-player): the camp's "enemy below", the war table with its glowing camp, and
// the War Room page the glowing camp opens. Any run in progress is put away first, so the camp shows what it points at after a win.
//   PROFILE=out/np-shot-393 SIZE=393x852 node tools/next-fight/shots.mjs
import { open, VW } from '../new-player/lib.mjs';

const OUT = 'docs/samples/next-fight';
const p = await open({ fresh: false });
const { page } = p;
await p.wait(4000);
// (the build just made, not one the service worker cached; and no run in progress, even the one the page writes as it is put away)
await page.evaluate(async () => {
  for (const r of (await navigator.serviceWorker?.getRegistrations?.()) ?? []) await r.unregister();
  for (const k of await caches.keys()) await caches.delete(k);
  localStorage.removeItem('legends.run');
  addEventListener('pagehide', () => localStorage.removeItem('legends.run'));
});
await page.reload();
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
await p.wait(4000);
const shot = (name) => page.screenshot({ path: `${OUT}/${name}-${VW}.jpg`, type: 'jpeg', quality: 80 });
const words = await page.evaluate(() => document.querySelector('.cpEyebrow')?.parentElement?.innerText?.replace(/\n/g, ' · ') ?? '');
await shot('camp-after-hard');
console.log(`camp-after-hard-${VW}: ${words}`);
await page.evaluate(() => document.getElementById('hmBattle')?.click());
await p.wait(3000);
await shot('war-table');
const glow = await page.evaluate(() => {
  const t = document.querySelector('.wtRoot')?.table;
  const i = t?.states?.indexOf('next') ?? -1;
  const at = i >= 0 ? t.campOnScreen(i) : null;
  const r = document.querySelector('.wtRoot .wtCanvas')?.getBoundingClientRect();
  return { i, at: at && r ? [r.left + at[0], r.top + at[1] - 30] : null };
});
console.log(`war-table-${VW}: glowing camp ${glow.i}`);
if (glow.at) {
  await p.tap(...glow.at);
  await p.wait(2500);
  await shot('war-room');
  console.log(`war-room-${VW}: ${await page.evaluate(() => document.querySelector('.omTitle')?.textContent ?? '')}`);
}
console.log(p.errors.length ? p.errors.join('\n') : 'no page errors');
await page.context().close();
process.exit(0);
