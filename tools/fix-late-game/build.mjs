// FIX-LATE-GAME: bundles the save builder (`saves.ts`) for the tools here; `node tools/fix-late-game/build.mjs --print` lists each save.
import * as esbuild from 'esbuild';

export const BUNDLE = 'out/fix-late-game/saves.mjs';
export async function loadSaves() {
  await esbuild.build({ entryPoints: ['tools/fix-late-game/saves.ts'], bundle: true, platform: 'node', format: 'esm', target: 'es2023', outfile: BUNDLE, logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty' } });
  return import(new URL(`../../${BUNDLE}`, import.meta.url).href);
}

if (process.argv.includes('--print')) {
  const S = await loadSaves();
  for (const d of S.DAYS) {
    const t = Date.now();
    const m = S.ladder(d);
    console.log(`day ${String(d).padStart(3)}: ${S.summary(m)}  (${JSON.stringify(m).length} bytes, ${Date.now() - t} ms)`);
  }
  for (const [name, m] of [['maxed', S.maxed()], ['maxed-rich', S.maxed(999_999_999, 999_999)]]) console.log(`${name}: ${S.summary(m)}  (${JSON.stringify(m).length} bytes)`);
}
