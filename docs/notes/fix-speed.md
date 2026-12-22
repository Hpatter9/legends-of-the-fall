# FIX-SPEED: how fast and smooth the game is on a mid-range phone

A speed and memory pass over the whole game: measure first, fix what is worst, change nothing a player sees except for being
smoother. The frame caps and the cool mode (`src/coolRules.ts`), reduced motion and the simulation are untouched.

## How it was measured

A phone's page in Chromium (393x852 at two device pixels unless said), the CPU slowed four times, a first visit each time (no
service worker, nothing cached), the built game served from this machine. The repo's own tools where they finish here, and six
new ones in `tools/fix-speed/` for what had no tool:

| Tool | What it measures |
| --- | --- |
| `load.mjs` | the first load, for a new player and for a mid-game save: files and bytes fetched, the time to the first tap, the long tasks on the way |
| `tabs.mjs` | opening each screen twice: the tap's own time, the time to the screen on the glass, the worst frame gap and the long tasks in the 2.5 s after, and what the screen costs at rest |
| `fight.mjs` | whole waves on a real clock: every frame's gap through a fight (ultimates, the king's spells, an Eidolon's call) and through the hand-over to the next wave |
| `memory.mjs` | ten waves a run, three runs, the tabs opened between: the heap, the page's elements and listeners, the pictures on the graphics card, canvases, timers; `--same` plays one run over and over (what still grows is a leak), `--snap` says what grew on the heap |
| `profile.mjs`, `trace.mjs`, `loops.mjs` | where the time goes by function (`boot`, a screen, `fight`), the browser's own timeline by kind of work with what was restyled, and every animation loop and timer running on each screen |
| `shots.mjs` | the same screens from two builds, for the before and after pictures |

Two things about this machine shape every number below:

