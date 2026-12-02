# COOL-RUN: the game runs cool and easy on the battery

A player's Galaxy S21 (a 120 Hz screen, a device pixel ratio of about 3) ran hot. The causes:

- The board was drawn at the screen's own rate (120 a second on that phone) at three device pixels to a CSS pixel. Pixel art drawn
  with `roundPixels` gains nothing the eye can see past two: the extra was up to 2.25 times the pixels filled, every frame.
- The painted menus' own loops (the camp, the tavern, the hall, the castle, Duchess, the auras, the summoning's show, the scenes'
  light layers) also ran at the screen's rate: the camp alone drew its canvas 120 times a second while the player sat on it.
- Pixi's system ticker (its renderers' texture collector and its mouse-hover test) ran a frame loop at the screen's rate on every
  screen of the game, the menus included, for its whole life. The page never rested.
- The standard ornate menu's life (the header's sheen, the studs' glints, the gem's glow) moved a background and box shadows, so
  the War Room's card, and every ornate card, was painted afresh each frame.
- The battery saver was the only cap, and it is opt-in.

## What changed

The rules are pure, in `src/coolRules.ts` (tested in `test/cool-run.test.ts`); `src/cool.ts` is the automatic mode on the page.

1. **A frame cap by default.** The board draws at **60 a second** at most (never the screen's 120), **30** with the battery saver,
   **12** paused (as before) or under a screen of its own outside a fight, and **none** while the page is hidden (`stageFps`).
   Pixi's own `maxFPS` is not used: it counts whole milliseconds, so a 60 Hz screen held to 60 would lose frames. Instead
   `FrameGate` holds each loop to its rate. It carries its beat on from where it was, so a 90 Hz screen held to 60 draws two
   frames in three, and a 120 or 144 Hz one draws 60. Every loop is capped (60, or 30 with the saver):
   - the main board (`main.ts`, the Pixi ticker's `update` behind the gate; the ultimates' shows and the Eidolon calls are
     drawn from it, so they are capped with it);
   - the cinematics' Pixi app (`render/sceneView.ts`);
   - the camp (`camp.ts`), the tavern (`tavern.ts`), the summoning hall (`hall.ts`) and the castle's terrace (`castle.ts`);
   - Duchess (`duchess.ts`): always 60, because her steps are counted a frame at a time. At 120 Hz she had walked at twice her
     pace;
   - the scenes' light layers (`render/ambientLayer.ts`, through `motionPlan`'s new `fps`), the auras in the menus
     (`render/auraCanvas.ts`) and the summoning's show (`summonFx.ts`);
   - the wave recap's levels (`jrpgRecapView.ts`) and the sanctuary's moves (`sanctuaryView.ts`).

   Left as they were: the Calamity map's loop (`calMap.ts`, already 25 a second on a timer), the hero reveal's sprite
   (`render/revealSprite.ts`, which draws only when its frame changes), and the brief one-off tweens of under two seconds
   (`towerView.ts`, `calClear.ts`, `questComplete.ts`, `duchessFightView.ts`).
2. **Resolution two at most.** The main stage and the cinematics are drawn at `min(2, devicePixelRatio)`, or 1.5 with the
   battery saver (`stageRes`). The resolution follows the saver live (`renderer.resize`). The aura canvases, the scenes' light
   layers and the Eidolon calls' canvases were already at two (1.5 saver). The camp's canvas holds its scene one to one. The
   board's words (names, damage numbers, the life numbers) keep `resolution: 3` on their `Text`: they sit in the world,
   which the camera zooms up to about 2.6 times, so 3 is not more than the screen shows. The samples below show them as
   sharp as before.
3. **Idle screens draw almost nothing.** The board's loop was already stopped under the home screen (the camp, the Heroes pages,
   the War Room). Under a screen of its own outside a fight (a result, a recap, a chest) it now draws 12 a second, and a
   paused fight still draws 12. Pixi's system ticker no longer runs a frame loop: it is turned ten times a second on a timer,
   and not while the page is hidden. The ornate menu's sheen, glints and gem now move by transform and opacity alone (the
   look is the same: `alive.css`). Every animation on a home page not on show is paused (the summoning hall's summoner and the
   library's wisps ran behind every other tab).
4. **Hidden means stopped.** The frame loops stop with the page (the browser stops `requestAnimationFrame`; the board's gate
   draws none). The sound's context is suspended (`sound.ts`, as before). The home screen's quarter-second timer and Pixi's
   system timer skip a hidden page. In the Android app the WebView's timers are paused when the app leaves the screen
   (`MainActivity.onStop`, `pauseTimers`) and resumed when it is back. This happens on stop, not on pause, so a purchase's
   sheet over the game does not stop it.
5. **An automatic cool mode.** Each second of the board's frames at the full rate is counted (`coolSecond`). A second is slow
   when it has fewer than 70% of 60 frames. Ten slow seconds in the last twelve and the phone is taken to be throttling: the
   battery saver's numbers come on for the rest of the visit. A second with a stall of over 400 ms in it (a load, a board
   built) is not counted. Where the browser has the Battery Status API (Chrome, Android's WebView), a battery at 20% or less
   and not charging does the same, until it is charging or past 30% (`coolBattery`). One small note is shown the first time
   in a visit. The player's own setting is never changed. Every loop and budget asks `saverOn()` (the player's saver or the
   automatic one), not `settings().saver`, and so do the menus' CSS (`html.lowPower`). Settings' hint for the battery saver
   says so.

The battle's clock is the frames' real time, and the sim is untouched: a fight plays out the same at any rate.

## Measured

