# TOOLS-BROWSER: the tools find their browser one way

About a hundred of the tools under `tools/` named their Chromium by a path in one container,
`/opt/pw-browsers/chromium-1194/chrome-linux/chrome`. When the container's browsers moved on, every one of them failed at launch. They now ask
one helper.

## The helper: `tools/lib/browser.mjs`

- **`chromiumPath()`**, tried in this order:
  - undefined (Playwright's own browser) when the browser bundled with this machine's Playwright is installed;
  - else the path in `CHROMIUM_PATH` (or `CHROMIUM` or `CHROME`, which some tools read before), if it exists;
  - else the first known path that exists (`KNOWN_PATHS`: `/opt/pw-browsers/chromium`, `/usr/bin/chromium` and the like, the old
    `chromium-1194` last);
  - else undefined again, so Playwright says plainly which browser it wants installed.
- **`launchChromium(options)`** launches with that browser, and **`playwright`** is the Playwright it found: the one the repo resolves,
  else the machine's tools' copy.

A tool passes `executablePath: chromiumPath()` to its own `chromium.launch` and keeps its own Playwright and flags.

## What changed

- **Every tool that pinned `chromium-1194`** (103 files, one `.cjs` among them) now asks `chromiumPath()`:
  - the plain `executablePath: '…chromium-1194…'`;
  - a `PINNED` constant, now `PINNED ? { executablePath: PINNED } : {}`;
  - lists of candidate paths, and the `CHROMIUM`/`CHROME` fallbacks;
  - `calamity/browser.mjs`'s shared `executablePath`;
  - `run-gear`'s two-way launch, now `launchChromium` with its flags.
- **The shared libraries' `launch`** do too, so the tools built on them follow it:
  - `battle-ui/lib`, `battle-ui/command-lib`, `calmap/lib`, `stand/lib`, `sweep-1110/lib`, `ui/hp-lib` (each pinned
    `/opt/pw-browsers/chromium` or `/usr/bin/chromium`);
  - `hero-field/lib` exports `chromiumPath` for the tools built on it.
- **The five tools run to prove it** now launch through it as well: `battle-vista/shots`, `hero-field/shots`, `keep-map/check`,
  `quest-board/shots` and `rune-float/shots` (by `calmap/lib`).
- **Not changed.** A tool that names `/opt/pw-browsers/chromium` in its own launch without pinning `chromium-1194` is left as it is: that
  path is in `KNOWN_PATHS`, and it still runs here. A tool can be moved to the helper the next time it is touched.

## Checks

- `grep -rln chromium-1194 tools`: only `tools/lib/browser.mjs` (its last known path).
- `node --check` passes on every changed file.
- **Run end to end** on a fresh `npm run web` of main (0.699), here, where the bundled browser is installed (so `chromiumPath()` is
  undefined):
  - `node tools/battle-vista/shots.mjs`: all checks passed;
  - `node tools/hero-field/shots.mjs`: 59 of 59;
  - `node tools/keep-map/check.mjs`: passed at the three phones;
  - `node tools/quest-board/shots.mjs`: done;
  - `node tools/rune-float/shots.mjs`: all passed.
- **`bench-titles/shots.mjs`**, one of the pinned ones, launched and ran its drag checks. It then stopped at the roster's card, which
  `claude/tavern-tools` (accepted, in the next release) replaces.

Their pictures were thrown away, not committed.
