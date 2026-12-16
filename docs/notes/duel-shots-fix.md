# DUEL-SHOTS-FIX: the duel's tools reach the duel again

BIGGER-BOARD could not shoot the duel ring: `tools/duel-show/shots.mjs` waited for the challenge's card (`#duelCard`) and never saw it.
**The tools were at fault, not the game: a player reaches the duel as before.** Three things had gone stale in the tools since they were
written. Each was a rule the game gained later.

1. **The challenger had been met only once.** NEMESIS-DEPTH made a nemesis met fewer than `FATE_MEETINGS` (2) times spare the squad
   rather than challenge it (`duelOffer` in `src/sim/duel.ts`: single combat is for old foes). The duel save
   (`tools/nemesis/saves4.ts`, Hask on wave 5, Vengeful against Natsu) was built on phase 2's Hask, met once, so `duelOffer` returned
   nothing. Its runs now mark the challenger as met that many times (`oldFoe`), as a player's nemesis is by the time it calls a champion
   out. A player meets the nemesis twice first and is then challenged, as the rule intends.
2. **A tutorial's card held the wave.** The save's player had seen no unlock tutorials (`Meta.tutorials`), so the trait perks' card came
   up on the deploy screen and held the wave, and with it the challenge. `seenTutorials()` (in `saves4.ts`) marks them all seen, and the
   duel tools pass it.
3. **The tool's own clock was not its own.** The duel tool stops the Pixi ticker and steps the page by hand. WAVE-DELAY's loop watcher
   (`Game.watchLoop`, once a second) took the stopped ticker for a stalled loop and started it again. The page's own frames then ran
   alongside the tool's steps, mostly while a slow screenshot was taken, and the end's show had finished before the tool looked for it.
   The tool now switches the watcher off on the page it drives (an instance property in place of the method), and the BIGGER-BOARD tool
   does the same while it holds a frame.

`node tools/duel-show/shots.mjs out/dtest`: all checks passed at 393x852, 360x780 and 412x915. The walk-in holds the fight, then it
begins; one bar with two faces; the bar's meeting point moves; the end's show plays before the outcome; reduced motion; a tap skips the
walk-in; no page errors.

## The duel ring with the bigger board's framing

`OUT=docs/samples/duel-shots-fix ROOTS=after:out/web node tools/bigger-board/shots.mjs duel` accepts the challenge and waits until the
walk-in is over and the two are at it. It then checks that every fighter is whole on the screen: its body, its bars and its name plate
(the sprite's root), inside the screen's sides, above the hero row, and below the spell row's medallions and the duel's bar under them.

| | 393x852 | 360x780 | 412x915 |
| --- | --- | --- | --- |
| Device px per sheet px (the hero duellist) | 2.08 | 1.90 | 2.18 |
| Highest fighter (name plate included) below the duel's bar | 173 px | 147 px | 200 px |
| Fighters not wholly on the screen | 0 | 0 | 0 |

The crowd round the ring is framed too, at almost no weight. At 393 and 360 the watcher furthest to the left (Selam) is cut by the
screen's edge; the two duellists, their bars and names are all clear.

Pictures in `docs/samples/duel-shots-fix/`:
- `duel-<w>.webp`: the ring mid-duel, the whole screen.
- `duel-<w>-zoom.webp`: a 3x close-up of the same.
- `show-walk-1400-<w>.webp`, `show-fight-1500-<w>.webp`, `show-end-900-<w>.webp`: three frames from the duel tool, at a device pixel
  ratio of 1 as it shoots.
