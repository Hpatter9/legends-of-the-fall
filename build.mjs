// Builds the phone version into out/web: the game bundle, the page, the app's manifest and icons, and a service
// worker so it plays offline once loaded (what GitHub Pages serves).
//
//   npm run web     build once
//   npm run dev     build, then serve out/web and rebuild on every change (http://localhost:8000)
import { ships } from './tools/unshipped.mjs';
import * as esbuild from 'esbuild';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { basename, extname, relative, resolve } from 'node:path';
import { losslessWebp } from './tools/play-size/webpLossless.mjs';
import { listFaults } from './tools/fix-first-hour/list.mjs';

const serve = process.argv.includes('--serve');
// (`--board 7x9` builds with the old board size, to compare against the usual one)
const boardArg = process.argv.indexOf('--board') >= 0 ? process.argv[process.argv.indexOf('--board') + 1] : null;
const out = process.argv.indexOf('--out') >= 0 ? process.argv[process.argv.indexOf('--out') + 1] : 'out/web';
// (STORE-READY: `--store play` builds the Google Play version, which never looks for updates outside Play: `src/appUpdate.ts`,
//  `docs/notes/store-readiness.md`. With no flag the build is the web page and the GitHub release's app, as before)
const storeArg = process.argv.indexOf('--store') >= 0 ? process.argv[process.argv.indexOf('--store') + 1] : '';
// (IAP, docs/notes/iap.md: the Play build reads RevenueCat's public Android key from REVENUECAT_ANDROID_KEY, which the workflow passes from a
//  GitHub secret; no other build carries it, and none is committed. Without it the Play build's Shop says it is not set up)
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
let commit = 'dev';
try {
  commit = execSync('git rev-parse --short HEAD').toString().trim();
} catch {
  /* not a checkout */
}
const version = `${pkg.version} · ${commit}${serve ? ' · dev-' + Math.floor(Date.now() / 1000) : ''}`;

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// (UI-STANDARD: the painted tactic icons, once drawn (docs/notes/ui-standard.md): src/art/ui/tactics/<id>.png, or the art branch's
//  art-source/ui/tactics/<id>.png until they are copied in. Each found is served as ui/tactics/<id>.png and cached; the button shows it in
//  place of its drawn icon. None found: the drawn icons, as now)
const TACTIC_IDS = ['advance', 'hold', 'charge'];
const tacticArt = (id) => [`src/art/ui/tactics/${id}.png`, `art-source/ui/tactics/${id}.png`].find((p) => existsSync(p));
const TACTIC_ART = TACTIC_IDS.filter((id) => tacticArt(id));
// (COMBAT-KING: a king's painted sheets on the field (docs/notes/combat-king-art.md): src/art/king-field/<ruler>-<sheet>.webp, cut from the
//  owner's paintings in art-source/king-field/ by tools/combat-king/cut-art.py. Each found is served as ui/king-field/<file> and cached; the
//  field's king plays it in place of its stand-in (`render/kingField.ts`). A sheet not found: the ruler sheet stands in. The 36 MB of
//  source paintings are never served)
const kingArtDirs = ['src/art/king-field'].filter((d) => existsSync(d));
const KING_ART = {};
for (const d of kingArtDirs)
  for (const f of readdirSync(d).filter((f) => /\.(webp|png)$/.test(f))) KING_ART[f.replace(/\.(webp|png)$/, '')] ??= `${d}/${f}`;
// (LONG-ROAD 2: the owner's paintings for the road's map, cut by tools/long-road/pack.py into src/art/long-road/<name>.webp; each found is
//  served as ui/long-road/<name>.webp and cached, and the map draws it in place of its stand-in (`roadMapRules.ts` `artUrl`))
// (FIX-FIRST-HOUR: RAVENS stage 4's paintings, src/art/ravens/<name>.webp, cut by tools/ravens/cut.py once they are painted; each found is
//  served as ravens/<name>.webp and cached, and the page is told which are in (`__RAVEN_ART__`), so it asks for none that is not: until
//  then the Heroes page's stand-ins show and no start asks the server, or a plane's dead connection, for four files that are not there)
const RAVEN_ART = existsSync('src/art/ravens') ? readdirSync('src/art/ravens').filter((f) => f.endsWith('.webp') && ships(`ravens/${f}`)).map((f) => f.slice(0, -5)).sort() : [];
const ROAD_ART = existsSync('src/art/long-road') ? readdirSync('src/art/long-road').filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)) : [];
// (EIDOLON-FILM-WIRE: the Eidolon chains' films, `src/films/<chain>-<prologue|part|trial|binding>.mp4`, rendered by tools/eidolon-film/; the
// page is told which are in (`__FILMS__`, `eidolonFilmRules.ts`), so a chain's films are added by adding its files)
const FILMS = existsSync('src/films') ? readdirSync('src/films').filter((f) => f.endsWith('.mp4')).map((f) => f.slice(0, -4)).sort() : [];
// (FILM-WIRE-2: the rulers' own cuts of the ending, `src/films/ending/the-ending-<ruler>.mp4`: the web build alone, served as
// films/ending/<name>.mp4 but never listed for offline play (the Iron Stag's `the-ending.mp4`, listed, plays in a cut's place when it cannot
// be fetched); the store build has none. The page is told which rulers have one (`__ENDING_CUTS__`, `storyFilmRules.ts`))
const ENDING_CUTS = storeArg !== 'play' && existsSync('src/films/ending') ? readdirSync('src/films/ending').filter((f) => /^the-ending-[a-z_]+\.mp4$/.test(f)).map((f) => f.slice('the-ending-'.length, -4)).sort() : [];
const options = {
  entryPoints: ['src/main.ts'],
  outfile: `${out}/game.js`,
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  // (`--plain`: names kept as written, for reading a CPU profile: `tools/wave-delay/profile.mjs`)
  minify: !serve && !process.argv.includes('--plain'),
  sourcemap: true,
  logLevel: 'warning',
  // (PLAY-SIZE: a picture imported by the code is a file beside game.js (`art/<folder>/<name>-<hash>.<ext>`, listed in the service
  //  worker's FILES from the build's own record) unless it is under SMALL_ART, which goes to an icon pack (LIGHT-CODE, below), where
  //  every picture was once a data URL inside game.js: `artFiles` below. The loader here is only the fallback for anything the plugin does not see)
  loader: { '.png': 'dataurl', '.webp': 'dataurl' },
  assetNames: '[dir]/[name]-[hash]',
  metafile: true,
  // (LIGHT-CODE: a small picture by its key, from the icon packs; one whose pack could not be had, even asked for twice, is an empty pixel)
  banner: { js: "var __icon=(k)=>(window.__ICONS||{})[k]||'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';" },
  define: { __GAME_VERSION__: JSON.stringify(version), __TACTIC_ART__: JSON.stringify(TACTIC_ART), __KING_ART__: JSON.stringify(Object.fromEntries(Object.entries(KING_ART).map(([k, p]) => [k, `ui/king-field/${p.split('/').pop()}`]))), __STORE__: JSON.stringify(storeArg), __ROAD_ART__: JSON.stringify(ROAD_ART), __RAVEN_ART__: JSON.stringify(RAVEN_ART), __FILMS__: JSON.stringify(FILMS), __ENDING_CUTS__: JSON.stringify(ENDING_CUTS), __RC_KEY__: JSON.stringify(storeArg === 'play' ? process.env.REVENUECAT_ANDROID_KEY ?? '' : ''), ...(boardArg ? { __BOARD__: JSON.stringify(boardArg) } : {}) },
};

