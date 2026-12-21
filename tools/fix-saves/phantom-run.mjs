// FIX-SAVES (docs/notes/fix-saves.md): the Rookery opened and closed with no run going. Closing it saved "the run", which with none
// going is the board behind the home screen, a run never begun: the camp then offered to carry it on. The storage must hold no run.
//
//   npm run web && node tools/fix-saves/phantom-run.mjs        (ROOT=<folder> for another build)
import { serve, launch, phone, ready, midSave } from './lib.mjs';
import { settled } from '../lib/settledSave.mjs';

const server = serve(process.env.ROOT || 'out/web');
const browser = await launch();
const save = { ...midSave(), ...settled(midSave()) };
const { page, errors } = await phone(browser, (s) => localStorage.setItem('legends.meta', JSON.stringify(s)), save);
await page.goto(`http://localhost:${server.address().port}/`);
await ready(page);
const fails = [];
const runSaved = () => page.evaluate(() => localStorage.getItem('legends.run'));
if ((await runSaved()) !== null) fails.push('a run was saved before anything was done');
await page.evaluate(() => window.__game.gacha.open());
await page.waitForTimeout(800);
await page.evaluate(() => window.__game.gacha.close());
await page.waitForTimeout(500);
const after = await runSaved();
if (after !== null) fails.push(`closing the Rookery saved a run never begun (wave ${JSON.parse(after).stage}, ${JSON.parse(after).roster.length} heroes hired)`);
if (errors.length) fails.push(`page errors: ${errors.join('; ')}`);
console.log(fails.length ? `FAILED\n- ${fails.join('\n- ')}` : 'The Rookery closed with no run going: no run is saved');
await browser.close();
server.close();
if (fails.length) process.exit(1);
