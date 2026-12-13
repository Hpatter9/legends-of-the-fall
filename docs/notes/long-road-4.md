# LONG-ROAD 4: the Calamity's orphans on the road

Slice 4 of the Long Road (`docs/design/long-road.md`; slices 1 to 3 in `long-road-1.md` to `long-road-3.md`). CALAMITY-GONE (0.758.0)
took the Calamity out of the game, and with it the only source of nine pieces. The owner's standing instruction is to give such pieces
another way to be earned, so each is a Long Road waystone prize now, given once, as the Hymn of the Long Dawn and Gravesong are
(`src/sim/roadPrizes.ts`, `ROAD_PRIZES`).

## The prizes

| Waystone | Stage | Prize | Kind |
| --- | --- | --- | --- |
| 8 | 80 | Helm of Seven Winters | legend (its verses in the codex) |
| 9 | 90 | Words of Unmaking | book (a copy in the bag; its lost technique learned by reading it) |
| 10 | 100 | Karnok's Hourglass | Unique kept relic |
| 12 | 120 | Seven-League Boots | legend |
| 14 | 140 | The Ferryman's Coat | legend |
| 16 | 160 | Ashwalker Sabatons | legend |
| 18 | 180 | Wyrmhide of Vaelkhar | legend |
| 20 | 200 | Vaelkhar | Eidolon, bound |
| 22 | 220 | The Unwritten Book | legend |

The waystones beside slice 3's: 4 (the Hymn of the Long Dawn) and 6 (Gravesong). Waystone 22 is past the rewards table's twenty and pays
its 25 stones with it. None adds stones or crowns: the year's pace (`npm run unlock-pace`) is untouched, as the waystones' stones and
crowns are the table's.

## How each kind is given and held

- **Legend** (the six): recorded as found (`Meta.legends`), so its entry and four verses are told in the codex's Legends tab; no relic
  power (the gear is gone). Held: recorded already (found while the gear was kept). Their codex source lines say which waystone
  ("The Long Road's eighth waystone (stage 80)"), and they are no longer counted among the pieces with no source while the road is on
  (`legends.ts` `sourcelessLegends()` is empty; with the road off they and Gravesong are listed only for a save that found them).
- **Book** (Words of Unmaking): a copy in the bag, as the Hymn's. Held: a copy, a hero reading or queued to read it, or one who learned it.
- **Relic** (Karnok's Hourglass): owed as CALAMITY-GONE owes it to a save that cleared the old Calamity (`Meta.hourglassOwed`), and given
  by the same path as the Reliquary stands (`keptFeats.ts` `settleKept`; its reveal through QUIET-NOTICES as the camp opens, or after a
  result). Held: owned, or owed already, so a save CALAMITY-GONE owes it keeps that grant and the road never gives it twice. Its card says
  where it is found ("Reach the Long Road's tenth waystone (stage 100)."), and it is no longer "Gone" in the Reliquary while the road is on
  (`featShut`). The `relic` kind now covers a Unique that is not a legend; Gravesong's (a legend too) is recorded as before.
- **Eidolon** (Vaelkhar, new kind `eidolon`): bound as the Summoner's binding binds one (`warHorn.ts` `bindEidolon`): the first bound of
  all is chosen for the War Horn and the horn is given full. Held: bound already (a save that bound him before CALAMITY-GONE keeps him),
  and then the horn's choice is left as it is.

Each is shown where the road's prizes are: its waystone's line under the map ("... pays 25 stones · ... · Vaelkhar (Eidolon)"), the
"Prize" plate under the stone on the map until it is won, and the waystone's reward card (a held one: "... is yours already, so the rest
is paid"). A save whose waystones were paid before their prizes were added is owed them as it reaches its next waystone (`givePrizes`).

## Left until Boons return

The run's Boons that only the Calamity gave are not prizes: the road's runs carry the king's kept relics, not Boons, and a Boon is a
thing of one run. They wait until Boons return to runs:

- **The Eidolon sets** (eighteen Boons in six hoards of three, `relicSets.ts`): Askel's Hoard (`cinderCollar`, `ashTooth`, `emberBrand`),
  Nivra's (`rimePearl`, `wyrmVial`, `glacierStep`), Aurelan's (`maneThread`, `dawnChart`, `oathRing`), Voltara's (`thunderHorn`,
  `copperTorc`, `tempestRing`), Gorm's (`graniteHeart`, `quarryGauntlet`, `mossBell`) and Vaelkhar's (`voidShard`, `dragonSigil`,
  `doomHelm`).
- **The Storied Boons** (`relics.ts`): Vaelkhar's Heart (`dragonHeart`), Voltara's Wedding Ring (`stormRing`), the Void's Eye
  (`voidLens`), the Book of Names (`bookOfNames`) and the Unfinished Chronicle (`unfinishedChronicle`); the sixth, the Crown of the First
  King (`sunCrown`), lives on as the kept relic of that name (KEPT-RELICS 5).

## Checks

- `npm run typecheck`, `npm run web`, and `npm test` (the full suite).
- Tests: `long-road` (every prize at its waystone, its words, the stones unchanged; a save walked to waystone 22 given each once, the
  Hourglass given as the Reliquary stands; a save holding each given the other rewards only, the horn's choice kept, CALAMITY-GONE's owed
  Hourglass kept and given once), `codex-legends` and `first-hour` (the six told while the road is on, their sources the road's, unlisted
  with it off), `kept-relics-ui` (the Hourglass's card).
- Shots at 393x852, 360x780 and 412x915: `node tools/long-road/map.mjs` (`docs/samples/long-road-2/`: the far save shows the Prize plates
  of waystones 8, 9 and 10) and `node tools/long-road/prizes.mjs` (`docs/samples/long-road-4/`: the map over waystones 8 to 10 and 18 to
  22, and the waystone cards for the Hourglass and Vaelkhar).