// (PLAY-SIZE, docs/notes/play-size.md: game.js held every picture the code imports as base64, 208 MB of script that the page, and the
//  app's WebView, parsed and kept in memory from the start. Each picture of SMALL_ART or more is now its own file, fetched when first
//  drawn, as the paintings in the folders below always were; the small icons need no request of their own (LIGHT-CODE, below). The
//  files' names carry their content's hash, so a changed picture is a new file, and the service worker lists every one
//  (`ART_FILES`, from the build's metafile) for offline play)
const SMALL_ART = 16 * 1024;
let ART_FILES = [];
// (PLAY-SIZE C, the owner's call: such a picture that is a PNG is written as lossless WebP, checked pixel for pixel, when that is
//  smaller (`tools/play-size/webpLossless.mjs`); the import is resolved to a `.webp` path of the same name, so the file comes out
//  as `art/<folder>/<name>-<hash>.webp`, and its code gets that URL. The PNG in src/art is untouched)
const artFiles = {
  name: 'art-files',
  setup(build) {
    build.onResolve({ filter: /\.png$/ }, async (args) => {
      const png = resolve(args.resolveDir, args.path);
      if (!existsSync(png)) return undefined;
      const contents = readFileSync(png);
      if (contents.length < SMALL_ART) return undefined;
      const webp = await losslessWebp(contents);
      const path = png.slice(0, -'.png'.length) + '.webp';
      if (!webp || existsSync(path)) return undefined;
      return { path, pluginData: { png, webp } };
    });
    build.onLoad({ filter: /\.(png|webp)$/ }, (args) => {
      if (args.pluginData?.webp) return { contents: args.pluginData.webp, loader: 'file', watchFiles: [args.pluginData.png] };
      const contents = readFileSync(args.path);
      if (contents.length >= SMALL_ART) return { contents, loader: 'file' };
      // (LIGHT-CODE: a small one goes to an icon pack, and the code asks for it by a key made of its path)
      const path = relative('.', args.path).replaceAll('\\', '/');
      const key = createHash('sha256').update(path).digest('hex').slice(0, 10);
      if (SMALL.has(key) && SMALL.get(key).path !== path) throw new Error(`two small pictures with one key: ${path} and ${SMALL.get(key).path}`);
      SMALL.set(key, { path, url: dataUrl(args.path) });
      return { contents: `export default /* @__PURE__ */ __icon('${key}');`, loader: 'js' };
    });
    build.onEnd((result) => {
      if (!result.metafile) return;
      ART_FILES = Object.keys(result.metafile.outputs)
        .filter((f) => /\.(png|webp)$/.test(f))
        .map((f) => f.slice(out.length + 1))
        .sort();
      writeIconPacks();
      writeIndexHtml();
      writeServiceWorker();
    });
  },
};
options.plugins = [artFiles];
// (LIGHT-CODE, docs/notes/light-code.md: some 640 small pictures, 4 MB, were written into game.js, which every release changes, so every
//  update fetched them all again though none had changed. They are now in ICON_PACKS files of their own, `icons-<n>-<hash>.js`, which the page loads
//  just before game.js: the code has each as it always did, a data URL there from its first line, and no picture waits on a request.
//  Which pack a picture is in follows its path, so one painted again changes one pack)
const ICON_PACKS = 4;
const SMALL = new Map();
let PACK_FILES = [];
const hash8 = (text) => createHash('sha256').update(text).digest('hex').slice(0, 8);
const writeIconPacks = () => {
  const code = existsSync(`${out}/game.js`) ? readFileSync(`${out}/game.js`, 'utf8') : '';
  const packs = Array.from({ length: ICON_PACKS }, () => []);
  // (only those the code still asks for: an import nothing uses is dropped from game.js)
  for (const [key, { url }] of [...SMALL].sort((a, b) => (a[0] < b[0] ? -1 : 1))) if (serve || code.includes(key)) packs[parseInt(key.slice(0, 2), 16) % ICON_PACKS].push([key, url]);
  for (const f of PACK_FILES) rmSync(`${out}/${f}`, { force: true });
  PACK_FILES = packs.map((list, n) => {
    const text = `Object.assign(window.__ICONS??={},${JSON.stringify(Object.fromEntries(list))});window.__ICONS.pack${n}=1;`;
    const name = `icons-${n}-${hash8(text)}.js`;
    writeFileSync(`${out}/${name}`, text);
    return name;
  });
};

