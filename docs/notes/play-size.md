# Play size (PLAY-SIZE)

The release bundle was 318 MB, and Google Play refuses a bundle whose base module is over 200 MB to download
(`docs/notes/store-readiness.md`, section 1). This job follows that audit's plan: **A**, the web files in a Play asset pack;
**B**, the pictures out of `game.js` into files of their own; **C**, only a measure of what re-encoding the paintings would save.

## A. The web files in an install-time asset pack

### What is where

- `android/web/build.gradle`: a `com.android.asset-pack` module, pack name `web`, delivery **install-time**. Its files are
  `android/web/src/main/assets/public/...` (not committed: `android/.gitignore`).
- `android/settings.gradle` includes `:web`; `android/app/build.gradle` names it (`assetPacks = [":web"]`). An APK build
  (`assembleRelease`, `cap run`) ignores asset packs, so the plain APK is built exactly as before.
- `tools/play-size/pack.mjs` moves what `cap sync android` copied into the app module (`app/src/main/assets/public`) into the
  pack, and drops the source maps (as the app's `ignoreAssetsPattern` drops them from an APK). `--back` moves them back.
- `tools/play-size/sizes.mjs <aab> <bundletool.jar>`: bundletool's own reading of the downloads (base, pack, whole install),
  and a universal APK set; it fails if the base module is over 200 MB.
- `.github/workflows/android.yml`: after the APK, the same job builds the Play bundle (`npm run web:play`, `cap sync`,
  `pack.mjs`, `bundleRelease`), checks its sizes with bundletool, and attaches `legends-of-the-last-keep-<version>.aab` to the
  release beside the APK. With no release key it skips the bundle with a warning (a debug-signed bundle could never be uploaded)
  and releases the APK alone. Not run from this branch.

The Play build by hand:

```bash
npm run web:play && npx cap sync android && node tools/play-size/pack.mjs
(cd android && ./gradlew bundleRelease)
node tools/play-size/sizes.mjs android/app/build/outputs/bundle/release/app-release.aab bundletool-all-1.18.1.jar
node tools/play-size/pack.mjs --back   # before a plain APK build or `cap run` from the same tree (or just `cap sync` again)
```

### Why the page does not notice

Capacitor's local server reads every page file through the app's `AssetManager`:
`AndroidProtocolHandler.openAsset` is `context.getAssets().open(path, ACCESS_STREAMING)`, and `WebViewLocalServer` serves
`public/<path>` with it (the plugin lists in `JSExport` use `getAssets().list` the same way). An install-time asset pack is
installed with the app as one more split APK, and Android merges every installed split's `assets/` into the one
`AssetManager` the app's context hands out; Google's Play Asset Delivery guide says install-time packs are read with the
`AssetManager` API, at the same paths, with no Play Core library. The bundle confirms the layout:

- the pack's manifest is `<dist:module dist:type="asset-pack"> <dist:fusing dist:include="true"/> <dist:install-time/>`;
- the bundle has `web/assets/public/...` (1,453 files) and no `base/assets/public` at all; `base/assets` keeps only
  `capacitor.config.json` and `capacitor.plugins.json`;
- `bundletool build-apks --local-testing` makes `splits/base-master.apk` (3 MB) and `asset-slices/web-master.apk`;
- the universal APK bundletool fuses from it has the files back at `assets/public/...` (`index.html`, `game.js`, 1,453 in all),
  the exact paths the plain APK has them at.

What could not be shown here is the running app: **no Android emulator can run on this machine** (no `/dev/kvm`, and the
emulator needs it), so neither the split install nor a page load from the pack was seen on Android.

### The GitHub APK: kept as the plain APK, not the bundle's universal APK

The audit suggested building the GitHub release's APK as the bundle's universal APK. It stays the plain `assembleRelease` APK
instead, because:

- the two are different web builds on purpose: the GitHub APK looks for updates on GitHub, which the Play build (`--store play`)
  must not (Play's policy, `src/appUpdate.ts`), so a universal APK of the Play bundle would lose the "Update available" row;
- the plain APK is unchanged, byte for byte the same layout as before, so updates over the owner's installed app behave as now;
- the bundle's universal APK is bigger (374 MB against 319 MB): the pack's files are stored uncompressed in it.

Both are signed with the same release key (the same four secrets).

### Sizes (0.590.0 + the store fixes, debug-signed here)

| What | Before | After A |
| --- | --- | --- |
| `game.js` | 208.0 MB | 208.0 MB (unchanged by A) |
| `app-release.aab` | 318.3 MB | 318.3 MB |
| base module, download (bundletool `get-size`, largest device) | 317.8 MB | **2.9 MB** |
| `web` asset pack, download | — | 314.9 MB |
| whole install, download | 317.8 MB | 317.8 MB |
| universal APK (from the bundle) | 318.8 MB | 374.3 MB |
| plain APK (`assembleRelease`, the GitHub one) | 318.7 MB | 318.7 MB |

The pack is well inside Play's asset-pack limits (an install-time pack may be far larger: the Play Console Help page "Maximum
size limits", which could not be reached from here, so confirm the figures there). On the phone the pack's files are stored
uncompressed (bundletool's default for asset packs), so the installed app takes about 375 MB against 319 MB now; only
`game.js` compresses, and B takes most of that away.

### What the owner must check on a phone (internal testing)

1. Upload `legends-of-the-last-keep-<version>.aab` to Play Console, Testing, **Internal testing**. The upload must pass with no
   size error; App bundle explorer should show the base module at about 3 MB and an install-time asset pack `web`.
2. Before installing: if Play App Signing uses a different key from the GitHub APK's, Play cannot install over the GitHub app.
   Uninstall it first (this loses the save), or enrol with the existing release key (the audit's advice) so it updates in place.
3. Install from the internal-test link, then, with the phone online once and then in airplane mode:
   - a cold start shows the loading picture, then the camp (or the starter pick on a fresh install), with the fonts;
   - the paintings: the camp, a hero's portrait and full art, the summoning (its Blender show), an Eidolon's card and calling;
   - music and sounds play; a whole fight, with an ultimate and a king's spell;
   - the Assault opens (its own worker file, `assault-worker.js`);
   - Settings, About has **no** "Update available" row (the Play build never looks).
4. Settings, Apps, the game, Storage: about 375 MB (see above).
5. Leave it a day, then update to the next internal build: the save must stay.

### What ran (A)

- `npm run web:play`, `cap sync android`, `pack.mjs`, `./gradlew bundleRelease` (Android SDK 36 and build-tools 35 fetched into
  scratch; Maven Central answered 429 here, so Gradle read it through Google's mirror with a local init script, not committed).
- The workflow's order in one tree: `npm run web`, `cap sync`, `assembleRelease` (the APK: 1,453 files in `assets/public`, the
  non-Play `game.js`), then the Play bundle: no `base/assets/public` was left from the APK build's outputs, and the bundle's
  `game.js` is the Play build's.
- bundletool 1.18.1: `build-apks --local-testing`, `build-apks --mode=universal`, `get-size total` (whole and `--modules=base`),
  `dump manifest --module=web`; `aapt2 dump badging` on the universal APK (target 36, `INTERNET` only).
- As a fresh checkout has it (no `android/web/src` at all): `assembleRelease` builds the same 318.7 MB APK; `pack.mjs --back`
  moves the files back.
- The workflow file was parsed as YAML; it was **not run**.

## B. The pictures out of `game.js`

### What changed

`build.mjs` has an esbuild plugin, `artFiles`. A PNG or WebP the code imports that is **16 KB or more** (`SMALL_ART`) is written
beside `game.js` as its own file, `art/<folder>/<name>-<hash>.<ext>` (the folder under `src/art/`, the name carrying the content's
hash), and the import's value is that file's relative URL in place of a `data:` URL. Smaller pictures (the icons) stay inside
`game.js` as data URLs, as every picture did before, so nothing small waits on a request. The plugin reads the build's metafile when
it ends and writes the service worker then, with every emitted picture in `FILES` (`ART_FILES`), in a plain build and on each
rebuild of `npm run dev`. The assault worker imports no pictures and is untouched. No game code changed.

Why it is safe without touching the loaders: no code reads a picture's value as a data URL (nothing tests for `data:`, decodes base64
or uses its length); every use goes through `loadImage`/`warmImage`, `new Image()`, Pixi's `Texture.from` of a loaded image, or a
CSS `url()`, all of which take a same-origin URL just as well, and asynchronously in both cases. So texReady's kept sheets, the
off-thread decodes, the soft canvases and the atlas budget see the same images, only fetched instead of inlined. The files' names
are plain (letters, digits, `_`, `-`, `/`, `.`), so unquoted CSS `url()`s are safe.

- 416 files, 149.6 MB, each byte-for-byte the same as its source in `src/art/` (checked); 723 icons (2.5 MB) stay inline.
- `test/play-size.test.ts` holds the rules: the size threshold, hashed names, `ART_FILES` in `FILES`, and A's wiring.
- `tools/play-size/compare.mjs --before <dir> --after <dir>` measures two builds side by side (below).

### Measured (0.591.0 against the same with B; Chromium at 393x852, the CPU throttled 4x, software rendering)

| | Before | After B |
| --- | --- | --- |
| `game.js` | 208.0 MB | **8.6 MB** |
| `out/web` without source maps | 371 MB | 311 MB (the base64 third is gone) |
| start to the camp (the loading screen gone: the game's first frame), 3 runs | 68.1, 67.0, 72.5 s | **51.3, 50.1, 51.0 s** |
| the page's renderer process memory, settled at the camp, 3 runs | 1,588, 1,558, 1,617 MB | **1,104, 1,091, 1,105 MB** |
| JS heap used, settled | 43 MB | 24 MB |

(The software renderer makes every start slow on this machine; the 17 s and 480 MB saved are what to read, not the totals. The memory
saved is the 208 MB script held as source plus its strings: on a 3 to 4 GB phone that is the margin the audit worried about.)

**The same look.** Every home tab, the spellbook, the War Room, a deploy (the same run seed) and a fight a few seconds in, with
reduced motion, photographed in both builds and compared pixel by pixel: 0.14% differs on each, which is the version line top right
(it names the commit); a first run with the same commit on both showed 0.00% on every screen but the fight (0.18%, the fight's own
timing). No page errors, no failed requests, no broken `<img>` in either. Again at 0.595.0 (main's build against the same with B,
after the release art landed): 0.13% on every screen, the version line; offline again 0 missing, 0 failed.

**Offline.** One online visit: the service worker's cache held all 1,867 files in `FILES` (0 missing). Then the network cut and the
page loaded again: the same tour, 0 page errors, 0 failed requests, 0 broken pictures. (The app does not use the service worker; it
reads the same files from its assets, A above.)

**A fight's stalls** (`tools/wave-delay/delays.mjs --real --cpu 4 --waves 4 --configs auto1,hand1`, run twice each way, in both
orders). Frames over 100 ms per second of fight:

| | Auto | By hand |
| --- | --- | --- |
| before | 4.65, 4.24 | 4.56, 4.62 |
| after | 4.93, 4.61 | 4.40, 4.45 |

No difference beyond the run-to-run spread; the worst frames are about the same (1.1 to 1.5 s, the first frame of a fight handing
its pictures to the graphics card, in both). Stops of 250 ms or more are the ultimates' showcases by hand, as designed. The one
"error" in each Auto run is the browser's benign ResizeObserver notice, in both builds.

**Freeze-fix soak** (`tools/freeze-fix/soak.mjs --minutes 20`, four modes, faults on): 36 fights, every wave's end showed something
(1.25 s at the middle, 2.0 s at the worst, none over 8 s); the 4 flags are that same ResizeObserver notice; no page errors.
**March-stays film** (`tools/march-stays/film.mjs`, CPU 4x): 4 hand-overs all held, 4 deploys and fight starts all drawn, no dead
sprite, no page errors.

### Sizes with B (0.594.0)

| What | After A | After A and B |
| --- | --- | --- |
| `game.js` | 208.0 MB | 8.6 MB |
| `app-release.aab` | 318.3 MB | 316.6 MB |
| base module, download | 2.9 MB | 2.9 MB |
| `web` asset pack, download | 314.9 MB | 313.1 MB |
| whole install, download | 317.8 MB | 316.0 MB |
| universal APK (from the bundle) | 374.3 MB | 324.6 MB |
| plain APK (the GitHub one) | 318.7 MB | 318.2 MB |

As the audit said, B saves almost nothing in download (deflate already undid base64); what it saves is on the phone: the pack's files
are stored uncompressed, so the installed app is about 50 MB smaller, and the WebView no longer parses and holds a 208 MB script.

## C. Re-encoding the PNGs as WebP: the estimate

`python3 tools/play-size/webp-estimate.py out/web` encodes every shipped PNG in memory (no file changed). A PNG with more than 4,096
colours in a sample is counted a "painting", the rest "pixel art"; the split is rough (a Blender effect sheet with soft edges counts
as a painting, and some sheets of many-coloured sprites may too), so the owner's eye decides each.

| | PNGs | Now | Lossy WebP q90 | Lossless WebP |
| --- | --- | --- | --- | --- |
| paintings | 346 | 185.4 MB | 50.1 MB (−73%) | 140.9 MB (−24%) |
| pixel art | 325 | 15.6 MB | 9.0 MB (−42%) | 5.9 MB (−62%) |

Paintings lossy and pixel art lossless: 201.0 MB of PNG becomes 56.0 MB (−72%), about 145 MB off the 316 MB download. All lossless
(safe for every picture): about 55 MB off. The audit's sample (−71% on the 40 largest) holds across the whole set. The WebP files
already shipped were not measured. The owner chose the lossless half (below); lossy paintings are left for the owner to judge.

### What ran (B and C)

- `npm run typecheck`; the full `npm test` on 0.594.0 with B (3,404 pass) and again on 0.595.0 (3,408 pass, 0 fail); `npm test -- play-size painted-buttons blender-fx
  epic-music`; `npm run web`, `npm run web:play`, and `npm run dev` (it serves the art files and lists all 416 in `sw.js`).
- `tools/play-size/compare.mjs` (3 start runs each, the screens, offline), `tools/wave-delay/delays.mjs` (twice each way),
  `tools/freeze-fix/soak.mjs --minutes 20 --waves 40`, `tools/march-stays/film.mjs`.
- `cap sync`, `assembleRelease`, `pack.mjs`, `bundleRelease`, `sizes.mjs` (bundletool 1.18.1) at 0.594.0.
- `tools/play-size/webp-estimate.py`.
- Not run: anything on an Android device or emulator (no `/dev/kvm` here), so the memory and start-up gain in the app's WebView is
  inferred from Chromium, not measured. **On the phone**, after B: the internal-test checklist under A, plus Settings, Diagnostics
  after a few waves (the stops it lists), and the app's storage (about 325 MB, against about 375 MB with A alone).

## C, done: the shipped PNGs as lossless WebP (0.600.0)

The owner's call (14 November 2026): lossless WebP, written by the build, the PNGs in `src/art` untouched; the UI frames the CSS names
by URL stay PNG; `sharp` (a build-only dependency, libwebp 1.6.0) added for it; soft edges may differ by up to 1/255 on screen in
Chromium (below).

### What changed

- `tools/play-size/webpLossless.mjs`: `losslessWebp(png)` encodes with `{ lossless: true, exact: true, effort: 4 }` (`exact` keeps the
  colour of fully see-through pixels too), decodes the result again and compares every RGBA byte with the PNG's, throwing if one
  differs, so a picture that does not come back the same fails the build. Results are cached in `node_modules/.cache/lossless-webp`
  by the PNG's content and the encoder's settings: a cold build takes about a minute longer (68 s here), a warm one is as before.
  A WebP that is no smaller is not used (one picture keeps its PNG).
- `build.mjs`: an imported PNG of 16 KB or more resolves to a `.webp` path of the same name, so it is written as
  `art/<folder>/<name>-<hash>.webp` and the code gets that URL (359 pictures); the awakened sheets are written as
  `awakened/<name>.webp` (98), and `src/render/awakenedArt.ts` (and its generator, `tools/ascended/pack.cjs`) name the `.webp`.
  The service worker lists them as before. The icons inside `game.js`, the UI frames, the area backdrops and the WebP already in
  `src/art` are untouched.
- `tools/play-size/webp-check.mjs` (run by `test/play-size.test.ts`): every PNG the build may convert (545: each awakened sheet and
  every PNG of 16 KB or more in `src/art`) encoded as the build does and decoded again: every pixel the same. With no cache it takes
  about a minute; then a few seconds.
- `tools/play-size/webp-browser.mjs`: Chromium's own decoding of each converted picture against its PNG (below).

### Chromium: up to 1/255 on soft edges

libvips decodes every pair to the same pixels. Chromium's PNG and WebP decoders round differently when they premultiply alpha, so on a
picture's soft edge the colour read back can differ. Over the 457 converted pictures, drawn to a canvas from an `<img>` and through
`fetch`, `createImageBitmap` and an `OffscreenCanvas` (the off-thread decode's path):

- 408 read back identically; 49 differ, on semi-transparent pixels only;
- size, alpha, and every opaque pixel: identical in all 457;
- colour times alpha differs by at most 1/255; drawn over a dark and a light ground, the screen differs by at most 1/255;
- the colour read back by `getImageData` at alpha 1 to 3 can differ by up to 255 (one step of premultiplied colour, unpremultiplied).

What reads pixels back (`getImageData`), checked one by one: crop boxes, solid tests and cell checks read only alpha (`sheets.ts`,
`revealSprite.ts`, `sceneView.ts`, `rulerArt.ts`, `tavernLifeDraw.ts`), so they see identical data; the recolourings (`abilityArt.ts`,
`cinematicArt.ts`, `floorArt.ts`, `smallRig.ts`) put the pixels back, so the screen stays within 1/255; the fire finders
(`ambientPaint.ts` at alpha over 128, `camp.ts`'s flame cut at any alpha) could put a pixel of alpha 1 to 3 in the other layer, which
cannot be seen; `fieldView.ts` averages the opaque ground. Pixi's textures, CSS `url()`s, `Image.decode()` and the soft canvases all
take WebP as they took PNG; no code looks at a `.png` in a URL.

### Measured (main 0.600.0 against the same with C; Chromium at 393x852, CPU 4x, software rendering)

| | Before | After C |
| --- | --- | --- |
| `out/web` without source maps | 310 MB | 265 MB |
| `app-release.aab` | 316.6 MB | **270.6 MB** |
| base module, download | 2.9 MB | 2.9 MB |
| `web` asset pack, download | 313.1 MB | 267.1 MB |
| whole install, download | 316.0 MB | **270.0 MB** |
| universal APK (from the bundle) | 324.4 MB | 277.2 MB |
| plain APK (the GitHub one) | 318.2 MB | **270.9 MB** |
| to the camp, 3 runs | 42.3, 41.6, 44.7 s | 43.0, 47.0, 43.9 s |
| renderer process memory, settled, 3 runs | 1,094, 1,085, 1,099 MB | 1,060, 1,052, 1,048 MB |

- The start: the medians are 42.3 s and 43.9 s, inside each other's spread on this noisy machine; it may be a little slower (Chromium
  decoding lossless WebP rather than PNG), not more than that.
- The screens (every home tab, the spellbook, the War Room, a deploy with a fixed seed, a fight): 0.11% differs on each, the version
  line; no page errors, failed requests or broken pictures. Offline: all 1,878 files cached on one visit; an offline reload, clean.
- A fight's stalls (`delays.mjs --real --cpu 4 --waves 4 --configs auto1,hand1`, twice each way, before, after, after, before),
  frames over 100 ms per second of fight: Auto before 4.31 and 4.71, after 4.60 and 4.90; by hand before 4.62 and 4.16, after 4.64 and
  4.57. The ranges overlap; after is about 5% higher on average, which may be noise or a slightly dearer decode on a picture's first
  use. The worst Auto frame was lower after (356 and 432 ms against 1,319 and 1,723 ms).
- Freeze-fix soak (12 minutes, 21 fights, faults on): no wave's end stuck (2.0 s at the worst), one flag, the browser's ResizeObserver
  notice seen in every build. March-stays film: 4 hand-overs held, 4 deploys and starts drawn, no dead sprite, no errors.

### What ran (C, done)

- `npm ci` (with sharp), `npm run typecheck`, the full `npm test` (3,439 pass, 0 fail), `npm run web` cold and warm, `npm run web:play`.
- `webp-check.mjs` (545, all the same), `webp-browser.mjs` (457; within 1/255), `compare.mjs` (3 runs each, screens, offline),
  `delays.mjs` four times, `soak.mjs --minutes 12`, `film.mjs`.
- `cap sync`, `assembleRelease`, `pack.mjs`, `bundleRelease`, `sizes.mjs`, for main and for this branch.
- Not run: anything on Android (no `/dev/kvm`). On the phone: the internal-test list under A; the app's storage (about 277 MB).

## PLAY-SIZE 2: the films (main 0.784.0, and with FILM-WIRE-2), 18 December 2026

The ask was to move the films (and the big audio and art if needed) out of the base module into install-time asset packs. **That
was already the case**: A above put every web file, films included, in the one install-time pack `web`, and the base module holds
only the app's code and Capacitor's config. Nothing needed to move, `build.mjs` is unchanged (the web build too), and one pack is
kept: splitting the films into a second pack would change no limit that matters here and add a module to look after.

### What makes up the Play build (the pack's `public/` at 0.784.0, source maps left out)

| Folder | MB | | Type | MB |
| --- | --- | --- | --- | --- |
| `art/` (the pictures `game.js` imports) | 165 | | `.webp` (2,783 files) | 339.9 |
| `awakened/` | 46 | | `.mp4` (9) | 24.4 |
| `heroes/` | 45 | | `.png` (260) | 9.8 |
| `ui/` | 43 | | `.js` (4) | 9.5 |
| `films/` | 24 | | `.opus` (220) | 8.7 |
| `eidolons/` | 13 | | `.woff2` | 0.2 |
| `fx/`, `assault/` (the hold sheets) | 11 each | | | |
| `game.js` | 9 | | | |
| `audio/` | 8 | | | |

3,289 files, 394.4 MB. The paintings are the weight; the films are a twentieth of it on main and a little over a sixth with FILM-WIRE-2.

### Sizes (bundletool 1.18.1 `get-size total` through `tools/play-size/sizes.mjs`, debug-signed here, nothing uploaded)

| | main 0.784.0 | main + `claude/film-wire-2` (merged locally, not pushed) |
| --- | --- | --- |
| films in the pack | 9, 24.4 MB | 33, 73.7 MB (the rulers' own ending cuts stay out of the Play build, as FILM-WIRE-2 has it) |
| web files moved into the pack | 3,289, 394.4 MB | 3,313, 443.7 MB |
| `app-release.aab` | 395.7 MB | 444.7 MB |
| **base module, download** | **6.1 MB** | **6.1 MB** |
| `web` asset pack, download | 388.7 MB | 437.7 MB |
| whole install, download | 394.8 MB | 443.8 MB |
| universal APK set | 401.6 MB | 450.9 MB |

The base module is far under Play's 200 MB, and the pack under a third of Play's 1.5 GB for one asset pack. (The 465 MB guessed for
the films was the raw files plus maps; the films are already compressed, so the bundle grows by about their size, 49 MB.)

### The page finds the films in the pack, and plays them

- Capacitor 7.6.10 reads every page file through `AndroidProtocolHandler.openAsset`, `context.getAssets().open(path,
  ACCESS_STREAMING)`, under `public/` (`WebViewLocalServer`). Android merges an installed asset pack's `assets/` into that one
  `AssetManager`, so `films/<name>.mp4` is found at `public/films/<name>.mp4` as in an APK; the bundle has every web file at
  `web/assets/public/...` and none under `base/assets/public`. Nothing to add.
- One catch, the same in the base module or the pack: when the WebView asks for a video with a `Range` header, Capacitor answers
  `206` with the right `Content-Range` but streams the file **from its first byte** whatever offset was asked
  (`handleLocalRequest`). A film plays only if the WebView never seeks for its index, so its `moov` box must come before its `mdat`
  (ffmpeg's `-movflags +faststart`). Every shipped film is so, main's nine and FILM-WIRE-2's 24 (and its seven ending cuts);
  `test/play-size.test.ts` now checks every `.mp4` under `src/films/`, so a film rendered without faststart fails the tests
  rather than a phone. (The sample films under `docs/samples/` are not faststart, but they are never shipped.)

### What changed

- `tools/play-size/sizes.mjs` also fails when the asset pack's download is over Play's 1.5 GB for one pack.
- `test/play-size.test.ts`: the films' faststart check and the two limits in the size check.

### What ran (PLAY-SIZE 2)

- Android SDK (platform 36, build-tools 35) fetched into scratch; `npm run web:play`, `npx cap sync android`,
  `node tools/play-size/pack.mjs`, `./gradlew bundleRelease`, `node tools/play-size/sizes.mjs`, on main and again with
  `claude/film-wire-2` merged locally (a clean merge).
- `npm test -- play-size store-ready`, and the play-size test again with FILM-WIRE-2's films in `src/films/`.
- Not run: the app on a phone (no emulator here, as before).

### The owner, in the Play Console

Nothing new. Each release's AAB already carries the pack; upload it as before. App bundle explorer should show the base module at
about 6 MB and the install-time asset pack `web` at about 390 MB (440 MB once the films land).
