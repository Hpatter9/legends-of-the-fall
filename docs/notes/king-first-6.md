# KING-FIRST 6: hand casting

The owner-approved design (`docs/design/king-first.md`, sections 5 and 12; the build phase "1. Hand casting") on the thumb HUD's spell
button and fan (THUMB-HUD, `docs/notes/thumb-hud.md`). The owner's rule: no auto cast. The king's spells are the player's to cast, by hand.

## What changed

- **No Auto spells.** The fight HUD's SPELL switch (BATTLE-POLISH) is gone, and with it the switch beside the fan. The page never sets
  `Battle.autoSpells`: not in a fight, the Last Stand (`standView.ts`) or an auto-replay, which casts no spell and no Decree (the Decree is
  cast only through `autoCast`). An auto-replayed wave still earns a third of the king's XP (`waveXp`, phase 3). The ULT button's tooltip
  says it never casts the king's spells, and so does the ultimate's tip.
  - `Meta.spellAuto` is no longer read; an old save keeps the key, and a new save has none (FIRST-HOUR 2's "a new save starts with Auto
    spells on" went with the switch). `spellAutoSaved` and `autoSpellsFor` are gone.
  - A quest with no king's spells holds nothing now (`autoHold.ts`): there is no switch to hold, and the player's hand keeps it. ULT Auto is
    held as before.
  - The first steps' `spellAuto` step (its id kept, as saves record it) now says the spells are the player's own: "Auto fires the heroes'
    ultimates, never a spell. A Free spell comes back every few seconds."
- **Aiming slows the fight to a quarter** (`AIM_RATE` 0.25 in `spellFanRules.ts`; THUMB-HUD had a half). The director left the choice to this
  phase: a quarter is the owner-approved design's figure, and with every spell cast by hand the extra time to aim is worth more than the
  fight's flow. It eases in and out over 220 ms as before, on the renderer's clock only: the sim's ticks are untouched.
- **Settings, Gameplay, "Pause while aiming"** (`Settings.aimPause`): on, the fight stops while a spell is aimed (`aimRate(..., pause)`
  eases to 0). Off by default; on by default for a phone that asks for reduced motion (`calmByDefault`).
- **The drag through the fan** (the director's call): passing over a node only lights it. A spell over the whole field (Rally, Battle Cry,
  Earthquake...) casts only when the finger lets go on its own node; the spell carried to the board is the last node passed that wants a
  tile (`dragPick`); letting go back on the button puts it back. Before, a drag out to Shield that crossed Rally on the way cast Rally.
- **A fight starts with four mana** (`MANA_START`, 2 before), so the first Core spell is in hand as the foes close; the Mage Tower's levels
  5 to 7 still add one each (`towerMana`).
- **A Basic's node reads "Free"** (`costWord` in `spellFan.ts`), from the merge with THUMB-HUD.

## The hand-casting bot

`tools/autoplay.ts` stands in for a player (the design, section 12):

- `BOT_REACT=ms`: a spell is cast only once the chooser has wanted the same spell that long (`Battle.autoReact`, `SpellState.autoWant`).
- `BOT_CASTS=n`: at most n of the king's spells a wave (`Battle.autoCasts`, `SpellState.autoN`).
- `BOT_KING=<school>`: the king's slots as a new save has them (its own two spells), and its Decree.

"A good player" is 1500 ms and 4 casts, "a casual player" 4000 ms and 2. **The good player is the balance tools' default player** (the
director's call, `GOOD_REACT`, `GOOD_CASTS`): every pinned window is measured with it. `BOT_REACT=0 BOT_CASTS=0` is the old bot, which cast
at once without a cap ("instant").

## Measured: the first army

`BOT_KING=<king> [BOT_REACT=.. BOT_CASTS=..] node tools/first-hour/pace.mjs --saves 20`: a truly new save, the Orc Warband on Normal, mean
tries to the first clear (every save cleared within twelve), for each starting group:

| King | Bot | The Samurai | The Restless Dead | The Yokai |
| --- | --- | --- | --- | --- |
| Iron Stag (Steel) | instant | 2.4 | 2.1 | 2.9 |
| | good (1.5 s, 4) | 3.3 | 3.3 | 4.3 |
| | casual (4 s, 2) | 4.5 | 4.2 | 5.0 |
| | no spells | 6.0 | 5.3 | 6.5 |
| Ash Empress (Fire) | instant | 2.8 | 2.3 | 2.6 |
| | good | 3.4 | 3.6 | 3.5 |
| | casual | 3.9 | 3.9 | 4.3 |
| | no spells | 6.0 | 5.3 | 6.5 |
| Sun Viper (Sun) | instant | 2.1 | 1.8 | 2.0 |
| | good | 2.8 | 2.7 | 3.6 |
| | casual | 3.8 | 3.4 | 3.5 |
| | no spells | 6.0 | 5.3 | 6.5 |

Those were with the Orc Warband as it stood (`start` 0.62). The design's target is about two to three tries for the casual bot; it took
3.4 to 5.0. Spells are worth a lot (no spells: 5.3 to 6.5), and a hand matters (instant against casual: about 1.5 to 2 tries).

## The retune (the director's calls)

The armies and the Last Stand were tuned for the instant bot, a better caster than any hand, and the good player met every wall harder. So:

1. **The first army for the casual player.** The Orc Warband's `start` 0.62 to 0.47 (0.55: 3.0 to 3.7 tries with Steel; 0.5: 2.6 to 3.1).
   The casual bot from a new save, mean tries to the first clear, 20 saves a group:

   | King | The Samurai | The Restless Dead | The Yokai |
   | --- | --- | --- | --- |
   | Iron Stag | 2.6 | 2.5 | 2.6 |
   | Ash Empress | 2.4 | 2.3 | 2.5 |
   | Sun Viper | 2.3 | 2.1 | 2.4 |

2. **The pinned windows, redrawn with the good player, every bound kept.** The Undead Legion's `start` 2.19 to 1.95, so the second army
   falls to a level-22 party as it did (42% of 96 tries; 35 to 39% for the instant bot; 21% for the good one at 2.19); the Last Stand's
   `HALL_EASE` 1.3 to 0.95 (medians 3, 9, 15 at levels 1, 10, 30 over 15 runs, the instant bot's at 1.3; the good one's 3, 7, 12 there),
   its retreat test re-staged from seed 2 to seed 1 (11 of seeds 1 to 14 reach the fourth room, 9 before) and its two identity hashes
   re-recorded; the nemesis regression re-pinned, its Undead case at level 20 (it fell in the first wave from 16 to 19).
   `node tools/king-first/rates.mjs`, `stand-seeds.mjs` and `nem-levels.mjs` redraw them.
3. **The Labyrinth's first wave, at its cause.** Every army's ramp opens on three foes against the two heroes a run starts with, and the
   others open on their lighter troops; the Labyrinth's pattern began with its two great minotaurs and a gorgon, about 8,400 health. A bare
   party (no castle, no gear) barely grows with its level there (the Paladin 1,370 health at level 30, 1,685 at 65), so it lost that wave at
   every level from 45 to 65 unless a spell landed at once: the instant bot cast nine, four of them heals. It opens on the two minotaurs now
   (`opening` in `armies.ts`), the gorgons from wave 2: the bare level-45 party won wave 1 on 3 of 4 seeds where it had won 0 or 1. The army
   had been tuned for the instant caster too, so its `start` 7.89 to 7.0 and `tierStart` 1.38 to 1.1; the nemesis regression's Labyrinth
   case plays its whole run again.
4. **The later armies and every army's Legendary and Mythic, to the good player within a try of the instant bot** (each army's `start`,
   `tierStart` and, for the later five, a tier's lift): Orcs `tierStart` 0.59 to 0.5, Undead 0.7 to 0.6, Beasts 0.85 to 0.72, Wildwood 1.15 to
   1.0; the Ogre Clans `start` 11.55 to 10.4, `tierStart` 1.55 to 1.4; the Infernal Host 24.0 to 19.0, 1.59 to 1.25; the Yokai 26.9 to 22.0,
   1.55 to 1.1; the Golem Forge 33.5 to 28.0, 1.7 to 1.4.
5. **Each tier's last wave stronger than the one below's** (`test/armyStars.test.ts`, a bound kept): lowering a whole army's upper tiers
   left a Hard under its Normal, and the Yokai's and the Golems' trial lifts left tiers under the one below. The least lift that puts each
   tier 1% over the one below (computed, then measured): the Labyrinth's [2.048, 2.34, 0.83, 0.98] to [2.077, 2.34, 0.83, 0.98], the Infernal
   Host's [4.851, 3.626, 1.018, 1.05] to [4.91, 3.688, 1.041, 1.05], the Yokai's [5.663, 4.233, 1.189, 0.944] to [6.558, 4.926, 1.39, 1.11],
   the Golems' [6.529, 4.88, 1.37, 1.088] to [6.659, 5.002, 1.412, 1.127]; the Wildwood by its `tierStart` (0.98 measured, 1.0 kept),
   since the first four armies have no lift (`test/army-pace.test.ts`).

### Before and after

`npm run balance -- --no-tables --weakness --weak-parties auto`: the auto team (Knight, Paladin, Archer, Warlock, Cleric) at each tier's
level, a maxed castle, gear, talents and mastered skills, the weakness rule on, one try a cell over 32 fresh saves. **Before**: the instant
bot on the armies as they were. **Middle**: the good player before the late retune. **After**: the good player on the retuned armies.

Each cell: before / middle / **after** clear %, the tier's level in brackets.

| Army | Normal (Lv) | Hard (Lv) | Elite (Lv) | Legendary (Lv) | Mythic (Lv) |
| --- | --- | --- | --- | --- | --- |
| Orc Warband | 100 / 97 / **97** (1) | 100 / 100 / **100** (25) | 100 / 100 / **100** (45) | 100 / 94 / **100** (65) | 94 / 72 / **88** (85) |
| Undead Legion | 100 / 94 / **94** (8) | 100 / 100 / **100** (25) | 100 / 100 / **100** (45) | 94 / 94 / **97** (65) | 84 / 53 / **75** (85) |
| Beast Packs | 100 / 97 / **97** (15) | 100 / 100 / **100** (25) | 100 / 100 / **100** (45) | 100 / 88 / **94** (65) | 94 / 56 / **81** (85) |
| The Wildwood | 100 / 100 / **100** (22) | 100 / 100 / **100** (25) | 100 / 100 / **100** (45) | 97 / 78 / **91** (65) | 63 / 44 / **56** (85) |
| The Labyrinth | 100 / 91 / **97** (35) | 100 / 97 / **97** (35) | 63 / 16 / **69** (45) | 75 / 13 / **50** (65) | 3 / 0 / **3** (85) |
| Ogre Clans | 100 / 84 / **91** (45) | 100 / 88 / **97** (45) | 88 / 63 / **78** (45) | 81 / 59 / **63** (65) | 56 / 38 / **50** (85) |
| Infernal Host | 44 / 6 / **44** (58) | 34 / 6 / **38** (58) | 28 / 3 / **41** (58) | 41 / 6 / **50** (65) | 6 / 0 / **9** (85) |
| Yokai Night Parade | 3 / 0 / **6** (65) | 13 / 0 / **6** (65) | 6 / 0 / **0** (65) | 3 / 0 / **0** (65) | 3 / 0 / **0** (85) |
| Golem Forge | 28 / 9 / **34** (74) | 22 / 3 / **31** (74) | 19 / 6 / **13** (74) | 0 / 0 / **3** (74) | 13 / 0 / **0** (85) |

"Within a try" is the expected tries (one over the clear rate) within one of the instant bot's: every cell is, but for the walls. **Where
it is not, and why**: the Yokai's Hard 6% (13%), Elite, Legendary and Mythic 0% (6, 3, 3%), and the Golems' Mythic 0% (13%). The Yokai's
Normal and Hard are fought at the same level, 65, and Hard must be the stronger (the bound above), so its Hard cannot clear more than its
Normal (6%; 3% before); the instant bot cleared the Golems' Mythic more often than their Legendary only because Mythic is fought eleven
levels higher, which the hand-casting player cannot turn into as much. Matching either would mean easing a lower tier past its old figure,
or the Yokai's Normal past its own. At 32 saves a cell one save is 3%: these cells are one or two saves either way, walls by design
(`docs/notes/difficulty.md`), and left as they are for the director to judge.

## Checks

- `test/king-first-6.test.ts`: four mana and the tower's; the quarter pace and the pause; the page never handing the spells to Auto (no
  SPELL switch, none by the fan, the ULT tooltip); the bot's reaction and cap; the drag through the fan; the Labyrinth's opening.