copyFileSync('src/art/icon-192.png', `${out}/icon-192.png`);
copyFileSync('src/art/icon-512.png', `${out}/icon-512.png`);
// (NEW-ICON: the maskable one keeps the emblem inside the safe circle a launcher may crop to, tools/icon/build.py)
copyFileSync('src/art/icon-maskable-512.png', `${out}/icon-maskable-512.png`);
// (STORE-KIT, docs/notes/store-readiness.md: the privacy policy the Play listing points to, served by GitHub Pages at
//  https://hpatter9.github.io/legends-of-the-fall/privacy.html. It is not part of the game, so it is not in the service worker's FILES: it is
//  read online, as a page of its own)
copyFileSync('docs/store/privacy-policy.html', `${out}/privacy.html`);
// (TERMS-PAGE, docs/notes/terms-page.md: the terms of service beside it, at .../terms.html; not in the service worker's FILES either)
copyFileSync('docs/store/terms.html', `${out}/terms.html`);
for (let k = 1; k <= 5; k++) copyFileSync(`src/art/backdrop/m1_${k}.png`, `${out}/bg${k}.png`);
// (the other areas' backdrops, as files too: areas/<area>/bgN.png)
const AREA_BGS = [];
for (const area of readdirSync('src/art/areas', { withFileTypes: true }).filter((d) => d.isDirectory())) {
  mkdirSync(`${out}/areas/${area.name}`, { recursive: true });
  for (const f of readdirSync(`src/art/areas/${area.name}`).filter((f) => /^bg\d\.png$/.test(f))) {
    copyFileSync(`src/art/areas/${area.name}/${f}`, `${out}/areas/${area.name}/${f}`);
    AREA_BGS.push(`areas/${area.name}/${f}`);
  }
}
// (the fonts, from @fontsource: files too, so the service worker keeps them for offline)
const FONTS = [
  ['cinzel-decorative', 'cinzel-decorative-latin-700-normal.woff2'],
  ['cinzel-decorative', 'cinzel-decorative-latin-900-normal.woff2'],
  ['alegreya-sans', 'alegreya-sans-latin-400-normal.woff2'],
  ['alegreya-sans', 'alegreya-sans-latin-700-normal.woff2'],
  ['press-start-2p', 'press-start-2p-latin-400-normal.woff2'],
  ['pixelify-sans', 'pixelify-sans-latin-400-normal.woff2'],
  ['pixelify-sans', 'pixelify-sans-latin-700-normal.woff2'],
  // (QUEST-BOARD: the quest papers' hand-lettered titles and words)
  ['im-fell-english', 'im-fell-english-latin-400-normal.woff2'],
  ['im-fell-english', 'im-fell-english-latin-400-italic.woff2'],
];
mkdirSync(`${out}/fonts`, { recursive: true });
for (const [pkgName, f] of FONTS) copyFileSync(`node_modules/@fontsource/${pkgName}/files/${f}`, `${out}/fonts/${f}`);
// (the pixel UI's frames, as files the CSS 9-slices by URL: ui/<name>.png; the tab icons are bundled into game.js instead)
const UI_FILES = [];
// (FIX-SPEED 3: paintings kept in the repository that nothing in the game asks for any more are not shipped (`tools/unshipped.mjs`): every first
//  visit and every installed game carried them)
// Crown Terrace: eight ruler environments and independent landmark stages, all available offline.
mkdirSync(`${out}/ui/crown-terrace`, { recursive: true });
for (const f of readdirSync('src/art/crown-terrace').filter((f) => f.endsWith('.webp') && ships(`crown-terrace/${f}`))) {
  copyFileSync(`src/art/crown-terrace/${f}`, `${out}/ui/crown-terrace/${f}`);
  UI_FILES.push(`ui/crown-terrace/${f}`);
}
// SHADOW-SCENES: the Eidolons' paper, for the scenes played as shadow plays
mkdirSync(`${out}/ui/shadow`, { recursive: true });
for (const f of readdirSync('src/art/shadow').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/shadow/${f}`, `${out}/ui/shadow/${f}`);
  UI_FILES.push(`ui/shadow/${f}`);
}
mkdirSync(`${out}/ui`, { recursive: true });
// (ART-WIRE-SMALL: and the few painted pieces kept as .webp there, the tutorial's pointing hand: ui/coach-hand.webp)
for (const f of readdirSync('src/art/ui').filter((f) => /\.(png|webp)$/.test(f) && !f.startsWith('tab-') && ships(`ui/${f}`))) {
  copyFileSync(`src/art/ui/${f}`, `${out}/ui/${f}`);
  UI_FILES.push(`ui/${f}`);
}
// (PAINTED-BUTTONS: the owner's painted medallions and plates, cut by tools/painted-buttons/cut.py: ui/buttons/<name>.webp, cached for offline)
mkdirSync(`${out}/ui/buttons`, { recursive: true });
for (const f of readdirSync('src/art/ui/buttons').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/ui/buttons/${f}`, `${out}/ui/buttons/${f}`);
  UI_FILES.push(`ui/buttons/${f}`);
}
// (ART-SWEEP: the owner's painted small icons, cut by tools/art-sweep/cut.py: ui/sweep/<name>.webp, drawn by sweepIcons.ts, the
// stylesheets and the fight's numbers; cached for offline)
mkdirSync(`${out}/ui/sweep`, { recursive: true });
for (const f of readdirSync('src/art/ui/sweep').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/ui/sweep/${f}`, `${out}/ui/sweep/${f}`);
  UI_FILES.push(`ui/sweep/${f}`);
}
// (RELEASE-ART: the release audit's pieces the CSS lays by URL (the speech bubble, the fight HUD's hero row, the codex's unmet tile, the
// achievement medal, the Assault's and the Nemesis board's icons): ui/release/<name>.webp, cached for offline)
mkdirSync(`${out}/ui/release`, { recursive: true });
for (const f of readdirSync('src/art/ui/release').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/ui/release/${f}`, `${out}/ui/release/${f}`);
  UI_FILES.push(`ui/release/${f}`);
}
// (RUNE-BENCH-LOOK: the owner's rune bench paintings, imported by tools/rune-bench/import-art.py: ui/rune-bench/<name>.webp; since RUNE-FLOAT
// only Rune Auto's medallion is still shown, on its unlock card)
if (existsSync('src/art/ui/rune-bench')) {
  mkdirSync(`${out}/ui/rune-bench`, { recursive: true });
  for (const f of readdirSync('src/art/ui/rune-bench').filter((f) => f.endsWith('.webp'))) {
    copyFileSync(`src/art/ui/rune-bench/${f}`, `${out}/ui/rune-bench/${f}`);
    UI_FILES.push(`ui/rune-bench/${f}`);
  }
}
// (CASTLE-REMAKE: the castle's paintings, cut by tools/castle-remake/cut.py (stand-ins until the owner's art lands): ui/castle/<name>.webp,
//  cached for offline; src/castleArt.ts names them)
mkdirSync(`${out}/ui/castle`, { recursive: true });
for (const f of readdirSync('src/art/castle-remake').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/castle-remake/${f}`, `${out}/ui/castle/${f}`);
  UI_FILES.push(`ui/castle/${f}`);
}
// (KEEP-MAP 2: the castle rendered in Blender, packed by tools/keep-map/blender/pack.py: ui/keep-map/<name>.webp, cached for offline;
//  src/keepMapArtData.ts places them)
mkdirSync(`${out}/ui/keep-map`, { recursive: true });
if (existsSync('src/art/keep-map'))
  for (const f of readdirSync('src/art/keep-map').filter((f) => f.endsWith('.webp'))) {
    copyFileSync(`src/art/keep-map/${f}`, `${out}/ui/keep-map/${f}`);
    UI_FILES.push(`ui/keep-map/${f}`);
  }
// (HERO-WINDOWS: the chapel's stone and every hero's leading, ui/hero-windows/<name>.webp, cached for offline; made by tools/hero-windows/)
mkdirSync(`${out}/ui/hero-windows`, { recursive: true });
for (const f of readdirSync('src/art/hero-windows').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/hero-windows/${f}`, `${out}/ui/hero-windows/${f}`);
  UI_FILES.push(`ui/hero-windows/${f}`);
}
// (QUEST-BOARD: the owner's painted notice board, its papers open and sealed, the seal, nail, flag, stamp and scraps,
//  ui/quest-board/<name>.webp, cached for offline; src/questBoardArtData.ts places them)
mkdirSync(`${out}/ui/quest-board`, { recursive: true });
if (existsSync('src/art/quest-board'))
  for (const f of readdirSync('src/art/quest-board').filter((f) => f.endsWith('.webp'))) {
    copyFileSync(`src/art/quest-board/${f}`, `${out}/ui/quest-board/${f}`);
    UI_FILES.push(`ui/quest-board/${f}`);
  }
