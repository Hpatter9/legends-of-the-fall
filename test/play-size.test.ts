// PLAY-SIZE (docs/notes/play-size.md): the Play bundle's web files go in an install-time asset pack, so its base module fits Play's
// 200 MB; and the pictures the code imports are files beside game.js (the small ones in icon packs), each listed for offline play.
// The build itself is not run here (it takes a while); these hold its rules in place, and C's check decodes every converted picture.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const build = readFileSync('build.mjs', 'utf8');

test('a picture imported by the code is a file unless it is small, and the service worker lists every one', () => {
  // (LIGHT-CODE: a small one goes to an icon pack, `test/light-code.test.ts`)
  assert.match(build, /if \(contents\.length >= SMALL_ART\) return \{ contents, loader: 'file' \};/);
  assert.match(build, /const SMALL_ART = 16 \* 1024;/);
  assert.match(build, /options\.plugins = \[artFiles\]/);
  // (named by their content, so a changed picture is a new file and an old cache never serves a stale one)
  assert.match(build, /assetNames: '\[dir\]\/\[name\]-\[hash\]'/);
  // (the list comes from what the build wrote, and goes into FILES, which the worker caches whole on install)
  assert.match(build, /ART_FILES = Object\.keys\(result\.metafile\.outputs\)/);
const files = /const FILES = \[\.\.\.new Set\(eval\(.*\n/.exec(build)?.[0] ?? '';
  assert.ok(files.includes("ART_FILES.map((f) => `'${f}'`).join(', ')"), 'every picture left as a file is in the list');
  assert.match(build, /\.replace\('__FILES__', \(\) => quoted\(FILES\)\)/);
  // (and a build whose list misses one fails: held to what it wrote)
  assert.match(build, /const faults = listFaults\(out\);/);
  assert.match(build, /faults\.unlisted\], \['in FILES but not written', faults\.missing\]/);
  // (the worker is written once the build knows the files, in a plain build and on every rebuild of `npm run dev`)
  assert.match(build, /writeServiceWorker\(\);\n    \}\);/);
});

test('the Play bundle carries the web files in an install-time asset pack', () => {
  const pack = readFileSync('android/web/build.gradle', 'utf8');
  assert.match(pack, /apply plugin: 'com\.android\.asset-pack'/);
  assert.match(pack, /packName = "web"/);
  assert.match(pack, /deliveryType = "install-time"/);
  assert.match(readFileSync('android/settings.gradle', 'utf8'), /include ':web'/);
  assert.match(readFileSync('android/app/build.gradle', 'utf8'), /assetPacks = \[":web"\]/);
  // (the files are moved into it under the same `public/` path Capacitor serves from)
  const mover = readFileSync('tools/play-size/pack.mjs', 'utf8');
  assert.match(mover, /const APP = 'android\/app\/src\/main\/assets\/public';/);
  assert.match(mover, /const PACK = 'android\/web\/src\/main\/assets\/public';/);
});

test('the workflow builds the Play bundle from the Play web build, packed, and checks its size before releasing it', () => {
  const wf = readFileSync('.github/workflows/android.yml', 'utf8');
  const steps = ['npm run web:play', 'npx cap sync android', 'node tools/play-size/pack.mjs', './gradlew bundleRelease', 'node tools/play-size/sizes.mjs'];
  let at = wf.indexOf('./gradlew assembleRelease');
  assert.ok(at > 0, 'the APK is built first, from the plain web build');
  for (const s of steps) {
    const next = wf.indexOf(s, at);
    assert.ok(next > at, `${s} comes after the step before it`);
    at = next;
  }
  assert.ok(wf.indexOf('legends-of-the-last-keep-*.aab') > at, 'the bundle is attached to the release');
});

// PLAY-SIZE C (the owner's call, 2026-11-14): the shipped PNGs as lossless WebP, written by the build; src/art's PNGs untouched.
test('the build writes imported PNGs and the awakened sheets as lossless WebP, and the code names the WebP', () => {
  assert.match(build, /import \{ losslessWebp \} from '\.\/tools\/play-size\/webpLossless\.mjs';/);
  assert.match(build, /build\.onResolve\(\{ filter: \/\\\.png\$\/ \}/);
  assert.match(build, /losslessWebp\(readFileSync\(`src\/art\/awakened\/\$\{f\}`\), \{ always: true \}\)/);
  const enc = readFileSync('tools/play-size/webpLossless.mjs', 'utf8');
  assert.match(enc, /const OPTIONS = \{ lossless: true, exact: true, effort: 4 \};/);
  assert.match(enc, /if \(!\(await samePixels\(png, webp\)\)\) throw/, 'each new encoding is decoded and compared before use');
  const urls = readFileSync('src/render/awakenedArt.ts', 'utf8');
  assert.doesNotMatch(urls, /\.png'/);
  assert.match(urls, /'awakened\/awakened_knight\.webp'/);
  assert.match(readFileSync('tools/ascended/pack.cjs', 'utf8'), /'awakened\/\$\{id\}\.webp'/);
  // (the UI frames the CSS names by URL stay PNG: the owner's call)
  assert.match(build, /UI_FILES\.push\(`ui\/\$\{f\}`\)/);
});

test('every PNG the build may write as WebP decodes to the very same pixels', () => {
  const run = spawnSync(process.execPath, ['tools/play-size/webp-check.mjs'], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /every pixel the same/);
});

// (PLAY-SIZE 2: in the app, Capacitor's local server answers a video's Range request with the file from its first byte whatever
//  offset was asked (WebViewLocalServer.handleLocalRequest), so a film plays only if the WebView never has to seek for its index:
//  the `moov` box must come before the `mdat` (ffmpeg's `-movflags +faststart`). The same holds in the base module or the asset pack.)
const boxes = (file: string): string[] => {
  const b = readFileSync(file);
  const out: string[] = [];
  for (let i = 0; i + 8 <= b.length; ) {
    let n = b.readUInt32BE(i);
    out.push(b.toString('latin1', i + 4, i + 8));
    if (n === 1) n = Number(b.readBigUInt64BE(i + 8));
    if (n < 8) break;
    i += n;
  }
  return out;
};
const films = (dir: string): string[] =>
  !existsSync(dir) ? [] : readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? films(join(dir, d.name)) : d.name.endsWith('.mp4') ? [join(dir, d.name)] : []));

test('every film the game ships has its index first, so the app can play it from its first byte', () => {
  for (const f of films('src/films')) {
    const order = boxes(f);
    assert.ok(order.includes('moov') && order.includes('mdat'), `${f}: not an MP4 with moov and mdat`);
    assert.ok(order.indexOf('moov') < order.indexOf('mdat'), `${f}: moov after mdat; re-encode with -movflags +faststart`);
  }
});

test('the size check fails a base module over 200 MB and an asset pack over 1.5 GB', () => {
  const sizes = readFileSync('tools/play-size/sizes.mjs', 'utf8');
  assert.match(sizes, /if \(base > 200e6\)/);
  assert.match(sizes, /if \(total - base > 1\.5e9\)/);
});