- Changed to the new rule: `auto-cast` (a fight with nothing handed to Auto casts no spell and no Decree, in place of the saved setting's
  test), `first-hour` (no Auto spells setting on a new save; an old one's is kept and never read), `quest-auto-hold` (nothing held for a quest
  with no spells), `king-first-1` (the tower's start counted from `MANA_START`), `settings` (`aimPause` in the defaults).
- Redrawn with the good player, every bound kept (the retune, above): `army-pace` (the first four armies' strengths), `armies` (the
  Labyrinth's two-foe opening; every other army opens on three, and every second wave has three), `stand-retreat` (seed 1),
  `nemesis-regression` (every case, the Undead's at level 20, the Labyrinth's whole run again), `spells-identity` and `ailments-identical`
  (the `stand` and `daily` hashes).
- The full `npm test`: 3552 tests, 3552 pass.
- `tools/thumb-hud/shots.mjs` at 393 x 852, 360 x 780 and 412 x 915: no Auto spells switch anywhere, the quarter pace, the tap and drag
  casts (its save holds the Steel king's slots, Shield Bash, Pike Wall and Shield, since its checks read the mana falling), no page errors.
  `tools/king-first/shots6.mjs`: the Settings row at the three phones, no sideways scroll, no page errors. Pictures in
  `docs/samples/king-first-6/`.
