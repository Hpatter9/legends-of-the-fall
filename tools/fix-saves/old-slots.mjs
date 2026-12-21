// FIX-SAVES 2 (docs/notes/fix-saves.md): a keep with a run left in the Last Stand's old slot, opened in the built game: the run is paid
// once, the slot is emptied once the keep is written, and a second visit pays nothing more.
//
//   npm run web && node tools/fix-saves/old-slots.mjs
import { serve, launch, phone, ready, storageOf, midSave } from './lib.mjs';
import { settled } from '../lib/settledSave.mjs';

const server = serve(process.env.ROOT || 'out/web');
const browser = await launch();
const save = { ...midSave(), ...settled(midSave()) };
const { page, errors } = await phone(browser, (s) => {
  localStorage.setItem('legends.meta', JSON.stringify(s));
  localStorage.setItem('legends.stand', JSON.stringify({ v: 1, seed: 99, wave: 14, best: 14, armies: ['orcs'] }));
}, save);
await page.goto(`http://localhost:${server.address().port}/`);
await ready(page);
const fails = [];
const a = await storageOf(page);
const paid = JSON.parse(a['legends.meta']).crowns - save.crowns;
if (!(paid > 0)) fails.push(`the old run was not paid (${paid} crowns)`);
if ('legends.stand' in a) fails.push('the old slot is still there after the keep was written');
await page.reload();
await ready(page);
const b = await storageOf(page);
if (JSON.parse(b['legends.meta']).crowns !== save.crowns + paid) fails.push(`a second visit changed the crowns (${JSON.parse(b['legends.meta']).crowns}, was ${save.crowns + paid})`);
if (errors.length) fails.push(`page errors: ${errors.join('; ')}`);
console.log(fails.length ? `FAILED\n- ${fails.join('\n- ')}` : `An old slot: paid once (${paid} crowns), emptied once the keep was written, nothing more on a second visit`);
await browser.close();
server.close();
if (fails.length) process.exit(1);
