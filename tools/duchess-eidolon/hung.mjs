// DUCHESS-EIDOLON: every thing hung on her, on every look and in every pose, as the game itself puts it on (`src/duchessArt.ts`), in one picture to be looked over.
//   node tools/duchess-eidolon/hung.mjs [out.png]
import * as esbuild from 'esbuild';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] ?? 'out/duchess-hung.png';
const b = await esbuild.build({
  stdin: { contents: "import { duchessSheet } from './src/duchessArt'; import { SEVENTH } from './src/sim/seventh'; SEVENTH.on = true; window.sheet = duchessSheet;", resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, write: false, format: 'iife', target: 'es2023', loader: { '.png': 'dataurl', '.webp': 'dataurl' }, define: { __SHOP__: 'false' }, logLevel: 'warning',
});
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1760, height: 1200 } });
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await page.route('http://hung.test/', (r) => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0;background:#46594f">' }));
await page.goto('http://hung.test/');
await page.addScriptTag({ content: b.outputFiles[0].text });
await page.evaluate(async () => {
  // (one cel of each act: mid stride, standing, going down, lying, her head going down, her head down)
  const cels = [1, 6, 13, 16, 19, 21];
  const c = Object.assign(document.createElement('canvas'), { width: 1760, height: 1200 });
  document.body.append(c);
  const g = c.getContext('2d');
  for (const [i, hat] of ['crown', 'wizard', 'quiver'].entries())
    for (const look of [1, 2, 3, 4]) {
      let s = null;
      for (let n = 0; n < 60 && !(s = window.sheet(144, look, hat)); n++) await new Promise((r) => setTimeout(r, 50));
      cels.forEach((cel, k) => g.drawImage(s, (cel % 6) * 144, Math.floor(cel / 6) * 144, 144, 144, (look % 2 ? 0 : 880) + k * 140 - 10, i * 400 + (look > 2 ? 195 : 0), 190, 190));
    }
});
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, await page.screenshot());
await browser.close();
console.log(out);