- **Its graphics card is software.** A frame of a fight takes it 100 ms to draw, whatever the game does. So the fight tools skip
  the WebGL draws (as `tools/cool-run/measure.mjs --nodraw` does): what is left is the game's own work. `tools/wave-delay/delays.mjs
  --real`, `tools/eidolon-smooth/measure.mjs` and `tools/march-stutter/measure.mjs` draw every frame and did not finish here in
  forty minutes; the fight, the Eidolon's call and the march are measured with `fight.mjs` and `cool-run --nodraw` instead.
- **It drifts.** The same build measured 53 ms a frame in the morning and 78 ms in the evening. Every before and after below was
  measured back to back, the old build (`ROOT=out/web-before`, main at 0.791.0) and the new one in the same sitting.

## The measurements, before and after

### The first load (a first visit, CPU x4; the middle of the runs)

| | Before | After |
| --- | --- | --- |
| A new player: time to the first tap (the title's Begin) | 12.0 s | 7.9 s |
| A new player: long tasks before that tap | 8.0 s | 4.3 s |
| A mid-game save: time until the camp can be tapped | 24.5 s | 17.5 s |
| A mid-game save: long tasks before the camp | 16.0 s | 11.5 s |
| A mid-game save: long tasks in the 6 s after the camp shows | 1.2 s | 4.2 s (the work moved off the loading card, done a turn at a time) |
| The loading card first painted | 0.9 s | 0.9 s |
| Files and bytes fetched before the first tap, a new player | 677 files, 131 MB | the same |
| Files and bytes fetched, a mid-game save | 818 files, 152 MB | the same |
| game.js / index.html | 8.9 MB / 1.7 MB | the same |

### Opening each screen (CPU x4; the first opening, then again)

Each cell is the first opening, then the second; measured back to back, the old build then the new.

| Screen | The tap's own time, before | after | Tap to the screen on the glass, before | after | Worst frame gap in the 2.5 s after, before | after |
| --- | --- | --- | --- | --- | --- | --- |
| Overlook | 193, 334 ms | 70, 49 ms | 352, 557 ms | 101, 86 ms | 309, 507 ms | 177, 115 ms |
| War Room | 272, 376 | 96, 83 | 985, 1074 | 1310, 385 | 1590, 2304 | 1132, 233 |
| Castle | 250, 351 | 87, 119 | 838, 899 | 647, 617 | 599, 787 | 427, 528 |
| Heroes | 259, 310 | 45, 97 | 461, 490 | 103, 189 | 386, 429 | 71, 123 |
| Quest board | 20, 16 | 23, 27 | 255, 154 | 234, 272 | 132, 93 | 128, 166 |
| Rookery | 344, 242 | 12, 15 | 572, 375 | 101, 109 | 528, 351 | 148, 202 |
| Hall of Heroes | 686, 23 | 26, 19 | 901, 151 | 215, 143 | 741, 124 | 178, 114 |
| King's page | 159, 263 | 259, 96 | 269, 418 | 402, 156 | 256, 401 | 366, 138 |
| Codex | 405, 590 | 227, 396 | 641, 876 | 290, 602 | 588, 812 | 247, 415 |
| Settings | 3, 3 | 4, 6 | 68, 26 | 63, 43 | 58, 22 | 58, 35 |

(The quest board and Settings were quick and are unchanged. The King's page draws its own tree in its tap, as it did: its first
opening wanders between 130 and 260 ms from run to run in both builds. The War Room's first opening still lays its table once: see
"What is still slow".)

At rest, the main thread's busy time a second (and animation-frame callbacks a second):

| Screen | Before | After |
| --- | --- | --- |
| King's page | 496 ms, 60 callbacks | 302 ms, none |
| Codex | 328 to 468 ms, 60 | 16 to 125 ms, none |
| Settings | 382 to 573 ms, 60 | 11 to 45 ms, none |
| Quest board | 671 to 688 ms, 51 to 56 | 330 to 406 ms, none |

### What each screen costs (`tools/cool-run/measure.mjs --nodraw`, 412x915 at three device pixels, 120 Hz, CPU x4)

| Screen | Frames a second, before | after | Busy ms a second (of which style and layout), before | after | A frame's mean, before | after |
| --- | --- | --- | --- | --- | --- | --- |
| Camp, at rest | 30 | 29.1 | 524 (114) | 369 (18) | 13.6 ms | 16.5 ms |
| Heroes tab | 19.3 | 24.3 | 463 (96) | 342 (3) | 51.9 ms | 32.4 ms |
| War Room | 12.5 | 20.5 | 266 (62) | 189 (2) | 79.8 ms | 48.7 ms |
| Deploy, six runes | 11 | 10.5 | 1001 (72) | 1014 (83) | 91.9 ms | 96 ms |
| Fight wave (the middle of three runs) | 33 | 34.6 | 979 (196) | 988 (205) | 30.1 ms | 28.2 ms |
| Ultimates and an Eidolon's call (the middle of three) | 25.9 | 25.7 | 952 (134) | 915 (133) | 31.8 ms | 26.9 ms |

(The camp is measured first, seconds after the load: its script time is up, 160 to 227 ms a second, while the start's deferred work
is done in idle turns; its style work is what went.)

`tools/hero-field/perf.mjs` (the Heroes tab at rest): a frame's mean 49.2 ms before, 35.7 ms after; long tasks in six seconds 53
before, 4 after. `tools/war-table/perf.mjs` (the War Room at rest): 16.5 frames a second before, 20.1 after.

### A whole fight, and the march

`tools/fix-speed/profile.mjs fight` (the Orc Warband's sixth wave, five heroes, both Autos on, the horn blown: twenty seconds):
the game's script 9.5 s before, 9.8 s after, of 23 s sampled: the same within the run's wander. `fight.mjs` back to back in the
evening: a frame's mean 78 ms before and 71 ms after in the fight, 71 ms and 71 ms through the hand-over (worst 167 ms both). The
fights were not made faster by this pass, and not slower. What a fight spends: about two fifths of its script is Pixi's own walk of
the scene and its batching, the rest the game's frame (effects, the HUD, the camera).

### A ten-raven draw (`tools/summon-smooth/measure.mjs`, CPU x4)

| | Before | After |
| --- | --- | --- |
| The flight: frames over 50 ms / long tasks / the longest | 8 / 8 / 158 ms | 20 / 16 / 152 ms |
| The replies and arrivals: frames over 50 ms / long tasks / the longest | 12 / 3 / 128 ms | 7 / 8 / 117 ms |

The tool makes its draw three seconds after the page loads, which is now when the start's deferred work is being done in idle
turns (see "What is still slow"): more short tasks in the flight, none longer than before.

### Memory

Three runs of ten waves (a different army and party each), the tabs opened between runs:

| | Camp at the start | After run 1 | After run 2 | After run 3 |
| --- | --- | --- | --- | --- |
| JavaScript heap | 24.5 MB | 50.6 MB | 54.6 MB | 58.5 MB |
| Pictures on the graphics card | 1 | 847 (192 MB) | 905 (248 MB) | 934 (259 MB) |
| Event listeners | 2,031 | 2,153 | 2,167 | 2,177 |
| Canvases on the page | 12 | 27 | 31 | 35 |

The same run played five times over (`--same`): the pictures on the card stay at 798, the canvases at 26, the listeners at 2,151,
the heap 40, 47, 46, 50, 49 MB. A heap diff between the second and the sixth identical run (`--snap`) finds 3.5 MB more, half of it
the browser's compiled code and the rest small (136 Pixi textures' records a run, 43 kB). **No leak worth the name was found**:
what climbs in the first table is each new army's pictures and each new foe's card in the codex, not something left behind. This
pass changed nothing here, and the numbers after are the same.

## The fixes, in plain words

1. **A tap on a tab draws one page, not five** (`src/home.ts`, `drawPage`, `drawLater`). The home screen's refresh redrew the camp,
   the Hero Field, the Castle's map, the Rookery and the King page on every tab tap, four of them unseen (the King page's whole
   spell tree, with a forced layout; the castle map's marks; the field's plates). Now the page on show is drawn in the tap's turn
   and the others one at a time when the page is idle, or as their tab is opened. A tab tap: 190 to 350 ms before, 12 to 120 ms
   after.
2. **The Hall of Heroes opens at once** (`src/hallView.ts`). Its first opening cut seventy portraits from their sheets (each sheet
   decoded for it) and encoded each as a picture inside the tap: 690 to 900 ms. They are now made four to a turn once the page is
   up, each encoded off the page's thread. The tap: 26 ms; the portraits arrive over the next moments.
3. **The start does less before the loading card goes** (`src/render/abilityArt.ts`, `cinematicArt.ts` `lazyStrips`, `fxSheets.ts`,
   `vfxArt.ts`, `fx.ts`). Every ability's cutout (some 250) and every effect strip (some 300) was cleaned or tinted pixel by pixel
   before the camp showed. Each is now made the first time it is read, or in an idle moment before that; what a fight draws is the
   same picture.
4. **A new player reads the title while the pictures load** (`src/main.ts`). With no save at all, the title card comes up as soon
   as the fonts are in, not after the 131 MB a fight needs; Begin tapped early shows the loading card until they are in. The
   storage notice an iPhone's in-app browser brings now follows the title where it used to come before it.
5. **The camp's pages are prepared a page to an idle turn** (`primeScenes`), not in one turn of most of a second just after the camp
   opens.
6. **A map is drawn once a frame as its pictures land, not once a picture** (`src/keepMapView.ts`, `src/warTableView.ts`,
   `drawSoon`). The castle's fifty pictures and the war table's pieces each drew the whole map as they arrived.
7. **The War Room lays its table once an opening** (`src/warTableView.ts`). Each opening fetched the table's and the map's
   paintings afresh and laid the table three times (bare, with the table, with the map), each a full painting with a soft shadow.
   The two paintings are now kept once fetched (and fetched ahead in an idle moment at the camp), and the laid table is kept while
   the home screen is open and let go as it closes, so a fight never carries its 14 MB. Opening it again: 1.1 s to the screen
   and a frame gap of 2.3 s before, 0.4 s and 0.2 s after.
8. **Nothing unseen under the home screen runs.** Two things did:
   - the fight's sky (its birds, mist and motes), hidden but still animating, so the page was restyled on every frame of every
     menu: 122 ms a second of a throttled phone's main thread at the camp, now none (`#sky.rest`, set by the page; a class and not
     one more `:has()`, which measured a tenth slower in fights);
   - the runes' band over the bench, whose own clock turned and drew its stones sixty times a second under every menu, the King
     page, the codex and Settings included (`RuneFloat.rest`). Those three pages now rest entirely: 60 animation frames a second
     before, none after; the codex's busy time 330 to 470 ms a second before, 16 to 125 after.
