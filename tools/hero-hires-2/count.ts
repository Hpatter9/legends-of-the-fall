// HERO-HIRES-2 (docs/notes/hero-hires-2.md): every battle sheet a hero can wear (each grade's form, its awakened form, and the view from
// behind of each), with its frames and its file, to size a 2x repaint of them all.
//   npx esbuild tools/hero-hires-2/count.ts --bundle --platform=node --loader:.png=file --loader:.webp=empty --outdir=out/hh2 --log-level=error && node out/hh2/count.js
import { statSync } from 'node:fs';
import { ALL_HEROES, UNITS, formOf } from '../../src/sim/units';
import { awakenedSheet } from '../../src/render/awakenLook';
import layout from '../../src/art/units/sheets.json';
import awakened from '../../src/art/awakened/manifest.json';
type L = { w: number; h: number; counts: Record<string, number>; rear?: string };
const LAYOUT = { ...(layout as unknown as object), ...(awakened.layouts as unknown as object) } as Record<string, L>;
const files = ['src/art/units/', 'src/art/awakened/', 'src/art/mythic/', 'src/art/resonance/'];
const sizeOf = (s: string): number => { for (const d of files) try { return statSync(`${d}${s}.png`).size; } catch {} return 0; };
const all = new Set<string>();
const per: Record<string, string[]> = {};
for (const k of ALL_HEROES) {
  const set = new Set<string>();
  for (const g of [1, 2, 3]) for (const step of [0, 1]) set.add(awakenedSheet(formOf(UNITS[k], g), step));
  for (const s of [...set]) if (LAYOUT[s]?.rear) set.add(LAYOUT[s].rear!);
  per[k] = [...set].filter((s) => LAYOUT[s]);
  for (const s of per[k]) all.add(s);
}
let frames = 0, bytes = 0, px = 0;
for (const s of all) { const l = LAYOUT[s]; const n = Object.values(l.counts).reduce((a, b) => a + b, 0); frames += n; bytes += sizeOf(s); px += n * l.w * l.h; }
console.log(JSON.stringify({ heroes: ALL_HEROES.length, sheets: all.size, frames, mb: +(bytes / 1e6).toFixed(1), framePx: px, knight: per.knight.map((s) => [s, Object.values(LAYOUT[s].counts).reduce((a, b) => a + b, 0), sizeOf(s)]) }));
