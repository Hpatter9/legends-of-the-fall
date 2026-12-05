# Progress in plain iPhone Safari (IPHONE-SAVES 2)

IPHONE-SAVES ([iphone-saves.md](iphone-saves.md)) blamed in-app browsers, but the owner shares the link by text message, which opens
Safari itself. Friends still "start over every time they play". This note is what plain iOS Safari does to the game, measured where it
could be and read from the code where it could not.

WebKit could not be run here: `npx playwright install webkit` fails to download ("Download failure, code=1"). So everything below was
measured in Chromium with Playwright's iPhone 14 profile, or read from the code and the built bundle.

## What was found

1. **The game does not lose a keep when iOS reloads or throws away its tab.** Measured with `node tools/iphone-saves-2/session.mjs`:
   - A brand-new player was taken through Safari's tip, the king, the opening and the starter pick to the first deploy, with storage
     snapshotted at each step.
   - The king is written the moment it is chosen. So are the three starting heroes and the first run, the moment they are picked.
   - The page was then loaded again mid-session (`QUIT_AT=45`), as iOS does to a tab it has thrown away. The keep and the run in
     progress came back as they were.
   - A reload costs at most the wave in hand: the run is saved as each wave begins, the keep at each wave's end and at every claim, buy
     and pick between.

   So a tab killed or reloaded for memory would bring the player back to the wave they were on, not to the start. I am sure of this for
   the game's own code. It holds on a real iPhone as long as the storage itself survives.
2. **The memory is high, but it is not the save's cause.** Measured in Chromium, iPhone profile, the page at 3 device pixels to a CSS
   pixel, CPU slowed four times:
   - **The renderer process:** about 1.2 to 1.5 GB through a first session, against 117 MB for a blank page with a full-screen WebGL
     canvas.
   - **What fills it:** Chromium's memory dump at the home screen shows about 440 MB of decoded pictures in the compositor's image
     cache, about 130 MB of encoded image bytes, about 180 MB of buffers and about 355 MB of malloc. Canvases and WebGL are about
     110 MB, and the JS heap is only 40 to 80 MB.
   - **The graphics card:** at the first deploy the renderer holds 412 textures, about 197 MB. The GPU process peaks at about 440 MB
     (software GL here).

   Safari's accounting differs from Chromium's, but the scale is close to what iOS allows a tab (roughly 1 to 1.5 GB on recent iPhones,
   less on older ones). Expect iOS to throw the game's tab away often in the background, and sometimes mid-fight on an older phone. By
   point 1 that costs the wave in hand, not the keep. **Memory trimming was not done in this change.** It doesn't explain lost saves,
   and the large items are the DOM's decoded paintings and the board's sheets, which is a task of its own. I would like to raise it as
   its own task (IPHONE-MEMORY: release the hi-res foe sheets and kept sheets between fights, and keep fewer paintings decoded).
3. **A Safari setting stopped the game outright (fixed).** With Safari's Block All Cookies on (Settings → Safari), reading
   `window.localStorage` itself throws "SecurityError: The operation is insecure". The game passed `localStorage` as an argument
   outside its guards (`loadMeta(seed, localStorage, …)` and the savers' default argument), so it stopped on the loading screen with
   "Could not start: SecurityError: The operation is insecure." That is reproduced in Chromium by making the property throw as WebKit's
   does. It isn't "start over", since the game never starts, but it is a fault of ours on iPhone.
4. **No Safari-only fault on load, by reading.** Two things were checked:
   - **The bundle** (`out/web/game.js`, built for es2022) has none of the syntax Safari before 16.4 can't parse: no lookbehind, no class
     static blocks, no regex `v` flag. None of the newer library calls are used either: no `toSorted`, `findLast`, `structuredClone`,
     `Object.groupBy`, `Promise.withResolvers` or the new Set methods. `requestIdleCallback`, which Safari lacks, is always behind a
     check. `Object.hasOwn` and `.at()` (Safari 15.4) are used only in the Calamity's rift and the recap screens, not on the way to
     reading the save.
   - **The load path:** a throw anywhere inside `loadMeta`'s migrations would make a fresh keep and save it over the old one (the old
     text is kept aside under `legends.meta.unreadable`, and the "could not be read" card says so). Nothing on that path uses an API
     Safari 15.4 lacks.