9. **A tip's bubble is written only when it moves** (`src/tips.ts`). While a tip was up in a fight its place was written afresh
   every frame, so the page was laid out twice a frame (6% of a throttled fight's script in the profile).

## Tried and put back

**Loading the fighters' sheets without waiting for their decode.** It took another three seconds off a returning player's load
(17.5 s to 14.6 s), but the one first fight measured that way had a frame of a second (a long task of 578 ms, against 238 ms with
the decode kept): sheets decoded on the main thread as they were first drawn. The start decodes every sheet as before.

## What is still slow, and why

1. **A first visit fetches 131 MB (677 files) before a fight can be drawn, and a return decodes it all again.** Every hero's and
   foe's sheet (268 sheets, 68 MB, with 273 in-between strips), all eleven rulers' sheets (18 MB) and the effects (17 MB) are loaded
   and decoded before the loading card goes, because the drawing code reads a sheet's frames at once wherever it wants them
   (`framesOf(...)!`, `rulerTextures(...)!`). Loading only what the next fight and the camp need (the party, the army ahead, the
   chosen ruler) would cut the start to a few seconds and most of the memory with it, but every place that reads a sheet (the board,
   the codex, the Hero Field, the Rookery's replies, the pickers) has to learn to wait or to draw a stand-in. That is a change to
   how the game loads, not a fix to slip in: **it wants the director's decision.**
2. **The start's own work that is left**: the first board is built behind the home screen (about 1 s of the throttled load), the
   camp's party is cut and scaled (1.6 s), the castle's ground is put together (1.2 s, in an idle turn now).
3. **The first seconds after the camp shows are busier than before**: the work taken off the loading card is done in idle turns
   (about 4 s of them on the throttled phone, none long). A draw or a fight begun in those seconds shares the thread with it.
4. **The War Room's first opening still lays its table once**: about a second on this machine, most of it the map's soft shadow on
   a 1500x2300 canvas (a phone's graphics card may do it far faster than this one's software).
5. **The King page rebuilds its whole tree each time its tab is opened** (130 to 150 ms): only a check of what changed would save
   it, and a missed case would leave the page stale.
6. **The deploy screen fills the throttled main thread** (10 frames a second at three device pixels, the same before and after).
   Most of it here is the browser handing the canvases to its compositor, which a software graphics card inflates; it needs a real
   phone to say how much is real.
7. **The graphics card keeps about 200 to 260 MB of pictures while the player sits at the camp after a run**: nothing is released
   while the board is not drawn. Letting them go at the camp would save the memory and cost a stall on Continue; not done.
8. **A fight** is as it was: see above.

## Checks

`npm run typecheck`, `npm run web`, the full `npm test` (3,800 tests) once, and `test/fix-speed.test.ts` (new: the rules above,
held in the source). `test/hall-light.test.ts` and `test/castle-shop.test.ts` were brought up to the new shape of the code they
read. Screens compared before and after with `tools/fix-speed/shots.mjs` at 393x852 (the Overlook, Heroes, Castle, Rookery, King,
War Room, quest board, Hall, codex, Settings, a deploy): the same pixel for pixel but for the version stamp and what moves by
itself (the castle's strollers, Duchess). A new player's first load walked: the title, Begin, the intro film.

# FIX-SPEED 2: only what the next screen needs is loaded first

The first of "What is still slow" above. Every start fetched and decoded all 243 of the fighters' sheets and all the rulers' before
its first screen. Now a screen waits for its own, and the rest come behind.

## What waits, what fills in

- **`fightSheets(run)`** (`src/render/fightSheetRules.ts`, pure) names every sheet a run can put on the board: its heroes and hire
  pool with their forms, awakened looks and views from behind, its army's foes over every wave, what bosses call in, a quest's
  guests, everything that can be raised, and a shape a hero carries from its last fight (the Kitsune may walk on to another army still
  dressed as a foe of the last one). `test/fight-sheets.test.ts` plays all nine armies, twelve Dailies, six stretches of the Long Road
  (into the second lap), every quest battle with its guests, and duels, and holds every sheet a unit is drawn from to the rule.
- **The start** waits for the worn ruler, the run behind the camp, the party and the foes of the army the camp looks down on
  (`firstSheets`); a new save's hero pick for the packs' heroes.
- **The gate** (`Game.newBattle`): no board is built before its run's whole set is in. If it is not, the loading card shows
  "Readying the battlefield…" and how far along it is; a set that will not come offers Try again or Back (to the camp), never an
  endless wait. The fight's start checks again, for a hero who joined since. No stand-ins; `framesOf` gives an empty frame rather than
  faulting, a belt the soaks never saw used.
- **Menus fill in as sheets land**: `portrait`, `wholeFigure` and `sprite` keep their size, ask for their sheet ahead of the queue and
  paint when it lands. The Hall, a pixel scene's cast and the draw's reveals wait for the real load.
- **Behind** (`loadBehind`, `loadRest`): three at a time, the heroes owned first, then the armies open from the newest back, then the
  rest, then the other rulers one by one. Nothing comes behind during a fight or a draw. One that fails is asked for again with a
  growing wait; so are the camp's and the Rookery's paintings (`loadUntilIn`).
- **The offline worker** is registered, on a first visit, once the game is up, then **handed what was fetched before it took charge**:
  the page asks for each of those files again through it, the browser's own cache answers, and the worker keeps each only if its hash is
  the one it lists (QUICK-UPDATES' `own`). An installed game says "installed" only after that, or its worker, which fetches afresh
  whatever it lacks, would fetch them all a second time. The worker is unchanged.
- **A new player's film has the line first** (`Game.start`): the title, then the intro, need none of the fight's pictures, so those start
  once the film is in, at Begin whatever the film does, or after eight seconds, and come while it plays. The film then
  waits for them after Begin, as all their work on its first moments had the film given up as one that will not start (found by the
  offline tour): two seconds at most on a slow line, ten on a fast one or offline (`filmWait` in `src/openingRules.ts`, from how fast
  the game's code came). It had been two seconds for every line until after 0.805.0, too short for a slow phone on a fast line.
  `begin.mjs` watches it: the wait after Begin was 1.2 s at most at CPU x4 and 3.0 s at x8, the film played every time.

## Measured against 0.796.0 (CPU x4, a first visit, taps made the instant they can be; seconds)

| | No network wait, 0.796.0 | now | 20 Mbps with the offline worker, 0.796.0 | now |
| --- | --- | --- | --- | --- |
| New save: the title | 6.8 | 2.6 | 7.8 | 7.8 |
| New save: the king's pick | 8.8 | 4.4 | 61.9 | 18.1 |
| New save: the first deploy | 13.7 (137 MB) | 11.4 (72 MB) | 66.9 | 31.2 |
| Late save: the Overlook | 16.7 (148 MB) | 9.8 (77 MB) | 65.1 | 27.9 |
| Late save: a run's first deploy | 21.7 (154 MB) | 13.8 (86 MB) | 67.4 | 30.9 |

"No network wait" is the nearest here to the Android app, whose files are on the phone; no phone was measured. One run each: this
machine wanders by a fifth or so.

**Memory at the camp** (the page's and graphics process's own, two runs each): just up, 1,234 to 1,252 MB before and 1,126 to 1,168
now; settled, 1,170 and 1,129 to 1,190: **no real change once everything has come in behind**, since everything still does. Holding
less means letting sheets go again, which this does not do.

## Proof

- `soak.mjs`: a new save on a slow line taps straight through, plays its first army, then a run against each of four more at once. At
  20 Mbps, nine fights: no fighter drawn before its sheet was in, and the card never needed. At 6 Mbps with the line cut for ten
  seconds: the same, with the card up twice (13.8 s and 3.7 s).
- `gate.mjs`: one army's sheets refused: the card, Try again, Back, and the run once the line is mended.
- `offline.mjs`: after a first visit, the network cut: the installed app (all 3,320 files kept) and a browser tab both come up, every
  screen opens and three armies are fought. A tab still lacks the art of screens it never opened online, as the worker intends; at
  0.791 a tab cut off after one visit did not start at all.
- `shots.mjs` at 393x852: every screen the same as 0.796.0 but the castle's strollers. The card at 360, 393 and 412.
- The full `npm test`; it, the gate, both offline proofs and a soak again after merging 0.799.0.

**The start of a fight is a little heavier while sheets are still to come.** The worst frame in a fight's first three seconds, the
middle of 21 fights, was 250 ms against 217 ms for 0.796.0 in the same sitting: about two of this slow machine's frames, near the
spread between runs. It was 267 with sheets coming in during fights, which is why they now wait; the price is the card a little
oftener on a very slow line (6 Mbps: twice in five runs, where it had not been needed).
The Muster is in no check (the Nemesis War is off).

## With 0.801.0's new worker and shadow play

- **A new player who reads the title for three seconds, 20 Mbps, CPU x4** (`film.mjs`): from Begin to the film 9.7 s before the film had
  the line first, 2.6 s after; the king's pick up at 57 s, then 49. One who taps through at once and skips the film meets the first
  deploy about 2 s later than before (31 s, then 33).
- `handover.mjs` (new): a first visit against a server that lets files be kept, as the game's host does: nothing fetched before the worker
  is sent twice but the shell, in a tab or installed. Installed, nine rulers' pictures (15 MB) came both ways, as the page loads
  them while the worker is part of the way down a list it made earlier; since 0.805.0 the worker's `fill` looks in the store again just
  before each fetch, and none does. (A private window, which the other tools open, never answers from its cache: this tool keeps a profile.)
- `modes.mjs` (new): the Daily, the Long Road walked on into its next stretch, a quest battle with its guest, a duel with a nemesis from
  outside the army (a build with the Nemesis War's switch on: no duel can happen in the game as it is) and the Fox Guise carried to
  another army, each begun at 20 Mbps with 206 sheets still to come: every fighter had its picture throughout.

## What holds the memory at the camp

Measured with Chromium's own memory dump (393x852 at two device pixels), and by letting things go to see what came back:

| | Renderer | Graphics process |
| --- | --- | --- |
| The camp, as it settles | 1,117 MB | 64 MB |
| The same, once the browser is told memory is short | 634 MB | 62 MB |
| After a run, back at the camp, memory short | 655 MB | 324 to 356 MB |
| ... every picture taken off the graphics card | 654 MB | 225 to 305 MB |
| ... and all 243 fighters' sheets dropped as well | 670 MB | 305 MB |

- About **480 MB is the browser's own cache of decoded pictures**, which it fills to its budget whatever the game holds and drops by itself
  when memory is short. It is not the game's to give back.
- So **letting the fighters' sheets go frees next to nothing**: their pixels are already gone when it matters. Not built.
- What the game does hold for good: **182 MB of effect atlases** as decoded bitmaps (the king's spells, the heroes' skills, the Blender
  effects), from the first minute whether or not a fight needs them (a device of 4 GB or less, and every iPhone, already loads the
  spells' at a quarter); and after a run some **130 to 216 MB of pictures on the graphics card**, never let go at the camp.
  CAMP-REST has since given back the atlases' copies at the camp (`camp-rest.md`).
