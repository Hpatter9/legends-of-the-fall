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

"A good player" is 1500 ms and 4 casts, "a casual player" 4000 ms and 2. Unset, the bot casts as it always did (at once, no cap), so every
pinned figure is the same bot as before; only the four mana move them (below).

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

The design's target is about two to three tries for the casual bot; it takes 3.4 to 5.0. Spells are worth a lot (no spells: 5.3 to 6.5),
and a hand matters (instant against casual: about 1.5 to 2 tries). **Open with the director**: the balance tests are pinned to the instant
bot, which with four mana gets easier (six pins fail: the Orc Warlord's level-1 wall, the steeper curve's grind, the nemesis regression's
waves 1 and 8, the Last Stand's retreat, the greedy climb), while the casual player the design targets gets harder. The recommendation sent
is the design's own: make the good bot the tools' default player, re-measure every pinned window with it (bounds kept), then ease the early
armies until the casual bot clears the first in about two to three tries.

## Checks

- `test/king-first-6.test.ts`: four mana and the tower's; the quarter pace and the pause; the page never handing the spells to Auto (no
  SPELL switch, none by the fan, the ULT tooltip); the bot's reaction and cap; the drag through the fan.
- Changed to the new rule: `auto-cast` (a fight with nothing handed to Auto casts no spell and no Decree, in place of the saved setting's
  test), `first-hour` (no Auto spells setting on a new save; an old one's is kept and never read), `quest-auto-hold` (nothing held for a quest
  with no spells), `king-first-1` (the tower's start counted from `MANA_START`), `settings` (`aimPause` in the defaults).
- `tools/thumb-hud/shots.mjs` at 393 x 852, 360 x 780 and 412 x 915: no Auto spells switch anywhere, the quarter pace, the tap and drag
  casts (its save holds the Steel king's slots, Shield Bash, Pike Wall and Shield, since its checks read the mana falling), no page errors.
  `tools/king-first/shots6.mjs`: the Settings row at the three phones, no sideways scroll, no page errors. Pictures in
  `docs/samples/king-first-6/`.
