# LIGHT-CODE: an update of words or numbers is two megabytes

A release fetches only the files that changed (QUICK-UPDATES), but two change every time, `game.js` and `index.html`, and they carried
pictures: 637 small icons (4 MB of `game.js`) and the loading card's three paintings (0.9 MB of the page), none of which had changed in
four releases. Every update sent them again.

## What changed (`build.mjs` alone; no game code)

- **Icon packs.** A picture under 16 kB, imported by the code, goes to one of four files, `icons-<n>-<hash>.js`, that the page loads just
  before `game.js`. The code has each picture exactly as it had it, a data URL there from its first line, so nothing waits on a request
  and nothing draws differently. Which pack a picture is in follows its path: one painted again changes one pack, about 0.7 MB.
- **The loading card's paintings** are files (`loading/<name>-<hash>`), asked for first of all (`preload`).
- Both are named by their content, and in the worker's shell, so a browser tab has them with no connection as it did.
- **A pack that does not come** is asked for once more before the code runs; one that never comes leaves its icons blank and the game
  playing.

## Measured (text compressed, as the game's host sends it; `node tools/fix-speed/light.mjs`; a new player's first visit, CPU x4)

| | Before | After |
| --- | --- | --- |
| **`game.js` and the page, what every update sends** | 5.63 MB | **2.07 MB** |
| 20 Mbps: first paint, the loading painting with it | 0.9 s | 0.6 s |
| 20 Mbps: the title can be tapped | 4.3 s | 4.1 s |
| 5 Mbps: first paint, the painting with it | 2.0 s | 1.6 s |
| 5 Mbps: the title can be tapped | 13.3 s | 13.0 s |

Why packs and not 637 files, or an atlas: files would be 637 requests on the way to the first screen; an atlas would have every place that
shows an icon (style sheets, pictures, canvases) learn to cut it out. What is left in `game.js` is the code, 1.85 MB compressed.

The update that brings this in sends the packs and the paintings once, about 3.5 MB beside the code.

`test/light-code.test.ts` holds the last build to it: every picture the code asks for is in a pack, and the code and the page together stay
under 2.6 MB, so a picture written into one of them again fails.
