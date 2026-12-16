# CREDITS-NOW: the credits brought up to date, and kept so

The owner: "Update the credits." CREDITS.md (the developers' record) and the in-app Credits page (`src/data/credits.ts`,
`docs/notes/store-credits.md`) had fallen behind the art and sound added since, and still named some things that are gone.

## The tool

`node tools/credits-now/audit.mjs` lists every asset file the game can ship (each picture, sound and font under `src/art/`, `src/sfx/`
and `src/audio/`, and the fonts `build.mjs` copies from `@fontsource`) with the credit that covers it, and prints how many files each
rule and each Credits page entry covers. It exits with 1, naming them, when a file has no credit, or a rule's CREDITS.md words or page
entry are not there. A rule that covers nothing (its files are gone) is reported, so its credit can be taken out too.

- `--list` prints every file under its credit.
- `--unused` also bundles `src/main.ts` with esbuild, as `build.mjs` does, and names the files the build neither bundles nor copies.
  (The folders the build copies are a list in the tool, `COPIED`; it says so if `build.mjs` copies from a folder the list lacks.)

The rules are data, in `credits-map.json` beside CREDITS.md. Each has:

- `files`: path patterns (`**` any folders, `*` any part of a name, `{a,b}` either);
- `record`: words CREDITS.md must hold: the heading, or a phrase of the entry, that credits those files;
- `page`: the Credits page's entries for them, by `id` (each `PLAYER_CREDITS` entry now has one; it is never shown).

The first rule that matches a file covers it, so a narrow rule (one file, one name) goes above the wide one for its folder.
`tools/credits-now/check.mjs` is the check; `test/credits-now.test.ts` runs it, so a new asset without a credit fails `npm test`.

**Adding an asset:** write its credit in CREDITS.md (where it came from, who made it, the licence, the tool that cut it), make sure the
Credits page has an entry that covers it (a new entry for a new maker or pack; `test/store-credits.test.ts` checks the page names every
maker CREDITS.md does), then add a rule to `credits-map.json` (or widen one) and run the tool. A file kept in `src/` that the build does
not ship may have a rule with `"page": []` and `"unshipped": true`; `--unused` says if the build starts shipping it.

## What changed

**Added to CREDITS.md** (its new last section, and in place): the Castle map's Blender renders (KEEP-MAP 2 and 3), the summoning's show,
the runes, the merge's flair, the king's casts, the relics' frames and moments and the Overlook's campfire (all Blender); the Long Road's
paintings, the castle's paintings (CASTLE-REMAKE), the boss's entrance banner, the king's spells' emblems, the four Eidolons' trial
sprites and the game's icon (NEW-ICON) (the owner's paintings); the War Council's hero tiles, the foes' painted faces and the attack
in-betweens (cut from the game's own paintings); the class auras are Blender's now (AURAS-BLENDER) and the ailments' atlas the painted
sheets (STATUS-FX). PAINTED-MAGIC's sheets were already in, from its own merge.

**On the Credits page:** a new Art entry, "Effects and scenes rendered in Blender for Legends of the Last Keep" (Blender is a tool, as
PixelLab is: what it renders is the game's own); the original art entry names the art added since (the heroes' paintings and sprites,
the story films and vistas, the Long Road, the king, the painted battle effects, the Eidolons, relics and Shop); the original music
entry names the main theme's tracks.

**The music, corrected.** The older files `battle.opus`, `boss.opus`, `camp.opus`, `victory.opus`, `triumph.opus` and `warend.opus` were
credited to nene's Boss Battles, Blackmoor Colossus, Woodland Fantasy, Victory Fanfare and Medieval Victory Theme. Each was rendered
again from `tools/epic-music/tracks/` (`render.mjs --wav`) and its loudness envelope laid against the shipped file's: these six match
(0.95 to 0.98), so they are the game's own main theme; the other eight do not (under 0.45) and keep their pack credits. Those five
tracks, nene and cynicmusic are off the page and the record (Matthew Pablo stays, for Soliloquy and Enchanted Festival).

**Removed:** the Drill Yard's building and icons (gone with the Assault). The Assault's sections are headed "The hold sheets" now and
stay: the nine hold sheets are every battlefield's floor. The Last Stand and the Calamity had no credit lines left. The Weekly Trial's
medallion (`ui/buttons/trial.webp`) still ships on this branch, so its line and rule stay; when the Trial's removal deletes the file,
the tool will name the rule as stale.

**Of unrecorded origin:** `src/art/throne/throne_room.png` came with the 0.167.0 courtyard with no maker recorded. Nothing ships it; it
is listed as such in CREDITS.md and marked `unshipped` in the map.

## Checked

- `node tools/credits-now/audit.mjs`: 4212 files, 200 rules, every file credited; `--unused` names 402 files the build does not ship
  (the tavern's guests and hearth, the old castle kit pieces, the equipment icons, older hero sheets and a few effect strips).
- `npm test -- store-credits credits`, `npm run typecheck`, `npm run web`.
- The Credits page at 393 x 852, 360 x 780 and 412 x 915: 35 entries, no overlapping blocks, no sideways scroll.
  (`tools/store-ready/credits-shots.mjs` now looks for Soliloquy in place of Blackmoor Colossus; it stops today at the gate card
  that covers Settings for a fresh save, which predates this change.)

The Credits page at 393 x 852, 360 x 780 and 412 x 915, its top and its foot: `docs/samples/trial-gone/credits-*.jpg`
(`node tools/trial-gone/shots.mjs`, which checks its blocks are clear of each other and that no Weekly Trial is named). The Trial's
medallion's credit and rule were taken out once TRIAL-GONE deleted the file.
