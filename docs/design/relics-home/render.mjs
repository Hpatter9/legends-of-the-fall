// RELICS-HOME: renders the four mock-up pages to 393x852 pictures beside them. node docs/design/relics-home/render.mjs
import { createRequire } from 'node:module';
import { chromiumPath } from '../../../tools/lib/browser.mjs';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const here = fileURLToPath(new URL('.', import.meta.url));
const b = await chromium.launch({ executablePath: chromiumPath() });
const p = await b.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 });
for (const n of ['option-a', 'option-b', 'option-c', 'in-run']) {
  await p.goto(`file://${here}${n}.html`);
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${here}${n}-393.jpg`, type: 'jpeg', quality: 84 });
  console.log(n);
}
await b.close();