// (ROOKERY-TOWER: the raven tower's room, ui/rookery-tower/ (the owner's paintings, packed by tools/rookery-tower/pack.py), and the
//  ravens, their letters, tokens and horizon, ravens/<name>.webp (cut by tools/ravens/cut.py), all cached for offline)
mkdirSync(`${out}/ui/rookery-tower`, { recursive: true });
if (existsSync('src/art/rookery-tower'))
  for (const f of readdirSync('src/art/rookery-tower').filter((f) => f.endsWith('.webp'))) {
    copyFileSync(`src/art/rookery-tower/${f}`, `${out}/ui/rookery-tower/${f}`);
    UI_FILES.push(`ui/rookery-tower/${f}`);
  }
if (RAVEN_ART.length) mkdirSync(`${out}/ravens`, { recursive: true });
for (const f of RAVEN_ART) {
  copyFileSync(`src/art/ravens/${f}.webp`, `${out}/ravens/${f}.webp`);
  UI_FILES.push(`ravens/${f}.webp`);
}
// (WAR-TABLE: the war table's miniatures, ui/war-table/<name>.webp, cached for offline; src/warTableArtData.ts places them)
mkdirSync(`${out}/ui/war-table`, { recursive: true });
if (existsSync('src/art/war-table'))
  for (const f of readdirSync('src/art/war-table').filter((f) => f.endsWith('.webp'))) {
    copyFileSync(`src/art/war-table/${f}`, `${out}/ui/war-table/${f}`);
    UI_FILES.push(`ui/war-table/${f}`);
  }
