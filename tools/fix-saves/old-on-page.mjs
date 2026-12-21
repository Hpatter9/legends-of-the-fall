// FIX-SAVES (docs/notes/fix-saves.md): each old version's save (test/fixtures/fix-saves/<version>.json, made by that version's own
// code) opened in the built game: its keep past the starter pick with its run at wave 1, then its new keep. The game must start (no
// "Could not start"), reach the camp or the new game's first screen, throw no error, take neither the keep nor the run for a damaged
// one, and keep the crowns it had; opened a second time, nothing more is paid.
//
//   npm run web && node tools/fix-saves/old-on-page.mjs [version ...]
import { readdirSync, readFileSync } from 'node:fs';
import { serve, launch, phone, clearCards, storageOf } from './lib.mjs';

const DIR = 'test/fixtures/fix-saves';
const want = process.argv.slice(2);
const olds = readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')))
  .filter((o) => !want.length || want.includes(o.version)).sort((a, b) => Number(a.version.split('.')[1]) - Number(b.version.split('.')[1]));
const server = serve(process.env.ROOT || 'out/web');
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();
const fails = [];
for (const old of olds) {
  for (const which of ['started', 'picked', 'fresh']) {
    const save = old[which];
    if (!save || (which === 'picked' && old.started)) continue;
    const label = `${old.version} ${which}`;
    const { page, errors } = await phone(browser, ([s, run]) => {
      localStorage.setItem('legends.meta', JSON.stringify(s));
      if (run) localStorage.setItem('legends.run', JSON.stringify(run));
    }, [save, which === 'fresh' ? null : old.run ?? null]);
    const state = () => page.evaluate(() => ({
      stopped: /Could not start/.test(document.querySelector('#loading')?.textContent ?? '') ? document.querySelector('#loading').textContent : '',
      home: !!window.__game?.home && !document.querySelector('#home')?.hidden,
      // (a new keep's first screens: the title, the king's pick, the starter's)
      first: !!document.querySelector('#titleBeat'),
      game: !!window.__game?.meta,
      damaged: !!document.querySelector('#saveUnreadable, #runUnreadable'),
    }));
    // (a keep with no king chosen, or no heroes picked, opens on the new game's screens (the title, a film, the king's pick, the starter's),
    // not the camp: for those, the game must only not stop, and take nothing for damaged)
    const kingless = which === 'fresh' || (save.king && Array.isArray(save.king.owned) && !save.king.owned.length) || save.starter?.pick === null;
    try {
      await page.goto(base);
      const seen = "/Could not start/.test(document.querySelector('#loading')?.textContent ?? '') || !!window.__game?.home || !!document.querySelector('#saveUnreadable, #runUnreadable')";
      await page.waitForFunction(seen, null, { timeout: kingless ? 30000 : 90000 }).catch((e) => {
        if (!kingless) throw e;
      });
      const s1 = await state();
      if (s1.stopped) fails.push(`${label}: ${s1.stopped}`);
      if (s1.damaged) fails.push(`${label}: taken for a damaged save`);
      if (!kingless && !s1.stopped) {
        await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 }).catch(() => fails.push(`${label}: never reached the camp`));
        await page.waitForTimeout(1500);
        await clearCards(page);
        const st = await storageOf(page);
        const m = JSON.parse(st['legends.meta']);
        if (!(m.crowns >= save.crowns)) fails.push(`${label}: ${save.crowns} crowns became ${m.crowns}`);
        if (st['legends.meta.unreadable'] || st['legends.run.unreadable']) fails.push(`${label}: something was kept aside as damaged`);
        // (a second visit pays nothing more)
        await page.reload();
        await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 90000 });
        await page.waitForTimeout(1500);
        await clearCards(page);
        const m2 = JSON.parse((await storageOf(page))['legends.meta']);
        if (m2.crowns !== m.crowns || m2.stones !== m.stones || m2.stash.length !== m.stash.length) fails.push(`${label}: the second visit changed the keep (${m.crowns} crowns, ${m.stones} stones, ${m.stash.length} chests, then ${m2.crowns}, ${m2.stones}, ${m2.stash.length})`);
        console.log(`${label}: the camp, ${m.crowns} crowns (from ${save.crowns}), ${m.unlocked.length} heroes; a second visit the same`);
      } else if (!s1.stopped) console.log(`${label}: the new game's first screens, nothing stopped`);
    } catch (e) {
      fails.push(`${label}: ${String(e).split('\n')[0]}`);
    }
    if (errors.length) fails.push(`${label}: page errors: ${[...new Set(errors)].join('; ')}`);
    await page.context().close();
  }
}
console.log(fails.length ? `FAILED\n- ${fails.join('\n- ')}` : `Old saves on the page: all ${olds.length} versions start and keep what they had`);
await browser.close();
server.close();
if (fails.length) process.exit(1);
