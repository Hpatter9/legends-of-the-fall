# CASTLE-GATES: each feature opens with its building

The owner's call: "i like the relics being in the reliquary, a building built in the castle so relics cant be gained until then. lets do
the same with the summoning sanctum, eidolon room, the heroes room, and the spells. all of them open after the right building is built."
The design is `docs/design/castle-gates.md`. It replaced RELICS-HOME's option B (the king's page), whose useful parts are carried here.

## The rule

**`featureOpen(meta, feature)`** (`src/sim/castleGates.ts`, pure) says whether a feature is open. A feature is open only while its
building stands (level 1 or more). Every screen, tutorial and coach card asks it. Other builders can call it too, along with:

- `gateOf(f)` (the feature's building, what it opens, its stars);
- `gateOffered(m, f)`;
- `gateWords(m, f)` (the shut card's words);
- `siteOffer(m, site)` (why a building cannot be raised yet);
- `castleUp(m)` (the Castle open).

| Feature | Building | Offered at | Cost | Build |
|---|---|---|---|---|
| summoning (the Recruit tab, summoning) | Summoning Sanctum (new: a fixed spot west of the keep, mirroring the Hall of Heroes) | after the first battle | free | at once |
| heroes (the Heroes tab, the Hall's bonus) | Hall of Heroes (now raised, on its spot east of the keep) | 3 stars (FIRST-HOUR-3; was 1) | 50 | 1 min |
| spells (the Spells tab, the spell fan's spells) | Mage Tower | 3 stars | 80 | 1 min |
| relics | Reliquary | 6 stars (FIRST-HOUR-3; was 5) | 60 | 1 min |
| eidolons (the chains; so the binding and the War Horn) | Eidolon Shrine (new: on the last free plot) | 9 stars (FIRST-HOUR-3; was 8) | 400 | 5 min |

- **The Castle opens after the first battle**, not at 6 stars (`castleUp`). The older buildings (Treasury, Barracks, Stable, Library,
  Chapel, Watchtower, Hall of Legends) are still offered at 6 stars (`siteOffer`). The plot's list shows the gate buildings first, and
  greys the rest with their stars.
- **The Mage Tower and the Reliquary keep their first levels' old prices**, so no balance moves. The stars do the pacing.
- **The gate buildings are room buildings** (`ROOM_BUILDINGS`, `GATE_BUILDING_IDS` in `sim/castle.ts`), so the builders, the works and
  the cards take them as they are. The Sanctum and the Hall are `FIXED_SITES` (no plot). The Shrine is a `MAP_SITE`, so ten buildings now
  fill the ten plots.

## What each gate shuts

- **Summoning:**
  - the Recruit tab (locked);
  - the summoning hook (`onRecruit`).
- **Heroes:**
  - the Heroes tab (locked);
  - the Hall lends no stats (`hallBonus`);
  - the Hall's tutorial waits.
- **Spells:**
  - the Spells tab (locked; the king's portrait leads there too);
  - the spell fan carries no spells, but the Decree, the ruler's own, stays;
  - the guided first run's spell step is never due (no spell is ready to cast); FIRST-HOUR-2 owns the coach cards and skips the spell
    steps with `featureOpen` (this branch leaves `firstStepsRules.ts` as it was);
  - the second-slot tutorial waits.
- **Relics:**
  - no relic is carried (`loadoutOf`) and no Unique is given;
  - a chest's relic bundle pays crowns instead (`relicOrCrowns`, `RELIC_SWAP_CROWNS` a shard, the line "N crowns more", never naming a
    relic);
  - a first clear's own relic and the bosses' trophies are banked (`Meta.relicOwed`) and paid as the Reliquary is built (`payOwed`);
  - Hester's Relics tab and the traders' relics are hidden;
  - the War Council's sockets are hidden;
  - the Relics tutorial waits.
- **Eidolons:** no chain is offered (`offeredChain`), so nothing is bound and no horn is given.

## The camp points the way

The camp's bar shows a glowing plate for the next building that can be raised now: "Raise the Summoning Sanctum in the Castle"
(`campGate`). It sits beside FIRST-HOUR-2's overmatched warning, and a tap glides the Castle's map to the building's spot or plot. It is
not shown while the builders are busy, before the building's stars, or once every gate stands.

## A shut feature is never a dead end

- **A locked tab** wears the lock look, and a tap opens the shut card (`gateCard.ts` `openShutCard`, the standard ornate menu):
  - "Not yet built";
  - the building;
  - what it opens;
  - how to raise it ("The Mage Tower can be built at 3 stars · 1/3 stars" / "Build the Mage Tower in the Castle." / "… is being built");
  - Close and **To the Castle**, which glides the map to the building's spot or plot.
- **On the map:**
  - an unbuilt fixed site shows cleared ground and the "+" (gold once offered, the padlock before), with its name plate;
  - a tap opens its build card, or the shut card.
- **A gate building's first level opens a card** (`openOpenedCard`): "The Mage Tower stands", with the way to its page. Every building's
  page is its home: the Sanctum is the Recruit page, the Hall the Hall's page, the Tower the king's page, the Reliquary the Reliquary, the
  Shrine the quest log's Eidolons.

## Relics (kept from RELICS-HOME)

- **The first relic:** as the Reliquary is first built, its card (`openFirstRelic`) gives the one sentence ("A relic is a treasure the
  king keeps for good and carries into every battle, three at a time, each giving the whole party a lasting edge, and each growing from
  Rank I to V as you gather its shards"), shows the three the king carries, and offers "See the Reliquary". The banked shards are paid and
  revealed.
- **The Reliquary page** holds the king's three sockets at its head (`drawSockets`), with the collection and the Relic Altar. The War
  Council keeps its sockets, its "Relics" opening the Reliquary.
- **In the run, the king's seal** (`relicSeal.ts`, `relicSealRules.ts`) hangs under the top bar on the deploy and in the fight:
  - a tap shows the three, their rules and what each has done this fight ("Since the start", "×4", "Not yet");
  - the fight waits while the card is up (`inspectPaused`).
- **The flourish** is larger and named. It rises by the king's disc when the disc is well inside the screen, else over the board's middle,
  never pinned to an edge (`flourishSpot`). It then flies into the seal, which glows.
- **The fixes:**
  - reveals play where a relic is won (the chest, Hester's, the Altar's pull as it lands), not when the Reliquary is next opened;
  - a socket or a pull is saved at once;
  - the army's page names its relic ("Relic: 6 Blooded Whetstone shards", and "+ 8 of a Legendary" on Legendary);
  - while the Calamity is hidden, the Gloaming Dealer is not named and the Hourglass's feat says "Not yet";
  - the Eidolons' Boon sets are Hoards ("Askel's Hoard"), so "Reliquary" means one thing;
  - the chests' lines say "N relic shards · <relic>";
  - the Sanctum's stray Altar door is retired for a line saying the Altar is in the Reliquary.

## Old saves lose nothing

On load, `settleGates` raises at level 1 the building of every feature the save has used (`usedFeatures`), once (`Meta.gatesSettled`).
The Reliquary, Mage Tower and Shrine are then laid on plots by KEEP-MAP's `settleKeep`, and the save shows a one-time card
(`openSettledCard`, "Each feature has its building · Nothing you had is lost", with To the Castle).

| Building | Raised for a save that has… |
|---|---|
| Sanctum | summoned, or holds shards or more than six heroes |
| Hall of Heroes | any hero and its first battle over |
| Mage Tower | a spell learnt, or any king XP past its first battle |
| Reliquary | a relic record |
| Eidolon Shrine | an Eidolon bound or a chain begun |

A new save is born settled (`newMeta`). The tools' and tests' started save (`startedMeta`, a save as every table was measured) has all
five standing (`openAllGates`), as an old save would.

## Art

The three new buildings' cards show stand-ins until their paintings land:

- the Sanctum the Library's;
- the Hall of Heroes the Hall of Legends';
- the Shrine the Chapel's.

On the map, the Sanctum wears the Library's render, the Shrine the Chapel's, and the Hall keeps its own (`ART_STAND_IN`). The prompt is
in `docs/notes/castle-gates-art-prompts.md` and the row in `docs/art-needed.md`. The map's pieces are a Blender job for a builder, not
ChatGPT.

## Merged

- **main 0.743.0 (LOOSE-ENDS):** its plates, `tapWinner` and build verb, with the Sanctum's tap and the gate plots kept.
- **FIRST-HOUR-2 (`claude/first-hour-2` at c2904a85a):**
  - its coach steps name the feature they teach and read `CoachScreen.shut` (`shutFeatures`);
  - `src/featureGate.ts` now re-exports this rule's `featureOpen`, in place of its stand-in;
  - its mana tip, the one card a fight, and its overmatched banner work with the spells shut (the shots' steps 25 to 27).

## Checks

- `npm run typecheck` and `npm run web`.
- `npm test -- castle-gates`: 11 tests (the rule, the order and the stars, the build list, the map, the shut card, relics before the
  Reliquary, the Hall and the chains, the spells, an old save's settle, the seal and the army's relic, the camp's pointer).
- Coverage updated to the owner's change:
  - `kept-relics-ui`: the flourish never pins to an edge, the Altar's door, the Dealer;
  - `keep-map`: ten buildings, 47 looks, the Shrine's stand-in, the gates first in the list;
  - `hall-keep`: the Hall raised for an old save;
  - `castle`: an old save's Sanctum and Hall;
  - `kept-relics-collection`: no relic carried before the Reliquary.
- `node tools/castle-gates/shots.mjs` (`docs/samples/castle-gates/`, 27 steps at each size, words in `steps.json`), at 393x852, 360x780
  and 412x915. Every check passed, with no page error. It covers:
  - a new save through each unlock;
  - an old save's settle, with no tab locked at any moment on load;
  - the seal in a fight;
  - the camp's pointer beside the overmatched warning;
  - a fight with the spells shut.

## Open questions and notes

- **A tap that didn't work in the emulator:** at 412x915, an emulated touch on a row of the plot's build list did not open its card (a
  click did); 393 and 360 were fine. This may be the emulator. It should be tried on a phone. The tool clicks if a tap fails.
- **The Hall of Legends is the Mentors' Lodge now** in the player's words (its id stays `hall`), so the Hall of Heroes stands alone
  (LOOSE-ENDS' suggestion).
- **The tools' started save** (`startedMeta`) opens every gate by a flag (`gatesOpen`), not by raising buildings, so the Mage Tower's and
  the Reliquary's own bonuses never move a measured table.
- **Who else touches these files:** FIRST-HOUR-2 owns the camp tour's coach cards. Its Recruit, Heroes and Castle steps point at tabs that
  are now locked (a tap opens the shut card). It may want the tour to point at the Castle's Sanctum first.
- **What to measure next:** the star gates were chosen by the owner's order, not yet measured. `npm run unlock-pace` should be run with
  the gates to see when each lands in a real first hour.
