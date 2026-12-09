# KEPT-RELICS 4: the gear is gone

The owner: "Let's get rid of the hero equipment from the game. I don't care for this system, it's too complicated." Phases 2 and 3
(`kept-relics-2.md`, shipped in 0.732) gave the king three relics in its place. This is phase 4, as the design laid out
(`kept-relics-design.md`, sections 5 to 7) and the owner approved: the gear switched off, a save paid back for its gear, and the armies
checked against three relics in place of a kit.

**What stays for phase 5:** the dead gear code and its tests are deleted then, the recorded fights re-recorded, the run relics renamed
Boons, and the Relics tutorial added. This phase only turns the gear off and takes it off the screens.

## The switch (`GEAR` in `src/sim/equipment.ts`, off)

With the gear off:

| Where | What happens |
|---|---|
| A hero's numbers (`equipStats`) | A worn piece adds nothing, nor does a set or a piece's ability. `heroStats` keeps talents, awakening, books, skill levels and the Hall. |
| The awakening passives (`awakenStats`) | Already the hero's own (`awaken.ts`), apart from the gear: they carry on as they were. |
| Wear (`settleWear`, `partyWear`) | Nothing wears. A save's kept pieces stay as they were. |
| Star chests, the Daily's chest (`rollChest`, `rollDailyChest`) | No piece. It was drawn last, so nothing else in a chest moves. |
| Shop chests (`chestShop.ts`) | No piece. |
| Hester's shelves (`stallView.ts`) | The Gear, Sell, Repair and Enchant tabs go. She has Books, Relics, Tomes and Chests. A way in that asked for a tab she no longer has opens on Books. |
| Rustam's caravan and the Gloaming Dealer (`traders.ts`) | Their pieces are still drawn, so the rest of their stock is as it was, but are not on their carts. |
| A Calamity clear (`payClear`) | A Legendary relic's shards in the piece's place (`CLEAR_RELIC_SHARDS`, 4; 8 from level 6, where the piece was Mythic), from the same stream. The clear's screen shows them. |
| The Last Stand's end | A piece's chance is a bundle of relic shards, as a chest of its quality holds. |
| The tower's end (an old climb) | No piece. |
| A boss's trophy (`settleFinds`) | `TROPHY_SHARDS` (2) shards of its army's relic (`ARMY_RELIC`), every trophy; a run that is no army's draws its relic from its seed. The run's end shows them under Found. |
| The named Legends (`claimLegends`) | None found. Their verses stay in the codex as story. |
| The hero page (`menuHeroes.ts`) | The Equipment tab goes. The page has Overview, Progression and Skills, three across. |
| The Smithy | Not in the castle's build list (`sitesToPlace`); a save's Smithy is taken down and paid back (below). Its rooms (Field Anvil, Patchwork, Master's Mark) close with it. |
| GEAR-POPUP (`watchGear`) | No plate. |
| The fight's info card (`gearLines`) | No castle gear. A run's runes still show. |
| Comeback advice | No "better gear in the bag". |
| The tutorials | "Upgrade it, gear it and spend its talents" and "its gear, skills and rank" lose the gear. |

The tools that measure gear, and the tests of the gear itself, turn it on for their own run. Each test file runs in its own process, so
this changes no other file.

## The pay-back (`src/sim/gearGone.ts`)

A save that had gear is paid back once as it loads (`settleGearGone`, after the gear and the castle are read), like the Assault's
(`assaultGone.ts`):

| What | Paid |
|---|---|
| Every piece | Half again its sell price, as if mended (`sellPrice` × `SELL_SHARE`, 1.5) |
| The glyphs set on a piece | What each cost (`GLYPH_PRICE` by its place, times the piece's grade) |
| Mending | What each worn piece still needed, at the stall's price (`repairCost`). A save does not record what it spent on repairs before, so this pays what keeping the piece would have cost. |
| The Smithy | Every level built, and a level going up, at what it cost. Its plot is freed; a building on the plot behind it moves in (`freePlot`). |
| Each Legendary or Mythic piece | `TOP_SHARDS` (4) shards of a Legendary relic |
| Each named Legend | `LEGEND_SHARDS` (8) shards of a Legendary relic |

- The relics are drawn from a side stream of the save's seed (`GEAR_GONE_SALT`).
- The save's gear fields (`equipment`, `equipped`, `legends`, `cart`...) are kept as they were, untouched.
- `Meta.gearPaid` marks the pay-back as done, so it is never paid twice. No save version changes.
- A save with no gear is only marked.
- **The card** (`gearGoneCard.ts`) is a card of the standard ornate menu, shown once as the save loads. It has:
  - "The gear is gone · Relics take its place";
  - the crowns in all and their parts, a line each;
  - each relic's shards a row: its icon with the count on its shoulder in 0.734's bright count mark (`.countMark.pill`), its name and
    "<rarity> shards ×n" beside it (two columns past four relics);
  - Close, and the Reliquary.

## The armies, gear against relics

Every table in `docs/notes/difficulty.md` was measured with **no lasting gear**: the bot's saves (`savedAt`) own none, and "gear dressed"
there means the pieces and runes a run finds. So the armies were tuned for a player without a kit, and a kit was extra strength on top.
Turning the gear off therefore leaves those tables as they were. The question is whether three relics give back what a player's kit gave.

`npm run balance -- --no-tables --kept --attempts 12` (new, `keptTable` in `tools/balance.ts`) measures it:
- **The party:** the recruits' party with a maxed castle, at the level each tier is for: Normal at the army's own, Hard 45, Elite 65,
  Legendary 90, Mythic 100.
- **Each cell** is the clear % of one try, in three ways:
  - **gear:** the gear on and a whole kit of the grade a player of that level has (`kitAt`: Rare at 10, Epic at 20, Legendary at 35,
    Mythic at 55). This is the game as it was.
  - **relics:** the gear off and three sensible relics for that level (`relicsAt`):
    - the starters at rank I below 20;
    - Signet, Quilt and Scout's Ledger at rank III to 45;
    - the Ember, Signet IV and the Codex to 70;
    - then the Ember IV, the Phoenix III and the Codex V.
  - **bare:** neither.

### Before the retune (12 attempts a cell; gear / relics / bare)

| Army | Normal | Hard | Elite | Legendary | Mythic |
|---|---|---|---|---|---|
| Orc Warband | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 92 / 92 / 83 | 92 / 100 / 67 |
| Undead Legion | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 92 / 100 / 83 | 75 / 92 / 50 |
| Beast Packs | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 92 / 100 / 75 | 58 / 67 / 17 |
| The Wildwood | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 83 / 92 / 58 | 42 / 50 / 8 |
| The Labyrinth | 100 / 100 / 83 | 92 / 92 / 92 | 83 / 67 / 25 | 67 / 67 / 8 | 0 / 0 / 0 |
| Ogre Clans | 50 / 75 / 42 | 58 / 50 / 17 | 25 / 42 / 8 | 75 / 75 / 25 | 0 / 25 / 0 |
| Infernal Host | 50 / 17 / 0 | 0 / 0 / 0 | 8 / 8 / 0 | 33 / 58 / 17 | 0 / 0 / 0 |
| Yokai Night Parade | 8 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Golem Forge | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 8 / 0 | 0 / 0 / 0 |
| **All nine, summed** | **608 / 592 / 525** | **550 / 542 / 509** | **517 / 517 / 433** | **533 / 592 / 350** | **267 / 333 / 142** |

(These are single tries with no talents; the hard armies' low cells are their tuning for tries over a climb, `difficulty.md`.)

**What it says.**
- **Normal, Hard and Elite:** three relics give back what the kit gave, within a cell's noise (12 attempts: about ±14 points a cell).
  Nothing to change.
- **Legendary and Mythic:** a late player's three ranked relics clear more often than the Legendary and Mythic kits did, by about a tenth
  and a quarter.
- **Bare:** without either, everything is a good deal harder.

### The retune

**Legendary's `answer` goes from 3.63 to 3.8 and Mythic's from 3.59 to 3.85** (`tiers.ts`), so a late player's relics clear them about as
often as the kit did. Normal, Hard and Elite, and every army's own numbers, are unchanged.

### After the retune (12 attempts a cell)

Measured again on 0.734 (Nemesis and the run events off, which moved a few cells), like for like:
- **gear** with the old answers (3.63, 3.59): the game as it was;
- **relics** with the new answers (3.8, 3.85): the game as it is now.

| Army | Legendary: gear (old) / relics (new) | Mythic: gear (old) / relics (new) |
|---|---|---|
| Orc Warband | 100 / 92 | 75 / 83 |
| Undead Legion | 75 / 75 | 58 / 58 |
| Beast Packs | 92 / 92 | 50 / 58 |
| The Wildwood | 83 / 75 | 42 / 25 |
| The Labyrinth | 33 / 58 | 0 / 0 |
| Ogre Clans | 92 / 58 | 0 / 8 |
| Infernal Host | 58 / 58 | 0 / 0 |
| Yokai Night Parade | 0 / 0 | 0 / 0 |
| Golem Forge | 0 / 0 | 0 / 0 |
| **All nine, summed** | **533 / 508** | **225 / 233** |

Before the retune the relics cleared 592 against the kit's 533 (Legendary) and 333 against 267 (Mythic). Now:
- **Legendary:** 25 points under across nine armies, about 3 a cell, well inside a cell's noise.
- **Mythic:** 8 points over.

So a late player's three relics clear Legendary and Mythic about as often as the kit did. Normal, Hard and Elite were already even and
are unchanged.

## The relics in a fight (the owner: "Relics don't need to stay visible during the match")

- **Not shown:** the three medallions under the king's disc are gone from the fight screen.
- **When one acts** (a `{ kind: 'kept' }` event), its icon pops up over the disc (`relicFlourish.ts`):
  - it plays RELIC-FX's `trigger` moment; the Uniques keep their own (the Hourglass's rewind, the Phylactery's shade, the Crown's decree);
  - it follows the disc as the camera moves, then fades (`FLOURISH_MS`, 1.4 s);
  - two or more at once stand side by side (`flourishSpot`, kept inside the screen);
  - with reduced motion it shows still for the same time.
- **The info card:** a hero's info card lists the three the fight carries ("King's relic: Scout's Ledger (Common, Rank II)",
  `relicLines` in `unitInfoRules.ts`).
- **Checks:** `tools/kept-relics/shots.mjs` checks that no relic shows on the deploy, that one acting pops up on the screen by the disc,
  and that it is gone after; `fight-<w>.jpg` here.
