// CREDITS-NOW (docs/notes/credits-now.md): every asset file the game can ship, with the credit that covers it.
//
//   node tools/credits-now/audit.mjs            the summary: how many files each credit covers, and any file with none
//   node tools/credits-now/audit.mjs --list     every file with its credit, grouped by credit
//   node tools/credits-now/audit.mjs --unused   also the files under src/ that the build neither bundles nor copies
//
// It exits with 1, naming them, if a file has no credit, or a rule's CREDITS.md words or Credits page entry are not there. A rule
// that covers nothing (its files are gone) is only reported: take it out, and its credit lines with it.
// The rules are `credits-map.json` (beside CREDITS.md); `check.mjs` holds the check, which `test/credits-now.test.ts` runs too.
import * as esbuild from 'esbuild';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assetFiles, audit, globRe, readMap } from './check.mjs';

const args = process.argv.slice(2);
const list = args.includes('--list');
const unused = args.includes('--unused');

// The Credits page's entries, read from the page's own data (bundled, as the tests are, since it is TypeScript)
const page = await esbuild.build({ entryPoints: ['src/data/credits.ts'], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'warning' });
const { CREDIT_GROUPS, PLAYER_CREDITS } = await import(`data:text/javascript;base64,${Buffer.from(page.outputFiles[0].text).toString('base64')}`);
const entries = CREDIT_GROUPS.flatMap((g) => PLAYER_CREDITS[g]);
const byId = new Map(entries.map((e) => [e.id, e]));

const files = assetFiles();
const map = readMap();
const res = audit({ files, rules: map.rules, record: readFileSync('CREDITS.md', 'utf8'), pageIds: [...byId.keys()] });

const pageWords = (r) => [].concat(r.page).map((id) => byId.get(id)?.work ?? `(no entry "${id}")`).join(' + ');
const width = Math.max(...res.rules.map((r) => String(r.hits.length).length));
console.log(`${files.length} asset files, ${res.rules.length} rules\n`);
for (const r of res.rules) {
  console.log(`${String(r.hits.length).padStart(width)}  ${r.record}  ->  ${pageWords(r)}`);
  if (list) for (const f of r.hits) console.log(`${' '.repeat(width)}    ${f}`);
}

// The same files by the Credits page's entry (a file whose rule names two entries counts under each)
const perEntry = new Map(entries.map((e) => [e.id, 0]));
for (const r of res.rules) for (const id of [].concat(r.page)) perEntry.set(id, (perEntry.get(id) ?? 0) + r.hits.length);
console.log(`\nBy the Credits page's entry:`);
for (const [id, n] of perEntry) console.log(`${String(n).padStart(5)}  ${id}: ${byId.get(id)?.work ?? '?'}`);

if (unused) {
  // What the build takes: the pictures the code imports (from esbuild's own record of the bundle, as build.mjs makes it) and the
  // folders build.mjs copies (`COPIED`, kept in step with it by hand; a folder it copies from that is missing here is named below)
  const COPIED = [
    'src/art/icon-{192,512}.png', 'src/art/icon-maskable-512.png', 'src/art/backdrop/m1_?.png', 'src/art/areas/*/bg?.png',
    'src/art/crown-terrace/*.webp', 'src/art/ui/*.{png,webp}', 'src/art/ui/{buttons,sweep,release,rune-bench}/*.webp', 'src/art/ui/tactics/*.png',
    'src/art/{castle-remake,keep-map,hero-windows,quest-board,war-table,long-road}/*.webp', 'src/art/king-field/*.{webp,png}',
    'src/art/fx/{king-disc,king-casts,spells,spells/half,blender,summon}/*.webp', 'src/art/awakened/*.png',
    'src/art/{heroes,party-faces,vista,foe-faces,eidolons,gear,shop,relics}/*.webp', 'src/art/eidolons/fx/*.{webp,png}',
    'src/art/assault/*/*.webp', 'src/art/loading/{shattered-crown.webp,crown-mask.png,crown-clouds.webp}',
    'src/audio/*.opus', 'src/audio/redo/*.opus', 'src/sfx/*.opus', 'src/sfx/cues/*.opus', 'src/films/*.mp4', 'src/films/ending/*.mp4', 'node_modules/@fontsource/**',
  ].map(globRe);
  const NOT_COPIED = [/^src\/art\/ui\/tab-/, /^src\/art\/ui\/tavern-hearth\.png$/];
  const build = readFileSync('build.mjs', 'utf8');
  for (const m of build.matchAll(/(?:readdirSync|existsSync)\(['`](src\/[a-z0-9/-]+)['`]\)/g)) {
    if (!files.some((f) => f.startsWith(`${m[1]}/`) && COPIED.some((re) => re.test(f)))) console.log(`\nbuild.mjs copies from ${m[1]}, which COPIED in this tool does not know`);
  }
  const outdir = mkdtempSync(join(tmpdir(), 'credits-now-'));
  const assetLoaders = Object.fromEntries(['.png', '.webp', '.jpg', '.jpeg', '.gif', '.svg', '.opus', '.ogg', '.mp3', '.wav', '.woff', '.woff2'].map((e) => [e, 'file']));
  const bundle = await esbuild.build({ entryPoints: ['src/main.ts'], bundle: true, write: false, outdir, format: 'iife', platform: 'browser', target: 'es2022', metafile: true, logLevel: 'error', loader: assetLoaders });
  rmSync(outdir, { recursive: true, force: true });
  const bundled = new Set(Object.keys(bundle.metafile.inputs));
  const shipped = (f) => bundled.has(f) || (COPIED.some((re) => re.test(f)) && !NOT_COPIED.some((re) => re.test(f)));
  const out = files.filter((f) => !shipped(f));
  console.log(`\n${out.length} asset files the build neither bundles nor copies (credited all the same while they are in src/):`);
  for (const f of out) console.log(`  ${f}`);
  for (const r of res.rules.filter((x) => x.unshipped)) {
    for (const f of r.hits.filter(shipped)) console.log(`\n${f} is marked unshipped in credits-map.json, but the build ships it: give it a Credits page entry`);
  }
}

const problems = [];
for (const f of res.uncovered) problems.push(`no credit: ${f}`);
for (const r of res.badRecord) problems.push(`CREDITS.md has no "${r.record}" (rule for ${[].concat(r.files).join(', ')})`);
for (const r of res.badPage) problems.push(`the Credits page has no entry "${[].concat(r.page).join('", "')}" (rule for ${[].concat(r.files).join(', ')})`);
for (const r of res.stale) console.log(`\nstale rule (it covers nothing; take it and its credit out if the files are gone): ${[].concat(r.files).join(', ')}`);
if (problems.length) {
  console.log(`\n${problems.length} problems:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`\nEvery asset file has a credit.`);