`node tools/cool-run/measure.mjs [--runs 3] [--cpu 4] [--saver] [--nodraw] [--only ...] [--json out.json]` (`ROOT=` another
build). Playwright's Chromium at 412x915 with a device scale factor of 3, the CPU throttled four times
(`Emulation.setCPUThrottlingRate`). The page's `requestAnimationFrame` is driven at 120 a second, as the S21's screen drives it
(the tool's beat runs a little fast, so an uncapped loop can show over 120). Each number is the median of three runs of five
seconds (eight for the ultimates):

- **frames/s**: the screen's turns in which any canvas on the page was drawn;
- **busy ms/s**: the main thread's busy time a second (the browser's own `TaskDuration`, throttled as a phone is);
- **canvas Mpx/s**: each drawn canvas's backing store (resolution x size) for each frame it was drawn. This is the graphics
  card's fill.

The before is `main` at efadf551; the after is this branch.

### Menus (CPU x4)

| Screen | frames/s | busy ms/s | canvas Mpx/s |
| --- | --- | --- | --- |
| Camp, idle | 88.8 → **59.8** (29.9 saver) | 494 → **352** (274 saver) | 24.9 → **16.8** (8.4 saver) |
| Heroes tab (the tavern) | 0 → 0 | 363 → **319** | 0 → 0 |
| War Room | 0 → 0 | 311 → **239** | 0 → 0 |

The same at CPU x1, where the uncapped camp ran faster than the screen: camp 143 → **60** frames/s, 144 → **82** busy ms/s,
40.2 → **16.8** Mpx/s; Heroes tab 81 → **69**; War Room 81 → **56** busy ms/s.

### Fights

This machine's graphics card is software (SwiftShader). It is far slower than a phone's: at x4 a fight drew 2 to 4 frames a
second, with the main thread waiting on the card, before and after (after: 2.2 → 3.6 frames/s for a wave, the busy time pinned
at 1000). That says nothing about a phone. So the fights are measured with `--nodraw` as well: the WebGL draws are counted but
not run. The frames and busy time are then the game's own, as on a phone whose graphics card keeps up, and the pixels are what
that card would fill.

| Screen, WebGL draws skipped | frames/s | busy ms/s | canvas Mpx/s |
| --- | --- | --- | --- |
| Fight wave, CPU x1 | 41.3 → **58.5** | 969 → **611** | 140 → **88** |
| Ultimates + Eidolon call, CPU x1 | 29.6 → **46.7** | 785 → **581** | 185 → 212 |
| Paused fight, CPU x1 | 159.6 → **12** | 301 → **90** | 41 → **18** |
| Fight wave, CPU x4 | 9.2 → **14.5** | 995 → 993 | 31.1 → **21.9** |
| Ultimates + Eidolon call, CPU x4 | 7.0 → **10.1** | 834 → **749** | 40.9 → 41.0 |
| Paused fight, CPU x4 | 61 → **12** | 707 → **261** | 40.6 → **18.1** |

How to read the fights:

- At x1 the old board could not hold even 60 at 3x (the main thread was full at 969 ms a second). Now it holds 58.5, at
  two thirds of the main thread and about 60% of the pixels.
- At x4 the main thread is full either way. A phone that slow is the one the automatic cool mode is for: after twelve
  seconds of it the saver's numbers come on.
- Ultimates with an Eidolon's call fill more pixels a second after only because more frames are drawn in the same time. The
  call's canvases were already at two device pixels; a frame of it costs the same as before.
- The paused fight: the board was already held to 12, but an aura's canvas went on at the screen's rate (159.6 at x1). Now
  everything holds.

## HERO-HIRES: the full setting at 3 (docs/notes/hero-hires.md)

`RES.full` went from 2 to 3 so a hero's sheet pixels are no longer dropped on a ratio-3 phone; the saver and the automatic cool mode keep
1.5. Measured with `--only camp,fight,paused --nodraw --cpu 1 --runs 3`, before → after:

| Screen | frames/s | busy ms/s | canvas Mpx/s |
| --- | --- | --- | --- |
| Camp, idle | 59.9 → 59.9 | 109 → 108 | 16.8 → 16.8 |
| Fight wave | 56.7 → **34.3** | 810 → **980** | 85.6 → 116.5 |
| Paused fight | 12 → 12 | 149 → **267** | 18.1 → 40.7 |

The script and style times did not grow; the rest is this machine painting a canvas of 2.25 times the pixels in software. A phone's
graphics card does that work, but a long fight on the owner's S21 is the check still owed. `tools/hero-hires/coolstep.mjs` checks the
automatic cool mode still steps the stage down (3 to 1.5).

## Seen

`docs/samples/cool-run/{fight,menu}-{393,360,412}.png`: before (left: canvas at 3x, uncapped) and after (right: canvas at 2x,
60 a second), each taken at a device scale factor of 3. Under each is a close-up of the middle of the screen at twice the size.
The fighters' names, bars, damage numbers and sprites are as sharp at 2x. The War Room is the page itself (no canvas) and is
the same. The fight's two moments differ by the software card's timing, not by the build.
`node tools/cool-run/shots.mjs <dir>` (`ROOT_BEFORE=`, `ROOT_AFTER=`) takes them, and `python3 tools/cool-run/pair.py <dir> <out>`
pairs them.

## Leads not taken

- Each damage number is a new `Text` (a canvas drawn and handed to the graphics card). A pool or a bitmap font would save
  those uploads in a busy fight.
- The camp could draw at 30 when nothing in it walks; its life (fire, smoke, wandering figures) rarely stands still, so it
  stays at 60.
