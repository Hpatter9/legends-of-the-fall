# The studio screen (STUDIO-SCREEN)

The owner: "I'm adding my studio game screen to my games. Here's the one for phone pixel art games." The film of Zombie Goat Studios (the goat before
the moon, its eyes flaring green as smoke rolls by) is the first thing on the screen each time the game is opened.

## What plays
- The first 4.5 seconds of the owner's ten: the smoke, then the eyes. After that the eyes only burn on, and the name grows to both edges of the picture.
- The film is 9:16 and phones are taller, so filling the screen with it would have cut the name off. `tools/studio-screen/cut.sh` stands it in a taller
  picture (800 x 1864) with a margin made from its own edges: on every upright phone the name has about 20 px at each side.
- Source `art-source/studio/studio-pixel.mp4`; shipped `src/art/studio/studio.mp4` (about 650 KB) and `studio.webp`, its first picture.

## How it behaves
- Its script (`src/studioScreen.ts`, rules in `studioRules.ts`) is written into the page beside the loading card, so it is up before the game's code. The
  game loads on under it. The loading card shows after it only if there is loading left.
- A tap, Back or Escape ends it. So does putting the game away, a film that has not begun in 1.8 s, or 6.5 s of it.
- Not shown when the page loads itself again (an update taken, a save loaded, a start tried again).
- Sound: as loud as the Music slider says, silent when muted, brought to the other films' level (-24 LUFS). The Android app plays it with sound; a
  browser allows none before a tap, and there it is silent. The game's own music waits for its end.
- Less motion asked of the phone: the still alone, for 1.6 s.
- A new player's first talk, king and heroes wait for it (`studioOver()` in `main.ts`).
- The tools do not get it, unless the address has `?studio`.
- Offline: both files are in the loading card's list (`LOADING_ART` in `build.mjs`), so the worker keeps them with the shell.

## Checks
`npm test -- studio`, and `node tools/studio-screen/check.mjs` (after `npm run web`): the three phones, a tap, Escape, a film that will not come, less
motion, a player with a save. Not seen yet on a real phone.

## No title card (NO-BEGIN)
The owner: "lets get rid of the 'begin' screen. it feels unnecessary". The card with the game's name and a Begin button (`titleBeat.ts`, FIRST-HOUR-2) is
gone. A new game goes from the studio's film straight to the king's talk in the hall, by way of the loading card if the pictures are not in yet; the
game's name is on that card, and at the lost battle's end. A save that is there but has no king yet goes to the intro film.
- Begin was also the tap that started the game's sound. Now, where the phone let the studio's film sound without a tap (the Android app), the game's
  sound starts as the film ends (`soundAllowed`). In a browser the talk is silent until the first tap, as browsers insist.
- **Release it with BEGIN-CRASH** (`docs/notes/begin-crash.md`): a phone that dies in the talk would now do so each time the game is opened, with nothing to
  tap first. That work skips the talk after such a death.
- The tools for the lost battle go on without the card. Older one-off tools that wait for `#titleBeat` (first-hour-2, first-hour-4, intro-shadow,
  fix-ui, fix-first-hour, film-wire-2, new-player, fix-speed, fix-sound, art-wire-7) were not changed and stop there.
