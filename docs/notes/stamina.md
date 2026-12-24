# STAMINA: what a run costs to play

The owner: "Let's add a stamina resource. It will be needed to play the game. Like one run in the army takes 1/wave. It'll be another resource we can add to the store."

Behind one switch, with every number in one place: `STAMINA` in `src/sim/stamina.ts` (`on`). Off, nothing costs, shows or is sold, and a save's record waits as it was.

## The rules

- **1 a wave, as its fight begins.** `Game.begin` calls `chargeWave`; the keep holds the last wave each run paid for (`Meta.stamina.runs`), so a page closed mid-fight, or a wave opened again, never pays
  twice, and waves never fought are never paid for.
- **A run begins only with enough for all its waves**; one begun is never stopped: with less than a wave's price it takes what is left and fights on.
- **120 the cap, 1 back every 3 minutes** (the owner's setting, C below), by the device's clock, open or shut, with no connection. A clock set back takes nothing and the refill counts on from it; one set far forward gives a full bar at
  most. A new king's level fills the bar. A refill may lift it over the cap; nothing comes back until it is under again.
- **An old save starts full, and a run already in a slot goes on free**: a run with no record of its own is free.
- **The first army run a save loses gives back all it took**, once. It is given quietly, with no notice.

| mode | cost | |
| --- | --- | --- |
| an army | 15, a wave each | the guided run is free |
| the Long Road | 10 to set out, then 1 a wave | asked for the ten to the next waystone; past it the run goes on, and with none left it goes on free. A new start from a waystone pays its waves again |
| the Daily | free | a practice too: it pays nothing, so it costs nothing |
| a quest battle, an Eidolon's trial, Duchess's Old Road | free | the game says "Losing costs nothing" and starts the next try by itself |
| the Warchief's Muster | free | three waves, seldom, and its card says a loss costs nothing |

## On the page

`src/staminaView.ts` (its words `staminaRules.ts`): the count beside the crowns and ravens, whose digits are now in the body's face so that all three stay on one row at 360, with the Shop's medallion too; the
cost on March and on the road's ways; one standard card (how much, the next, a full bar, two refills). A Start with too little opens that card over the page it was on, which waits.
Nothing else is raised for it. An auto-replay that cannot begin its next run ends with its usual summary, one line saying why, and goes to the camp.

**Refills**, +120 each, three a day of each kind, in the card and on Hester's Chests shelf: 600, 1,200 and 2,400 crowns, growing with the heroes owned as the chests do; or 2, 4 and 6 ravens. (Twice the
first prices for twice the stamina. A refill is eight army runs, which pay 416 crowns on the first army and about 13,000 on the last one's Elite, where a player with 15 heroes pays 4,900, 9,850 and 19,700:
so the first two pay for themselves late on and the third does not.)
**For real money:** `STAMINA_PACK` in `staminaRules.ts`, written ready and outside the paid Shop's list, so nothing shows or sells it. That Shop was not touched.

## Measured (`node tools/stamina/measure.mjs`)

The rules are the real ones; the player's times are estimates (its head lists them: a new player 40 s a wave; a year-old one 9 s on auto, 25 s by hand, ten auto runs first). A stop is a sitting cut short.

| | A: 60, 5 min | B: 90, 4 min | C: 120, 3 min (**chosen**) |
| --- | --- | --- | --- |
| New player, 20 or 60 min | never stopped | never | never |
| New player, 180 min in one sitting | once, at 127 min | never | never |
| Year-old, 20 min in one sitting | once, at 13 min | once, at 18 min | never |
| Year-old, 20 min in three | never | never | never |
| Year-old, 60 min in one sitting | once, at 13 min | once, at 18 min | once, at 22 min |
| Year-old, 60 min in three | three times, 39 min played | twice, 53 min | never |
| Year-old, 180 min in one sitting | once, at 13 min | once, at 18 min | once, at 22 min |
| Year-old, 180 min in three | three times, 39 min played | three times, 70 min | three times, 114 min |
| Army runs of the pace model's 13 a day: one sitting, three | 4, 12 | 6, 13 | 8, 13 |

(In B and C the refill was sized to the cap.) A new player is kept going by the free runs and the king's levels; this holds for a first day, not for a later week. For the old player it is the ten auto runs that
empty the bar: 150 waves in about 22 minutes.

**The pace of unlocks** (`npm run unlock-pace -- --runs N`, all else the same):

| army runs a day | 13 (today) | 12 | 8 | 6 | 4 |
| --- | --- | --- | --- | --- | --- |
| 20 heroes, day | 62 | 62 | 62 | 63 | 62 |
| 30 heroes, day | 147 | 149 | 156 | 156 | 168 |
| 45 heroes, day | 316 | 315 | 354 | 365 | over 365 |
| crowns in a year | 5.8 m | 5.4 m | 3.7 m | 2.8 m | 1.9 m |

Heroes hardly slow, since the chests' daily stock holds them, not crowns. Crowns fall by up to two thirds, and with them all that crowns buy. The model does not lower the heroes' XP or the king's, which would
fall the same way.

## Checks and what is weak

- `test/stamina.test.ts` holds each rule. `node tools/stamina/shots.mjs` plays it on the built page at 393, 360 and 412: the bar, the card, the refusal, a charge, a reload mid-fight, a run going on at none, and an auto-replay of three with enough for one, through to the camp.
- The developer's tools play hundreds of runs on one save, so under automation a start is refused only with `?stamina=1`; all else is the same.
- A clock moved forward and back fills the bar for nothing, as it ends any wait in a game with no server.
- The icon is a stand-in (`stamina-art-prompts.md`).
