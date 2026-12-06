# KEPT-RELICS 2: the king's relics, and where they come from (phases 2 and 3)

The owner approved the design (`docs/notes/kept-relics-design.md`) with every recommendation: "Let's go with recommendations. Make them
visually interesting and animated wherever possible." This branch builds phases 2 and 3 together: the twenty relics' rules, the collection
and every source, the War Council's sockets, the Reliquary and the Relic Altar.

**Gear stays in for now** (phases 4 and 5 take it out). The relics are added on top of it.

## The rules (`src/sim/keptRelics.ts`, `src/sim/keptFight.ts`)

- **The twenty** are in `KEPT`, each with its name, rarity, lore and numbers at rank I and rank V. Ranks II to IV step evenly between
  them (`rankValue`). The card's words are `keptRule`, which reads those same numbers, so the card never disagrees with the rule.
- **A run carries a loadout**: the three relics set and their ranks, snapshotted as it starts (`Run.keptRelics`, `loadoutOf`, in
  `main.ts`'s `startRun`). This applies to the modes that take the party: armies, the Daily, the Weekly Trial, quests and the Muster
  (`keptMode`). Its fights get it through `Stage.keptRelics`.
- **The fight's hooks** each do nothing unless the fight carries relics (`Battle.keptRelics`, `Battle.kr`):

  | Hook | Where it is called | What it does |
  |---|---|---|
  | `keptTraits` | before the traits are fixed | the Kinship Cord's traits |
  | `keptStart` | the fight's start | Signet, Quilt and Ember on the heroes; the Inkwell's mana; the Bell's and Chalice's rise; the Phylactery's Undead 4 |
  | `keptDamage` | `hurt`, after the army's weakness | Ledger, Codex, Lantern, Whetstone, Spellwoven Crown, a shade's 60% |
  | `keptSpare` | a hero that would fall | Phoenix Feather, Karnok's Hourglass, the Phylactery's shade |
  | `keptFell` | a foe felled | the Whetstone's count |
  | `keptCast` | a spell cast | the Spellwoven Crown |
  | `keptTick` | each tick | a shade's end; the Hourglass's look back |
  | `keptSummon` | `addUnit` | the Gravecaller's Bell |

  The rest are read where their rules are:
  - the Lens in `spellPower`;
  - the Horn in `feedDecree`;
  - the Crown of the First King in `armDecree` and `castDecree`;
  - the Loupe in `runeStats`;
  - the Chalice's lives in `livesMax`;
  - the Bell's health on rising in `lives.ts`.
- **No randomness.** The relics draw nothing in a fight, so no other draw moves.
- **Recorded fights are unchanged.** A fight without relics plays as it did; `test/kept-relics.test.ts` checks this tick for tick.
  `KEPT_RELICS` switches the whole system off.
- **Each relic that acts** sends the page `{ kind: 'kept', id }`, which pulses its medallion.

### Three rules made precise

- **The Phylactery's shade** cannot be hurt and strikes at 60%. It falls after 8 s, or when no living hero stands beside it, so a party of
  shades is never unbeatable. With Undead 4 placed, it lasts until the wave ends or the last living hero falls. A hero becomes a shade once
  a fight.
- **The Hourglass** looks back every half second over the last 6.5 s. When the last hero standing would fall, every fighter seen 6 s
  before is put back: alive, at the health it had, on its tile if that tile is free. Blows in flight are dropped. The heroes are safe for
  half a second. It turns back once a fight.
- **The Crown of the First King** arms the Decree full. Once cast, a second Decree starts filling at once and fills as usual.

## The collection (`src/sim/keptCollection.ts`)

- **Shards unlock a relic and rank it up on their own** (`addShards`):
  - Common 3, Rare 6, Epic 10, Legendary 16 to unlock;
  - each rank after costs more (`RANK_SHARDS`);
  - past rank V a shard is crowns (`OVER_CROWNS`).

  Uniques come whole, each from its feat (`settleFeats`, `keptFeats.ts`):
  - Karnok's Hourglass: a Calamity cleared;
  - the Lich King's Phylactery: the Undead Legion on Legendary;
  - the Crown of the First King: all nine armies cleared.
- **Every save starts with the three starting Commons**, unlocked and set: Squire's Signet, Barracks Quilt and the Royal Scribe's
  Inkwell. They are given the first time the collection is read (`reliquaryOf`), so no save version changes and an old save needs
  nothing on load.
- **The sockets keep their places** (three, an empty one null).
- **The sources.** Each draws from its own side stream (a salt of the save's seed, or of the chest's), so nothing else in a chest, a shelf
  or a draw moves:

  | Source | What it gives |
  |---|---|
  | Army star chests | a bundle by the chest (bronze 3 shards, silver 5, gold 8, mythic 12; `CHEST_BUNDLES`) |
  | The Daily's chest | 3, and 1 a bonus star |
  | Shop chests | a bundle by their kind |
  | An army's first clear on a tier | 6 shards of its own relic (`ARMY_RELIC`); on Legendary, 8 of a Legendary as well |
  | Hester's Relic shelf | a Common and a Rare bundle, an Epic at standing 2, a Legendary at standing 3 (`relicShelf`) |
  | Rustam's caravan | an Epic bundle, added after his wares, which are as they were |
  | The Gloaming Dealer | a Legendary bundle, added the same way |
  | The Relic Altar | a stone for two shards, by `ALTAR_ODDS` (55/30/12/3); every 30th pull a Legendary's (`ALTAR_PITY`) |
  | The Uniques' feats | the Unique, whole |
- **The Reliquary** is the Armoury's plot and levels (`BUILDINGS.armoury`, now named Reliquary). It keeps its +5% attack and cheaper
  repairs, and adds:
  - a shard more in every chest at levels 2, 4 and 6 (`reliquaryShards`);
  - a second Rare bundle on Hester's shelf from level 5.

## The page

Every relic is drawn by one function, `relicIcon(id, rank, opts)` (`src/relicLook.ts`), from its look as data (`src/relicLookRules.ts`):
- its picture, which is the Boons' painting for the three folded in and its letter on its rarity's colour until its own painting lands;
- **RELIC-FX's living frame** for its rarity (`relicFrame`, rendered in Blender, merged from `claude/relic-fx`: `docs/notes/relic-fx.md`),
  held still while it is locked;
- the rank's pips;
- the combo mark.

RELIC-FX's moments (`relicMoment`) play at each beat:
- `set` on a socket filled;
- `trigger` on a medallion when its relic acts;
- `rewind`, `shade` and `decree` when the Hourglass, the Phylactery and the Crown act;
- `rankUp` on a rank-up's reveal;
- `unlock` on an unlock's reveal (its silhouette swapped for its colours as the light floods).

| Where | What |
|---|---|
| **The War Council** (`relicCouncil.ts`) | "Relics" and three sockets share the Bonds' line, so the page is no taller. A socket opens the **picker**, a drawer of the standard ornate menu, eight relics a page, never scrolling. Each relic has its rank and rule, and a **gold combo mark** (`relicComboRules.ts`) when it plays off the heroes set, the army ahead or the other relics. A relic set **drops into its socket with a flash**. "Relics" opens the Reliquary. |
| **The Reliquary** (`reliquaryView.ts`) | A sheet of the standard menu in three pages (the Commons; the Rares; the Epics, Legendaries and Uniques), four across, never scrolling. A locked relic is a dark silhouette with its shards so far; a held one has its rank's pips and the socket it is in. A tap opens its **card**: lore, rule, the next rank's gain, shards, where it is found, and Set in a socket. Its foot opens the Relic Altar. It opens from the War Council and from the **Reliquary's card on the Castle map** ("Open the Reliquary"). |
| **A relic won** | **An unlock** cracks its silhouette open (RELIC-FX's `unlock`): at the flood of light it is the relic in its colours. **A rank-up** plays RELIC-FX's `rankUp` burst, larger by rank, over HERO-RISE's plate (`rsPlate`) with what went up ("Attack +8% → +10%"). They play after a run's result (`revealEarned`, which also gives a Unique whose feat is done) and as the Reliquary opens. |
| **The Relic Altar** (`relicAltar.ts`) | A card of the standard menu from the Summoning Sanctum (a button under the pity line) and the Reliquary: stones held, pulls to the pity, the odds. A pull's bundles land and turn one after another on SUMMON-SMOOTH's stagger (`flipAllTimes`). Closing it plays the reveals. |
| **The fight** (`relicMedals.ts`) | Three medallions hang under the king's disc through the deploy and the fight, kept inside the screen (`medalSpot`). Each **pulses** when its relic acts: the Signet and the Inkwell at the start, a Whetstone kill, the Phoenix's rise, the Hourglass's turn, a shade, a Spellwoven stack, the Crown's second Decree. They are placed once a frame from the canvas's kept box, and moved only when the disc moves. |
| **Hester's Stall** | A **Relics** tab beside Gear, with Hester's own lines. |
| **The chests** | A chest's bundle shows as the relic's icon at the rank it reached. Open all lists the bundles with the spells and books. |

Every loop of this branch's own (the combo mark, the altar's glow) stops for reduced motion and the battery saver (`html.lowPower`).
RELIC-FX's frames hold their still picture for reduced motion, and step at half rate on the saver. Its moments show their brightest picture,
faded in and out. This branch's one-off moments (the drop, the cards landing) are still for reduced motion.

## After the director's review

1. **A frame stands clear of what is beside it.** RELIC-FX's frame stands out beyond the icon's box. Where words or a tag sit close by,
   the icon keeps room for it (`relicIcon`'s `room`). This applies to:
   - a relic's card, which is now a sheet, so its sockets are in sight without a scroll;
   - the reveals ("Unlocked!" and "Rank II → Rank III" each on a line of their own under the frame);
   - Hester's bundles (each name in full, above its tag);
   - the altar's pulls.
2. **A locked relic is goods, not a black square.** Its painting shows as a silhouette in its rarity's frame, the frame dimmed and held
   still. On Hester's shelf, in the Reliquary, in the picker's empties.
3. **Painted stand-ins.** Until the seventeen paintings land, each relic wears the nearest painted run relic (`STAND_IN` in
   `relicLookRules.ts`, one map, a line a painting replaces). The letter is only a fallback; no relic uses it now.
4. **The Reliquary's building card.** "Open the Reliquary" stands under its picture, in sight without a scroll, and its line is the
   relics' own.
5. **The Reliquary's names** are on two lines at a smaller size. Its third page is a little tighter, so it never scrolls at 360x780.
6. **The recycle medallion** showed on the War Council with no hero held. This was RECYCLE-SPOT's own (0.729), not this branch's: its
   deploy-phase rule named the zone more strongly than the bare `#recycleZone[hidden]`, so hidden was not hidden. It is hidden now
   (`recycleSpot.css`, and a test in `test/recycle-spot.test.ts`).

The shots tool checks each of these at the three sizes:
- the card does not scroll and its frame stands clear of its words;
- every bundle's name is clear of its frame;
- the reveals' words are under their frames;
- the building's button is in sight;
- no recycle medallion shows with no hero held.

## What is left for later phases

- **Gear out (phase 4).** Gear is untouched, so a party has both. When gear goes:
  - the armies are eased (the design's power section);
  - boss trophies become shards;
  - the Equipment tab, Hester's gear tabs, wear and the Smithy go;
  - the pay-back card and the Legends' shards come in.
- **Clean-up (phase 5).**
  - The run relics are renamed Boons.
  - The three folded in (Ember of the Great Hall, Phoenix Feather, Crown of the First King) leave the Boon pool. They are in both for now:
    a run relic lasts one run, a kept one is a collection's.
  - The seventeen new paintings land from the art prompts (`docs/notes/relic-fx-art-prompts.md`, in `docs/art-needed.md`).
- **Hester's Stall page** is still on the UI standard's list of dialogs drawn before the standard. This branch only adds a tab to it; its
  ware sheet is already the standard drawer.

## Checks

- **New tests:**
  - `test/kept-relics.test.ts`: every relic's rule in a fight, one test each, and a fight with none the same tick for tick;
  - `test/kept-relics-collection.test.ts`: the starters, shards and ranks, the sockets, every source, the altar's odds and pity, the feats;
  - `test/kept-relics-ui.test.ts`: the look, the combo mark, a rank-up's plate, the medallions on the screen, the wiring.
- **Existing tests changed** (the owner's approved change):
  - `test/traders.test.ts`: the caravan's wares now end with an Epic relic bundle;
  - `test/chest-extras.test.ts` passes unchanged, since a chest's peek no longer gives a save its collection.
- `node tools/kept-relics/shots.mjs` at 393x852, 360x780 and 412x915: the War Council, the picker and a relic set, the Reliquary's three
  pages, a card, a reveal and a rank-up, the altar after ten pulls, Hester's Relic shelf, the Reliquary's building card, and a fight with
  its medallions. It checks that none of these screens scrolls, the medallions are on the screen, there is no sideways scroll and no page
  error. It also checks that RELIC-FX's moments play on a socket set, a medallion's trigger and an unlock. `CLIP=1` films the walk-through
  at 393, cut from after the load. The shots and the clip are in `docs/samples/kept-relics/`.
- What ran:
  - the full `npm test`: 3943 pass, none failing (before RELIC-FX's ornate pass);
  - after the merge: `npm test -- relic-fx kept-relics painted-buttons`, 48 pass;
  - `npm run typecheck` and `npm run web` are clean;
  - the shots tool: all 106 checks pass at the three sizes.
