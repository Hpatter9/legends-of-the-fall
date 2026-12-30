# SMART-CAMERA: the battle camera closer, and fitted to the fight

The owner's ask: "The camera needs to be smarter and zoomed in more". COMBAT-ZOOM had held every regular fight at one zoom, a tile 14.8% of the
screen's width, wherever the fighters stood.

| | Before | Now |
| --- | --- | --- |
| A fight bunched together | a tile 14.8% of the width | up to 20%, a third larger |
| A fight spread out | 14.8% | as close as holds them all, never wider than 14.8% |
| Before the lines meet | everyone alive, as far out as 7% | the party and the nearest foes, no wider than 10% |
| Two fights far apart | the middle of them, often bare ground | the hotter one, kept until the other is plainly hotter |
| The wave's boss, and a hero shooting from the back | only by chance | in the picture whenever it fits |
| A fight near the board's far edge | pinned under the top bar, half the picture empty | no more than a tenth of the room above the middle |

The rules are in `src/render/followCamRules.ts` (`SMART`, `smartRange`, `approach`, `fightThatFits`, `steadyZoom`), asked by `follow` in `src/main.ts`:

- **Who.** The fighters in combat, as before; heroes, a boss and whoever is already in the picture count for more in where it looks. Where they will not all
  fit, the furthest for its heat is let go until the rest do.
- **How close.** The zoom that fits them, between the two limits. The box is no longer made even about the leaning middle, which wasted the room; the middle is
  moved instead, just enough that nobody at an edge is cut.
- **Steady.** It widens at once and closes in only for 8% or more wanted for 0.7 s, so it does not breathe in and out.

Unchanged: the deploy and the march, a show's and a spell's framing, a duel's fit, the losing first fight's own near zoom (THE FALL), and the player's pinch and drag.
The king's disc is off the screen more often in a close fight. Looks only: nothing in `src/sim/` is touched.

`node tools/combat-zoom/shots.mjs [--army undead] [--stage 15] [--clip --every 64]` pictures and measures it (`ROOT=` for another build). Its save is a settled
one now, as a castle card had come up over its fights.
