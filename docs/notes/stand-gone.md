# STAND-GONE: the Last Stand removed

The owner: "The last stand has already been removed. Please remove everything about the last stand from the repo. All documents and
everything." Modelled on RELEASE-TRIM (the Assault's removal, `release-trim.md`).

## Could a player reach it before this?

No. It had been hidden since FIRST-HOUR 2 by the hidden-modes switch (`src/sim/hiddenModes.ts`, `hidden = true`, lifted only by tests):

- the camp's watchtower place was never built (`modeShown('tower')` false), and `openStand` returned at once;
- its quests, achievements, tips and scenes were never offered or shown, and the hero tales that ran through it were patched to army
  goals;
- nothing on the war table, the quest board, the Daily, the Weekly Trial or the Castle led there;
- the one way back in was a session restored after a lost graphics context (`resume === 'stand'`), and that went through the same
  guarded `openStand`.

## What went

- **The mode:** `src/sim/stand.ts`, `standActs.ts`, `standAi.ts`, `standField.ts`, `standHalls.ts`, `standHelp.ts`, `standSheet.ts`;
  `src/standView.ts`, `stand.css`, `standGate.ts`, `standRetreatLines.ts`; `src/render/standCam.ts`, `standHall.ts`, `standMusic.ts`,
  `standTowerLife.ts`. In the fight, `Battle.stand`, `Unit.post` and every branch that only the Last Stand reached (the king's field, the
  posts, its revive and tactic rules, its flush and king-on-the-field inputs). Every other fight plays exactly as before.
- **The camp:** the watchtower's slot, its plate, life, CSS, tap box (`places.tower` in both camp layouts), the locked tower picture
  (`src/art/camp/tower_locked.png`) and its tip. The slot was already hidden, so the camp has no gap where it stood.
- **Art, sound and music:** `src/art/stand/` (its three pieces the Calamity uses, the floor, the coping and the pilaster, moved to
  `src/art/halls/`); the `standBoss` and `kingHit` cues and kingHit's two recordings; the Last Stand's music pick (`standTrack`); the
  act cards (`actScene`) and the three milestone films (`spire:10`, `spire:25`, `spire:50`) with their moment.
- **Words:** the king's and the foes' Last Stand lines (`KING_LINES`, `STAND_FOE_LINES`, `rulerSpeech.ts`), three loading tips, its
  run-spoils and recap rules, its ores (`standOres`), and its credits sections (CREDITS.md; the packs stay where other art uses them).
- **Tools, tests and docs:** its balance tool and npm script (`stand-balance`), its shot tools, its tests and recorded scenario, its 200
  sample shots, its notes (`last-stand.md`, `overlook-stand.md`, `stand-help.md`, `stand-hold-relic.md`, `stand-overhaul.md`,
  `stand-retreat.md`, `stand-room-depth.md`), and its mentions everywhere else, cut or reworded.
- **Kept, as other modes use them:** the `standKing` unit (the ruler in the story scenes), `src/sim/tower.ts` (the Calamity's map engine)
  and `migrateOldClimb` (now in `tower.ts`), lives, the war table, the keep art, and stash chests marked `tower: true` (they open as
  before).

## Quests, achievements and rewards removed

Twenty-eight quests that could only be done there, with nothing in their place: `cellarDoor`, `nightWatchKeep`, `midnightRecital`,
`bellRinger`, `lampOilKeep`, `hideoHoldTheLine`, `royalLongNight`, `royalThrone`, `repPedlarOil`, `repHunterWatch`, `theEncore`,
`lostDawnWounds`, `lostDawnChapel`, `lostDawnMatins`, `musterHold`, `keepThroneRoom`, `courtyardWatch`, `holdTwice`, `noCandleWasted`,
`thirtyStillStanding`, `throneRoomUnbent`, `nightRota`, and the siege campaign (`siegeWall`, `siegeBreach`, `siegeSappers`,
`siegeMorning`, `siegeBanners`, `siegeEnd`). Their quest battles went with them: `recitalNight`, `matinsChapel`, `siegeMorning`. Two
chains that passed through one were joined up (`musterStandard` now follows `musterDaily`, `keepOneRun` follows `keepCalamity`), and the
Messenger's Relay keeps its daily leg only. The goal kinds `standWave`, `standRoom` and `holdLine` are gone.

The hero tales A Sellsword in Chains and The Second Throne keep the army goals players already had (twenty army waves; three Hard army
boss waves and three daily clears), now written into the tales themselves rather than patched in while the mode was hidden.

Four achievements: Hold the Keep (`tower1`), Last Stand (`tower20`), Twenty Waves (`stage20`) and Thirty Waves (`stage30`): no run a
player can start reaches wave 20.

Gravesong, the Legendary whose only source was the Last Stand's wave 40, has no source left: it is listed only for a save that found it. (LONG-ROAD 2 gave it a source again: the Long Road's sixth waystone, `docs/notes/long-road-2.md`.)

The Last Stand's share of the moved summoning stones (`GONE_SHARE`, 0.4) is the Long Road's now (LONG-ROAD, 0.755.0): its waystones pay
it, and with the road off it is paid in the daily and Legendary first-clear chests as before, so the pace of collecting heroes is
unchanged. The Calamity's share goes back if the Calamity is shown again.

## Old saves (`src/sim/standGone.ts`)

Settled once on load, never a crash on whatever was saved:

- **On the save** (`settleStandMeta`, from `loadMeta`): `stand` and `standAct` are dropped. The four achievements are taken off the
  list; one earned and not yet claimed is paid its crowns and stones first (a save from before claims were kept counts them claimed).
- **In the old slot** (`settleStandSlot`, from the page's load; `legends.stand`): an unfinished run is ended where it stood and paid as
  its end paid, crowns for each wave cleared (`oldWaveCrowns`) and its chests into the stash, holding stones only if the run passed the
  save's best, as before. The run's own gold, Boons and heroes were the run's alone and go with it; the random relic-shard bundles and
  record ores its end might have paid are not paid (they were rolled only as a run ended). A run already ended had been paid and is only
  dropped. The slot is emptied; the key stays on `SAVE_KEYS` so Start over and an old save code still reach it.
- **Kept:** chests, relic shards, ores, heroes and titles a run already paid, and quests already handed in.
- **Told once:** a toast, "The Last Stand has been retired: ... paid for ...", only when something was paid.

`test/stand-gone.test.ts` holds it.
