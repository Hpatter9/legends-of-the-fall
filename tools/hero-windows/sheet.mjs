// HERO-WINDOWS: every window on contact sheets, drawn by the game's own shader and rules, to be looked at by eye.
//   node tools/hero-windows/sheet.mjs OUT_DIR [small|tall|dark] [plain|awakened] [--only a,b,c] [--rank N] [--cols N] [--px N]
import { mkdirSync } from 'node:fs';
import * as esbuild from 'esbuild';
import { serve, playwright, chromiumPath, heroKinds } from '../hero-field/lib.mjs';
const [dir = 'out/hero-windows', how = 'small', form = 'plain'] = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !all[i - 1]?.startsWith('--'));
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
mkdirSync(dir, { recursive: true });
const kinds = arg('--only')?.split(',') ?? heroKinds();
const js = esbuild.buildSync({ stdin: { resolveDir: '.', loader: 'ts', contents: `
import { GlassGl } from './src/render/glassGl'; import { WINDOW_DATA } from './src/heroWindowsData'; import { faceBox } from './src/heroFaceRules';
import { cropOf, panesOf, rgbOf, rankLook, ARCH, HOLE } from './src/heroWindowRules'; import { layBody, layWindow, glowOf } from './src/windowPaint'; import { heroName } from './src/sim/heroNames';
const load = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
window.draw = async (kinds, how, aw, cols, W, rank) => { const gl = new GlassGl(), tall = how === 'tall', H = Math.round(W * ARCH.h / ARCH.w), c = document.createElement('canvas'); c.width = cols * W; c.height = Math.ceil(kinds.length / cols) * (H + 16); const g = c.getContext('2d'); g.fillStyle = '#14161e'; g.fillRect(0, 0, c.width, c.height); const arch = await load('/src/art/hero-windows/arch.webp');
 for (let i = 0; i < kinds.length; i++) { const k = kinds[i], key = k + (aw ? '-awakened' : ''), d = WINDOW_DATA[key], art = await load(aw ? '/src/art/heroes/awakened-' + k + '.webp' : '/src/art/heroes/' + k + '-portrait.webp'), lead = await load('/src/art/hero-windows/' + key + '.webp'), r = rank < 0 ? i % 5 : rank, look = rankLook(r, aw), s = W / ARCH.w;
  const w = Math.round(HOLE.w * s), h = Math.round(HOLE.h * s); gl.draw({ art, lead, crop: cropOf(key, faceBox(k, aw), tall), glass: d.glass.map(rgbOf), panes: panesOf(key, tall), lum: d.lum, whole: d.whole, line: tall ? .0052 : .0085, metal: look.lead, light: look.light, dark: how === 'dark', shape: true }, w, h);
  const glass = document.createElement('canvas'); glass.width = w; glass.height = h; glass.getContext('2d').drawImage(gl.canvas, 0, 0); const x = i % cols * W, y = Math.floor(i / cols) * (H + 16); const glow = glowOf(glass); layWindow(g, x, y, s, 1, layBody(s, 1, glass, arch, look, how === 'dark', glow), look.light, how === 'dark' ? null : glow); g.fillStyle = '#fff'; g.font = '12px sans-serif'; g.fillText(k + ' ' + heroName(k), x + 6, y + H + 11); gl.forget(art); gl.forget(lead); }
 document.body.style.margin = 0; document.body.append(c); };` }, bundle: true, format: 'iife', write: false, loader: { '.png': 'empty', '.webp': 'empty' }, logLevel: 'error' }).outputFiles[0].text;
const server = serve('.');
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const cols = Number(arg('--cols') ?? (how === 'tall' ? 7 : 10)), px = Number(arg('--px') ?? (how === 'tall' ? 260 : 180));
const per = how === 'tall' ? cols * 2 : cols * 7;
for (let i = 0; i * per < kinds.length; i++) {
  const page = await browser.newPage({ viewport: { width: cols * px, height: 400 } });
  page.on('console', (m) => m.text().includes('ReadPixels') || console.log(m.text())); page.on('pageerror', (e) => console.log(e.message));
  await page.goto(`http://localhost:${server.address().port}/tools/hero-windows/sheet.html`);
  await page.addScriptTag({ content: js });
  await page.evaluate(([k, h, a, c, p, r]) => window.draw(k, h, a, c, p, r), [kinds.slice(i * per, i * per + per), how, form === 'awakened' ? 1 : 0, cols, px, Number(arg('--rank') ?? -1)]);
  const path = `${dir}/${how}-${form}${kinds.length > per ? `-${i + 1}` : ''}.jpg`;
  await page.locator('canvas').screenshot({ path, type: 'jpeg', quality: 88 });
  console.log(path); await page.close();
}
await browser.close(); server.close();
