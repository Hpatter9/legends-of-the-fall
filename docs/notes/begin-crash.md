# BEGIN-CRASH: the app that closed at Begin

A tester of the closed test (Android 16 on x86_64, not a regular phone): the app closes every time Begin is tapped, three of three, and the log shows the WebView's
renderer killed. **Not reproduced here, and the cause is not known.** What was measured, and what was built so that such a death no longer closes the game:

## What Begin does

The title card is light. The tap starts the sound (some 200 recordings decoded at once), and the talk in the hall opens a second drawing surface, while the fighters'
pictures load behind it. `node tools/begin-crash/memory.mjs` reads the page's own process (Chromium on a computer, 412x915, MB; private and shared added up):

| | Title | The talk | First battle, the most |
|---|---|---|---|
| 0.829.0 | 511 | about 615 | about 1040 |
| 0.830.0 | 532 | about 600 | about 990 |
| 0.830.0, a phone reporting 4 GB | 448 | not read | about 800 |

- 0.830.0 does not change it to speak of, and there is no leap at the tap itself: about 90 MB, some 40 of it the recordings, then a climb of 350 to 400 as the battle opens.
- About 330 of a battle's megabytes are decoded pictures that Chromium drops when the phone is short.
- A computer's Chromium is not a phone's WebView: in an app the drawing process is inside the app, not the page's process.
- No page error and no crash in any run. A phone or emulator with 2 to 4 GB is where a system would most likely stop a page this large; that is a guess.

Android's log tells the two apart: "crash detected" is the page's process breaking, "kill (OOM or update)" is the system stopping it, most often for its memory.

## What was missing: nothing answered for the page

Capacitor answers `onRenderProcessGone` with false, and Android then closes the whole app, whatever the cause and wherever it happens. Now:

- **The app comes back** (`MainActivity.java`): the activity is made again with a new web view, and the page opens at its last save. Out of sight, it waits until the player
  returns. Three times in two minutes at the most, then it closes as before. It logs under `LastKeep` which of the two it was.
- **The page knows** (`pageDied.ts`, `pageDiedRules.ts`; the installed app only): a mark in `legends.alive` while the game is in sight, taken off as it is hidden or left. A page
  that finds the mark there knows the last one died, and what it was doing. It writes a line in the log of stops, which a problem report carries.
- **It runs lean**: the start after a death loads as on a phone short of memory (`memoryLow`, iphone-memory.md), about 200 MB less in the table above. Two deaths in a week in one version and
  every start is lean, until the next version.
- **It gets past the talk**: a new game that died in the talk goes from Begin straight to the first battle.

A battery pulled with the game in sight looks like a death too: it costs one lean start.

## Checked

- `node tools/begin-crash/died.mjs`: the page killed in the talk, opened again: it knew, logged it, took the half-size art and stood at the first battle.
- `test/begin-crash.test.ts`. The Java compiled against stand-ins for Android's classes only: **never run on a device**. The Android build is the first real check; then, with a debug
  build, `chrome://crash` in the web view's inspector should bring the title back.
