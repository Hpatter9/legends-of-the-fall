# CALAMITY-GONE: the Calamity removed

The owner: "I also want to remove all mention and code related to the calamity mode. It's been gone for a while but needs to be scrubbed
out." Done as STAND-GONE was (`stand-gone.md`) and RELEASE-TRIM before it (`release-trim.md`).

## Could a player reach it before this?

No. It had been hidden since FIRST-HOUR 2 by the hidden-modes switch (`hiddenModes.ts`, `hidden = true`, lifted only by tests):

- the camp's citadel place was never built, and the page's way in (`openMode`) returned at once;
- its reveal and Ascension cards, its scenes, quests, tips, trophies, legends and codex entries were never shown, and the hero chains
  that ran through it were patched to army goals;
- nothing on the war table, the quest board, the Daily, the Weekly Trial or the Castle led there.

The switch itself is gone now: with nothing left to hide, what it hid is simply not in the game, and what players saw is unchanged.

## What went

- **The mode:** its numbers and board (the 10 x 13 field), the map engine it ran on (`tower.ts`, the old spire climb's), its run levels and
  hiring (`climb.ts`), Ascension levels, the journey, regions, zones and their props, the rift and its sanctuary, the altar, the six
  heralds and their kits, attacks and second forms, the elites' encounters, the mysteries, and every page of it (the map, the hub, the
  sanctuary, the altar's card and help, the elites' card, the summaries). In the fight, every branch only a Calamity run reached (`run.local`,
  `run.tower`, `run.rift`, `b.rift`). Every other fight plays exactly as before: the recorded fights keep their hashes, the `tower` and
  `calamity` scenarios dropped (the `armyFoes` scenario's band was recorded with the old fifth herald in it, so `tools/status-fx/recordedFoes.ts`
  lays him back on the tables for that scenario alone).
- **Kept, renamed:** the army road's atlas (`render/kitAtlas.ts`, `art/kit-atlas/`), the field traps' and the board's totems, runes and
  bats (`render/fieldLife.ts`, `art/field-life/`), the villain's track the army intros play (`villain`, once `gorvak`), and the elite foes
  the Nemesis War's council recruits (`eliteFoes.ts`; their label reads "Elite").
- **Art, music and words:** its art folders, its music (the map, the tower and the heralds' tracks) and their service worker entries, its
  scenes (the opening, the heralds, the end, the first elite, Ascension, the act cards, the heralds' forms), its loading tips, the herald
  trophies, its credits where nothing else uses the pack, its tools, tests, notes and sample shots.
- **Kept, other things:** Rustam's caravan and the week's calendar (`traders.ts`), Rift Caches (a first Mythic army clear pays one), the
  heroes' own ascended forms, the Relic Altar and the Summoning Sanctum, and "calamity" as a plain word in story text.

## Quests, achievements and rewards removed

Quests that could only be done in it, with nothing in their place: `riftIsDoor`, `throughCrossings`, `deepMaps`, `ascendCalamity`,
`riftChoir`, `waitsUnder1` to `waitsUnder5`, `riftWait`, `riftNow`, `riftNames`, `riftHunger`, `riftTwin`, `riftLast`, `riftOneMore`,
`mapFirst` to `mapSixth`, `lostWordsCrossing`, `lostWordsGuardian`, `lostWordsLibrary`, `repRiftWhispers`, `repRiftEchoes`,
`relicOfOswin`, `royalRift` and `keepCalamity` (the keep's campaign rejoined: `keepOneRun` follows `keepNoHeart`), and the rift's voice as
a quest giver. Their quest battles went with them (`karnoksDoor`, `whatWaitsUnder`, `unwrittenLibrary`), and so did Vaelkhar's Eidolon
chain, its trial and its battles (`guestWing`, `vaelkharTrial`; VAELKHAR-CHAIN brought them back, opened by the other five Eidolons
bound: `vaelkhar-chain.md`). The goal kinds `calGuardian` and `calClear` and the needs `mode` and
`ascension` are gone. The hero chains that ran through it (the Time Witch's and the Queen Dragoon's tales, Astrax's and Nyxara's) keep
the army goals players already had, written into the quests themselves. No achievement could only be earned there.

The Calamity's titles (`calTitles`) went: nothing else showed them.

Left with no source (each kept for a save that has it; a new source is the owner's call, the Long Road's waystone prizes,
`ROAD_PRIZES`, the natural home):

- Vaelkhar, the sixth Eidolon (his chain opened with a Calamity cleared; since given by the Long Road's twentieth waystone, and by his
  chain again since VAELKHAR-CHAIN);
- Karnok's Hourglass, the kept relic (its feat was a Calamity cleared; a save that cleared one is still owed it, `hourglassOwed`);
- six named legends: the Helm of Seven Winters, the Seven-League Boots, the Ferryman's Coat, the Ashwalker Sabatons, Vaelkhar's
  Wyrmhide and the Unwritten Book (listed only for a save that found one, `SOURCELESS_LEGENDS`);
- the lost book Words of Unmaking (its quest chain needed the Calamity);
- the Eidolon set relics and the Storied relics (run Boons found only on its maps; the events that also gave Boons are off).

The summoning stones it paid stay moved into the daily, Legendary first-clear and Warband chests (`movedStones.ts`), exactly as before:
its share is paid for good, and the old endless mode's share while the Long Road is off.

## Old saves (`src/sim/calamityGone.ts`)

Settled once on load, never a crash on whatever was saved:

- **On the save** (`settleCalamityMeta`, from `loadMeta`): the record (`calamity`) and titles (`calTitles`) are dropped, and the Calamity
  and the old spire are taken off `opened`. The clears are read first: a save from before the rift ores is still paid its Rift Caches
  for them, and one that cleared a Calamity without being given Karnok's Hourglass is owed it, given as the Reliquary stands.
- **In the old slot** (`settleCalamitySlot`, from the page's load; `legends.calamity`): an unfinished run is ended where it stood and paid
  as giving it up paid: crowns for each map cleared (more at an Ascension level) and the rift ores its bosses had dropped. Its fights'
  crowns were paid as each was won; its gold, heroes and Boons were the run's alone. The slot and the map's two hints are emptied; the
  key stays on `SAVE_KEYS` so Start over and an old save code still reach it.
- **The Gloaming Dealer's** days at Hester's stall are dropped as the stall is read.
- **Kept:** chests a run paid (`tower: true`, a clear's `half` ones: they open as before), heroes, rift ores, relic shards and books, and
  quests already handed in. A save that had bound Vaelkhar keeps him.
- **Told once:** a toast, "The Calamity has been retired: ... paid for ...", only when something was paid.
- A very old spire climb is still closed and paid by `migrateOldClimb` (`src/sim/oldClimb.ts`).

`test/calamity-gone.test.ts` holds it; `node tools/calamity-gone/shots.mjs` loads such a save at the three phones.
