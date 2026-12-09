# KEPT-RELICS 5: the gear's code goes; the run's relics become Boons

The second half of taking the gear out (`kept-relics-4.md` switched it off and paid it back).

What this release does:
- deletes the dead gear code and its tests;
- calls the run's relics **Boons**;
- takes the three run Boons folded into the king's kept relics out of every pool, and puts two new Boons in the Burning;
- keeps the named Legends' verses in the Codex as story;
- adds a **Relics** tutorial.

## The gear's code, deleted

There is no `GEAR` switch any more. 213 files change: about 1,150 lines in and 7,670 out.

**Gone:**
- **Screens:** the Equipment panel (`equipView.ts`) and GEAR-POPUP (`gearRules.ts`, `gearPlates.ts`).
- **Fight and pieces:** the set and Legend powers (`setPowers.ts`), renown (`legendRenown.ts`), and wear and repairs. Equip, swap, combine, stash, cart, enchant, reforge and patch go too.
- **Hester:** her gear, sell, repair and enchant shelves.
- **The Smithy:** its rooms (the Field Anvil, Patchwork, the Master's Mark). It can no longer be built.
- **Gear rewards:** gear in chests, the chest shop, the caravan, the Dealer, the tower, the Last Stand and a Calamity clear.
- **Run finds:** a run's finds coming home as pieces.
- **Other:** the gear advice and the gear lines on the info card.
- **Tools:** `gear-balance`, the gear shot tools and the economy day.

**Kept:**
- **The pay-back:** everything a save from before needs to be read and paid back (`gearGone.ts`): the save's fields, the old pieces' prices, glyphs, repairs and set counts, and the Smithy's costs.
- **The abilities:** the gear catalogue's abilities (`equipBases.ts`, `equipFx.ts`). The talents, the awakenings and the runes run them.
- **The run's runes.**

**The fights are unchanged.** Where a gear draw came before a draw that stays, the draw is still made and thrown away, so every seed plays as before:
- the caravan's four (`CARAVAN_GEAR_DRAWS`);
- Hester's shelves keep their old salts (`LINE_SLOT`);
- an old run's one `dropGear` draw;
- the Last Stand's chance before its relic bundle.

Every other gear roll was the last draw on its stream. The 0.735 code and this one were run side by side on the same inputs. They came out the same for:
- the caravans, Hester's stock and lines;
- the chests, the daily chest and the shop's chests;
- a Calamity clear's pay;
- loading a save with gear.

**Changed on purpose:**
- **The keep's top look** no longer counts the Smithy's levels (`castleRank`, `castleTopRank`), so the top stage is in reach again.
- **The Armoury** no longer says "repairs N% cheaper".
- **The chest odds** no longer list "a piece of gear".
- **Old pieces:** the Alchemist's Sash and the Pilgrim's Cord, worn in an old save, no longer boost a remedy.
- **A run saved before runes** no longer counts the pieces it found in its fights.

## The recorded fights

All four recorded-fight files still play exactly as recorded (five tests in all): `ailments-identical` and `spells-identity` (the two fixtures), and `nemesis-regression` and `stand-regression` (outcomes pinned inline). So **none needed re-recording**, and none was.

They also did not move with phase 4's retune of Legendary and Mythic. No recorded scenario fights at those tiers.

`node tools/joint/run.mjs record --write` rewrote both fixtures, and the tests then failed against them. That recorder no longer computes what the tests compute (it is older than they are). Its output was thrown away, and the fixtures are as they were.

## Boons

**The words.** The run's relics are **Boons** wherever the game says so:
- a Boon's card ("Boon" over its name);
- the Calamity's map, its chests, shops, elites and summary;
- the Last Stand's hold ("A BOON FOR HOLDING", "+64 gold and a Boon");
- the road's events, the satchel, the run's spoils and the Calamity's clear;
- the Sanctuary's elite, the Boon Hoarder achievement and the quip;
- the Unfinished Chronicle ("one more Boon") and the note on the strip.

The code keeps its names (`relics.ts`, `RELICS`, `run.relics`), so saves read as before. The king's relics stay **relics**, and so do their shards and the Relic Altar.

**Folded out.** The Phoenix Feather, the Ember of the Great Hall and the Crown of the First King became the king's Phoenix Feather, Ember of the Great Hall and First Crown (`keptRelics.ts`). They no longer drop anywhere (`FOLDED_BOONS`). A run that already holds one keeps it, and it works as before.

**Two new Burning Boons.** The director chose option A for Chapter III, The Burning, which had lost two of its four:
- **The Hall's Bellows** (common): +6% attack, and skills charge 8% faster. These are plain numbers, chosen so they stack with the Siege Drum's early blow.
- **The Fire Warden's Bucket** (rare): heroes above half health take 8% less damage. This is one new rule, `fullGuard`, in `relicTaken`.

The chapter is four pieces again. Its 2-piece (+2% crit) and 3-piece (foes burning) bonuses are as they were.

**Their pictures:**
- **Stand-ins:** paintings recoloured from the Hourglass and the Cup (`src/art/relics/bellows.webp`, `fireBucket.webp`).
- **Fallback tiles:** copies of two DawnLike tiles.
- **The real paintings:** asked for in `kept-relics-5-art-prompts.md`, with a row in `docs/art-needed.md` (branch `art/burning-boons`).

## The Legends in the Codex

The Codex's Legends tab shows each of the 21 named Legends as story: its name and all four verses. There is no slot, power, renown or "Waits in" any more. It is not gated by renown, since renown is gone. The hidden-mode filter (`legendShown`) stays. The test is `test/codex-legends.test.ts`.

## The Relics tutorial

- **When:** the first time the War Council opens after the guided first run, or at once if the guide was skipped (`tutorialRules.ts`, page `warCouncil`, offered by `party.ts`).
- **What it says** (three lines): the king's three relics, set in the sockets; where more come from and how shards rank them; and the Reliquary.
- **Saves from before:** it is `newer`, so they see it once too.

Kept relics have no unlock of their own: every save holds the three starter Commons from its first load. So the War Council, where they are set, is where a player first meets them.

## Checks

- **Typecheck and build:** `npm run typecheck`, `npm run web`.
- **Tests:** the full `npm test`, run on its own (the counts are in the hand-over).
- **The screens,** at 393x852, 360x780 and 412x915 (`docs/samples/kept-relics-5/`):
  - `node tools/kept-relics-5/shots.mjs`: the tutorial on the War Council, the Boons on the wave-prep strip, a Boon's card.
  - `node tools/kept-relics-5/codex.mjs`: the Codex's Legends.
  - `node tools/kept-relics-4/shots.mjs`: the pay-back card, the hero page, Hester and the build list, again.
- **New tests:** `test/kept-relics-5.test.ts` (the pool, the two Boons, the tutorial), plus `codex-legends`, `gear-migrate`, `run-gear` (rewritten), `hero-figures` and `stall` (Hester's lines pinned to 0.735's).

**Left for later:**
- `tools/shop/shots.mjs` still asks for the Sell and Repair tabs, so it needs trimming before its next use.
- The equipment pictures in `src/art/equip/` stay because the talent nodes' icons are tested against them.
