# Light three windows: a new game's first heroes (THE DARK CHAPEL)

The owner asked to "replace the hero groups with a special way of picking, themed on ravens or stained glass", saw three mock-ups
(`docs/samples/rune-and-pick-designs/heroes-*.jpg`) and chose the second, the dark chapel.

## What the player sees

- After the king is chosen, one screen: nine dark stained-glass windows in three rows, *Holds the line* (Kwame, Karim, Asterion), *Strikes* (Kian,
  Itzel, Isolde) and *Stands behind* (Selam, Inti, Soraya). Only each hero's shape shows, with the name and the class on the sill.
- A tap lights a window: its colours come pane by pane from the middle out, a chime sounds, and the lines under the title say what that hero does.
  Lighting another in the same row puts the first one out; tapping a lit window puts it out.
- The button counts what is left ("Two still to light") and, with one lit in every row, turns gold: "Call these three". The wall comes up a
  little with each window.
- Nothing scrolls, there are no letters and no card on top. With motion reduced a window fades up instead of filling.

## How it is built

- `src/sim/starter.ts`: `CHAPEL_ROWS` (the same nine heroes as the three groups), `lightWindow` (the tap's rule) and `offerLit`, which puts the three
  on the save's offer as one more pack and gives its index to `pickStarter`. **The save's shape is as it was**, so an older version reads it.
  `FIXED_PACKS` stays: tests and tools still start from a group by its index, and a page with a seed takes group 0.
- `src/chapelRules.ts`: the layout (`chapelLay`), the light's rise and fall (`lightStep`) and the words, pure for the tests.
- `src/chapelGlass.ts`: draws each window dark and alight once, with the Heroes page's own glass (`render/glassGl.ts`, `windowPaint.ts`,
  `heroWindowRules.ts`), and shows one anywhere between. Nothing runs at rest, and the glass's own canvas goes when the nine are drawn.
- `src/starter.ts`: the page (`#starter`), the standard ornate menu's sheet worn as the chapel's wall.
- No new art and no new files to cache: the stone and the leading are the Heroes page's. The three groups' crests are no longer shipped.
- The first coach mark says "from the three you called" (it said "from the band you chose").

## Strength: the 27 trios in the first army

`node tools/dark-chapel/measure.mjs 24`: the greedy bot, a new save, the king's spells still shut, the Orc Warband on Normal, up to eight tries.
Families can be mixed now, so a trio may have no family bond at the start.

```
The groups before:
beastmaster mercenary ranger         first try: wave 15.0, won 100%   tries 1.00
knight minotaur banneret             first try: wave 14.8, won  83%   tries 1.17
paladin inquisitor cleric            first try: wave 15.0, won  96%   tries 1.04

The chapel, easiest first:
paladin mercenary cleric             first try: wave 15.0, won 100%   tries 1.00
paladin mercenary ranger             first try: wave 15.0, won 100%   tries 1.00
paladin mercenary inquisitor         first try: wave 15.0, won 100%   tries 1.00
minotaur mercenary ranger            first try: wave 15.0, won 100%   tries 1.00
knight mercenary cleric              first try: wave 15.0, won  96%   tries 1.04
minotaur mercenary inquisitor        first try: wave 15.0, won  96%   tries 1.04
knight mercenary ranger              first try: wave 15.0, won  96%   tries 1.04
knight mercenary inquisitor          first try: wave 15.0, won  96%   tries 1.04
paladin banneret ranger              first try: wave 14.9, won  92%   tries 1.08
minotaur banneret ranger             first try: wave 14.9, won  92%   tries 1.08
minotaur mercenary cleric            first try: wave 14.9, won  92%   tries 1.08
minotaur banneret inquisitor         first try: wave 14.9, won  92%   tries 1.08
paladin banneret cleric              first try: wave 14.9, won  92%   tries 1.08
minotaur banneret cleric             first try: wave 14.9, won  88%   tries 1.13
paladin beastmaster ranger           first try: wave 14.9, won  88%   tries 1.13
knight banneret cleric               first try: wave 14.9, won  88%   tries 1.13
minotaur beastmaster ranger          first try: wave 14.9, won  88%   tries 1.13
knight banneret inquisitor           first try: wave 14.8, won  83%   tries 1.17
paladin banneret inquisitor          first try: wave 14.8, won  83%   tries 1.17
knight banneret ranger               first try: wave 14.8, won  83%   tries 1.17
minotaur beastmaster cleric          first try: wave 14.8, won  75%   tries 1.25
knight beastmaster ranger            first try: wave 14.7, won  71%   tries 1.29
paladin beastmaster cleric           first try: wave 14.7, won  67%   tries 1.33
knight beastmaster cleric            first try: wave 14.6, won  63%   tries 1.38
minotaur beastmaster inquisitor      first try: wave 14.6, won  58%   tries 1.42
paladin beastmaster inquisitor       first try: wave 14.5, won  50%   tries 1.50
knight beastmaster inquisitor        first try: wave 14.5, won  46%   tries 1.54

mean: chapel wave 14.8, 1.16 tries; groups wave 14.9, 1.07 tries
knight       1.20 tries
paladin      1.14 tries
minotaur     1.13 tries
mercenary    1.03 tries
beastmaster  1.33 tries
banneret     1.12 tries
cleric       1.16 tries
ranger       1.10 tries
inquisitor   1.22 tries
```

Every trio wins in one or two tries and reaches wave 14 or 15 at the first, so no numbers were changed. The weakest have Itzel with Soraya. The
measure was taken with a party of five; a new save has three heroes either way.

## Checks

- `node tools/dark-chapel/shots.mjs [out] [393x852] [reduced]`: the whole pick by touch at the three phones, from the title to the saved party.
- `test/starter.test.ts`: the rows, the tap's rule, all 27 trios taken and kept across a reload, the layout on any phone.
- `tools/lib/chapel.mjs` (`lightThree`): for the walks of a new save that only need to get past the pick.