if (ROAD_ART.length) mkdirSync(`${out}/ui/long-road`, { recursive: true });
for (const f of ROAD_ART) {
  copyFileSync(`src/art/long-road/${f}.webp`, `${out}/ui/long-road/${f}.webp`);
  UI_FILES.push(`ui/long-road/${f}.webp`);
}
if (TACTIC_ART.length) mkdirSync(`${out}/ui/tactics`, { recursive: true });
// (HERO-FIELD: the painted tavern's guests and room are no longer shipped: the Hero Field took the tavern's place. ART-TIDY took the
//  pictures out of the repository too; their sources stay under art-source/tavern/)
if (Object.keys(KING_ART).length) mkdirSync(`${out}/ui/king-field`, { recursive: true });
for (const p of Object.values(KING_ART)) {
  const f = p.split('/').pop();
  copyFileSync(p, `${out}/ui/king-field/${f}`);
  UI_FILES.push(`ui/king-field/${f}`);
}
// (KING-DISC: each ruler's disc and the trails' sheet, tools/blender-fx/king-disc/: ui/king-disc/<name>.webp, cached for offline)
mkdirSync(`${out}/ui/king-disc`, { recursive: true });
for (const f of readdirSync('src/art/fx/king-disc').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/fx/king-disc/${f}`, `${out}/ui/king-disc/${f}`);
  UI_FILES.push(`ui/king-disc/${f}`);
}
// (KING-CASTS: the pieces of the king's casts and the rulers' sigils, tools/blender-fx/king-casts/: ui/king-casts/<name>.webp, cached for
// offline)
mkdirSync(`${out}/ui/king-casts`, { recursive: true });
for (const f of readdirSync('src/art/fx/king-casts').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/fx/king-casts/${f}`, `${out}/ui/king-casts/${f}`);
  UI_FILES.push(`ui/king-casts/${f}`);
}
for (const id of TACTIC_ART) {
  copyFileSync(tacticArt(id), `${out}/ui/tactics/${id}.png`);
  UI_FILES.push(`ui/tactics/${id}.png`);
}
// (the epic music: rendered offline by tools/epic-music/ into src/audio/*.opus, served as audio/<name>.opus and cached by the service
// worker with everything else, so it plays offline; the old synthesised tracks (src/render/musicBake.ts) are the fallback if a browser cannot decode them)
const AUDIO_FILES = [];
mkdirSync(`${out}/audio`, { recursive: true });
for (const f of readdirSync('src/audio').filter((f) => f.endsWith('.opus'))) {
  copyFileSync(`src/audio/${f}`, `${out}/audio/${f}`);
  AUDIO_FILES.push(`audio/${f}`);
}
// (MUSIC-REDO: the new score's tracks as they land, taken in by tools/music-redo/ingest.mjs into src/audio/redo/, served as
// audio/redo/<name>.opus and cached with the rest; `src/render/redoManifest.ts` says which old tracks each plays for)
if (existsSync('src/audio/redo')) {
  mkdirSync(`${out}/audio/redo`, { recursive: true });
  for (const f of readdirSync('src/audio/redo').filter((f) => f.endsWith('.opus'))) {
    copyFileSync(`src/audio/redo/${f}`, `${out}/audio/redo/${f}`);
    AUDIO_FILES.push(`audio/redo/${f}`);
  }
}
// (EIDOLON-CALLS: the music of the films an Eidolon's call plays, cut by tools/eidolon-shadow/score.py, served as audio/call/<film>.opus)
mkdirSync(`${out}/audio/call`, { recursive: true });
for (const f of readdirSync('src/audio/call').filter((f) => f.endsWith('.opus'))) {
  copyFileSync(`src/audio/call/${f}`, `${out}/audio/call/${f}`);
  AUDIO_FILES.push(`audio/call/${f}`);
}
// (the king's spells' sounds: rendered offline by tools/spell-sfx/ into src/sfx/*.opus, served as sfx/<name>.opus and cached with the
// music; `spellBank.ts` loads them, and the old synthesised cues stand in if a browser cannot decode them)
mkdirSync(`${out}/sfx`, { recursive: true });
for (const f of readdirSync('src/sfx').filter((f) => f.endsWith('.opus'))) {
  copyFileSync(`src/sfx/${f}`, `${out}/sfx/${f}`);
  AUDIO_FILES.push(`sfx/${f}`);
}
// (EIDOLON-FILM-WIRE: the chains' films, served as films/<name>.mp4 and cached with the rest, so they play offline)
if (FILMS.length) mkdirSync(`${out}/films`, { recursive: true });
for (const f of FILMS) {
  copyFileSync(`src/films/${f}.mp4`, `${out}/films/${f}.mp4`);
  AUDIO_FILES.push(`films/${f}.mp4`);
}
// (ASKEL-SHADOW-CALL: an Eidolon's attack as a film, `src/callFilms/<id>.mp4`, played in the fight by `eidolonCall.ts`: kept offline with the rest)
if (existsSync('src/callFilms')) {
  mkdirSync(`${out}/films/call`, { recursive: true });
  for (const f of readdirSync('src/callFilms').filter((f) => f.endsWith('.mp4'))) {
    copyFileSync(`src/callFilms/${f}`, `${out}/films/call/${f}`);
    AUDIO_FILES.push(`films/call/${f}`);
  }
}
if (ENDING_CUTS.length) mkdirSync(`${out}/films/ending`, { recursive: true });
for (const r of ENDING_CUTS) copyFileSync(`src/films/ending/the-ending-${r}.mp4`, `${out}/films/ending/the-ending-${r}.mp4`);
// (CC0-SOUNDS: the recorded cues, cut by tools/cc0-sounds/ into src/sfx/cues/*.opus, served as sfx/cues/<name>.opus and cached with the
// rest; `cueBank.ts` loads them, and each cue's synthesised voice stands in for any file that cannot load or decode)
mkdirSync(`${out}/sfx/cues`, { recursive: true });
for (const f of readdirSync('src/sfx/cues').filter((f) => f.endsWith('.opus'))) {
  copyFileSync(`src/sfx/cues/${f}`, `${out}/sfx/cues/${f}`);
  AUDIO_FILES.push(`sfx/cues/${f}`);
}
// Full art and smaller menu cutouts are separate files, all retained for offline play.
const HERO_ART_FILES = [];
// Awakened animation sheets stay outside the script: heroes and previews load
// only the art they use, while the service worker keeps all forms for flights.
// (PLAY-SIZE C: each sheet is written as lossless WebP, checked pixel for pixel; `src/render/awakenedArt.ts` names the .webp)
const AWAKENED_ART_FILES = [];
mkdirSync(`${out}/awakened`, { recursive: true });
await Promise.all(
  readdirSync('src/art/awakened')
    .filter((f) => f.endsWith('.png'))
    .map(async (f) => {
      const name = f.replace(/\.png$/, '.webp');
      writeFileSync(`${out}/awakened/${name}`, await losslessWebp(readFileSync(`src/art/awakened/${f}`), { always: true }));
      AWAKENED_ART_FILES.push(`awakened/${name}`);
    }),
);
AWAKENED_ART_FILES.sort();
mkdirSync(`${out}/heroes`, { recursive: true });
for (const f of readdirSync('src/art/heroes').filter(f => f.endsWith('.webp'))) {
  copyFileSync(`src/art/heroes/${f}`, `${out}/heroes/${f}`);
  HERO_ART_FILES.push(`heroes/${f}`);
}
// (OWNER-LIST D: each hero's face-and-shoulders tile for the War Council's grid, cut by `tools/owner-list-d/cut.py`; loaded by URL as the
// grid is drawn, so game.js stays small; kept for offline play with the hero art)
mkdirSync(`${out}/party-faces`, { recursive: true });
for (const f of readdirSync('src/art/party-faces').filter(f => f.endsWith('.webp'))) {
  copyFileSync(`src/art/party-faces/${f}`, `${out}/party-faces/${f}`);
  HERO_ART_FILES.push(`party-faces/${f}`);
}
// (the nine painted hold sheets, cut by `tools/assault/cut-sheets.py` into src/art/assault/<army>/: every land's floor, decals and set pieces
// on the ordinary battlefields (LIVING-FIELDS, LAND-IDENTITY: `floorArt.ts`, `holdSprites.ts`); loaded by URL when a board of the land is
// first shown, so game.js stays small; the service worker keeps them for offline play. They were the Assault's, and outlived it.)
const HOLD_ART_FILES = [];
for (const army of readdirSync('src/art/assault')) {
  mkdirSync(`${out}/assault/${army}`, { recursive: true });
  for (const f of readdirSync(`src/art/assault/${army}`).filter((f) => f.endsWith('.webp'))) {
    copyFileSync(`src/art/assault/${army}/${f}`, `${out}/assault/${army}/${f}`);
    HOLD_ART_FILES.push(`assault/${army}/${f}`);
  }
}
// (RPG-SPELLS: the painted spell effects' atlases, one a session (tools/spell-fx/import-spell-art.py), load by URL when a fight
// first needs them, so game.js stays small; the service worker keeps them all for offline play)
const SPELL_ART_FILES = [];
mkdirSync(`${out}/fx/spells`, { recursive: true });
for (const f of readdirSync('src/art/fx/spells').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/fx/spells/${f}`, `${out}/fx/spells/${f}`);
  SPELL_ART_FILES.push(`fx/spells/${f}`);
}
// (IPHONE-MEMORY: each atlas's half-size copy, which a device short of memory loads in its place (tools/iphone-memory/half.py); listed for
// the service worker too, so it plays offline)
// KF-SPELLS: the 45 newer royal spells' paintings, a sheet a school
mkdirSync(`${out}/fx/royal`, { recursive: true });
for (const f of readdirSync('src/art/fx/royal').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/fx/royal/${f}`, `${out}/fx/royal/${f}`);
  SPELL_ART_FILES.push(`fx/royal/${f}`);
}
// (BATTLE-FX: the everyday battle effects' one painted sheet, tools/battle-fx/paint.py)
mkdirSync(`${out}/fx/brush`, { recursive: true });
for (const f of ['brush.webp', 'half.webp']) {
  copyFileSync(`src/art/fx/brush/${f}`, `${out}/fx/brush/${f}`);
  SPELL_ART_FILES.push(`fx/brush/${f}`);
}
// (HEAVY-SHOTS: the great shots' sheet, tools/battle-fx/heavy.py)
for (const f of ['heavy.webp', 'heavy-half.webp']) {
  copyFileSync(`src/art/fx/brush/${f}`, `${out}/fx/brush/${f}`);
  SPELL_ART_FILES.push(`fx/brush/${f}`);
}
mkdirSync(`${out}/fx/spells/half`, { recursive: true });
for (const f of readdirSync('src/art/fx/spells/half').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/fx/spells/half/${f}`, `${out}/fx/spells/half/${f}`);
  SPELL_ART_FILES.push(`fx/spells/half/${f}`);
}
// (BLENDER-FX: the Blender-rendered effect sheets (tools/blender-fx/build.py: hard pixel atlases and small soft glow atlases) load by URL
// behind the game, so game.js stays small; the service worker keeps them for offline play)
const BLENDER_FX_FILES = [];
mkdirSync(`${out}/fx/blender`, { recursive: true });
for (const f of readdirSync('src/art/fx/blender').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/fx/blender/${f}`, `${out}/fx/blender/${f}`);
  BLENDER_FX_FILES.push(`fx/blender/${f}`);
}
// (BATTLE-VISTA: each land's painting of the view below the battlefield (tools/battle-vista/pack.py) loads by URL as its land's fight is
// shown; the service worker keeps them for offline play. A land without one shows the stand-in, drawn in CSS)
const VISTA_FILES = [];
mkdirSync(`${out}/vista`, { recursive: true });
if (existsSync('src/art/vista')) for (const f of readdirSync('src/art/vista').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/vista/${f}`, `${out}/vista/${f}`);
  VISTA_FILES.push(`vista/${f}`);
}
// (FOE-HIRES: the foes' painted faces, cut from the cine paintings (tools/foe-hires/faces.py), load by URL as a small portrait is drawn;
// the service worker keeps them for offline play)
const FOE_FACE_FILES = [];
mkdirSync(`${out}/foe-faces`, { recursive: true });
if (existsSync('src/art/foe-faces')) for (const f of readdirSync('src/art/foe-faces').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/foe-faces/${f}`, `${out}/foe-faces/${f}`);
  FOE_FACE_FILES.push(`foe-faces/${f}`);
}
// (EIDOLONS: the six Eidolons' figures and cards, the War Horn and the calling's sheets (tools/eidolons/import.py) load by URL, so game.js
// stays small; the service worker keeps them for offline play)
const EIDOLON_ART_FILES = [];
mkdirSync(`${out}/eidolons`, { recursive: true });
for (const f of readdirSync('src/art/eidolons').filter((f) => f.endsWith('.webp') && ships(`eidolons/${f}`))) {
  copyFileSync(`src/art/eidolons/${f}`, `${out}/eidolons/${f}`);
  EIDOLON_ART_FILES.push(`eidolons/${f}`);
}
// (EIDOLON-FX: the strikes' effect strips, tools/eidolon-fx/cut_fx.py)
mkdirSync(`${out}/eidolons/fx`, { recursive: true });
for (const f of readdirSync('src/art/eidolons/fx').filter((f) => f.endsWith('.webp') || f.endsWith('.png'))) {
  copyFileSync(`src/art/eidolons/fx/${f}`, `${out}/eidolons/fx/${f}`);
  EIDOLON_ART_FILES.push(`eidolons/fx/${f}`);
}
// (GEAR-ICONS: the painted equipment icons' atlases (tools/gear/import-gear-icons.py) load by URL, so game.js stays small; the
// service worker keeps them for offline play)
const GEAR_ART_FILES = [];
mkdirSync(`${out}/gear`, { recursive: true });
for (const f of readdirSync('src/art/gear').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/gear/${f}`, `${out}/gear/${f}`);
  GEAR_ART_FILES.push(`gear/${f}`);
}
// (SHOP-BOOKS-GEAR: Hester's Stall and the skill books' paintings (tools/shop/import-shop-art.py), by URL and kept for offline play)
mkdirSync(`${out}/shop`, { recursive: true });
for (const f of readdirSync('src/art/shop').filter((f) => f.endsWith('.webp') && ships(`shop/${f}`))) {
  copyFileSync(`src/art/shop/${f}`, `${out}/shop/${f}`);
  GEAR_ART_FILES.push(`shop/${f}`);
}
// (INT-341: the relics' painted icons (tools/relics/import-relic-icons.py), by URL and kept for offline play)
mkdirSync(`${out}/relics`, { recursive: true });
for (const f of readdirSync('src/art/relics').filter((f) => f.endsWith('.webp'))) {
  copyFileSync(`src/art/relics/${f}`, `${out}/relics/${f}`);
  GEAR_ART_FILES.push(`relics/${f}`);
}
// (the loading illustration appears before game.js, and works offline: its files are part of the shell the worker keeps)
const dataUrl = (f) => `data:image/${f.endsWith('.webp') ? 'webp' : 'png'};base64,${readFileSync(f).toString('base64')}`;
const LOADING_ART = {
  // (LOADING-BACK: the black and red Shattered Crown poster again, the owner's ask; its crown mask and cloud layer are cut from it by
  // tools/shattered-crown-layers.py. The snowy keep of the release art, 0.598 to 0.611, is retired)
  __LD_KEEP__: 'src/art/loading/shattered-crown.webp',
  __LD_CROWN_MASK__: 'src/art/loading/crown-mask.png',
  __LD_CLOUDS__: 'src/art/loading/crown-clouds.webp',
  // (STUDIO-SCREEN: the studio's film, before anything of the game, and its still)
  __ST_STILL__: 'src/art/studio/studio.webp',
  __ST_FILM__: 'src/art/studio/studio.mp4',
};
// (LIGHT-CODE: as files, named by their content and asked for first of all (`preload`), where they were written into the page itself, which
//  every release changes)
mkdirSync(`${out}/loading`, { recursive: true });
const LOADING_FILES = Object.fromEntries(Object.entries(LOADING_ART).map(([k, f]) => {
  const name = `loading/${basename(f, extname(f))}-${hash8(readFileSync(f))}${extname(f)}`;
  copyFileSync(f, `${out}/${name}`);
  return [k, name];
}));
// (STUDIO-SCREEN, docs/notes/studio-screen.md: the script that plays it is written into the page beside the loading card, so it runs before the icon
//  packs and the game's code have come)
const STUDIO_SCRIPT = esbuild.buildSync({ entryPoints: ['src/studioScreen.ts'], bundle: true, write: false, minify: true, format: 'iife', target: 'es2022', define: { __STUDIO_FILM__: JSON.stringify(LOADING_FILES.__ST_FILM__) } }).outputFiles[0].text.trim();
const withLoadingArt = (html) => Object.entries(LOADING_FILES).reduce((h, [k, f]) => h.replaceAll(k, () => f), html);
const packTags = () => PACK_FILES.map((f) => `<script src="${f}"></script>`).join('')
  // (a pack that did not come is asked for once more before the code runs)
  + `<script>${JSON.stringify(PACK_FILES)}.forEach(function(f,n){if(!(window.__ICONS||{})['pack'+n])document.write('<script src="'+f+'?again"><\\/script>')})</script>\n`;
const writeIndexHtml = () => {
  writeFileSync(
    `${out}/index.html`,
    withLoadingArt(
      readFileSync('src/index.html', 'utf8')
        .replace(
          '/*__PIXEL_CSS__*/',
          () =>
            readFileSync('src/tokens.css', 'utf8') +
            readFileSync('src/pixel.css', 'utf8') +
            readFileSync('src/equip.css', 'utf8') +
            readFileSync('src/twists.css', 'utf8') +
            readFileSync('src/theFall.css', 'utf8') +
            readFileSync('src/talents.css', 'utf8') +
            readFileSync('src/codex.css', 'utf8') +
            readFileSync('src/awaken.css', 'utf8') +
            readFileSync('src/campPlaces.css', 'utf8') +
            readFileSync('src/daily.css', 'utf8') +
            readFileSync('src/cinematics.css', 'utf8') +
            readFileSync('src/reveal.css', 'utf8') +
            readFileSync('src/stone.css', 'utf8') +
            readFileSync('src/levels.css', 'utf8') +
            readFileSync('src/battleUi.css', 'utf8') +
            readFileSync('src/tomes.css', 'utf8') +
            readFileSync('src/rankUps.css', 'utf8') +
            readFileSync('src/ores.css', 'utf8') +
            readFileSync('src/quests.css', 'utf8') +
            readFileSync('src/eidolons.css', 'utf8') +
            readFileSync('src/eidolonChains.css', 'utf8') +
            readFileSync('src/stall.css', 'utf8'),
        )
        .replace('/*__KEEP_KINGDOM_CSS__*/', () => readFileSync('src/keepKingdom.css', 'utf8') + readFileSync('src/battleCommand.css', 'utf8') + readFileSync('src/fightHud.css', 'utf8') + readFileSync('src/unitInfo.css', 'utf8') + readFileSync('src/battleReports.css', 'utf8') + readFileSync('src/jrpgRecap.css', 'utf8') + readFileSync('src/trophyWall.css', 'utf8') + readFileSync('src/heroArtwork.css', 'utf8') + readFileSync('src/settingsMenu.css', 'utf8') + readFileSync('src/bossBig.css', 'utf8') + readFileSync('src/questBattles.css', 'utf8') + readFileSync('src/oneEach.css', 'utf8') + readFileSync('src/easyMerge.css', 'utf8') + readFileSync('src/guest.css', 'utf8') + readFileSync('src/secret.css', 'utf8') + readFileSync('src/relicCard.css', 'utf8') + readFileSync('src/stats.css', 'utf8') + readFileSync('src/tactics.css', 'utf8') + readFileSync('src/ornateMenus.css', 'utf8') + readFileSync('src/shop.css', 'utf8') + readFileSync('src/nemesis.css', 'utf8') + readFileSync('src/paintedCombat.css', 'utf8') + readFileSync('src/paintedBattlePopups.css', 'utf8') + readFileSync('src/paintedBattleReports.css', 'utf8') + readFileSync('src/paintedDeployment.css', 'utf8') + readFileSync('src/heroWindows.css', 'utf8') + readFileSync('src/questBoard.css', 'utf8') + readFileSync('src/paintedSpells.css', 'utf8') + readFileSync('src/kingPage.css', 'utf8') + readFileSync('src/alive.css', 'utf8') + readFileSync('src/castleRemake.css', 'utf8') + readFileSync('src/duelShow.css', 'utf8') + readFileSync('src/warRoom.css', 'utf8') + readFileSync('src/paintedButtonsSlices.css', 'utf8') + readFileSync('src/pauseTips.css', 'utf8') + readFileSync('src/partyLine.css', 'utf8') + readFileSync('src/firstSteps.css', 'utf8') + readFileSync('src/spellFan.css', 'utf8') + readFileSync('src/combatKing.css', 'utf8') + readFileSync('src/runeFloat.css', 'utf8') + readFileSync('src/sweepIcons.css', 'utf8') + readFileSync('src/ultBar.css', 'utf8') + readFileSync('src/hornFan.css', 'utf8') + readFileSync('src/mergeMark.css', 'utf8') + readFileSync('src/vista.css', 'utf8') + readFileSync('src/summonFlip.css', 'utf8') + readFileSync('src/rookeryTower.css', 'utf8') + readFileSync('src/heroLift.css', 'utf8') + readFileSync('src/recycleSpot.css', 'utf8') + readFileSync('src/countMarks.css', 'utf8') + readFileSync('src/bossEntrance.css', 'utf8') + readFileSync('src/foeFace.css', 'utf8') + readFileSync('src/keptRelics.css', 'utf8') + readFileSync('src/stamina.css', 'utf8') + readFileSync('src/paintedButtons.css', 'utf8'))
        .replace('<!--__PRELOAD__-->', () => Object.entries(LOADING_FILES).filter(([, f]) => !f.endsWith('.mp4')).map(([k, f]) => `<link rel="preload" as="image" href="${f}" fetchpriority="high"${k.includes('MASK') ? ' crossorigin' : ''}>`).join(''))
        .replace('<!--__STUDIO__-->', () => `<script>${STUDIO_SCRIPT}</script>`)
        .replace('<script src="game.js"></script>', () => `${PACK_FILES.length ? packTags() : ''}<script src="game.js"></script>`)
        .replace('__VERSION__', version),
    ),
  );
};
writeIndexHtml();
writeFileSync(
  `${out}/manifest.webmanifest`,
  JSON.stringify(
    {
      name: pkg.productName,
      short_name: 'Legends',
      start_url: '.',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#11151b',
      theme_color: '#171c23',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2,
  ),
);
// (RELEASE-FIXES-2: the files a version is made of are served from that version's own cache first: they never change under their names
// within a version, so an online start reads them from the phone (no 208 MB game.js fetched and written to the cache again every time).
// A new version is found as before: the browser checks sw.js on every start, sees the new version's name in it, and the new worker
// fetches the new files fresh (past the browser's own cache), takes over and clears the old version's cache; the start after that is the
// new version, and plays offline. Anything not part of a version is network first, the cache when offline, as before. Written once
// game.js is built, when the pictures it left as files are known: `artFiles` above)
// (QUICK-UPDATES, docs/notes/quick-updates.md: the worker is `src/serviceWorker.js`, written out here with the version's name, its
// files and each file's content hash (the first eight bytes of its SHA-256) filled in: an update fetches only the files whose hash the
// phone does not hold. Written as game.js is built, and again once the build has ended, when every file's last bytes are on the disk)
const hashOfFile = (f) => createHash('sha256').update(readFileSync(`${out}/${f === '.' ? 'index.html' : f}`)).digest('hex').slice(0, 16);
const writeServiceWorker = () => {
  // (LIGHT-CODE: what the page needs before the game's code runs: the icon packs and the loading card's paintings)
  const EARLY = [...PACK_FILES, ...Object.values(LOADING_FILES)];
  // (a list with no file in it leaves a gap in the line: dropped)
  const FILES = [...new Set(eval(`['.', 'index.html', 'game.js', ${EARLY.map((f) => `'${f}'`).join(', ')}, 'glass.js', 'bg1.png', 'bg2.png', 'bg3.png', 'bg4.png', 'bg5.png', ${AREA_BGS.map((f) => `'${f}'`).join(', ')}, 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', ${FONTS.map(([, f]) => `'fonts/${f}'`).join(', ')}, ${UI_FILES.map((f) => `'${f}'`).join(', ')}, ${AUDIO_FILES.map((f) => `'${f}'`).join(', ')}, ${HERO_ART_FILES.map((f) => `'${f}'`).join(', ')}, ${AWAKENED_ART_FILES.map((f) => `'${f}'`).join(', ')}, ${SPELL_ART_FILES.map((f) => `'${f}'`).join(', ')}, ${BLENDER_FX_FILES.map((f) => `'${f}'`).join(', ')}, ${GEAR_ART_FILES.map((f) => `'${f}'`).join(', ')}, ${EIDOLON_ART_FILES.map((f) => `'${f}'`).join(', ')}, ${VISTA_FILES.map((f) => `'${f}'`).join(', ')}, ${FOE_FACE_FILES.map((f) => `'${f}'`).join(', ')}, ${HOLD_ART_FILES.map((f) => `'${f}'`).join(', ')}, ${ART_FILES.map((f) => `'${f}'`).join(', ')}]`).filter(Boolean))];
  const SHELL = eval(`['.', 'index.html', 'game.js', ${EARLY.map((f) => `'${f}'`).join(', ')}, 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', ${FONTS.map(([, f]) => `'fonts/${f}'`).join(', ')}]`);
  const hashes = FILES.map((f) => (existsSync(`${out}/${f === '.' ? 'index.html' : f}`) ? hashOfFile(f) : '0'.repeat(16))).join('');
  const sizes = FILES.map((f) => { const at = `${out}/${f === '.' ? 'index.html' : f}`; return existsSync(at) ? Math.ceil(statSync(at).size / 1024).toString(36) : '0'; }).join(',');
  const quoted = (list) => `[${list.map((f) => `'${f}'`).join(', ')}]`;
  writeFileSync(
    `${out}/sw.js`,
    readFileSync('src/serviceWorker.js', 'utf8')
      .replace("'__VERSION__'", JSON.stringify(`legends-${version}`))
      .replace('__FILES__', () => quoted(FILES))
      .replace("'__HASHES__'", () => `'${hashes}'`)
      .replace("'__SIZES__'", () => `'${sizes}'`)
      .replace('__SHELL__', () => quoted(SHELL)),
  );
};

// (HERO-WINDOWS: the Heroes page's windows are drawn apart from the page's thread, by a small file of their own)
await esbuild.build({ entryPoints: ['src/glassWorker.ts'], outfile: `${out}/glass.js`, bundle: true, format: 'iife', platform: 'browser', target: 'es2022', minify: options.minify, logLevel: 'warning' });

if (serve) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: out, port: 8000 });
  console.log(`Serving ${out} at http://localhost:${port}`);
} else {
  await esbuild.build(options);
  writeServiceWorker();
  // (FIX-FIRST-HOUR: the build holds its own list to what it wrote: a file put in the folder for the page and left out of the service
  //  worker's FILES would break the game offline the day the page asked for it, and a listed file not written fails the worker's whole
  //  install. `tools/fix-first-hour/list.mjs` says which files are never kept, and why)
  const faults = listFaults(out);
  for (const [what, list] of [['written for the page but not in the service worker\'s FILES', faults.unlisted], ['in FILES but not written', faults.missing], ['in FILES twice', faults.twice]])
    if (list.length) {
      console.error(`The game would not play offline: ${list.length} ${what}:\n  ${list.slice(0, 30).join('\n  ')}`);
      process.exitCode = 1;
    }
  console.log(`Built ${out} (version ${version}${storeArg ? `, for the ${storeArg} store` : ''})`);
}