5. **So, in plain Safari from a text message, the likely causes are Safari's own:**
   - **Safari's seven-day rule.** Safari deletes everything a site's scripts stored (`localStorage`, IndexedDB, caches, the service
     worker) after seven days of Safari use without a visit. A friend who tries the game, then comes back a week or more later, finds it
     gone every time. That matches "every time they play" for friends who play now and then, not daily. Add to Home Screen is the cure:
     a home-screen web app is spared it. IPHONE-SAVES' tip already says so.
   - **Private Browsing.** If Safari was last used in a private tab, a link from Messages opens in a private tab too. Its storage is gone
     when the tab closes. Safari lets the writes through, so the page can't tell.
   - **Block All Cookies or Lockdown Mode:** the game didn't start at all; now it says why (point 3).

   I am fairly sure of the seven-day rule for friends who play occasionally, and of Private Browsing for any who browse privately. It
   can't be told apart without the phone. On a friend's iPhone: Settings → Apps → Safari → Advanced → Website Data, search
   "hpatter9.github.io". If it's missing after a few days away, Safari removed it. And check whether the Safari tab is a private one
   (a dark address bar).

## What it does now

- **Writes as the page is put away** (`src/flushRules.ts`, `flushPlan`). On `visibilitychange` to hidden and on `pagehide` (iOS gives no
  `beforeunload`):
  - the keep is written whenever the game has started;
  - the run in progress is written only at a deploy, and only one already saved under its own key (an army's, or a mode's slot);
  - mid-fight the run is left as it was saved when the wave began, so a half-fought wave's gold is never kept twice;
  - a run never begun (the board behind the home screen) and the army's run under the Last Stand are not written.
- **The first choices are written at once**, as they already were: the king as it is chosen, then the starter heroes and the first run as
  they are picked (measured above; nothing needed changing).
- **A storage out of reach is stood in for** (`src/storageSafe.ts`, imported first of all by `main.ts`, before any module reads the
  storage). Where reading `localStorage` or `sessionStorage` throws, a storage held in memory takes its place (`MemoryStorage` in
  `storageRules.ts`). The game starts and plays, and IPHONE-SAVES' card says nothing will be kept: "This browser is not letting the game
  save (a private window, or website data blocked: on iPhone, Settings → Safari → Block All Cookies), so everything is lost when it
  closes." A save refused for another reason keeps GUARDED-SAVES' notice ("This phone is not letting the game save...").

## Checked

- `npm run typecheck`, `npm run web`.
- `npm test -- iphone-saves guarded-saves settings release-trim` (45 pass). The new `test/iphone-saves-2.test.ts` checks:
  - the flush rule;
  - the page's two listeners going through it;
  - the stand-in imported first, with nothing before it that reads the storage;
  - the stand-in behaving as a Storage;
  - the reachability check;
  - the card asked about the stand-in.
- `node tools/iphone-saves-2/checks.mjs`, in the built game:
  - a change held in memory reaches the storage on `pagehide` and on `visibilitychange` to hidden at a deploy, keep and run alike;
  - mid-fight only the keep is written, and the run stays as the wave began;
  - with storage blocked as Safari blocks it, the game shows the card, names the setting and goes on to the king's pick, at 393 × 852,
    360 × 780 and 412 × 915, with no "Could not start". Shots: `docs/samples/iphone-saves-2/blocked-<width>.webp`.
- `node tools/iphone-saves-2/session.mjs` (`QUIT_AT=45` for the reload): the storage and memory through a first session. Its walk
  stops at the first deploy, where the coach asks for a drag it doesn't make. That covers the first choices and the run's first save,
  which is what the question needed.
