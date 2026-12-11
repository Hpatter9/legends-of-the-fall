# CASTLE-GATES: each feature opens with its building

The owner's call: "i like the relics being in the reliquary, a building built in the castle so relics cant be gained until then. lets do the same with the summoning sanctum, eidolon room, the heroes room, and the spells. all of them open after the right building is built."

This replaces RELICS-HOME's option B (the king's page). The parts of RELICS-HOME still wanted are carried over (see "Relics" below).

## The one rule

**A feature is open only while its building stands on the Castle map** (level 1 or more, or an old save's settle; see below).

The rule lives in one pure helper, `src/sim/castleGates.ts`:

- `featureOpen(meta, 'relics' | 'summoning' | 'eidolons' | 'heroes' | 'spells')` says whether a feature is open;
- `gateOf(feature)` says which building opens it;
- `gateWords(feature)` gives the words for its shut card.

Every screen, tutorial and coach card asks `featureOpen`, and nothing else decides.

## The buildings

| Feature | Building | What it opens | Where it stands |
|---|---|---|---|
| Summoning | **Summoning Sanctum** (new) | the Recruit tab, summoning, the Sanctum page | a fixed spot right of the keep, mirroring the Hall of Heroes (no plot used) |
| Heroes | **Hall of Heroes** (today it stands in every castle; now it is raised) | the Heroes tab (the Hero Field) and the Hall's page | its fixed spot left of the keep |
| Spells | **Mage Tower** (exists: it already "opens more of your king's spells") | the Spells tab (the king's page), the spell fan in a fight, spell points | a plot (prefers N2; any free plot) |
| Relics | **Reliquary** (exists: the old Armoury) | relic drops, shards, the Relic Altar, the sockets, the seal | a plot (prefers SW1) |
| Eidolons | **Eidolon Shrine** (new) | the Eidolons' chains and binding, the War Horn, the quests' Eidolon rewards | the last free plot |

**I read "the heroes room" as the Hall of Heroes building**, opening both the Heroes tab and the Hall's ranks. If the owner meant the Hall of Legends (the mentors' room building), only the table changes.

**"The eidolon room" could instead be a room of the Sanctum.** The story already puts the Eidolons "under the Sanctum floor". If the owner prefers that, the Shrine becomes the Sanctum's level 2 and frees a plot. I've drawn it as its own building, as the owner listed it separately.

**Why two fixed spots.** There are ten plots and nine buildings today. Two more plot buildings would not fit. The Hall of Heroes already stands at a fixed spot beside the keep, so the Sanctum takes the matching spot on the other side, and only the Shrine needs a plot.

## The Castle opens after the first run

The Castle tab opens as soon as the guided first run ends, not at 6 stars. The older buildings keep their own gate: the Treasury, Barracks, Stable, Library, Watchtower, Chapel and Hall of Legends are offered at 6 stars, as today, so the first hours only offer the five gate buildings.

## The order and the costs

Each building is offered once its stars are won, then bought with crowns. Its plot or spot glows, and the camp points to it ("A building is ready to raise").

| # | Building | Offered at | Cost | Build time | The moment |
|---|---|---|---|---|---|
| 1 | Summoning Sanctum | the guided first run's end | free | none | The camp's Castle tab glows; the first card says "Raise the Sanctum: summon your first new hero". It is built where it stands, and the first summoning stones are already in hand. |
| 2 | Hall of Heroes | 3 stars (the guided first run's; FIRST-HOUR-3, was 1) | 50 crowns | 1 min | Heroes keep their levels; see them on the field. |
| 3 | Mage Tower | 3 stars (the first army beaten) | 80 crowns (its first level's price as before) | 1 min | The king's first spell; the spell fan appears in the fight. |
| 4 | Reliquary | 6 stars (FIRST-HOUR-3, was 5) | 60 crowns (as before) | 1 min | The first relic (see below). |
| 5 | Eidolon Shrine | 9 stars (FIRST-HOUR-3, was 8) | 400 crowns | 5 min | The first Eidolon's chain begins; the War Horn after its first binding. |

As built, the stars do the pacing: the Mage Tower and the Reliquary keep their first levels' old prices (80 and 60), since raising them would move every level's balance, and the Hall (50) and the Shrine (400) are new. The order is the stars' order.

This is the owner's guessed order, which I recommend unchanged:

- summoning first, because a new player wants more heroes;
- spells third, so the first army is fought with heroes alone;
- relics and Eidolons later, once the basics are known.

## The first fights without spells

- **The guided first run teaches placing, hiring, merging, traits and the Decree.** The Decree is the ruler's own, not a spell, so it stays.
- **The spell steps (`spell`, `spellAuto`) are skipped while spells are shut:**
  - the spell fan (its button in the corner) is hidden;
  - the fight's mana is not shown;
  - the king stands on the disc and casts nothing.
- **The first army is beaten with heroes and the Decree.**
- **The Mage Tower is offered at 3 stars.** The first fight after it is built has the fan, with the spell steps' coach cards told then. That is FIRST-HOUR-2's part, keyed off `featureOpen(meta, 'spells')`.
- **Spell points still gather from king levels while spells are shut**, so nothing is lost. They are spent once the Tower stands.

## A shut feature is never invisible and never a dead end

- **Its tab or button shows locked** (the tab's lock look, as the old Chapel gate had).
- **A tap opens the standard ornate card, modelled on the statue card's wording:**
  - eyebrow "Not yet built";
  - title the building's name;
  - one line of what it opens ("Summon new heroes with stones.");
  - "Build the Summoning Sanctum in the Castle", or "Opens at 3 stars · 1/3" while not yet offered;
  - the buttons "To the Castle" and "Close".
- **"To the Castle" opens the Castle tab with the camera gliding to the building's plot or spot**, which glows.
- **On the Castle map**, a gate building not yet built shows its plot's "+" in gold with the building's name. A building not yet offered shows dim, with its star need.

## Each feature's home is its building

Tapping a gate building on the Castle map opens that feature's page:

- **Sanctum:** the Summoning Sanctum page (today's Recruit page).
- **Hall of Heroes:** the Hall's page, and the Hero Field from there.
- **Mage Tower:** the king's page (today's Spells tab).
- **Reliquary:** the Reliquary page, holding:
  - the collection;
  - the Relic Altar;
  - the king's three sockets, at its head.
- **Eidolon Shrine:** the Eidolons' page (the chains, the bound, the horn's choice).

The building's own levels and bonuses stay on its card ("Upgrade"), a tap away on that page. The bottom tabs stay as shortcuts once a feature is open.

## Relics

Carried over from RELICS-HOME (on `claude/relics-home`):

- **No relic before the Reliquary:**
  - no relic drops, no relic is offered (Hester's Relics tab and the traders' relics are hidden), and no shards are paid;
  - a chest's relic bundle pays crowns in its place (`RELIC_SWAP_CROWNS` a shard), and its lines never name relics;
  - a first clear's relic shards are kept for later: owed shards are paid when the Reliquary is built, so an early clear is not wasted.
- **The first relic is introduced as the Reliquary is first built:**
  - its reveal, "A relic is yours · Squire's Signet", with the one sentence: "A relic is a treasure the king keeps for good and carries into every battle, three at a time, each giving the whole party a lasting edge, and each growing from Rank I to V as you gather its shards";
  - the three starters set;
  - the button "See the Reliquary".
- **The king's seal in the run and the named flourish** that flies into it.
- **The bug fixes:**
  - reveals play where a relic is won;
  - sockets and Altar pulls are saved at once;
  - the army's page names its relic;
  - the Dealer and the Hourglass's feat are not named while the Calamity is hidden;
  - the Eidolons' Boon sets are "Hoards", so "Reliquary" means one thing.
- **The Altar's door under Recruit is retired**, leaving a plain line "The Relic Altar is in the Reliquary".
- **The War Council keeps its sockets**, with "Relics" opening the Reliquary.

## Old saves lose nothing

On load, `settleGates(meta)` raises the building of every feature the save has already used, at level 1. "Used" means:

| Building | The save has… |
|---|---|
| Sanctum | any summon (`pulls > 0`), or any hero beyond the starters |
| Hall of Heroes | any star won, or the guided run done |
| Mage Tower | any spell learnt or a point spent |
| Reliquary | a `reliquary` record |
| Eidolon Shrine | any Eidolon bound, or a chain begun |

The buildings are laid on the map by KEEP-MAP's `settleKeep`, and a one-time note says "Your castle has grown: the Sanctum, the Hall of Heroes… stand ready, as before." A test covers each case.

## Files

- **New:**
  - `src/sim/castleGates.ts` (the rule, the order, the settle);
  - `src/gateCard.ts` (the shut card);
  - `test/castle-gates.test.ts`;
  - the new buildings' looks and art prompts.
- **Changed:**
  - `src/sim/castle.ts`, `keepMap.ts` and `modeUnlock.ts` (the gates and the Castle's opening);
  - `src/home.ts` (the tabs' locks, the building taps), `src/keepMapView.ts` and `src/keepBuildRules.ts` (the plots, the two fixed spots);
  - `src/main.ts` (the fan hidden, the seal, the gates read in a run);
  - `src/sim/armyStars.ts` and `keptCollection.ts` (no relics before the Reliquary);
  - `src/gacha.ts` and `src/stallView.ts`;
  - the relic views.
- **To keep apart from the others:**
  - FIRST-HOUR-2 owns `firstStepsRules.ts` and `firstSteps.ts`, and the coach cards should call `featureOpen`. I'll touch the spell steps only to skip them while spells are shut, unless they would rather.
  - LOOSE-ENDS owns the Castle map's labels and Hester's home. I need `keepMapView.ts` for the two fixed spots and the gate plots' look.
