# Credits

- **The cutscene paintings** (CINE-WIRE, from the 55 PNGs in `art-source/cine/`, the owner's PR #725, made from the prompts in `docs/notes/cine-painted-art-prompts.md`): original art made for this game with AI image generation. The 16 lands' upright panels (`src/art/cine/land-*.webp`), the 28 foes' and the 10 rulers' figures (`foe-*.webp`, `ruler-*.webp`, cutouts with their alpha kept) and the Last Keep's title panel (`key-last-keep.webp`), each converted to WebP at quality 85 at its own size (1024 x 1536), never repainted. They are bundled as files by the build and cached for offline play (the service worker's list is the build's own record). See `docs/notes/cine-painted.md`.
- **The small icons** (ART-SWEEP, `src/art/ui/sweep/`: the gold coin, its stack, pile, purse and spin; the army-weakness and resistance badges,
  the upgrade chevron, the high-ground arrow, the stat arrows, the picked hero's chevron and the merge badge; the crown, summoning stone,
  hero shard, XP book, army star, trophy, gem and key; the rank stars, awakening gems, pips, school mark and MVP crown; the lock, tick,
  dread skull, nemesis scars, crossed swords, campfire, cross and open lock; the four chests shut and open; the three XP tomes): original
  art made for this game from the owner's prompts in `docs/notes/art-sweep-art-prompts.md` (PR #724, `art/art-sweep`, sources in
  `art-source/art-sweep/`). Cut, trimmed and shrunk by `tools/art-sweep/cut.py`, never repainted. See `docs/notes/art-sweep.md`.
- **The release's art** (RELEASE-ART, from the 13 PNGs in `art-source/release/`, the owner's PR #658, made from the prompts in `docs/notes/release-audit-art-prompts.md`): original art made for this game with AI image generation. The 13 class sigils of the summon cards (`src/art/release/class-sigils.webp`) and the daily chest (`src/art/release/daily-chest.webp`) are bundled into game.js; the speech bubble, the fight HUD's hero row, the codex's unmet tile, the achievement medal and the 12 menu icons (`src/art/ui/release/*.webp`) are loaded by URL and cached for offline play (`build.mjs`). The Orc Chieftain's, Bone Captain's, Minotaur Champion's and Gorgon Queen's sheets (`src/art/units/{orc_chieftain,bone_captain,minotaur_champion,gorgon_queen}.png`) were painted on their soldiers' grids and reduced to 256 colours with their alpha kept. Each was resized and converted only, never repainted. See `docs/notes/release-art-wire.md`.
- **The foe sheets painted again at twice the density** (FOE-HIRES-WIRE, from the 26 PNGs in `art-source/foe-hires/`, the owner's PRs #839, #840 and #841, the second tries #847 and #848 and the White Werewolf's third try #869 (ART-WIRE-7), made from the prompts in `docs/notes/foe-hires-art-prompts.md`): art made for this game with AI image generation, each a repaint at twice the pixel density of a foe sheet already in the game (the Orc Grunt, Orc Archer, Orc Brute, Orc Chieftain and Orc Warlord, the Skeleton, Bone Archer, Skeleton Spearman and Bone Captain, the Black and Red Werewolves and the Alpha, the three Grove Satyrs, the Imp, the Devil Leader, the Boar King, the Gorgon Queen, the Nine-Tails, the Minotaur Champion, the three Golems and Vaelkhar), cel for cel on its grid, so the credit of the sheet it repaints (below) carries over to it. Copied as they are into `src/art/units/hires/` by `tools/foe-hires/pack.py` (the Gorgon Queen's cels laid out again 8 a line, never repainted), bundled by the build as lossless WebP and cached for offline play. See `docs/notes/foe-hires-wire.md`.
- **The war table's paintings** (WAR-TABLE-ART, from the 17 PNGs in `art-source/war-table/`, the owner's PR #766, made from the prompts in `docs/notes/war-table-art-prompts.md`): original art made for this game by the owner with AI image generation. The parchment campaign map, the oak table, the nine army miniatures, the mystery piece, the keep's plinth, the dagger, the crossed-out seal, the candle and the map weight (`src/art/war-table/*.webp`): the pieces trimmed to their paint, the map and table resized to the war table's world, each converted to WebP by `tools/war-table/pack.py`, never repainted (the keep's plinth and the candle's foot, cut off at the bottom of their canvases, are carried on a few rows along their own curve with their own paint). They are loaded by URL and cached for offline play (`build.mjs`). The keep standing on the plinth is the Keep map's Blender render. See `docs/notes/war-table.md`.
- **The Hero Field's paintings** (HERO-FIELD, from the four PNGs in `art-source/hero-field/`, the owner's PR #799, made from the prompts in `docs/notes/hero-field-art-prompts.md`): original art made for this game by the owner with AI image generation. The spirit plain behind the Heroes tab (`src/art/hero-field/field.webp`, resized to 1440 x 1560), and the war table's quest note, its wax seal and the quest board's bundle (`src/art/war-table/quest-note.webp`, `quest-seal.webp`, `quest-bundle.webp`, trimmed to their paint), each converted to WebP by `tools/hero-field/pack.py`, never repainted. They are loaded by URL and cached for offline play (`build.mjs`). The light, runes, mist and motes that move over the plain are drawn by the game. See `docs/notes/hero-field.md`.
- **The war table's ranked bases** (WAR-TABLE-RANKS): each army miniature's plinth in copper, silver and gold (`src/art/war-table/<army>-<metal>.webp`) is the owner's painting above, its side faces graded through a ramp of the metal by its own lightness by `tools/war-table/pack.py` (nothing repainted); the ghostly flame of the fight for an army's last stars (`src/art/war-table/legend-flame.webp`) is original to this game, rendered in Blender from code (`tools/blender-fx/ranks/`); a defeated army's toppled piece (`src/art/war-table/fallen-<army>.webp`) is the owner's own painting (PR #787, `art/war-table-ranks`, sources in `art-source/war-table-ranks/`, from the prompts in `docs/notes/war-table-ranks-art-prompts.md`), trimmed and packed by `tools/war-table/pack.py`, never repainted. See `docs/notes/war-table-ranks.md` and `docs/notes/art-wire-5b.md`.
- **The quest board's paintings** (QUEST-BOARD-ART, from the 18 PNGs in `art-source/quest-board/`, the owner's PR #816, made from the prompts in `docs/notes/quest-board-art-prompts.md`): original art made for this game by the owner with AI image generation. The village notice board, each paper's six kinds open and sealed, the wax seal (whole, cracked, broken), the iron nail and its cloth flag, the stamp's empty frame (the word written over it by the game) and the scraps a torn paper leaves (`src/art/quest-board/*.webp`), the nail and flag trimmed to their paint, the scraps resized, each converted to WebP by `tools/quest-board/pack.py`, never repainted. They are loaded by URL and cached for offline play (`build.mjs`). See `docs/notes/quest-board.md`.
- **The views below the battlefield** (BATTLE-VISTA, from the 17 PNGs in `art-source/battle-vista/`, the owner's PR #798, made from the prompts in `docs/notes/battle-vista-art-prompts.md`): original art made for this game with AI image generation. Each land's view from its clifftop (`src/art/vista/<land>.webp`, 1024 x 1536), converted to WebP at quality 84 by `tools/battle-vista/pack.py`, never repainted; loaded by URL and cached for offline play (the service worker's list). See `docs/notes/battle-vista.md`.
- **The King First art** (from `art-source/king-first/`, the owner's PRs #732 and #767, made from the prompts in `docs/notes/king-first-art-prompts.md`): original art made for this game with AI image generation. The King page's tree band, node frames, king's plate and king card (`src/art/king/*.webp`, sized by `tools/king-first/ui_art.py`); the five quest kings' painted faces, the Frost Witch, the Gilded Necromancer, the Moon Oracle, the Rose Duchess and the Storm Corsair (`src/art/king/<id>-face.webp`, 256 x 256), and the three starting groups' crests, the Holy, the Frontier and the Knightly (`src/art/king/crest-*.webp`, 128 x 128), sized and cut by `tools/king-first/faces_crests.py`. Each was resized and cut only, never repainted, and bundled into game.js (so it plays offline). See `docs/notes/king-first-7.md`.
- **The king's banner on the War Council** (`src/art/party/kings-banner.png`, from `art-source/party-line/kings-banner.png`, the owner's PR #734, made from the prompt PL1 in `docs/notes/party-line-art-prompts.md`): original pixel art made for this game with AI image generation, a six-frame strip of the banner the party lines up behind; copied as it is, never repainted, and bundled into game.js. See `docs/notes/party-line.md`.
- **Active ceremonial summoner** (`src/art/hall/summoner-active.png`) and character-free sanctum background (`src/art/hall/sanctum.png`): original generated artwork based on the existing approved chamber. Separate idle, casting and eye-shield poses; no third-party character art. Both images are bundled into game.js for offline use.

- **The king on the field** (`src/art/king-field/`: each of the ten rulers' eight sheets, an idle in each of four facings, a cast, a kneel, a
  revive and a party-wide rise): the owner's own artwork for this game, made from the COMBAT-KING prompts (PR #768, `art/combat-king`; the fuller sheets, sixteen-frame idles and twelve-frame casts and revives, PR #782,
  sources in `art-source/king-field/`, `docs/notes/combat-king-art-prompts.md`). Cut, scaled to one height, lined up at the feet and
  written as WebP by `tools/combat-king/cut-art.py`, never repainted. The magic discs the rulers stand on (`src/art/fx/king-disc/`) are
  rendered in Blender from code (`tools/blender-fx/king-disc/`), original to this game. See `docs/notes/combat-king-art.md`.
- **The rune bench's paintings** (`src/art/ui/rune-bench/`: since RUNE-FLOAT retired the bench, only the rune Auto medallion, open and locked, is kept, on Rune Auto's unlock card; the grip, tray, tiles and sockets were removed with it): original artwork made for this game from the owner's rune bench prompts (PR #474, `art/rune-bench`, sources in `art-source/rune-bench/`: the ten-piece set of `docs/notes/rune-bench-art-prompts.md`, which took the place of the seven earlier pieces). Resized and nine-sliced by `tools/rune-bench/import-art.py` (retired with the bench), never repainted. See `docs/notes/rune-bench-art.md` and `docs/notes/ui-art-wire.md`.

- **Full Resonance hero upgrade** (`src/art/units/hero_res_*.png`, separate `_back` sheets, and the two pilot heroes): original generated pixel artwork following the owner's approved direction. Includes the 43 remaining collectible heroes, Werewolf Brute/awakened appearances and three Treants. Front/rear art supplies four isometric facings through left/right mirroring; dedicated walking atlases supply eight-frame strides. Prompts, specifications and packing tools are in `tools/resonance/`; raw generation intermediates remain in the art workspace. No franchise sprites are included. Foes/NPCs retain their existing art and credits.

- **The Knight's plain form** (`hero_soldier.png`, `hero_soldier_back.png` and their `_deep` copies, which the game bundles): his awakened sheets (`src/art/awakened/awakened_knight*.png`, credited under Awakened hero equipment below), frame for frame, with the gold, the red cape, the green inlays, the blade's blue core and the shield's lion recoloured to steel and dark blue cloth and a plain steel cross put on the shield by `tools/knight/plain.py`. No new artwork was generated; the face, hair, outlines and alpha are the awakened sheets' own. See `docs/notes/knight-sprite.md`.
- **Resonance hero pilot** (`hero_samurai_archer.png`; the Knight's pilot sheet has since been replaced, above): original generated pixel artwork, directed from the owner's approved concept and Final Fantasy Resonance style references. No franchise sprites are included. Cropped, packed and sampled with nearest-neighbour scaling by `tools/resonance/pack.cjs`. These replace the Knight and Archer's displayed art at all grades; current grade effects and awakened class auras apply. Original Craftpix sheets and their credits remain available.

Most of the art is from free **Craftpix.net** packs (craftpix.net, free licence: use in games allowed, no redistributing
the raw files), copied one sprite at a time from the private assets repository (`hpatter9/chronos-assets`).

- **The heroes and the skeletons** (`src/art/units/`): the Free Knight, Samurai, Ninja, Wizard and Skeleton Sprite
  Sheets, as cut into one small sheet each by Chronos Settlement's `tools/compose-sheets.cjs`: Knight 1, Samurai,
  Kunoichi, Samurai Archer, Fire Wizard, Skeleton Warrior, Skeleton Spearman, Skeleton Archer; and from the Free
  Werewolf, Gorgon, Minotaur and Satyr Sprite Sheets, all three of each. Knight 2 and 3, Samurai Commander, Ninja Monk, Ninja Peasant, Lightning Mage,
  Wanderer Magician (Free Wizard Sprite Sheets) and Kitsune, Karasu Tengu, Yamabushi Tengu (Free Yokai Character Sprites)
  are copied in for more heroes and their evolved looks. The Werewolf, Minotaur, Satyr and Gorgon heroes use the same
  sheets (the other colours at grades 2 and 3), and the Samurai Commander is the one copied in above. The arrows
  (`src/art/fx/arrow.png`, `bone_arrow.png`) are the Samurai Archer's and the Skeleton Archer's own.
- **The ground** (`src/art/ground/`): the grass tops (`grass1.png`, `grass2.png`) are cut from the Fantasy 2D
  Battlegrounds pixel pack (Battleground 1, Bright, `stones&grass.png`) and the stone tops (`stone.png`) from its
  Battleground 4 `ground.png`; the column sides (`rock.png`) are a strip of the Free Undead Tileset's
  `Ground_rocks.png`. The boulders and bushes are still from the Free Fields Tileset for tower defence.
- **The backdrop** (`src/art/backdrop/m1_1..5.png`): the Free Mountain Backgrounds pixel pack, set m1 (sky, clouds,
  peak, far hills, near hills), moved in layers as the board is panned. The app icon is from the Free Autumn Pixel
  Backgrounds (background 1).
- **Effects** (`src/art/fx/impact.png`, `hit_fire.png`): the hit sparks and fire hit from the
  **Super Pixel Effects Gigapack (Free Version)** by unTied Games, as Chronos Settlement cut them
  (`src/renderer/art/effects/`).
- **Rift ore icons** (`src/art/ui/ore/`, the awakening materials): thirteen 32x32 icons from the **Free Mining Pixel 32x32 Icons** pack by Craftpix (craftpix.net, free licence), each recoloured to its class's aura colour by `tools/awaken/ore-icons.py`.
- **Item icons** (`src/art/items/`): single 16x16 tiles cut from the **DawnLike** tileset by DragonDePlatino (Items: Armor, Amulet, Boot, Hat, LongWep, Ring, Shield), for relics and gear.
  The ten relics of the elite relic sets (Ember Ruby, Dragon Scale, Frost Sapphire, Winter Cloak, Holy Chalice, Saint's Medal, Shadow Cloak, Viper Fang, Wolf Fang, Beast Harness) reuse tiles of the same tileset already cut for the equipment (`src/art/equip/`), copied one a file (CC-BY 4.0).
- (Before the art consistency pass, now painted: see its section below.) **Calamity map icons** (the old tower's map art) (`src/art/rogue/`): single 16x16 tiles cut from the **DawnLike** tileset by DragonDePlatino (Effect0, Money, GUI1, Potion, LongWep; crossed swords is the sword tile and its mirror), by `tools/rogue-icons.py` (CC-BY 4.0).
- **Calamity map backdrop** (the old tower's map art) (`src/art/tower/`, cut by `tools/tower-art.py`): the brick (`brick.png`, tinted warm and cold for `brick2.png` and `brick3.png`), the barred window, the small window and the wall torch frames (`window.png`, `slit.png`, `torch.png`, glow disc dropped) from the Craftpix **Free 2D Top-Down Pixel Dungeon Asset Pack** (`walls_floor.png`, `fire_animation.png`); the cloud strips (`cloud_*.png`) from the Craftpix **Free Clouds Pixel Art Asset Pack** (white, gray and black, Shape2); and the far peaks (`peaks.png`) from the Craftpix **Free Mountain Peak Pixel Art Backgrounds** (background 3, Plan 2). The banners are the castle banner already in `src/art/castle/`.
- (The **floor twist icons**, `src/art/twists/`, were these tiles before the art consistency pass, now painted: see its section below.) The four legendary relics' icons (`src/art/items/sun_crown.png`, `dragon_heart.png`, `storm_ring.png`, `void_lens.png`): single 16x16 tiles cut from the same **DawnLike** tileset by DragonDePlatino (Effect0, Potion, Rock, Money, Boot, ShortWep, Hat, Shield, Amulet, Ring), by `tools/twist-icons.py` (CC-BY 4.0).
- **The Calamity relic sets' icons** (`src/art/items/`: Thunder Horn, Cloud Treads, Thunder Pendant, Tempest Ring, Granite Heart, Moss Amulet, Stone Gauntlet, Earthen Bell, Blood Vial, Bloodstone Ring, Reaver Helm, Ruby Locket, Star Chart, Comet Shard, Moon Lantern, Astral Circlet, Coin Hoard, Gilded Ingot, Jewelled Crown, Gold Band, Rift Shard, Void Sigil, Doom Helm, Last Light): single 16x16 tiles cut from the same **DawnLike** tileset by DragonDePlatino (Items: Music, Boot, Amulet, Ring, Glove, Potion, Hat, Book, Money), by `tools/relic-icons.py` (CC-BY 4.0).
- **Placeholder relic icons** (RELICS-2: `src/art/items/founders_ledger.png`, `book_of_names.png`, `unfinished_chronicle.png`, for The Founder's Ledger, The Book of Names and The Unfinished Chronicle until the painted relic icons come): single 16x16 tiles cut from the same **DawnLike** tileset by DragonDePlatino (Items: Book), by `tools/relics/relic-icons-2.py` (CC-BY 4.0).
- **Equipment icons** (`src/art/equip/`): 16x16 tiles cut one tile each from the same **DawnLike** tileset by DragonDePlatino (Items: LongWep, ShortWep, Ammo, Wand, Book, Scroll, Armor, Amulet, Ring, Boot, Glove, Hat, Music, Potion, Rock, Tool), by `tools/equip-icons.py`, for the hero equipment (CC-BY 4.0).
- **The Eidolons and the War Horn** (`src/art/eidolons/`, from `art-source/eidolons/`): original art made for this game with AI image generation. The six Eidolons' figures and cards (Askel, Nivra, Aurelan, Voltara, Gorm, Vaelkhar) were painted with Dreamina and cleaned of the generator's marks by `tools/eidolons/clean_marks.py`; `tools/eidolons/import.py` cuts each figure from its grey ground with a soft alpha matte, crops the cards to head and shoulders, and sizes them as WebP. The War Horn's four paintings and the calling's circle and rift sheets are from the first Eidolon art set (`art-source/eidolons/horn/`, `call/`). Loaded by URL and cached for offline play (`build.mjs`). See `docs/notes/eidolons.md`.
- **The repainted War Horn, calling and quest givers** (`src/art/eidolons/horn-*.webp`, `eid-circle.webp`, `eid-rift.webp`, and `src/art/quests/{gwen,pedlar,pilgrim,messenger,hunter,notice}-face.png`, from the 14 PNGs in `art-source/eidolons/horn/`, `call/`, `givers/` and `board/`, branch `art/eidolons-1b`): original art made for this game with an image model, a repaint of the first set (it replaces the earlier repaint, PR #238). `tools/eidolons/import.py` trims, sizes and bundles them as before. The calling's motes sheet (`call/eid-motes.png`) and the sealed notice (`board/notice-sealed.png`) are kept as sources and not used yet. Gwen Tallow's, the pedlar's, the pilgrim's, the messenger's and the hunter's busts and the notice's paper replace the pack placeholders on the quest cards. See `docs/notes/int-326.md`.
- **Nivra in her trial** (`src/art/units/eidolon_nivra.png`, from `art-source/eidolons/gemini/nivra-sheet.jpg`, the branch `art/gemini-eidolons`): original art made for this game with AI image generation (Gemini; the prompt is in that branch's `art-source/eidolons/gemini/PROMPTS.md`). `tools/eidolon-trial/cut_nivra.py` keys out its magenta, brings it down to the fighters' size and lays it out as a fighter's sheet. See `docs/notes/eidolon-chain-2.md`.
- **Painted equipment icons** (`src/art/gear/`, from `art-source/gear/`): original art made for this game with AI image generation: a standard and a Mythic painting of each of the 60 equipment bases, the four grade glows and the wear and selling pieces (the second painted set), plus the five grade frames and five wear pieces kept from the first set. Cleaned of stray edge bits and packed into atlases by `tools/gear/import-gear-icons.py` (`docs/notes/gear-icons.md`). The DawnLike tiles above are kept as the fallback for a base with no painting, and for the talent icons.
- **The seven-slot gear's paintings** (SEVEN-SLOT GEAR batch 7, from `art-source/gear/`, the owner's art PRs #329, #335, #336 and #338): original art made for this game with AI image generation: the standard paintings of 60 of the new equipment bases (`armour/`, `weapons/`: the head, torso, right and left hand pieces) and of the 21 named legends (`legends/`), packed into the equipment atlases above by `tools/gear/import-gear-icons.py`; and the eight rune stones, five rune frames and the merge spark (`runes/`), the fourteen set emblems (`emblems/`), the three glyph stones (`glyphs/`) and the five remedies (`remedies/`), sized down to WebP in `src/art/gear/ui/` by `tools/gear/import-gear-ui.py` and bundled by `src/gearUiArt.ts` (the set emblems and glyph stones left the game with the gear, KEPT-RELICS 5). See `docs/notes/gear-build.md`.
- **Hester's Stall and the skill books** (`src/art/shop/`, from `art-source/books-shop/` and `art-source/gear/wear/`): original art made for this game with AI image generation: the skill books' covers (Manual, Grimoire, Hymnal, Bestiary, Universal), Hester Vane's portrait, the portraits of the visiting traders Rustam Saffar and the Gloaming Dealer, the camp stall, Hester's painted sign (`hester-sign`, "Hester's Books & Gear", original art made with an image model, PR #328), the studying and learned icons, the shelves, price tag, sold-out ribbon, standing seals and coin purse (the books-and-shop art set, PR #240, with the second set's repaints of Hester, the stall, the Manual and Bestiary covers and the first seal, PR #243), and the wear, repair and selling pieces of the painted equipment set above, with its "fresh from the field" badge (`badge-field`, the run gear finds: `docs/notes/run-gear.md`). Sized down to WebP by `tools/shop/import-shop-art.py`; loaded by URL and cached for offline play (`build.mjs`). Hester's corner in the tavern (`src/art/tavern/hester-stall`, `hester`, `trader-caravan`, `trader-dealer`) is the same stall and portraits cut and sized by `tools/cliff-roam/tavern-art.py` (CLIFF-ROAM). See `docs/notes/shop-books-gear.md`.
- **XP tome icons** (`src/art/ui/tome-small.png`, `tome-medium.png`, `tome-large.png`): three 16x16 tiles cut one each from the same **DawnLike** tileset by DragonDePlatino (Items: Book), by `tools/tome-icons.py` (CC-BY 4.0).
- **Army chests** (`src/art/ui/chest-bronze.png`, `chest-silver.png`, `chest-gold.png`): the chest (closed and open frames) from the Craftpix **Free Platformer Game Tileset Pixel Art** pack (`chest.png`), cropped, with its iron bands tinted bronze, silver and gold by a script (hue shifts only). The **daily chest** (`src/art/ui/chest-daily.png`) is the silver chest with its wood hue-shifted to violet. The army scenes on the Armies screen use the foes' existing sprite sheets and the land backdrops, with no new art.

- **Battlefield terrain** (`src/art/terrain/`, cut by `tools/map-layouts/terrain-art.py`, bundled into `game.js` as data URLs): the powder barrel from the Craftpix **Free 2D Top-Down Pixel Dungeon Asset Pack** (`Objects.png`); the ruined walls (`wall1..3.png`) from the Craftpix **Free Undead Tileset Top-Down Pixel Art** (`Objects_separately`, Ruin_shadow1_2 to 1_4); the shrine's crystal from the Craftpix **Free Top-Down Pixel Art Cave Objects** (Blue-green crystal); the bridge planks from the Craftpix **Free Bridges Top-Down Pixel Art Asset Pack** (`Bridges.png`). Deep water is the shallows' existing water texture (`src/art/areas/common/water.png`), darkened in the page.

Code borrowed from Chronos Settlement (`hpatter9/little-town`): the seeded random numbers (`src/sim/rng.ts`), the
board's relief, step and sight rules (`src/sim/board.ts`), the blow and reach rules (`src/sim/battle.ts`), the
isometric column drawing (`src/render/boardView.ts`), `loadImage` and the battle juice rules.

- **The music**:
  - Battle tracks (`battle.opus`, `battle2.opus`, `battle3.opus`, `calbattle.opus`): **Boss Battle #2 [Symphonic Metal]**, **Boss Battle #6 [Metal Alternate]**, **Boss Battle #8 [Metal]**, and **Boss Battle #9 [Metal]** by **nene** from OpenGameArt.org (CC0 Public Domain; live drums, distorted guitars, orchestral brass, and violins).
  - Boss battles (`boss.opus`): **Blackmoor Colossus** by **Matthew Pablo** (matthewpablo.com / OpenGameArt.org, CC-BY 3.0; colossal orchestral brass, driving drums, and dark fantasy choir).
  - Stings: Victory (`victory.opus`) uses **Victory Fanfare** by **cynicmusic** (Alex Smith) / **Thalon** (OpenGameArt.org, CC0 Public Domain); Defeat (`defeat.opus`) uses **No Hope** by **Cleyton Kauffman** (OpenGameArt.org, CC0 Public Domain).
  - Hubs & Exploration:
    - Home screen (`camp.opus`): **Woodland Fantasy** by **Matthew Pablo** (matthewpablo.com / OpenGameArt.org, CC-BY 3.0; live violin, medieval ballad, acoustic fantasy atmosphere).
    - Battle preparation (`deploy.opus`): **Briefing Theme** from *Unused Music* by **Alexandr Zhelanov** (OpenGameArt.org, CC-BY 4.0; tactical preparation and strategy suspense).
    - Tavern (`tavern.opus`): **The Old Tower Inn** (OpenGameArt.org, CC0 Public Domain; medieval tavern lute, flute, and waltz).
    - Dungeon exploration (`tower.opus`): **Crystal Cave & Mysterious Ambience** by **cynicmusic** (The Cynic Project / OpenGameArt.org, CC0 Public Domain; underground ambient exploration).
    - Calamity map (`calmap.opus`): **Iron Wasteland** by **Alexandr Zhelanov** (OpenGameArt.org, CC-BY 4.0; dark post-apocalyptic suspense ambience).
  - Heralds & Cinematics:
    - Gorvak (`gorvak.opus`): **Battle March** (OpenGameArt.org, CC0 Public Domain; heavy war march).
    - Calamity heralds (`herald2.opus` to `herald6.opus`): **Boss Battle #7 [Metal]** and **Boss Battle 10 [Metal]** by **nene** (OpenGameArt.org, CC0); **The Dark Amulet**, **Wasteland Showdown**, and **Tactical Pursuit** by **Matthew Pablo** (matthewpablo.com / OpenGameArt.org, CC-BY 3.0).
    - Opening (`opening.opus`): **Spooky Waltz (Music Box)** by **Aureolus_Omicron** (OpenGameArt.org, CC0 Public Domain).
    - Story scenes: **Medieval Victory Theme** (`triumph.opus`, CC0); **Emotional Piano Loop** by **Extenz** (`solemn.opus`, CC0); **Soliloquy** by **Matthew Pablo** (`spire.opus`, CC-BY 3.0); **Enchanted Festival** by **Matthew Pablo** (`comic.opus`, CC-BY 3.0).
  - **The new score** (MUSIC-REDO, `docs/notes/music-redo.md`: `src/audio/redo/*.opus`, each playing in place of the older track or
    tracks it names; `music-source/sources.json` and `picks.json` name every source, its page and its licence, read on the page itself):
    - Battle (`battle`): **You won the battle but not the war** by **Alexandr Zhelanov** (OpenGameArt.org, CC-BY 4.0).
    - Boss (`boss`): **Boss Battle Music** by **Juhani Junkala** (SubspaceAudio, OpenGameArt.org, CC0 Public Domain).
    - Stings: Victory (`victory`) **Medieval: Victory Theme** and Defeat (`defeat`) **Medieval: Defeat Theme**, both by **RandomMind**
      (OpenGameArt.org, CC0 Public Domain).
    - Triumph (`triumph`): **Heroes Theme** by **Alexandr Zhelanov** (OpenGameArt.org, CC-BY 3.0).
    - The Calamity's map and the tower map (`calmap`): **Dark Castle - Part I** by **Umplix** (OpenGameArt.org, CC0 Public Domain).
    - Opening (`opening`): **Unexplored** (short version) by **TAD** (OpenGameArt.org, CC0 Public Domain).
    - Story scenes: **Fantasy: Lament for a Warrior's Soul** (`solemn`) and **Medieval: Minstrel Dance** (`comic`) by **RandomMind**
      (OpenGameArt.org, CC0 Public Domain).
    - The War's end (`warend`): **Return** by **Alexandr Zhelanov** (OpenGameArt.org, CC-BY 3.0).
    - Gorvak (`gorvak`): **Confrontation** (its take without voice) by **Alexandr Zhelanov** (OpenGameArt.org, CC-BY 4.0).
    - Heralds IV and V (`herald4`): **Epic Trial** by **Eldritch Grim** (OpenGameArt.org, CC0 Public Domain).
    - Karnok (`herald6`): **A Darkness Opus** by **Alexandr Zhelanov** (OpenGameArt.org, OGA-BY 3.0).
    - Each is cut to a seamless loop (or played whole as its composer made it to loop), levelled to -18 LUFS and encoded to Opus by
      `tools/music-redo/`; the older tracks above still play where no new one has replaced them (the camp, the deployment, the spire's
      scenes and the second and third heralds).
  - Each track is resampled to 24 kHz, seamlessly crossfaded, and encoded to Opus with a 1.5 s wrap tail. The older synthesised loops (`src/render/musicScore.ts`, rendered in the page by `src/render/musicBake.ts`) remain as a fallback if a browser cannot decode the files.
- **The sound effects** (CC0-SOUNDS, `docs/notes/cc0-sounds.md`): 73 cues play recordings (`src/sfx/cues/*.opus`, 154 files, about 340
  KB), cut, levelled and encoded by `tools/cc0-sounds/` (whose `sources.mjs` names the file and options of every take). Every source is
  **CC0 1.0** (public domain dedication; no credit is required, it is given anyway), each licence read on the item's own OpenGameArt page
  (an item offered under several licences was left out). Downloaded from OpenGameArt.org:
  - Kenney's **RPG Audio** (50 RPG sound effects) by Kenney: footsteps, coins, book pages, a knife's slice, a latch, creaks.
  - **150 Combat Sound Effects** gathered by untamedpixels, from CC0 packs by Kenney (Impact Sounds, RPG Audio, Sci-fi Sounds),
    Kronbits (200 Free SFX) and lentikula (Basic, Druid and Healing Spell Impacts): punches, slices, explosions, the spell impacts.
  - **80 CC0 RPG SFX**, **100 CC0 SFX 2**, **100 CC0 metal and wood SFX**, **75 CC0 breaking, falling and hit SFX**,
    **25 CC0 bang and firework SFX** and **80 CC0 creature SFX**, all by rubberduck.
  - **20 sword sound effects** (attacks and clashes), **10 impact and shield blocks**, **12 coin sound effects**, **4 metal dings**,
    **Cave-in** and **Crowd shouting** by StarNinjas.
  - **Swishes sound pack** by artisticdude; **Punch**, **Impact**, **20 rustles**, **3 dark magic spells** and
    **Energy drain** by qubodup; **35 wooden cracks, hits and destructions** and **8 wet squish impacts** from the Independent.nu
    Ljudbank (uploaded by qubodup).
  - **Tinysized SFX library** and **Fantasy weapons and apparel SFX library** by Vehicle (Jan Schupke).
  - **Bones rattle** by congusbongus; **Skeleton SFX short pack** by colodical; **Ice breaking and shattering** and **Wind** by IgnasD;
    **Bell dings and chimes** by pwl; **Bubble sound effects** by bmaczero; **They're coming** (a horn) by stumpystrust; **Wolf
    monster sound** by caveboytup; **Deep monster roar** by trazzz123; **Earthquake and open sesame** by mieki256; **Chunky
    explosion** by Joth; **Gunshots** (Black Powder) by Kurt; **Catching fire** and **Breaking rock** by TheMightyGlider;
    **Teleport spell** by ogrebane; **Air whoosh** by pyranostudios; **Dynamite sound effect** by listener.
  The other 50 cues (the tuned chimes, stingers and blips, and a few with no CC0 recording to match) are still synthesised in
  `src/render/audioProcessors.ts` with the Web Audio API, original to this game, and every recorded cue keeps its synth as the fallback.
  (The eight recorded combat sounds that PR #150 had added, of no recorded source, were removed in LICENCE-REPLACE,
  `docs/notes/licence-replace.md`.)
- **The king's spells' sounds** (`src/sfx/*.opus`, 44 files): original, synthesised offline by `tools/spell-sfx/` for this game (using the
  filters, hall and instruments of `tools/epic-music/`). No samples or third-party audio went in.

## Areas (`src/art/areas/`, cut by `tools/areas-prep.py`)

- **Backdrops** (`<area>/bgN.png`, as parallax layers): Forest from the Forest and Trees pixel backgrounds (set 1);
  Snowfields from the Free Winter Backgrounds (set 8); Desert from the Desert Oasis pixel background pack (background
  3); Volcano from the same Winter Backgrounds (set 6) with its sky and hills recoloured; Dungeon from the Crystal Cave
  pixel backgrounds (background 3). All Craftpix.
- **Ground** (`top1/2.png`, `high.png`, `side.png`, `common/water.png`, `ice.png`, `lava.png`): the highlands grass and
  stone tops and the Undead Tileset's rock face (as above), recoloured for each area.
- **Rocks** (`boulder1/2.png`): the Free Rocks pixel art pack (middle lane rocks, snowy rocks, desert rocks, stalagmites,
  cave rocks). **Tall growth** (`tall1/2.png`): the Fields Tileset's grass tufts, recoloured; the dungeon's are two
  mushrooms of the Free Top-Down Cave Objects pack.

### The eleven newer lands (`src/art/areas/<land>/`, cut by `tools/lands-prep.py`)

All Craftpix, copied one sprite or layer at a time; no PixelLab. Ground tops and sides are the highlands textures recoloured per land, as above.

- **Backdrops** (`bgN.png`): Meadows from Free Summer Pixel Art Backgrounds (summer 7); Autumn Wood from Free Autumn Pixel Backgrounds (background 1); Mire from the Fantasy 2D Battlegrounds pack (Battleground 3, Pale, graded); Graveyard from the same pack (Battleground 4, Pale, graded); City Ruins from Free City Ruin Backgrounds (background 4, toned); Ancient Temple from Free Ancient Temple Pixel Game Backgrounds (background 1); Crystal Caves from Free Crystal Cave Pixel Art Backgrounds (background 4); Forge from Free Steampunk Cityscape Pixel Backgrounds (background 1, recoloured to embers); Moonlit Shrine from the Abandoned Places Background Collection (background 4, graded for night) over the Free Moon Pixel Game Backgrounds (set 4, sky and moon); War Camp from the Free Post-Apocalyptic Pixel Art Game Backgrounds (set 1, Bright); Oasis from the Desert Oasis pack (background 1).
- **Boulders** (`boulderN.png`, the props that block a tile): Meadows, Autumn Wood and Oasis from the Free Rocks pack and the Rocky Area Objects pack (oval rocks, middle lane rocks); Mire from the Undead Tileset (broken tree) and the Rocky Area Objects (orange mushrooms); Graveyard from the Undead Tileset (gravestones, a pile of skulls); City Ruins from the Undead Tileset (ruins, rock); Ancient Temple from the Rocky Area Objects (stone pyramid recoloured to sandstone, a rock statue); Crystal Caves from the Crystal Caves platformer tileset (the crystal pillar) and the Undead Tileset (crystals, hue-shifted); Forge from the Village Tileset for top-down defence (an anvil and a barrel); Moonlit Shrine from the Rocky Area Objects (the fox statue) and the Village Tileset (a lamp post); War Camp from the Medieval Field Work platformer tileset (the two palisade fences) and the Rocky Area Objects (a yurt).
- **Tall growth** (`tallN.png`): the Fields Tileset's tufts recoloured (Meadows, Autumn Wood, Forge, Moonlit Shrine, War Camp, Oasis); the Undead Tileset's plants and thorn plants (Mire, Graveyard, City Ruins); the Rocky Area Objects' fern trees (Ancient Temple); two of the Top-Down Cave Objects mushrooms, hue-shifted (Crystal Caves).
- **Weather** (`src/render/weatherView.ts`) is drawn with plain rectangles and one soft glow; no files were copied for it.

## More foes and bosses (copied in for the boss stages and new bands)

- The orc warband (grunt, archer, brute, warlord), demons, demon lord, imp and ogres (`src/art/units/hk_*.png`) are
  **generated with PixelLab** (see below), drawn to match the Craftpix fighters; the Himeko Sutori sheets they replace are gone.
- The three forest bosses are from Craftpix's **Free Forest Bosses**; the Boar King, Devil Leader and Shaman King from
  Craftpix's **Free Fantasy RPG Top-Down Boss Creatures**.

## The class heroes (`src/art/units/cls_*.png`)

- The Paladin, Cleric, Druid, Barbarian, Ranger, Warlock, Illusionist and Gunslinger (three looks each, one per grade) are
  **generated with PixelLab** (see below). The Himeko Sutori layered sheets they replace are gone, so
  `tools/compose-class-heroes.cjs` no longer makes the `cls_*` hero sheets (it now makes only the Last Stand's king).
- The **Golem Forge** army's golems (`golem_iron/crystal/magma/sapphire/forge.png`; the stone golem is LICENCE-REPLACE's, under ART-WIRE-SMALL below): original art made for this game (ROUND2-WIRE, from `art-source/round2/`, the owner's PR #666), laid into the old sheets' grids by `tools/round2-wire/wire.py`. (They replace batareya's golem figures, which are gone.) The **Yokai Night Parade** troops and the Nine-Tailed Fox use the Kitsune, Karasu Tengu and Yamabushi Tengu sheets (Free Yokai Character Sprites, Craftpix) listed above.
- The **foes remade for the art cleanup** (`forest_boss_1-3`, `boar_king`, `devil_leader`, `shaman_king`, `golem_*`, `satyr_1-3`) and the new **walk and hurt rows of the 16 remade heroes** are generated the same way (PixelLab: bases from Craftpix style references, `/animate-with-text-v3` clips, native pixels, hard alpha, lying last death frame by `lie.py`). Tools: `tools/pixellab/foes/` and `tools/pixellab/heroes/polish.py`; see `docs/notes/art-cleanup.md`.
- The Druid's treant (`cls_treant.png`): original art made for this game (ROUND2-WIRE, from `art-source/round2/`, the owner's PR #666), laid into the old sheets' grids by `tools/round2-wire/wire.py`. (It replaces batareya's treant figure, which is gone.)

## Magic effects (the spells, the skills and the crits)

- **The skill, spell and hit effects** (`src/art/fx/magic/`, 22 sheets of six 32px frames each, copied unchanged from the
  `sheet-32.png` strips of the **5000 Pixel Effects** pack by blueberry (`pixel-effects/sprites/<effect>/`, from the
  private assets repository): light gather, light nova and circle, wind vortex, wave, burst and strike, earth shield,
  burst, explosion and wave, ice shield, fire circle and explosion, gold, white and blood bursts, dark circle and slash,
  moon slash, lightning burst and strike, and the pink heart. The pack's licence allows use in games, commercial ones
  included; credit appreciated (https://blueberry-assets.itch.io). Mapped to skills and spells in `src/render/skillFx.ts`.

## Class auras (`src/art/fx/aura/`)

- `atlas.png`: original smooth painted effects generated with OpenAI image generation in October 2026 for the
  owner's approved ascension aura concept. Thirteen class sheets supply 80 separate component loops, six 96px
  frames each, for both ascension levels. Shield facets, bronze bastions, crimson cuts, wind, gunsmoke, arcane runes,
  constellations, holy light, feral flames, shadows, moonlit mist, leaves and amber heat retain their class identities.
- `tools/awaken/import-aura-art.py` slices the generated grids, normalises their cells and feathers boundaries before
  packing the shipped atlas. Original sources remain unchanged in the art workspace; filenames and hashes are in
  `tools/awaken/painted-sources.json`. These replace the aura atlas's former **5000 Pixel Effects** strips by blueberry;
  that pack's other uses and credits remain. See `docs/notes/painted-ascension-auras.md`.

These owner-approved ascension effects are reused for combat tier-ups by ART-ASCEND, on either permanent hero form.

## Summon tarot cards (SUMMON-TAROT, phase A mock-up)

- `src/art/ui/tarot-frame.png`: the gold tarot card frame, generated with PixelLab (one generation) for this game.
- `src/art/tarot/arcana.png`: 48 strips of the **5000 Pixel Effects** pack by blueberry (https://blueberry-assets.itch.io),
  copied unchanged from `pixel-effects/sprites/<element>-<glyph|burst|circle|aura>/sheet-32.png` in the private assets
  repository and packed twelve elements a row (light, earth, blood, wind, lightning, crystal, star, fire, dark, moon, forest,
  sand): the class sigils on the cards and the burst, ring and halo of the first-time reveal (`src/summonTarot.ts`).

## Fight effects (`src/art/fx/vfx/`)

- 27 Pixel Effects strips (six 32px frames each, copied unchanged from `pixel-effects/sprites/<effect>/sheet-32.png` in
  the private assets repository, the **5000 Pixel Effects** pack by blueberry, https://blueberry-assets.itch.io): light,
  earth, wind slashes; white, gold, wind, fire, ice, sand and blood puffs; white and gold dust; water ripple and splash;
  fire sparkle and flame; white dash; light hit; dark smoke; light pillar; gold level-up; light sparkle; white sparkle;
  gold star; and the burning, bleeding, hasted and shielded-icon status strips. Used by `src/render/vfxArt.ts`.

## Ailment effects (`src/art/fx/status/`)

- **Placeholder art for the ailments** (STATUS-FX, `docs/notes/status-fx.md`): 33 strips (32px frames, six or eight
  each) of the **5000 Pixel Effects** pack by blueberry (https://blueberry-assets.itch.io), copied unchanged from
  `pixel-effects/sprites/<effect>/sheet-32.png` in the private assets repository and packed into `atlas.png` by
  `tools/status-fx/status-sheets.py` (the key-to-strip map is `tools/status-fx/status-pack.json`). Painted art made to
  `docs/notes/status-fx-art-brief.md` will replace them.

## Combat effects (`src/art/fx/pack/`)

- **The projectile, impact, wind-up, status and death effects**: 225 32px strips (up to eight frames each) of the **5000
  Pixel Effects** pack by blueberry (https://blueberry-assets.itch.io), packed side by side into one picture
  (`atlas.png`, with `atlas.json` naming each strip's place) by `tools/fx-atlas.py` from the private assets repository's
  `pixel-effects/sprites/<effect>/sheet-32.png`; the frames are unchanged. Fire, ice, lightning, light, dark, forest,
  poison, earth, wind and blood each have orb, hit, explosion, slash, circle, rune, shield, status, gather, nova, cross,
  puff, smoke, sparkle, aura, vortex, pillar, strike, spikes, wave and flame strips; star, water and moon have orb, hit,
  explosion, slash and sparkle. Used by `src/render/fxSheets.ts`.

- **The spell props** (`src/art/fx/props.png`): twelve 32x32 sprites (a crow feather, a gold coin, a music note, a roll of
  bandage, a fist, a ghost, an anchor, a cannonball, a leaf, a paw print, a scythe and a banner) **generated with PixelLab**
  (`/create-image-pixflux`, the game's warm palette; `tools/fxlab/genprops.py`, the chosen frames kept in `tools/fxlab/props/`),
  thrown by the heroes' skills and ultimates (`src/render/signatures.ts`, `docs/notes/unique-spells.md`). Every other effect
  in those looks is a strip of the Pixel Effects pack above.

- **Fonts** (`out/web/fonts/`, copied by `build.mjs` from the `@fontsource` npm packages, all under the SIL Open Font
  Licence 1.1): **Cinzel Decorative** (Natanael Gama; titles, banners and big buttons), **Alegreya Sans** (Juan Pablo
  del Peral, Huerta Tipográfica; body text), **Press Start 2P** (CodeMan38; counters and damage numbers) and **IM Fell English**
  (Igino Marini; the quest board's hand-lettered papers, QUEST-BOARD).

## The pixel UI (`src/art/ui/`, `src/pixel.css`)

- **Frames, buttons, bars, ribbons, the wood tile, the card back and the war-banner flag** (`src/art/ui/*.png` except `tab-*` and
  `ic-*`): drawn natively at their final size by `tools/ui/frames.py` (our own pixel art, in the game's brown and gold palette),
  shown as CSS 9-slices at whole-number scales.
- **The tab icons** (`tab-*.png`) and **the gold, crown, gear, sound, mute and trophy icons** (`ic-*.png`): 32x32 pixel art
  generated with PixelLab (`tools/ui/genicons.py`), used as they came.
- **The summoning stone** (`ic-stone.png`): the "Mana" crystal from the Crystal Caves 2D platformer tileset (Craftpix free pack), cropped and scaled to 64x64 by `tools/ui/stone-icon.py`.
- **Pixelify Sans** (Stefie Justprince; SIL Open Font Licence 1.1), from the `@fontsource/pixelify-sans` npm package: the
  text font for the whole interface (`out/web/fonts/`). Press Start 2P stays for the counters.

## The tavern (`src/art/tavern/`, `src/tavern.ts`)

- **Wall, floor, rug, bar, stools, chairs, tables, barrels and crates** (`src/art/tavern/*.png`): generated with PixelLab
  (`/create-image-pixflux`, side view, final pixel size; see `tools/tavern/README.md`), trimmed, and the floor turned and
  darkened. No asset-pack tiles are used here: the packs' village, glassblower and dungeon tilesets are all top-down, and
  the room is a side view. The heroes in it are the Craftpix sheets already credited above.
- **The hearth hall and the games room** (`wall_hearth.png`, `wall_back.png`, `arch.png`, `bench.png`, `stage.png`): generated
  the same way with PixelLab `/create-image-pixflux` (the two walls at 384x176, cropped to their wall: 128 rows; the doorway frame at 56x128;
  the bench and the bard's stage trimmed to their pixels). The bar room's wall is the old `wall.png` without its top 48 rows. Nothing is
  scaled; `tools/tavern/hall.py` does the cuts, `docs/notes/tavern-hall.md` lists the prompts.

## The quests' placeholders (`src/art/quests/`, cut by `tools/quests/cut.py`; QUESTS batch 1)

- **Gwen Tallow** behind the tavern's bar (`gwen.png`) and her card's portrait (`gwen-face.png`): composed from the
  **Universal LPC Spritesheet** layers (`Universal-LPC-spritesheet-master` in the packs: the female body, brown shoes, the underdress,
  the white sleeveless shirt, a brown cloth belt and the grey ponytail; CC-BY-SA 3.0 / GPL 3.0, the LPC artists listed in that pack's
  `AUTHORS.txt`). Her stand is the walk-left row's first frame; her talk the spellcast-left frames. Placeholders until the owner's
  painted giver portraits land.
- **The passersby's portraits** (`pedlar-face.png`, `pilgrim-face.png`; batch 1b's `messenger-face.png`, `hunter-face.png`): the **Tiny
  RPG Town** pack's `npc.png` (16 px faces, scaled 4x).
- **Duchess's card portrait** (`duchess-face.png`, batch 1b): the first frame of the game's own goat sheet (`src/art/duchess/goat.png`,
  credited with Duchess), squared and scaled. The spoils' and the rift's cards show two of the gear icons already in the game
  (`src/art/items/star_chart.png`, `rift_shard.png`); the heroes and the ruler show their own painted portraits.
- **The quest board** (`board.png`): Craftpix's **Free Medieval Field Work 2D Tileset for Platformer** ("Quest Board", craftpix.net free
  licence), trimmed and scaled to 64 px across with hard alpha.

## The tavern life's placeholder props (`src/art/tavern/life/pack-*.png`, copied by `tools/tavern-life/cut.py`; TAVERN-LIFE)

- **Notes, z's, steam, embers, sparks, a "!" and a bead of sweat** over the heroes at their activities (`pack-note-gold`, `pack-note-pink`,
  `pack-zzz`, `pack-steam`, `pack-ember`, `pack-spark`, `pack-zap`, `pack-star`, `pack-bang`, `pack-sweat`): ten 16px `sheet-16.png` strips
  (six frames each), copied unchanged from the **5000 Pixel Effects** pack by blueberry (`pixel-effects/sprites/<effect>/`: gold-note,
  pink-note, white-zzz, white-smoke-x, fire-sparkle-x, gold-sparkle-x, lightning-sparkle-x, star-sparkle-x, white-exclaim, white-sweat).
  The pack's licence allows use in games; credit appreciated (https://blueberry-assets.itch.io).
- **A book, shepherd's pipes and a joint of meat** in the heroes' hands (`pack-book`, `pack-pipes`, `pack-meat`): single
  16x16 tiles cut from the **DawnLike** tileset by DragonDePlatino (Items: Book, Music, Flesh; CC-BY 4.0).
- The tankard, cup, cards, dice, coin, dart, clasped hands and Gwen's cloth are a few code-drawn pixels each (no pack has them at this
  size) until the painted props of `docs/notes/tavern-art-prompt.md` land.

## Art generated with PixelLab

- (Superseded by ROUND2-WIRE: Duchess's headbutt and fall were generated with PixelLab from her old pack goat; her whole fighting sheet is now original art made for this game (ROUND2-WIRE, from `art-source/round2/`, the owner's PR #666), laid into the old sheets' grids by `tools/round2-wire/wire.py`. The old takes, once in `tools/duchess/generated/`, are deleted.)
- The **Lich King** (`lich_king.png`, the Undead Legion's boss) is generated the same way as the other bosses: a base figure (`/generate-with-style-v2`, 128 px, Craftpix Minotaur, Samurai Commander and Skeleton Warrior frames as style references), then idle, walk, attack, cast and death clips (`/animate-with-text-v3`), cropped and padded only (native pixels, hard alpha), with a last lying death frame made by an exact 90-degree turn (`tools/pixellab/lie.py`). The steps are in `tools/pixellab/lich.py`; see `docs/notes/armies.md`.
- The **Oni King** (`oni_king.png`, the Yokai Night Parade's boss) is generated the same way as the Lich King: 4 base candidates at 128 px (Craftpix Minotaur, Samurai Commander and the generated Horned Ogre as style references; the armoured one picked), then idle, walk, attack, attack2 and death clips and the lying last frame. The steps are in `tools/pixellab/oni.py`; see `docs/notes/armies.md`.
- The Druid's treant (`cls_treant.png`) is generated the same way (base figure from Craftpix Knight and Minotaur style references, then walk, attack and idle clips). Every generated sheet's last death frame is that sheet's idle figure turned exactly 90 degrees (`tools/pixellab/lie.py`), so no extra generation was involved.
- The class heroes (`cls_*_1/2/3.png`) and the orc, imp, demon and ogre foes (`hk_*.png`) are pixel art generated with
  **PixelLab** (pixellab.ai): a base figure from a text description with Craftpix fighters as style references
  (`/generate-with-style-v2`), animated with `/animate-with-text-v3`. The frames were only cropped and padded into the
  sheets (no resizing; alpha made hard, lone stray pixels dropped). The prompts are in `tools/pixellab/spec.py`.

- **Hero art remake** (`hero_<name>.png`): sixteen heroes were redrawn with **PixelLab** in the Craftpix look, replacing the Pixel
  Champions chibis, the pirate-pack chibis and the Himeko-based Lancer, Mummy, Juggernaut, Tyrant and Shambler sheets (the old
  sheets are gone): Mercenary, Wolf Bard, Beastmaster, Time Witch, High Priestess, Queen Dragoon, Great Sage, Demon
  Swordsman, Buccaneer, Dread Pirate, Kraken Mate, Lancer, Mummy, Juggernaut, Tyrant and Shambler. Same method as the class heroes: a base figure
  (`/generate-with-style-v2`, Craftpix Knight, Samurai, Fire Wizard, Minotaur and Samurai Commander frames as style references), then
  walk, attack, idle, hurt, dead (and cast) clips with `/animate-with-text-v3`, cropped and padded only (native pixels, hard alpha), and a lying last
  death frame by an exact 90-degree turn. Prompts and steps: `tools/pixellab/heroes/`; see `docs/notes/hero-art.md`.

- **PIXELLAB-ART** (`docs/notes/pixellab-art.md`): made with **PixelLab** from the game's own art, every request (prompt, seed,
  references) logged in `tools/pixellab/requests.jsonl`, the raw frames and candidates in `art-source/pixellab/`. The seven trophies
  (`src/art/trophies/boarKing`, `alphaWolf`, `orcChieftain`, `forestBoss1-3`, `devilLeader`) are the empty mount `locked.webp` edited
  (`tools/pixellab/trophies.py`); the pause medallion is `speed-1.webp` edited (`pause.py`). The battle sheets `alpha_werewolf`,
  `nine_tails`, `summon_grave_*`, `elite_*` and `yokai_witch`/`yokai_seer` are their soldiers' sheets reskinned frame by frame
  (`reskin.py`: a key frame by `/edit-images-v2`, every frame by `/transfer-outfit-v2` with it as the reference, slips mended by
  `/edit-animation-v2`; a few fade-out frames are the source's own wisps, recoloured). The Wanted mark, the Cursed icon,
  the Council's hunt, plot and spared, the nine weaknesses, the hunted badge and three quest faces are `/generate-image-v2` with the game's icons as the style image (`icons.py`, picks in `place.py`).
  PixelLab's terms leave the output's ownership with us.

- **ROUND4-WIRE** (`docs/notes/round4-wire.md`): original art made for this game from the round-4 prompt (`art-source/round4/`,
  PR #686). It covers the five quest guests' front and back sheets (`src/art/units/guest_*`), Voltara's aftermath
  (`src/art/eidolons/fx/voltara-after.webp`), and Duchess's Wizard Hat (`src/art/duchess/hat-wizard.png`).

- **ART-FINAL** (`docs/notes/art-final.md`): original art made for this game (PR #704). It covers:
  - the twenty newer heroes' awakened battle sheets (`art-source/round5/`, packed to `src/art/awakened/`);
  - Natsu's action-pose cut-out (`src/art/heroes/archer-portrait.webp`);
  - Duchess's Tiny Tin Crown (`src/art/duchess/hat-crown.png`);
  - the Weekly Trial's medallion (`src/art/ui/buttons/trial.webp`).

## Castle courtyard (`src/art/castle/`)

- Every building, wall, gate, prop and ground tile is a single piece of Chronos Settlement's isometric kits (`hpatter9/little-town`,
  `src/renderer/art/iso/kits/`: the Knights, Settlers, Dwarves, Blood Court, Fae, Liches, Druids and Nomads kits), shrunk to half size
  by a 2x2 box average (`tools/castle/prep.py`). Chronos credits them as made for that project: drawn with ChatGPT's image generation from
  prompts written for the game, then cut into sprites, cleaned and reduced to 256 colours. Used: Fae shrine and spiral watchtower, Liches
  chapel, Knights watchtower, stone wall run, lamp post, stockpile, longhouse, cottage, barracks, workshop, campfire, hay bales, crates, barrels, woodpile, oak, pine,
  bush, rocks and grass and cobble tiles, Dwarves great hall, forge, anvil stall, brazier, shrine and crystals, Settlers longhouse,
  Orcs weapon stall (the weapon rack), Blood Court banner and rose bush, Druids flower patch and berry bush, Nomads chests.
- The tavern, chapel, stable, library and market pieces are from the same kits: Knights tavern, chapel, stable, cart, granary, market stall, field tile and signpost,
  Settlers stockpile (the shed), market stall and field tile, Fae workshop (the library's observatory), Liches tavern (the library's manor), Druids baskets and
  herb garden tile, Nomads carpet stall.
- The courtyard's extras and the front lawn are from the same kits: Knights well, Dwarves flagstone tile (the plaza's chequer), Druids clay pots, hedge wall, birch tree and
  great oak, Settlers signpost (the Armies road).
- The heroes who stroll the yard use their own sheets (see above), shrunk by a whole number when the page loads.
- Nothing was generated for this look.

## The summoning hall and the library (`src/art/hall/`, `src/art/library/`)

- The hall's wall, floor, summoning circle, summoner (two poses), brazier and pillar, and the library's wall and lectern are **generated with
  PixelLab** (see `tools/scenes/README.md` for the prompts).
- The braziers' flames (`src/art/hall/fx_fire-flame.png`) are the `fire-flame-16` sheet from the **Super Pixel Effects Gigapack (Free Version)**
  by unTied Games, copied as it is.
- The town square's fountain (`tools/castle/generated/fountain.png`) and its benches (`bench.png`) were generated with PixelLab (`/generate-with-style-v2`, kit pieces as style references; see `tools/castle/gen.py` and `docs/notes/castle-scene.md`): 10 generations; the picks are used as they came, halved by `prep.py` like the kit pieces. Nothing else in this look was generated.
- The Lich King's new walk and hurt rows, and the treant's evolved forms (`cls_treant_2.png`, `cls_treant_3.png`), are generated the same way as the other generated sheets (`/generate-with-style-v2` with the existing treant and Craftpix Minotaur and Samurai Commander frames as style references, then `/animate-with-text-v3`; native pixels, hard alpha, last death frame by `tools/pixellab/lie.py`). See `docs/notes/hero-art.md`.

- **The war camp** (`src/art/camp/`, Battle tab): the gatehouse, felt and striped tents, war banner, water skins, skull torch and dirt tile are pieces of the
  isometric kits in Chronos (`iso/kits/knights`, `nomads`, `orcs`), halved by `tools/camp/prep.py`; the sky, clouds and night sky are the Craftpix
  "Free Pixel Art Cloud and Sky Backgrounds" pack. The rest are pictures already in `src/art/castle/`. The Armies page's war table is the owner's paintings (its entry at the top).

## The second wave of heroes (`src/art/units/`, built by `tools/more-heroes/build_sheets.py`)

- (**Superseded by the hero art remake above**: the Pixel Champions, pirate-pack and horse-rider heroes and the Himeko Juggernaut, Tyrant,
  Mummy and zombies below are no longer in the game; the Robots and the Ghost (Reaper) are.)
- **Pixel Champions v3** (Micro Edition, by Alex / @alexdraws; the pack folder has only its `ABOUT.jpg` and no licence file:
  check the author's terms before any public release): the Wolf Bard (Ouzo), Beastmaster (Ley), High Priestess (Linail),
  Time Witch (Hex), Mercenary (Oratio), Queen Dragoon (Wyvera), Great Sage (Prime) and Demon Swordsman (Glenys), three
  colour looks each (`pc_<name>_<1-3>.png`). The 1x battler sheets are rebuilt into the game's rows and doubled by whole pixels.
- Craftpix's **Free Robot Pixel Art Sprite Sheets** (Infantryman = Rifle Bot, Swordsman = Arc Blade, Destroyer = Siege Bot),
  **Fantasy RPG Pirate Boss Character Pack** (Pirate Leader = Buccaneer, Pirate Zombie = Dread Pirate, Squidman = Kraken
  Mate) and **Free Enemy Pixel Pack for Top-Down Defense** (the horse rider = Lancer): Chronos Settlement's cut sheets
  (`robot_*.png`, `pirate_*.png`, `squidman.png`, `horde_2.png`), copied as they are.
- From the **Himeko Sutori sprite share** (as Chronos cut them, `hk_*.png`): the Juggernaut, Tyrant, Mummy (Mummy), Ghost
  (Reaper) and the three zombies (Shambler's three looks). Those sprites are free to use with attribution:
  - Half-Kaizer sprite template created by Showkaizer.
  - Additional Half-Kaizer poses by Aleesa Tana.
  - Armor, weapon, shield, helmet, hair, skeleton, zombie, demon, fairy, mecha, wolf, boar, pumpkin, turkey, slime,
    skullbird, dragon, cactus, and other sprites are from Himeko Sutori and Septaroad Voyager by Rockwell Studios, LLC.
- The Dire Wolf the Beastmaster calls is the Red Werewolf sheet of the Free Werewolf Sprite Sheets (Craftpix), already listed above.

- **The loading screen** (`src/art/loading/`): the Knight's and the Demon Lord's attack rows, cut from the unit sheets above by `tools/loading-art.py`, with the slash (`src/art/fx/magic/moon_slash.png`) and the impact burst (`src/art/fx/impact.png`), all inlined into the page by `build.mjs`.

## The Calamity's map and portal (`src/art/calmap/`, cut by `tools/calmap/prep.py`)

- The lands' ground tiles (grass, dirt, moss, forest floor, stone path, dry grass, snow, scorched earth, cracked earth, cobble, flagstone, rocky floor), trees, bushes,
  rocks, and the landmarks (weapon stall, hide tent, war drum, skull banner and meat pile, skull pile, market stall, striped tent and standard, chests, loot chests,
  campfire, moon shrine, stone circle) and the six lairs (Orcs skull gate, Druids tree gate, Blood Court crypt and gatehouse, Moonpack cave den, Liches gatehouse) are single
  pieces of Chronos Settlement's isometric kits (`hpatter9/little-town`, `src/renderer/art/iso/kits/`: Knights, Druids, Nomads, Moonpack, Orcs, Liches, Blood Court,
  Dwarves, Fae), shrunk to half size by a 2x2 box average like the castle's and the camp's, and packed into one atlas (256 colours). The "spent" pictures (a done
  stall, tent, chest, shrine; the burnt-out campfire) are made from the live ones by draining and darkening their colours. Chronos credits the kits as drawn with
  ChatGPT's image generation from prompts written for the game, then cut, cleaned and reduced to 256 colours.
- The portal (`portal.png`, also in the war camp) is the `rift-portal` effect of **PVFX Foundry** (Pixel VFX Studio, `pvfx-foundry-thirteen-spritesheets`), CC0 1.0: sixteen
  frames, the visible 64 pixels of each, in one row.

- **The camp's places** (`src/art/camp/tower.png`, `tower_locked.png`, `board.png`, `tools/camp/places.py`): the Last Stand's place (once the Tower) is the Knights watchtower already used by the castle
  (`src/art/castle/watchtower.png`), its locked picture that drained of colour with a chain and padlock drawn on it; the Daily board is the Fae ribbon signpost of the same
  isometric kits (`hpatter9/little-town`), halved by a 2x2 box average.

- **Stone and iron UI kit** (`src/art/ui/` frames, buttons, ribbons, chips, flag, `wood.png`, `page.png`; drawn by `tools/ui/styles.py`, which replaced `tools/ui/frames.py`'s brown and gold kit): the `wood.png` (bars) and `page.png` (menu pages, panel fill) textures are the centre tiles of two **DawnLike** brick sets by DragonDePlatino (`Objects/Floor.png`, CC-BY 4.0; palette by DawnBringer), their few colours moved by brightness rank onto the slate ramp, with no resampling. The frames are drawn natively by the script.
## The army road's scenery and arenas (WORLD-ROAD)

- `src/art/road/atlas.png` (cut by `tools/army-road/prep.py`, listed in `src/render/roadAtlas.ts`): the arenas' rings and set pieces and the land
  beside the road (the orcs' spiked wall and stake fence, the liches' bone wall, iron fence, mausoleum, dead oak and lantern post, the
  dwarves' stone wall, braziers, crystals and rubble, the machines' iron wall, generator, iron tree, arc lamp and coil stack, the Moon Pack's bone
  fence, cave den, howling stone, snowy pine, torch post and fallen log, the druids' great oak, birch, standing stone, stone circle, hedge and
  mushroom lantern, the Fae's weeping willow, silver birch, shrine and lantern post, the Blood Court's gravestones and brazier, the nomads' tassel
  lantern, the orcs' skull gate, war drum, skull torch, bonfire, burnt tree and dark rocks, and the wild set's ruins, pillars, statue, bones,
  skeleton, ferns, reeds, grass, flowers, mushrooms, pebbles, shrubs, thorns and stump) are single pieces of Chronos Settlement's isometric kits
  (`hpatter9/little-town`, `src/renderer/art/iso/kits/`), the same kits as the Calamity map's atlas above, so they stand at the boards' own angle.
  The bigger pieces are halved by a 2x2 box average; the atlas is reduced to 256 colours. Chronos credits the kits as drawn with ChatGPT's image
  generation from prompts written for that game, then cut, cleaned and reduced to 256 colours.
- The rest of the scenery is cut at run time from the Calamity map's atlas (`src/art/calmap/atlas.png`, credited above), and the ruins from the
  boards' own ruined walls.
- `src/art/road/birds.png`: the five small birds pecking at the road's edge, **DawnLike** by DragonDePlatino (`Characters/Avian0.png` and
  `Avian1.png`, CC-BY 4.0; palette by DawnBringer), as cut for Chronos Settlement (`src/renderer/art/birds.png` there).
- The running water, the waterfalls and the lights' glow are painted in code (`src/render/roadArt.ts`): no pack has a waterfall at this angle.
  The hazards' strikes play the **Pixel Effects** pack's strips already in the game (`src/art/fx/pack`).

## The Calamity's void (`src/art/calmap/`, `tools/calmap/prep.py`)

- The sky behind the islands: the stars (`stars.png`, the bright pixels of the first sky) and the four moons (`planet_white/tan/red/blue.png`) are cut from the Craftpix **Free Moon Pixel Game
  Backgrounds** pack; the six nebulae (`nebula_0..5.png`) are its sibling, the Craftpix **Free Seamless Pixel Art Cloudscape for Game Projects** (background 1, the two cloud layers), turned to a
  colour for each realm (hue shifts only). Both from the private assets repository (`hpatter9/chronos-assets`).
- The rock hanging under each island is the Undead Tileset's rock face already credited above (`src/art/ground/rock.png`), multiplied by each realm's colour in code.
- The islands' ground and props are single pieces of Chronos Settlement's isometric kits as before; the realms add the Fae mushroom-patch and meadow tiles, crystal rocks and glow bush, the Dwarves'
  crystals, and the Machines' iron-plate and grate tiles, iron tree, coil stack, oil drums and arc lamp (the Rift's ground is the Liches' cracked earth turned violet). The great rift behind the last lair
  and the portal are the PVFX Foundry rift (CC0), as before.

## Duchess the goat (`src/art/duchess/goat.png`; `goat-half.png` is the same sheet cut to half size for the tavern)

Duchess is the town's goat from Chronos Settlement (`hpatter9/little-town`), and now of the camp, the tavern and the battlefield too. Her walking
sheet (`goat.png`: three steps walking left, three walking right; `goat-half.png` cut from it at half size) is original art made for this game (ROUND2-WIRE, from `art-source/round2/`, the owner's PR #666), laid into the old sheets' grids by `tools/round2-wire/wire.py`; her costumes' places
were moved to the new goat (`render/duchessRules.ts`). (It replaces whtdragon's RPG Maker MV white goat, which is gone.)

Her fighting sheet (`src/art/units/duchess_goat.png`: walk, headbutt, idle, hurt and fall) is original art made for this game (ROUND2-WIRE, from `art-source/round2/`, the owner's PR #666), laid into the old sheets' grids by `tools/round2-wire/wire.py` too. (The old one, built from the pack goat
by `tools/duchess/compose-duchess.py` and `gen.py`, is gone; those tools are not run any more.)

## The Beastmaster's wolves (`src/art/units/wolf_grey.png`, `wolf_black.png`; `tools/wolf/compose-wolf.py`)

The wolf and the black dire wolf (`wolf_grey.png`, `wolf_black.png`, also the Assault's beasts and war-wolves): original art made for this game (ROUND2-WIRE, from `art-source/round2/`, the owner's PR #666), laid into the old sheets' grids by `tools/round2-wire/wire.py`. (They replace whtdragon's
RPG Maker MV wolves, which are gone; `tools/wolf/compose-wolf.py` made those and is not run any more.)

## The sprite Eidolons on the board (`src/art/eidolons/sprites/`; `tools/eidolon-call-2/cut_sprites.py`, EIDOLON-CALL-2)

After an Eidolon's painting crosses the screen, its sprite comes onto the board and performs the attack (`docs/notes/eidolon-call-2.md`):

- Askel (`src/art/eidolons/sprites/askel.png`, and his flame `src/art/eidolons/sprites/askel-breath.png`): generated by the owner with
  Gemini (`art-source/eidolons/gemini/askel-sheet-gemini.jpg`, four rows of six frames on magenta: idle, run, leap, fire breath), cut by
  `tools/eidolon-call-2/cut_askel.py` (the magenta keyed out, a quarter size a block at a time, every frame on one baseline, the breath's
  flame cut out as its own strip and the cropped breathing frames given the rear of the frame before). Original art for this game.
- Nivra, Aurelan, Voltara, Gorm and Vaelkhar (`src/art/eidolons/sprites/nivra.png`, `src/art/eidolons/sprites/aurelan.png`,
  `src/art/eidolons/sprites/voltara.png`, `src/art/eidolons/sprites/gorm.png`, `src/art/eidolons/sprites/vaelkhar.png`, and the breaths, beam and bolt `nivra-breath.png`, `aurelan-breath.png`, `voltara-breath.png`, `vaelkhar-breath.png`):
  generated by the owner with Gemini (the Gemini app, the paintings as references; `art-source/eidolons/gemini/<id>-sheet.jpg`, rows
  idle, move, special, attack on magenta), cut by `tools/eidolon-fx/cut_gemini.py` the way Askel's was (EIDOLON-FX: the magenta and its
  fringe keyed out, brought down a whole factor a block at a time, every frame on one baseline, frames cropped by the one before made
  whole, the breath cut off as its own strip). Original art for this game. They replace the whtdragon pack sprites and the golem the
  call used before, and give Voltara hers.

## The Eidolons' strike effects (`src/art/eidolons/fx/`; `tools/eidolon-fx/cut_fx.py`, EIDOLON-FX)

- The pillars, bursts, aftershocks and aftermaths (`askel-pillar`, `fire-burst`, `nivra-pillar`, `ice-burst`, `aurelan-pillar`,
  `light-burst`, `voltara-pillar`, `lightning-burst`, `gorm-pillar`, `gorm-ring`, `earth-burst`, `vaelkhar-pillar`, `dark-burst` and the
  rest, `.webp`): cut from the game's own painted spell sheets (`art-source/spell-fx/`, credited above under spell and movement effects:
  the fire, ice, light and stone walls, the ultimate's element bursts, the orbital strike, the storm cloud's bolt, the divine smite, the
  lightning storm, the launch ring, the fissure and the reign of terror), resized to 160 px frames; Aurelan's beam recoloured gold and
  Vaelkhar's fire black and violet. Original art for this game.
- The shared impact flash and shockwave ring (`impact-ring.png`): generated for this project with PixelLab's VFX artist
  (`art-source/eidolons/fx/raw/impact-ring.png`, its job in `impact-ring-result.json`), its eight frames doubled by whole pixels. Original
  art for this game.
- Prompts for Gemini-generated replacements, not yet made (the key's image quota was 0): `art-source/eidolons/fx/PROMPTS.md`.
- `askel-stage-sigil`, `askel-stage-pillar`, `askel-stage-explosion`, `askel-stage-cracks`, `askel-stage-fire`, `askel-stage-scorch`,
  `askel-stage-smoke`, `askel-stage-embers` and the `-glow` sheets of the pillar and the explosion, and the same ten for Nivra
  (`nivra-stage-*`, `tools/blender-fx/eidolons/nivra_parts.py`) for Gorm (`gorm-stage-*`, `gorm_parts.py`) for Voltara (`voltara-stage-*`, `voltara_parts.py`) for Aurelan (`aurelan-stage-*`, `aurelan_parts.py`) and for Vaelkhar (`vaelkhar-stage-*`, `vaelkhar_parts.py`) (EIDOLON-BLENDER,
  `docs/notes/eidolon-blender.md`): original to this game, staged and rendered in Blender from the game's camera
  (`tools/blender-fx/eidolons/parts.py`) and given the heroes' pixels (`parts_finish.py`). No outside art.

## The summons' own sheets (`src/art/units/summon_*.png`; `tools/summon-art/cut.py`, SUMMON-ART)

- The wolves and the dire wolf (`summon_wolf.png`, `summon_wolf_white.png`, `summon_direwolf.png`): original art made for this game (ROUND2-WIRE, from `art-source/round2/`, the owner's PR #666), laid into the old sheets' grids by `tools/round2-wire/wire.py`. (They replace whtdragon's wild
  dogs.)
- The Reaper's wraith (`summon_wraith.png`) and the Illusionist's decoy (`summon_decoy.png`): original art made for this game (ROUND2-WIRE, from `art-source/round2/`, the owner's PR #666), laid into the old sheets' grids by `tools/round2-wire/wire.py`. (They replace batareya's figures;
  `tools/summon-art/cut.py` made the old ones and is not run any more for these.)
- The Samurai Commander's standard (`summon_standard.png`): the war camp's standard (`src/art/camp/standard.png`, Chronos Settlement's
  isometric kits, credited under the war camp) without its sand plot, its pennants stirring by whole pixels.
- The Druid's treant is drawn in the older treant sheets already in the game (`cls_treant.png`, `cls_treant_2.png`, `cls_treant_3.png`, credited above).

## The combo and promotion effects (`src/render/spectacle.ts`)

No new art: the five-hero combos' gathering and strike, a tier skill's ring and a promotion's pillar of light are the **5000 Pixel Effects** strips by blueberry already credited above
(`src/art/fx/pack`: the circle, gather, sparkle, pillar, nova, wave, strike and explosion strips of eight elements), drawn through the existing particle pool.

## Talent icons

- (Before the art consistency pass, now painted: see its section below.) The **talent glyphs** (`src/art/talent/*.png`, 37 icons at 32x32: heart, sword, armour, eye, boot, cross, pickaxe and the rest) are generated with PixelLab (`tools/pixellab/talents/gen.py`, `/create-image-pixflux` with the game's warm palette as the colour reference, as `tools/ui/genicons.py` does), used as they came. See `docs/notes/hero-progress.md`.

- **The Last Stand's king** (`src/art/units/stand_king.png`): layered from the Himeko Sutori character pack in `chronos-assets` (plain male body, Plate 06 Lordly armour and its top layer, the Crown helm, a Broad Sword), cut by `tools/compose-class-heroes.cjs stand_king` as the class heroes once were.

## The Last Stand's castle (`src/art/stand/`, cut by `tools/stand/prep-art.py`; STAND-003)

- The floor's flagstones (`floor1.png`, `floor2.png`), the walls', pillars' and steps' dressed stone (`wallface.png`) and the walls' coping
  (`walltop.png`): cells of `walls_floor.png` from the Craftpix **Free 2D Top-Down Pixel Dungeon Asset Pack**, under Craftpix's free licence
  (use in the game; the raw files are not redistributed): https://craftpix.net/file-licenses/.
- The rubble at the breaches (`rubble1.png`, `rubble2.png`): `Ruin_shadow1_3.png` and `Ruin_shadow1_4.png` of the Craftpix **Free Undead
  Tileset Top-Down Pixel Art**, the same licence.
- The door the guard falls back by (`door.png`, STAND-RETREAT): the arched wooden door's five frames, closed to open (the fourth row of
  `doors_lever_chest_animation.png`), from the Craftpix **Free 2D Top-Down Pixel Dungeon Asset Pack**, the same licence.
- The red carpet and the dais (`rug.png`) and the library's bookcases (`shelf1.png`, `shelf2.png`): cells of `Objects/Decor0.png` of the
  **DawnLike** tileset by DragonDePlatino, on DawnBringer's palette, CC-BY 4.0, four times up.
- The smoke at the breaches (`smoke.png`) and the dust burst's ring (`dust.png`, ten frames): `directional_smoke_burst_001` (large white,
  frame 12) and `symmetrical_smoke_burst_001` (large brown) of the **Super Pixel Effects Gigapack (Free Version)** by unTied Games.
- The dust kicked up as a wave comes in (`landdust.png`): the `landing-dust` effect of **PVFX Foundry** (Pixel VFX Studio,
  `pvfx-foundry-thirteen-spritesheets`), CC0 1.0, its grid sheet as it is.
- The stained-glass window, the gilt pilaster with its banner and the dark back wall behind the field (`window.png`, `pilaster.png`,
  `backwall.png`) are cut from the castle's own throne room (`src/art/throne/throne_room.png`).
  (The old enthroned king, `king_throne.png`, and The King's atlas were removed in DEFAULT-RULER: the chosen ruler sits there now.)
- The banners, braziers, lamps, fountain, well, chests, crates, barrels and pots are the castle courtyard's Chronos kit pieces already in
  `src/art/castle/` (see "Castle courtyard"), and the standards the war camp's (`src/art/camp/standard.png`); the courtyard's grass is
  `src/art/ground/grass1.png` and `grass2.png`.
- The brass of the Last Stand's bars, deploy tray, pause sheet and end card is the game's own `ui/` art (the battle crest, the ribbon, the
  heroes' brass frame, the page). The pools of light, the glass's coloured light and the auras are drawn effects.

## Heart revive

No new art: the burning heart's flame is the `flame_fire` strip (`src/art/fx/vfx/flame_fire.png`) from the **5000 Pixel Effects** pack by blueberry already credited above, played once over the heart (`src/reviveView.ts`); the heroes rise in the existing light pillar of a promotion.

## Company card brass frame

- `src/art/ui/hero-brass-frame.png`: generated with OpenAI image generation for the approved Keep & Kingdom character card concept. Class emblems reuse the existing talent icons; character art and forest scenery reuse the packs credited above.

- `src/art/hall/sanctum.png`: original generated artwork created for the owner-approved Royal Arcane Summoning Sanctum concept (OpenAI image generation, October 2026). Chamber, ceremonial summoner and griffin altar; no third-party asset dependency.

- `src/art/ui/summon-reveal-frame.png`: original generated pixel-art reveal frame (OpenAI image generation, October 2026), made for the approved Royal Arcane summon-results design; emerald banners, brass columns and griffin guardians.

## Painted battle effects

- `src/art/fx/cinematic/painted-atlas.png` and `accents-atlas.png`: original artwork generated with OpenAI image generation in October 2026 for the owner's approved cinematic fantasy battle-effects proposal. Thirty-two painted effect shapes, including weapon trails, elemental impacts, wards, healing, smoke, arrows, bone darts, hearts and water effects. `cinematicArt.ts` cuts the cells, prepares shared elemental palettes and samples them smoothly; animation follows the fight clock.
- These materials replace the older Pixel Effects strips in the live combat loaders, including skill signatures, king's spells, statuses, death effects, combos and promotions. Earlier credits above describe the original assets, which remain in the repository and may still appear in other views. Character sprites, signature props, scenery and interface art retain their existing credits.

## Individual skill and spell artwork

- `src/art/fx/abilities/atlas-0.png` through `atlas-8.png`: original cinematic fantasy effect paintings generated with OpenAI image generation in October 2026 for the owner's explicit request for a different visual signature for every skill, ultimate and king's spell. The 129 named motifs and their source cells are recorded in `catalogue.json`: 90 hero skills/ultimates, 18 additional named enemy abilities and 21 royal spells. No third-party artwork was added for these paintings.
- `tools/fxlab/import-ability-art.py` prepares the shipping atlases from the original generated sources. The runtime isolates detached neighbouring fragments, feathers cell edges and prepares shared 128px materials. The original paintings remain unchanged; existing character, scenery and supporting effect credits still apply.
- `src/art/fx/abilities/atlas-11.png`: the five Mythics' skill 1 and ultimate leads, ten frames cut unchanged (cropped, centred and scaled) from the game's own painted spell sheets in `art-source/spell-fx/` (credited below under spell and movement effects) by `tools/mythics/ability-art.py`; no new artwork (docs/notes/fix-main-mythics.md).
- `src/art/fx/abilities/atlas-13.png` and `src/art/ult-show/mythic-*.webp`: the five Mythics' skill 2 and skill 3 paintings and their showcase props (the black sun, the star chart, the halo, the world tree, the clock of fate), each made by layering, scaling and recolouring two frames of the game's own painted spell sheets in `art-source/spell-fx/` (credited below under spell and movement effects) with `tools/mythics/finish-art.py`; nothing drawn in code and no new artwork (docs/notes/mythics-finish.md).


## Battle cliffside overlook

- `src/art/camp/overlook.png`: original pixel-art environment generated with OpenAI image generation in October 2026 for the owner-approved Battle Overlook concept. The painting includes the rocky command ledge, war table, valley, banners and distant shattered Calamity citadel. No characters or enemy soldiers are baked into the painting; the live party, army ranks and boss reuse the credited game sprite sheets. The campfire reuses the existing credited scenery asset. The environment is bundled into `game.js` for offline play.

- `src/art/camp/camp-war.png`, `camp-wild.png` and `camp-arcane.png`: original generated pixel-art landscape atlases (OpenAI image generation, October 2026) for the owner-requested army-dependent bases. Three equal horizontal scenes per atlas: orc siege camp, undead cemetery, snowy beast dens; wildwood stronghold, stone labyrinth, ogre clan camp; infernal fortress, yokai shrine, golem foundry. The renderer blends the appropriate landscape into the shared overlook and places existing credited enemy sprites around it. All three atlases are bundled for offline use.

## Grand Scenario scenery

The Grand Scenario prototype reuses the already credited camp gate and Knights watchtower sprites as scenic destination compounds, on the existing area tile/rock art. No new art pack files are introduced.

## Battle command ornament

- `src/art/ui/battle-crest.png`: original transparent crossed-sword, emerald lion shield and crimson ribbon ornament generated with OpenAI image generation in October 2026 for the owner-authorised battle UI pass. Other frames, ribbons and spell icons reuse the artwork credited above.

- **Four seductress redesigns** (`hero_res_kitsune`, `hero_res_gorgon`, `hero_res_illusionist`, `hero_res_time_witch`, and their `_back` PNGs): original artwork generated with OpenAI image generation in October 2026, following the owner-approved adult character concepts. Front/rear views and action poses are packed with `tools/seductress/pack.py`. Costume revisions keep the heroes’ existing identities and combat rules; the Illusionist’s decoys reuse her updated sheet.

## Player rulers (October 2026)

- `src/art/rulers/{sun_viper,frost_witch,ash_empress,rose_duchess,moon_oracle,iron_stag,storm_corsair,gilded_necromancer}.png`: original fantasy pixel character artwork generated with OpenAI image generation from the owner-approved roster and personality concepts (`docs/samples/ruler-roster-personalities.png`). Eight rulers, each with four frames for idle, walk, strike, cast, hurt, fall, seated idle and seated command. Tattoos, jewellery, personal objects and costumes follow those approved concepts. `tools/rulers/prepare.sh` and `bounds.mjs` mechanically slice and pad generated frames; `src/art/rulers/provenance.json` records the source files.
- `src/art/rulers/{ember_sovereign,starlit_empress}.png` (the two rulers sold in the Shop, COSMETICS): original art made for this game with
  ChatGPT image generation (round 2, the owner's PR #666), the same atlas layout; their Crown Terrace figures and domains
  (`src/art/crown-terrace/ruler-{ember_sovereign,starlit_empress}.webp`, `{ember_sovereign,starlit_empress}.webp`) and their thrones (the
  third row of `thrones.png`) likewise (PR #685, `art-source/cosmetics/`), placed by `tools/cosmetics/rulers.py`.
- `src/art/rulers/thrones.png`: original empty throne sprites generated with OpenAI image generation for the same eight rulers. The seat remains visible when a ruler stands to cast, recoils or falls in Last Stand. Source: `exec-4085424b-b2af-4831-8f90-7e91b12f2437.png` in the generation workspace; normalised to a four-by-two atlas.
- These replace the player's earlier Himeko Sutori king and three-frame seated king in the live castle, Last Stand and cinematics. Earlier entries above retain the provenance of those historical assets. Enemy kings retain their existing artwork and credits.

## Calamity altar sanctuary artwork

- `src/art/altar/patrons-atlas.webp`: original ornate dark-fantasy artwork generated with OpenAI image generation at the owner's explicit request for new altar assets. Includes Ember, Bastion and Echo altars and matching crests, a shared pedestal, and consecration/corruption seals. The atlas is unchanged apart from its conversion to WebP; `manifest.json` records measured display frames.
- `src/art/altar/sanctuary.webp`: original generated emerald, obsidian and gold sanctuary backdrop for the same screen. `provenance.json` records both retained generation sources. These images are bundled into the live altar screen for offline play. The earlier generated-asset prototype remains as design history.

## Calamity dungeon-floor encounter symbols

- `src/art/calmap-dungeon/encounters.webp`: original fantasy encounter symbols generated with OpenAI image generation for the owner's research-led Great Rift map revision. Nine motifs represent battle, elite, recruit, rest, merchant, treasure, altar, mystery and guardian rooms. The picture is unchanged apart from its conversion to WebP; `manifest.json` supplies rendering rectangles and `provenance.json` records the retained original. The live dungeon map reuses the game's previously credited floor/wall textures, torch strip and starter sprite. No King God Castle artwork was copied into the project.

- `src/art/calmap-dungeon/arrival-portal.webp`: original emerald-and-gold arrival portal generated with OpenAI image generation for the owner's explicit request that the portal bring heroes into the Calamity. Unmodified apart from its conversion to WebP; its source, size and the original PNG's checksum are recorded in `provenance.json`. It is bundled into the live map for offline play.

### Rift Sanctuary and destination worlds

Original generated illustrations for the approved Calamity portal-expedition direction: the emerald-and-obsidian sanctuary and six destination environments (Ashen Keep, Rootbound Shrine, Lost Caravan, Prism Vault, Hollow Court and Frostwatch). They are in `src/art/rift-sanctuary/`, converted to WebP (quality 86) from the unchanged PNGs; provenance and hashes are recorded alongside them. Equal SVG viewports select the destination atlas panels for cards, scenic encounter screens and battle backdrops. The live arenas reuse the credited Chronos isometric stone, terrain, vegetation, ruins, camps and light assets, and the original Calamity arrival portal. Hero sprites retain their existing pack credits.
- The living sanctuary (CALAMITY-HUB, `src/sanctuaryView.ts`) adds no new art: its rifts reuse the arrival portal above and the PVFX Foundry rift (`src/art/calmap/portal.png`), its mist the Cloudscape nebula (`src/art/calmap/nebula_2.png`) and its motes the sparkle strips in `src/art/fx/vfx/`, all credited where they were first copied in.

## Anime hero gallery

- Painted weapon repairs (November 2026): Peasant, Mercenary, Harpooner, Samurai Commander, Samurai and Ranger full scenes, plus Samurai and Samurai Commander transparent menu cutouts, edited from the game's existing original artwork with OpenAI image generation at the owner's request. Corrected rigid weapon geometry, grips, scabbard support and bowstring connections while retaining character designs and scenes. See `docs/notes/hero-weapon-fixes.md`.

- `src/art/heroes/*.webp`: 45 original anime hero scenes and 45 transparent menu cutouts generated with OpenAI image generation in October 2026 for the owner's hero overview request. Each full illustration has an individual pose and situation. Kitsune, Gorgon, Illusionist and Time Witch follow the owner's supplied redesign concept; the other heroes draw on their established game identities and colours.
- `tools/anime-heroes/catalogue.json` and `scenes.json` record the character directions and scene briefs. Generated production atlases are split into individual assets and transcoded for the offline gallery by `extract.cjs` and `pack.cjs`. Battle animation artwork and its existing credits remain separate.

- Fifteen heroes repainted for a more varied cast (Knight, Fire Wizard, Peasant, Paladin, Cleric, Ranger, Illusionist, Buccaneer, Time Witch, Queen Dragoon, Great Sage, Lightning Mage, Beastmaster, Lancer, Mercenary): original artwork generated with OpenAI image generation for the owner's heritage request (docs/notes/heritage-art-prompt.md), replacing their earlier scenes and cutouts; same file names and sizes.
- The twenty new heroes (docs/notes/twenty-heroes.md: the five Vampires and fifteen more, waiting to join the roster): their scenes, cutouts and awakened figures (`src/art/heroes/<id>.webp`, `<id>-portrait.webp` and `awakened-<id>.webp`): original artwork generated with OpenAI image generation for this game (PRs #345 to #349, from the prompts in docs/notes/twenty-heroes-art-prompts.md), except the Vampire Lord's and the Hemomancer's scenes, which the owner made on the branch `feat/twenty-heroes-vampire`. The sources are in `art-source/heroes-20/`; `node tools/anime-heroes/pack.cjs --from art-source/heroes-20` sizes them to the gallery's formats.
- The battle sprites of nine of the twenty (`src/art/units/hero_res_<id>.png` and `hero_res_<id>_back.png`, the Vampire Lord, Hemomancer, Nightstalker, Blood Gargoyle, Dhampir, War Drummer, Bell Warden, Falconer and Geomancer, joined to the roster in docs/notes/heroes-join.md): original front and back reference sheets generated with OpenAI image generation for this game (`art-source/heroes-20/sheets/<id>/`, and the Nightstalker's single frames in `art-source/heroes-20/sprites/`), cropped, scaled and packed into the game's sheet grid by `tools/heroes-20/pack-sheets.py`.
- The battle sprites of the other eleven of the twenty (`src/art/units/hero_res_<id>.png` and `hero_res_<id>_back.png`, the Banneret, Astral Sphinx, Mirage Dancer, Plague Doctor, Bombardier, Astrologer, Inquisitor, Seraph, Corsair Surgeon, Harpooner and Sea Reaver, joined to the roster in docs/notes/heroes-join-2.md): original front and back reference sheets generated with OpenAI image generation for this game (`art-source/heroes-20/sheets/<id>/`), cropped, scaled and packed into the game's sheet grid by `tools/heroes-20/pack-sheets.py`. Their tavern figures (`src/art/tavern/guests/<id>-activity.webp`, `-left` and `-right`) are their standing cutouts cropped and set on a 384 x 440 canvas by `tools/heroes-20/tavern-guests.py`, nothing repainted.
- The other eleven heroes' skill 1 and ultimate leads (`src/art/fx/abilities/atlas-12.png` and cells 10 to 15 of `atlas-11.png`): twenty-two frames cut unchanged (scaled to a cell) from the painted move sheets in `art-source/heroes-20/icons/` by `tools/heroes-20/import-ability-icons-2.py`.

## Heritage looks and complete sprite remakes

- The original heritage pass recoloured the Resonance hero sheets using `tools/heritage/recolour.py`; see `docs/notes/heritage-looks.md`. Those automatic repaints are now superseded by complete remakes.
- Cleric, Buccaneer, Fire Wizard, Illusionist, Time Witch, Peasant, Ranger, Queen Dragoon, Lightning Mage and Great Sage: original pixel artwork generated with OpenAI image generation in November 2026 for the owner-approved portrait-led sprite remake. Each has separate front/rear idle, eight-frame walk, attack, hurt, death and ability poses. Sources and the approved concept are retained in `art-source/hero-remakes/`; `tools/hero-remakes/pack.py` extracts complete figures and applies shared nearest-neighbour scaling and hard transparency. The new figures are drawn in their intended skin tones from the start. Their `src/art/units/*_{deep,brown,tan,olive}.png` files are exact compatibility copies of the new plain sheets, without further recolouring. Knight and Paladin retain their separately credited plain remakes. See `docs/notes/hero-sprite-remakes.md`.


## Last Stand ornate room artwork (`src/art/stand/ornate/`)

- Original castle environment artwork generated with OpenAI image generation at the owner's request to replace the earlier coarse room assets, following the approved Last Stand concept. Production source atlases are retained in `tools/stand/generated/ornate-{props,materials,garden}.png`.
- The new pieces are carved heraldic columns, Gothic stained glass, wooden bookcases, braziers, a tiered fountain, rose-covered arcades, reading desks, carved rubble, a compass medallion, limestone and courtyard paving, ashlar masonry, embroidered velvet, lawn, rose planters, trailing ivy and heraldic banners. `tools/stand/cut-ornate.py` extracts and downsamples them; `src/art/stand/ornate/provenance.json` records their sources.
- Last Stand uses the selected player's existing ruler atlas and throne from the Player rulers section above. These room assets do not replace any ruler, hero or enemy artwork. Earlier room-asset entries retain their historical provenance; the remaining well, lamps, stores, smoke and dust keep their existing credits.
## Illustrated loading screen

`src/art/loading/last-keep.webp`: original fantasy illustration generated with OpenAI image generation from the owner-approved moonlit keep concept, revised with a crowned king and his archer, paladin and fire wizard guard. Typography, mist, embers, beacon light and loading indicator are live HTML/CSS.

## Status effects (painted)

- The 11 sheets in `art-source/status-fx/`: original artwork generated for this game with OpenAI image generation.

## Awakened hero equipment (`src/art/awakened/`)

- Original pixel artwork generated with OpenAI image generation for the owner-approved legendary gear and compact hero form concepts. Forty-five collectible heroes and four supporting Werewolf/Druid forms have separately drawn front/rear animation views, mirrored for four facings. Mage eye glow is part of the artwork. The fifteen human identities follow the heritage brief and keep their people, palettes and class equipment in the upgraded forms.
- `tools/ascended/roster.json`, `heritage.json` and `sources.json` record the character/equipment briefs and source provenance. The originals remain in the ignored art workspace. `pack.cjs` crops, selects intact poses, applies hard alpha and scales nearest-neighbour without repainting the artwork. The corresponding `src/art/heroes/awakened-*.webp` menu cutouts are extracted from the emitted idle poses. See `docs/notes/ascended-hero-forms.md`.
- Rear battle attack redraws for Knight, Paladin and awakened Buccaneer were generated with OpenAI image generation using the existing game sprites as references. Sources are in `art-source/attack-redraw/`. `tools/attack-redraw/pack.py` fits the poses to the existing cells and applies the original plain equipment palettes to Knight and Paladin.

- Kwame's front and rear attack in-betweens were generated with OpenAI image generation from the existing Knight sprites. Raw strips are in `art-source/attack-redraw/`; `tools/attack-redraw/pack-inbetweens.py` fits them to the original grid and derives the plain equipment palette.

- The Archer, Fire Wizard, Samurai, Kunoichi, Paladin and Buccaneer basic-attack in-betweens were generated with OpenAI image generation from the existing battle sprites. Original strips and sheet mappings are in `art-source/hero-attack-inbetweens/`. `tools/attack-redraw/pack-hero-inbetweens.py` anchors and sizes each pose to its battle sheet.

- Expanded roster and transformation attack in-betweens use original OpenAI-generated pixel sprites based on the existing production frames. `art-source/hero-attack-inbetweens/sources.json` records each strip's battle sheets and `tools/attack-redraw/register-inbetweens.py` registers the packed art, sharing it across basic and alternate rows with identical neighboring poses.

- The last alternate attack in-betweens (Plague Doctor, Astrologer, Inquisitor, Seraph, Corsair Surgeon, Harpooner, Sea Reaver, Vael, Astrax, Ilyra, Orrun and Nyxara; the owner's PR #770, `art-source/hero-attack-inbetweens/`) and the Blood Gargoyle's rear-wing cels (the owner's PR #771, `art-source/vampire-rear-wings/`, laid into `hero_res_blood_gargoyle_back.png` with its strips by `tools/attack-redraw/pack-vampire-wings.py`): the owner's art, original work made for this game with AI image generation from the prompts in `docs/notes/hero-attack-inbetweens-art-prompts.md` and `docs/notes/vampire-rear-wings-art-prompts.md`. Fitted to the grid and cut only, never repainted. See `docs/notes/attack-animation-review.md`.

- The rear views drawn again and the side-on rears (REAR-AUDIT; the owner's PR #803, `art-source/rear-views/`, and Orrun's rear alternate in-betweens, `art-source/hero-attack-inbetweens/orrun-rear-alternate.png`): the owner's art, original work made for this game with AI image generation from the prompts in `docs/notes/rear-views-art-prompts.md` and `docs/notes/rear-audit-art-prompts.md`. 37 rear sheets: the Strigoi (both forms), the Corsair Surgeon (both), Astrax, the Inquisitor's walk 7 and 8 (both), the Barbarian, Dhampir, Kunoichi, Arc Blade, Astral Sphinx, Knight, Werewolf, Demon Swordsman, Vampire Lord and Dread Pirate (both forms each), the Werewolf's red look, the Rifle Bot, the Reaper, the Archer, and the awakened Buccaneer, Mercenary, Lancer, Plague Doctor, Time Witch and Banneret. Laid into the sheets by `tools/rear-audit/pack.py` (and the base Strigoi's with #771's by `tools/attack-redraw/pack-vampire-wings.py`): each set scaled as one, nearest neighbour, to its sheet's body height about its feet, never repainted. See `docs/notes/rear-art.md`.

## Spell and movement effects (painted)

- Spell and movement effects (`src/art/fx/spells/`): original painted effects made with AI image generation for this game, all seven sessions of the brief (131 sheets): sessions A (the movement toolkit) and C (healers and revives) with OpenAI image generation, whose unchanged generations are retained in `art-source/spell-fx/originals/`; sessions B, D, E, F and G (auras, casters, martial and monster moves, the other moves and spells) with another AI image-generation tool. The source sheets are in `art-source/spell-fx/<session>/`; `tools/spell-fx/import-spell-art.py` packs one atlas a session, `src/art/fx/spells/<session>.webp`, with the small frame fixes listed in `tools/spell-fx/spell-fixes.json` (`docs/notes/spell-art.md`, `docs/notes/spell-art-bde.md`).
- The Vampires' session (`src/art/fx/spells/v-vampire.webp`, the eight sheets in `art-source/spell-fx/v-vampire/`, copied from `art-source/heroes-20/fx/`): original painted effects made on the owner's branch `feat/twenty-heroes-vampire`, cleaned of their box edges with OpenAI image generation (PR #344). Packed by the same importer; the Sanguine Lance sheet is left out until it has its sixth frames (docs/notes/twenty-heroes.md).
- **The Calamity's battle zones** (`src/art/calzones/`, CAL-ZONES): the skull totem's six frames (`totem.png`, the first row of `Animation4.png`) and the crystal shards (`shards.png`, `Crystal_shadow1_3`, `Crystal_shadow2_3`) from the Craftpix **Free Undead Tileset Top-Down Pixel Art**; the crystal cluster (`crystal.png`, `Blue-green_crystal_light_shadow1`, turned grey so each world tints it), the gargoyle statue (`gargoyle.png`, `caveman_statue_light_shadow1`) and the summoning circle (`circle.png`, `magic_circle_dark_shadow`) from the Craftpix **Free Top-Down Pixel Art Cave Objects**; the hanging chain (`chain.png`) from the Craftpix **Free Underwater World 2D Game Objects**; the banner (`banner.png`, Banner 03) from the Craftpix **Free Medieval Field Work 2D Tileset for Platformer**; the coffins and candles (`decor.png`, Decor0 and Decor1, both frames) and the bats (`bats.png`, Avian0 and Avian1) from the **DawnLike** tileset by DragonDePlatino (CC-BY 4.0); the runes (`rune-crystal.png`, `rune-blood.png`, `rune-poison.png`, `rune-moon.png`, the slow rune sheets) from **5000 Pixel Effects**. The pillars are the Last Stand hall's pilaster and the braziers, statues, bones and rubble the army road's atlas, both credited above. Craftpix free licence: https://craftpix.net/file-licenses/

## Ultimate showcases (`src/art/ult-show/`)

- The showcases' painted poses and props (ULT-SHOW: the Samurai's iaido crouch and sheathe, the Barbarian in mid-air, the Beastmaster's horn, Ayame's kneeling finish, the Lancer's gallop, the Minotaur's charge, the Ninja Monk's flurry, the Arc Blade's six lightning frames; the Buccaneer's die (rolling and its six faces) and grappling hook, the Dread Pirate's ghost ship, the Gunslinger's noon clock, the Time Witch's ground clock, the Siege Bot's reticle, the Wizard's meteor, the Werewolf's moon, the Satyr's music notes, the Kitsune's little fox, the Demon Swordsman's hellfire chains and the Priestess's holy light): original artwork generated for this game with OpenAI image generation (branch `art/ult-showcase`, PR #332). The sources are in `art-source/ult-showcase/`; `tools/ult-show/cut_art.py` trims them and brings them down to the game's size as webp, bundled into game.js for offline play. See `docs/notes/ult-showcase-design.md`.
- **Castle room buildings and room icons** (`src/art/castle/smithy.png`, `watchtower_grand.png`, `hall_of_legends.png`, and `src/art/rooms/*.webp`, from `art-source/castle/`, PR #330): original art made for this game with an image model: the Smithy, the grand Watchtower and the Hall of Legends, and the icons of the castle's rooms. Halved and cut by `tools/castle/import-room-art.py`. See `docs/notes/int-330.md`.
- **The Drill Yard and its room icons** (`src/art/castle/drill_yard.png`, `src/art/rooms/drill-blooded.webp`, `drill-veteran.webp`, from
  `art-source/drill-yard/`, PR #477): the owner's paintings, original art generated with OpenAI image generation from the prompts in
  `docs/notes/assault-3-art-prompts.md`: the Drill Yard's building, and the Blooded Drill's and Veteran Drill's icons. Trimmed and cut by
  `tools/castle/import-room-art.py`.
- **Relic icons** (`src/art/relics/*.webp`, from the paintings in `art-source/relics/raw/`, PR #341): original art made for this game with an image model: one painting for each of the 48 relics. Trimmed and sized by `tools/relics/import-relic-icons.py`; loaded by URL and cached for offline play (`build.mjs`). See `docs/notes/int-341.md` and `docs/notes/relics-redesign.md`.

## Nemesis War and tactic art (`src/art/expansion/`, `src/art/ui/tactics/`, from `art-source/expansion/` and `art-source/ui/tactics/`, PRs #399 and #400)

- **Rank badges, Council medallion, duel banner and the two taunt banners**, and the **tactic icons** (Advance, Hold, Charge): original commissioned art for this project. The sheets were cut and sized with ImageMagick (see `docs/notes/art-in.md`) and are bundled into game.js (the tactic icons are served as files and cached by the service worker).

## Painted combat HUD (`src/art/ui/combat-*.png`)

- Original brass-and-leather panel, spell socket, ruby heart, portrait frame, skill inset and twelve skill icons generated for this game with OpenAI image generation. Sources: `art-source/ui/painted-combat/`. Runtime assets are trimmed and resized from the sources with ImageMagick; dynamic labels, meters and cooldowns are rendered by the game.

- **Crimson combat panel** (`src/art/ui/combat-crimson.png`): original generated oxblood-leather variant of the painted combat panel, used for boss signature bands and defeat headings. Source: `art-source/ui/painted-combat/crimson-source.png`; resized by the same import script and precached by the existing UI asset build loop.

- **Expanded painted combat motifs** (`src/art/ui/combat-icon-*.png`): the martial, magic, utility and special sheets in `art-source/ui/painted-combat/` are original artwork generated for this game with OpenAI image generation. `tools/painted-combat/icons.mjs` slices the four regular sheets and normalises their icons; the initial twelve motifs are normalised by the existing import script. The same credited motifs are shared by related skills, king spells, deployment controls and battle synergy badges. Existing painted school emblems, War Horn art and repair artwork retain their earlier credits.

## Equipment painting completion

- The remaining 69 equipment paintings (Bladed Fan, 26 footwear pieces, 24 belts and 18 accessories) are original artwork generated with OpenAI image generation for the owner-approved equipment style. Sources are retained in `art-source/gear/completion/` with their item mapping; individual icons are in `art-source/gear/off/`, `feet/`, `belt/` and `acc/`. `tools/gear/cut-completion.py` crops, centres and downsamples the paintings, and the existing gear importer cleans and packs them into the offline-cached gear atlases. No third-party source art was used for this batch.

- Enemy motion proposal only (`docs/samples/enemy-animation-proposal/`): an OpenAI-generated pose study using the already credited Orc Grunt sprite as reference. It is not included in the game build and does not replace the original pack credit.

## Enemy idle and recoil expansion

- Nine existing enemy sheets (`src/art/units/hk_orc_grunt.png`, `hk_orc_archer.png`, `hk_orc_brute.png`, `hk_orc_warlord.png`, `hk_demon.png`, `hk_demon_lord.png`, `hk_imp.png`, `hk_ogre.png`, `hk_ogre_horned.png`) have owner-approved idle and hurt pose extensions generated with OpenAI image generation, using their original credited sprites as references. Original pack credits remain in force. Original walk, attack and death pixels are preserved. Originals, reference crops and generated clips are retained in `art-source/enemy-motion/`. `tools/enemy-motion/pack.py` cuts the clips, applies the original palettes and packs them with nearest-neighbour sampling and hard alpha.

## Art finishing pass

- Traveller portraits (the Pilgrim, Deserter and Cartographer), four oath pennants, provisions sack, seven empty equipment-slot paintings and armoury backing (`src/art/finishing/`): original artwork generated with OpenAI image generation in the owner's approved painted style. Source sheets and mappings are retained in `art-source/finishing-pass/`.
- Three existing treant summon sheets (`src/art/units/cls_treant*.png`): owner-approved hurt pose extensions generated using the original credited sprites as references. All original idle, walk, attack and death pixels are preserved; original pack credits remain in force. The original sheets (`art-source/finishing-pass/treant-originals/`) are deleted (ROUND2-CLEANUP): `cls_treant.png` is the round-2 art now.
- Painted flame, smoke and electrical motion (`src/art/finishing/spell-motion.webp`): six generated drawing frames per material, referenced from the game's existing painted materials. `tools/art-finish/pack.py` cuts and packs all finishing-pass assets. New menu art and the motion atlas are bundled for offline play.

## Painted quest-giver portraits

- Fifteen original quest-giver portraits generated with OpenAI image generation in the owner-approved painted style: Oswy Carne, Mother Teal, Pim Ashby, Maren Fold, Sorrel Vane, Old Maud, Brannock, Edda Coalbrook, Sexton Pell, Ottilie Marsh, Kiku, Master Fenwick, Hesper Tock, Wren Halloway and Ivy Penhallow. Sources and approved concept are retained in `art-source/quest-givers/`; `tools/quest-givers/import.py` crops and downsamples their quest portraits. Existing painted Gwen artwork served as the initial style reference. Original LPC sprite and world-art credits remain in force.

## Painted boss trophy wall

- Eighteen mounted boss keepsakes and the empty locked trophy plaque (`src/art/trophies/`) are original artwork generated with OpenAI image generation in the owner-approved oak-and-brass painted style. Sources and approved proposal are retained in `art-source/trophies/`; `tools/trophies/import.py` crops and downsamples the sheets. Trophy subjects follow the game's existing boss defeat stories. Images are bundled for offline play.

## Council symbols and Lost Techniques manuscript

- The Lost Techniques manuscript (`src/art/quests/lost-face.png`) is original artwork generated with OpenAI image generation, retained in `art-source/council-manuscript/manuscript.png` and approved by the owner.
- Council news symbols and War Trophy token (`src/art/council/`) are unchanged crops from the previously credited `art-source/expansion/nemesis-icons.png`. Existing commissioned rank insignia and painted Book of Names / war drum are reused with their original credits. `tools/council-art/import.py` reproduces the imports. New imports are bundled for offline play.

## Council backdrops and Nemesis traits

- Twelve Nemesis trait symbols (`src/art/dynasty/trait-*.png`) and the Council backdrops (`src/art/dynasty/council-*.webp`) reuse the already credited source artwork in `art-source/expansion/`. `tools/dynasty-art/import.py` downsamples the backdrops; original source art remains unchanged. All are bundled for offline play. (REMOVE-DYNASTY: the House, heirloom, season and fate symbols and the Houses' backdrop left the game with the Dynasties; their sources stay in `art-source/`.)

## Quest complete (UI-ART-WIRE)

- **The Quest complete card's paintings** (`src/art/ui/quest-complete/seal.webp`, `keepsake.webp`, `hero-joins.webp`): the wax seal on its
  ribbon over the card's head, a keepsake on its nail and the hooded stranger in a doorway for a hero joining: original art made for this game
  with OpenAI image generation from the prompts in `docs/notes/quest-complete-art-prompts.md` (`art/quest-complete`, sources in
  `art-source/quest-complete/`). `tools/quest-complete/import-art.py` trims and downscales them, never repainted. Bundled into game.js for
  offline play (docs/notes/ui-art-wire.md).

## Duel show (UI-ART-WIRE)

- **The duel's tug-of-war bar** (`src/art/duel/bar-frame.webp`, `bar-fill-green.webp`, `bar-fill-red.webp`, `bar-knot.webp`, `bar-flare.webp`): original art
  made for this game with OpenAI image generation from the prompt in `docs/notes/duel-show-art-prompts.md` (`art/duel-show`, sources in
  `art-source/duel-show/`). `tools/duel-show/import-art.py` keeps each at its painted size (the fills cropped of their clear rim and faded
  last columns so they tile), never repainted. Bundled into game.js for offline play (docs/notes/ui-art-wire.md).

## Expansion art 2 (PR #464: `src/art/council/`, `src/art/dynasty/`, `src/art/expansion/`)

- The owner's repaints of `art-source/expansion/nemesis-icons.png` (twelve traits, ten Council events, the News icons and the War Trophy),
  `frames.png` (three scarred portrait frames) and the Council backdrop: original art generated with OpenAI image generation from the prompts in `docs/notes/expansion-2-art-prompts.md`.
  `tools/art-wire-5/import-expansion.py` trims each symbol and brings it down to the size the game draws (`src/art/council/`, `src/art/dynasty/`,
  `src/art/expansion/scar-*.png`); `tools/dynasty-art/import.py` downsamples the backdrops. All are bundled
  into game.js for offline play (docs/notes/art-wire-5.md).
- The Council's hall after the War's end (`art-source/expansion/council-fallen-backdrop.png`, from `art/assault-war-end`): the owner's painting of
  the same chamber with its seats burning, original art generated with OpenAI image generation from the prompt in
  `docs/notes/assault-5-art-prompts.md`. `tools/dynasty-art/import.py` downsamples it beside the Council backdrop
  (`src/art/dynasty/council-fallen-backdrop.webp`), bundled into game.js (docs/notes/art-wire-9.md).
- The duel's ring of standing stones (`duel-ring.png`): original art generated with OpenAI image generation from the prompts in
  `docs/notes/expansion-2-art-prompts.md`. `tools/expansion/duel-ring.py` cuts the ring into its twenty stones and shrinks them to the board
  (`src/art/duel/ring-stones.png` and `.json`), bundled into game.js for offline play (docs/notes/tavern-25.md). (REMOVE-DYNASTY: the
  Elders' table, `src/art/tavern/elders-table.png`, left the game with the Dynasties.)

### Painted tavern hearth

The tavern background (`src/art/ui/tavern-hearth.png`) is original AI-generated artwork made with OpenAI image generation for this game. Sources: `art-source/tavern/hearth-source.png` (first study) and `art-source/tavern/cozy-room-source.png` (current seated scene). Heroes remain the existing credited character illustrations; panel, button, portrait and service icons reuse the shared painted combat UI assets.

The cozy seated tavern extension adds 108 original OpenAI-generated resting hero illustrations (two poses for each of the 54 existing hero identities), an empty cozy room painting and two shared table props. Sources, approved studies and corrected transparency/identity variants are retained in `art-source/tavern/`. These paintings reference the existing credited hero designs; they do not replace the battle sprites or roster portraits. `tools/tavern/pack.py` imports padded transparent WebP cutouts into `src/art/tavern/guests/`; all are precached for offline use.

### Five Mythic heroes

Vael, Astrax, Ilyra, Orrun and Nyxara are original character designs and artwork generated with OpenAI image generation for this game. Painted portraits (`src/art/heroes/{vael,astrax,ilyra,orrun,nyxara}*.webp`), ten pixel battle sheets (`src/art/units/mythic_*.png`) and ten resting tavern cutouts (`src/art/tavern/guests/{vael,astrax,ilyra,orrun,nyxara}-*.webp`) retain their sources under `art-source/mythics/`. The battle sprites reference the game's existing hero-remake lineup for its pixel style, proportions, shading and paired facings; the tavern paintings reference the existing credited seated knight. `tools/mythics/pack.py` packages complete drawn poses using the existing hero extraction workflow, shared nearest-neighbour scale and alpha extraction, without recolouring or inventing animation frames. Mythic skill icons and effects reuse the game's existing credited painted motifs and signatures. All runtime assets are included in offline caching.

The five awakened paintings (`src/art/heroes/awakened-{vael,astrax,ilyra,orrun,nyxara}.webp`, from `art-source/mythics/awakened/`) and the five ultimate showcase poses (`src/art/ult-show/mythic-pose-*.webp`, from `art-source/mythics/poses/`, pixel art facing right) are original art made for this project with AI image generation, from the base paintings and battle sprites as references; they are converted to webp and bundled or listed for offline play (docs/notes/mythic-art-in.md).

## Living tavern illustrations

OpenAI image generation: natural tavern room, Gwen Tallow, rustic games/supper tables and individual off-duty activity illustrations for all 54 heroes. Generated against the existing credited hero identities and owner-approved tavern concept. Original sources, briefs and packing metadata: `art-source/tavern/living/`; runtime cutouts: `src/art/tavern/guests/*-activity.webp` and `living-*.webp`. These replace the uniform armchair composition on the Heroes page.

## Remaining Nemesis trait symbols

- Eleven original OpenAI-generated gothic game symbols (`src/art/nemesis-traits/`) complete the modelled trait set: Fireproof, Rime-hardened, Venom-blooded, Thick-hided, Grounded, Fearless, four Banes and Elusive (a twelfth, the Legend-slayer's, left the game with the Dynasties). The owner approved the three-symbol style proposal against the existing commissioned icons. Sources and the unused hazy take are retained in `art-source/nemesis-traits/`. `tools/nemesis-trait-art/import.py` normalises footprints, hard alpha and palette, with nearest-neighbour packing. Original trait artwork retains its existing credits.

## Painted road encounter vignettes

- Eight original paintings generated with OpenAI image generation in the owner-approved road-scene style: wounded scout, Pale Lady shrine, deserters at a fire, bone-dice countess, wandering healer, crossroads forge, crown in the reeds and refugee caravan (`src/art/road-encounters/`). Sources and approved proposal are retained in `art-source/road-encounters/`; `tools/road-art/import.py` crops and downsamples the panels. Images are bundled for offline play.

## Calamity herald portraits

- Six original OpenAI-generated painted herald portraits and face crops (`src/art/heralds/`) were made from the currently credited battle sprite references and owner-approved three-portrait proposal. Sources, reference crops and mapping are retained in `art-source/herald-portraits/`; `tools/herald-art/import.py` reproduces the exports. Original sprite and pack credits remain in force. No battle sprites were replaced. Paintings are bundled for offline play.

## The Assault's Bloodtusk Hold (`src/art/assault/orc/`)

- The owner's thirteen Orc sheets (`art-source/assault/orc/orc-01` to `orc-13`: the palisade and its gates, the Iron Gate and the towers, the cliff and
  wall faces, the ground textures and their transitions, the keep and the throne, the wall's dressing and stairs, the war camp and its props, the siege
  works and ruins, the river pieces, the ground decals), original art generated with OpenAI image generation from the prompts in the art plan
  (`docs/notes/assault-art-plan.md`). `tools/assault/cut-sheets.py` cuts them: the standing pieces trimmed and halved by a 2x2 box average, the ground
  textures made seamless, the transitions, decals and faces reduced. The South and North Gates (`orc-02`), the Iron Gate and its towers (`orc-03`),
  the keep (`orc-07`) and the decals (`orc-13`) are the owner's repaints of PR #463 (docs/notes/art-wire-5.md).
- Beside them, about sixty single pieces of Chronos Settlement's isometric kits (`hpatter9/little-town`, `src/renderer/art/iso/kits/`: Orcs, Dwarves,
  Liches, Moonpack, Knights and the wild flair), halved the same way and packed into the same atlas (`sprites.webp`, listed in
  `src/render/assaultOrcAtlas.ts`). Chronos credits the kits as drawn with ChatGPT's image generation from prompts written for that game.

## The Assault's Barrow Necropolis (`src/art/assault/undead/`)

- The owner's painted sheets, all thirteen, from the prompts in `docs/notes/assault-4-barrow-necropolis-art-prompts.md` (PR #476: original art
  generated with OpenAI image generation): `art-source/assault/undead/und-01-railings.png` to `und-13-decals.png` (the railings, the gates, the Bone
  Gate, the wall faces, the ground and its transitions, the keep, the wall's dressing, the landmarks, the props, the ruins and siege works, the lake
  and the decals), cut by `tools/assault/cut-sheets.py undead` (docs/notes/art-wire-7.md).
- Beside them, single pieces of Chronos Settlement's isometric kits (`hpatter9/little-town`, `src/renderer/art/iso/kits/`), above all the Liches and
  Blood Court kits (the bone wall, iron fence, gatehouse, chapel, mausoleum, crypt, watchtowers, coffins, gravestones, bone pit, skull pile, witch fire,
  lantern posts, braziers, dead oaks and pines, the stone bridge), and the wild flair, halved the same way and packed into its atlas (listed in
  `src/render/assaultUndeadAtlas.ts`). The Grave Wraith of its crypt pens is the Reaper's wraith's sheet (`hk_ghost`), credited above.

## The Assault's Howling Den (`src/art/assault/beasts/`)

- The owner's painted sheets, all thirteen, from the prompts in `docs/notes/assault-4-howling-den-art-prompts.md` (PR #487: original art generated
  with OpenAI image generation): `art-source/assault/beasts/bst-01-log-walls.png` to `bst-13-decals.png` (the log walls, the gates, the Antler Gate,
  the wall faces, the ground and its transitions, the great den, the wall's dressing, the landmarks, the props, the ruins and siege works, the gorge
  and the decals), cut by `tools/assault/cut-sheets.py beasts` (docs/notes/art-wire-7.md).
- Beside them, single pieces of Chronos Settlement's Moonpack kit (`hpatter9/little-town`, `src/renderer/art/iso/kits/moonpack/`: the log walls, bone
  fence and gate, longhouse, cottage, tavern, lookout tower, howling stone, shrine, torch post, skull signpost, bonfire, pelt stall, sled, granary,
  hide bundles, barrels, stockpile, woodpile, well, rope bridge, cave den, pines, bushes and rocks), and the wild flair, halved the same way and packed
  into its atlas (listed in `src/render/assaultBeastsAtlas.ts`). Its fighters are the Beast Packs' werewolves and the Orc hold's war-wolves, credited
  above.

## The Assault's Elder Root (`src/art/assault/wildwood/`)

- The owner's painted sheets, all thirteen, from the prompts in `docs/notes/assault-4-elder-root-art-prompts.md` (PR #475: original art generated
  with OpenAI image generation): `art-source/assault/wildwood/wld-01-thorn-hedge.png` to `wld-13-decals.png` (the thorn hedge, the gates, the
  Heartwood Gate, the wall faces, the ground and its transitions, the Elder Root itself as the keep, the wall's dressing, the landmarks, the props,
  the ruins and siege works, the mire and the decals), cut by `tools/assault/cut-sheets.py wildwood` (docs/notes/art-wire-7.md).
- Beside them, single pieces of Chronos Settlement's Druids and Fae kits (`hpatter9/little-town`, `src/renderer/art/iso/kits/druids/` and `fae/`:
  the hedge walls, wattle fence, tree gate, longhouse, cottage, tavern, workshop, watch platform, spiral watchtower, stone circle, shrine, mushroom
  lantern, totem signpost, campfire, market stall, cart, granary, clay pots, hay bales, honey jars, stockpile, log pile, well, baskets, root bridge,
  lantern post, great oak, birches, berry bush, mossy and crystal rocks, weeping willow and glow bush), and the wild
  flair, halved the same way and packed into its atlas (listed in `src/render/assaultWildwoodAtlas.ts`). Its fighters are the Wildwood's satyrs and
  forest lords and the Orc hold's war-wolves, credited above.

## The Assault's Heart of the Maze (`src/art/assault/labyrinth/`)

- The owner's painted sheets, all fourteen, from the prompts in `docs/notes/assault-4-heart-of-the-maze-art-prompts.md` (PR #485: original art
  generated with OpenAI image generation): `art-source/assault/labyrinth/lab-01-ring-wall.png` to `lab-14-maze-walls.png` (the ring wall, the gates,
  the Bronze Gate, the wall faces, the ground and its transitions, the Bull Temple, the wall's dressing, the landmarks, the props, the ruins and
  siege works, the canal, the decals and the maze's walls), cut by `tools/assault/cut-sheets.py labyrinth` (docs/notes/art-wire-7.md).
- Beside them, single pieces of Chronos Settlement's Knights and Nomads kits (`hpatter9/little-town`, `src/renderer/art/iso/kits/knights/` and
  `nomads/`: the stone walls, gatehouse, barracks, granary, workshop, watchtower, cart, barrels, hay bales, crates, woodpile, well, stone bridge, lamp
  post, oak, bush and rocks; the rope fence, cottage, horse corral, scaffold tower, shrine, tassel lantern, standard, campfire, carpet stall, granary,
  water skins, chests, stockpile, acacia, dead shrub, tumbleweed and red rocks), and the wild flair, halved the same way and packed into its atlas
  (listed in `src/render/assaultLabyrinthAtlas.ts`). Its fighters are the Labyrinth's minotaurs and gorgons and the Orc hold's war-wolves, credited
  above.

## The Assault's Bonefire Crag (`src/art/assault/ogres/`)

- The owner's painted sheets, all thirteen, from the prompts in `docs/notes/assault-4-bonefire-crag-art-prompts.md` (`art/assault-ogres`: original
  art generated with OpenAI image generation): `art-source/assault/ogres/ogr-01-tusk-wall.png` to `ogr-13-decals.png` (the tusk wall, the gates, the Skull Gate, the faces, the ground and its transitions, the Hall of Tusks, the wall's dressing, the bonefires and landmarks, the props, the clan's tents and ruins, the torrent and the decals), cut by `tools/assault/cut-sheets.py ogres`
  (docs/notes/art-wire-9.md, art-wire-10.md, art-wire-11.md). Our siege works and our camp's tents at the Landing keep the Orc sheets' own.
- Beside them, single pieces of Chronos Settlement's Orcs and Dwarves kits (`hpatter9/little-town`, `src/renderer/art/iso/kits/orcs/` and `dwarves/`:
  the Orcs kit's pieces as Bloodtusk Hold has them, and the Dwarves' stone walls, cliff gate, chain fence, great hall, cottage, forge, forge fire,
  watchtower, shrine, brazier, granary, stockpile, stone bridge, boulders, rocks, dead pine, rubble and crates), two Moonpack pines, and the wild
  flair, halved the same way and packed into its atlas (listed in `src/render/assaultOgresAtlas.ts`). Its fighters are the Ogre Clans' ogres, brutes
  and bosses and the Orc hold's war-wolves, credited above.

## The Assault's Brimstone Gate (`src/art/assault/infernal/`)

- The owner's painted sheets, all thirteen, from the prompts in `docs/notes/assault-4-brimstone-gate-art-prompts.md` (`art/assault-infernal`: original
  art generated with OpenAI image generation): `art-source/assault/infernal/inf-01-spike-wall.png` to `inf-13-decals.png` (the spiked wall, the gates, the Infernal Gate, the faces, the ground and its transitions, the Demon Spire, the wall's dressing, the fire circles and landmarks, the props, the host's tents and ruins, the lava river and the decals), cut by `tools/assault/cut-sheets.py infernal`
  (docs/notes/art-wire-9.md, art-wire-10.md, art-wire-11.md). Our siege works and our camp's tents at the Landing keep the Orc sheets' own.
- Beside them, single pieces of Chronos Settlement's Blood Court and Dwarves kits (`hpatter9/little-town`, `src/renderer/art/iso/kits/bloodcourt/`
  and `dwarves/`: the stone walls, iron fence, gatehouse, longhouse, cottage, workshop, blood farm, watchtower, crypt, lantern post, banner, market
  stall, carriage, granary, barrels, coffins, stockpile, dead woodpile, well, stone bridge, brazier, dead oak, thorn bush and rocks; the Dwarves'
  forge, forge fire, watchtower, dead pine, boulders, rocks, coal heap and ore pile), and the wild flair, halved the same way and packed into its
  atlas (listed in `src/render/assaultInfernalAtlas.ts`). Its fighters are the Infernal Host's imps, demons and bosses and the Orc hold's war-wolves,
  credited above.

## The Assault's Moonlit Shrine (`src/art/assault/yokai/`)

- The owner's painted sheets, all thirteen, from the prompts in `docs/notes/assault-4-moonlit-shrine-art-prompts.md` (`art/assault-yokai`: original
  art generated with OpenAI image generation): `art-source/assault/yokai/yok-01-tiled-wall.png` to `yok-13-decals.png` (the tiled wall, the gates,
  the Moon Gate, the wall faces, the ground and its transitions, the Shrine of the Moon, the wall's dressing, the drums and landmarks, the props,
  the tents and ruins, the pond and the decals), cut by `tools/assault/cut-sheets.py yokai` (docs/notes/art-wire-7.md, art-wire-9.md,
  art-wire-10.md). Our siege works and our camp's tents at the Landing keep the Orc sheets' own.
- Beside them, single pieces of Chronos Settlement's Fae and Liches kits (`hpatter9/little-town`, `src/renderer/art/iso/kits/fae/` and `liches/`: the
  rose hedges, twig fence, flower arch gate, longhouse, cottage, tavern, workshop, firefly pen, mushroom patch, spiral watchtower, fairy ring, shrine,
  light lantern post, ribbon signpost, blue campfire, silk stall, shell cart, granary, honey jars, flower bales, stockpile, woodpile, well, baskets,
  root bridge, silver birch, weeping willow, glow bush and crystal rocks; the Liches' watchtower, barrels, lantern post, dead pine, rocks and coffin
  stack), and the wild flair, halved the same way and packed into its atlas (listed in `src/render/assaultYokaiAtlas.ts`). Its fighters are the Yokai
  Night Parade's foxes, witches, tengu and bosses, credited above.

## The Assault's Iron Foundry (`src/art/assault/golems/`)

- The owner's painted sheets, all thirteen, from the prompts in `docs/notes/assault-4-iron-foundry-art-prompts.md` (`art/assault-golems`: original
  art generated with OpenAI image generation): `art-source/assault/golems/gol-01-iron-wall.png` to `gol-13-decals.png` (the iron wall, the gates, the Furnace Gate, the faces, the ground and its transitions, the Great Foundry, the wall's dressing, the steam hammers and landmarks, the props, the sheds and ruins, the sluice and the decals), cut by `tools/assault/cut-sheets.py golems`
  (docs/notes/art-wire-9.md, art-wire-10.md, art-wire-11.md). Our siege works and our camp's tents at the Landing keep the Orc sheets' own.
- Beside them, single pieces of Chronos Settlement's Dwarves and Machines kits (`hpatter9/little-town`, `src/renderer/art/iso/kits/dwarves/` and
  `machines/`: the Dwarves' chain fence, great hall, cottage, forge, forge fire, quarry, watchtower, shrine, brazier, signpost, anvil stall, ore cart,
  granary, coal heap, stockpile, well, crates, dead pine, boulders, rocks, crystals and rubble; the Machines' iron walls, piston gate, workshop, coil
  stack, oil drums, metal crates, scrap pile, girder bridge, iron tree, dead tree, cable bush and ore rocks), and the wild flair, halved the same way
  and packed into its atlas (listed in `src/render/assaultGolemsAtlas.ts`). Its fighters are the Golem Forge's golems and bosses, credited above.

### Painted Spells study

- `src/art/ui/spells-study.png` and `src/art/ui/spells-parchment.png`: original candlelit arcane study painting and botanical parchment material generated with OpenAI image generation for the owner-approved Spells screen refresh. Source and approved concept retained in `art-source/spells-screen/`. The painting contains no game controls; the interface and spell rules are live. Existing painted spell motifs and standard combat/menu frames retain their credits above.

### Painted buttons

- `src/art/ui/buttons/` (139 WebP files: 136 from the nine sheets in `art-source/ui/buttons/`, the owner's art PR #468; the Auto ultimates button off and lit, `auto-ult.webp` and `auto-ult-lit.webp`, from `art-source/ui/buttons/auto-ult*.png` on `art/battle-polish`; and the red count seal, `badge-count-red.webp`, the Council's number on the Battle tab, from `art-source/ui/buttons/badge-count-red.png` on `art/ui-extras`; all cut by the same `tools/painted-buttons/cut.py`): original brass medallion, glyph and plate artwork painted for this game by the owner with ChatGPT image generation, matched to the painted tactic medallions and the ornate menus. Cut, trimmed and sized by `tools/painted-buttons/cut.py`; loaded by URL and cached for offline play (`build.mjs`). See `docs/notes/painted-buttons.md`.

- Royal hall background (`art-source/castle-remake/throne-hall.png`): generated with ChatGPT for this game from the owner-approved stone hall direction; packed by `tools/castle-remake/cut.py`. Live ruler, guards and Duchess retain their existing artwork and credits.

- Castle building scene thumbnails (`art-source/castle-tab-renewal/building-scenes.png`): generated with ChatGPT for the approved Castle tab design; twelve scenic tiles packed by `tools/castle-tab-renewal/pack.py`, including all eleven sites and the construction scene.

### Bloodtusk warcamp finishing art

- `art-source/assault/orc/orc-camp-workers.png` and `orc-warcamp-details.png`: original artwork generated with OpenAI image generation for the owner-approved Bloodtusk art correction. Dedicated smith, woodcutter and butcher poses; four intact weathered palisades; unfinished siege engine; low shale, root, foundation and doorstep details. Trimmed/scaled and appended to `src/art/assault/orc/sprites.webp` by `tools/assault/pack-warcamp.py`. Existing fort damage states and all reused artwork retain their credits above.

- `art-source/assault/orc/orc-timber-gates.png` and `orc-structure-fittings.png`: original timber gate damage states, compact chief's longhouse, corner post/stump and low earth/sill/threshold fittings generated with OpenAI image generation for the approved Bloodtusk structure correction. The fittings sheet received a transparency cleanup with the same image tool. Cut and anchored by `tools/assault/pack-warcamp.py` into the existing cached orc atlas.

- Shattered Crown loading poster: original generated artwork directed for Legends of the Last Keep; source `art-source/loading/shattered-crown.png`, runtime `src/art/loading/shattered-crown.webp`.

- Living ground loops (`art-source/fx-alive/ground-loops.png`, runtime `src/art/fx/alive/atlas.png`): original artwork painted for this game by the owner with ChatGPT image generation from the FX-ALIVE prompt (`docs/notes/fx-alive-art-prompts.md`): eight elements' eight-frame tile loops. Cut by `tools/fx-alive/cut.py`; drawn as the moving edge of a marked patch by `src/render/fx.ts` (`docs/notes/fx-alive-art.md`). (BLENDER-FX has since removed the runtime atlas: the ground loops are Blender-rendered now; the painted source is kept.)

- Borderless living ground fills and seamless duel bar fills (REPAINTS-2, `art-source/fx-alive/ground-fill-loops.png`, runtime `src/art/fx/alive/fill.png`; `art-source/duel-show/duel-bar-fill-green.png` and `-red.png`, runtime `src/art/duel/bar-fill-*.webp`): original artwork repainted for this game by the owner with ChatGPT image generation. Cut by `tools/fx-alive/cut.py` and `tools/duel-show/import-art.py` (`docs/notes/repaints-2.md`). The duel bar's fills were repainted again with a soft texture (`art/ui-extras`), still seamless, and cut the same way (`docs/notes/art-wire-10.md`). (BLENDER-FX has since removed `src/art/fx/alive/fill.png`; the duel bar fills are unchanged.)

## LIVING-FIELDS: the lands' floors

- The ground, edges and cliff faces of the seventeen lands' battlefields are the nine painted hold sheets above
  (`src/art/assault/<hold>/ground.webp`, `edges.webp`, `faces.webp`, cut by `tools/assault/cut-sheets.py`): original art made for this
  game, used again for the land each hold's army fights on (`src/render/floorRules.ts`). No new file was added and nothing was copied
  from the packs for it.
- The battlefield's life (LIVING-FIELDS step 4, `src/render/boardLife.ts`) uses art already credited above: the road's pecking birds,
  growth and fall strips (`src/art/road/`), the hold sheets' decals (`src/art/assault/<hold>/decals.webp`) and the Pixel Effects
  pack's puffs and smoke. Its rabbits, crows, songbirds, frogs, fish and butterflies are the owner's painted sheet (ART-WIRE-SMALL, below).
- The traps, hazards and props (LIVING-FIELDS step 3) are the owner's painted sheet (ART-WIRE-SMALL, below); the stand-ins (the
  graveyard's thorns, the Calamity's skull totem and runes, the road's brazier, marks drawn in code) stay only as the fallback.
## Army War Room
`src/art/ui/war-room.png`: original candlelit campaign room generated with OpenAI image generation for this game, following the owner-approved War Room concept. Source: `art-source/army-war-room/room-source.png`; prompt: `docs/notes/army-war-room-art-prompts.md`. Army banners reuse the credited painted boss trophies.
## Crown Terrace court artwork
The Crown Terrace environments, eight seated ruler cutouts, seventy companion cutouts, three tiers of eleven kingdom landmarks, construction overlays and Duchess's eight poses were generated with ChatGPT image generation for this project in November 2026. The owner approved the Crown Terrace concept. Original prompts, references and generation sources are retained in `docs/notes/crown-terrace-art-prompts.md` and `art-source/crown-terrace/`; `tools/crown-terrace/pack.py` packs them into `src/art/crown-terrace/`. Hero and ruler identities follow the game's existing credited character artwork. Existing hay and cosmetic assets retain their original credits above.
## Blender-rendered battle effects
`src/art/fx/blender/*.webp`: original effect sheets rendered for this game with Blender (Cycles, as the `bpy` Python module) from the scene scripts in `tools/blender-fx/`, then cut to pixel art by the same tools (`npm run blender-fx` makes them again from nothing). No pack's or third party's art is in them. So far: the king's thirty-five spells and the ground loops of all ten elements (`docs/notes/blender-fx.md`). The ground loops take the place of the painted living-ground sheets (`src/art/fx/alive/`, removed).
`src/art/fx/blender/*.webp`: original effect sheets rendered for this game with Blender (Cycles, as the `bpy` Python module) from the scene scripts in `tools/blender-fx/`, then cut to pixel art by the same tools (`npm run blender-fx` makes them again from nothing). No pack's or third party's art is in them. So far: the king's thirty-five spells, the ground loops of all ten elements and every hero's ultimate (its wind-up, strike and aftermath) (`docs/notes/blender-fx.md`). The ground loops take the place of the painted living-ground sheets (`src/art/fx/alive/`, removed).

## The Shop's pictures (`src/art/treasury/`)

The stone piles, crown chests, the starter pack's and the bundles' banners, Duchess's three new costumes, the two new rulers (Ember Sovereign,
Starlit Empress) and the Starfall card back: original art made for this game (IAP-2, from `art-source/round2/`, the owner's PR #666), cut
and resized by `tools/iap/art.py`.

## Starfall summons (`src/art/starfall/`)

The Starfall card back and burst: original art made for this game (COSMETICS, from `art-source/round2/`, the owner's PR #666), cut by
`tools/cosmetics/starfall.py`.

## Duchess's three costumes (`src/art/duchess/duchess_<costume>_walk.png`, `duchess_<costume>.png`)

Her walking strip and battle sheet redrawn whole in each costume: original art made for this game. The Knight (the plumed helm) was
generated with **PixelLab** from her own round-2 sheets (DUCHESS-COSTUMES, `docs/notes/duchess-costumes-prompt.md`,
`tools/pixellab/duchess_strip.py`); the Regalia (the crown and the ermine-trimmed cape) and the Lantern are the owner's (PR #683,
`art-source/duchess-costumes/`).

## ART-WIRE-SMALL: the owner's art for eight requests (`docs/notes/art-wire-small.md`)

Original art made for this game with ChatGPT image generation (the owner's pull requests #727 to #737), from the prompts named; the
sources are under `art-source/`, cut by `tools/art-wire-small/cut.py` (the traps and the field's creatures by
`tools/living-fields/import-art.py`):

- the tutorial's pointing hand (`src/art/ui/coach-hand.webp`; `first-steps-art-prompts.md`);
- the trait perks' summons: the Machine's sentry turret (`src/art/units/summon_sentry.png`), the Pirate's ghost ship
  (`src/art/ult-show/pirate-ghost-ship*.webp`) and the Royal crown mark (`src/art/fx/marks/crown.png`) (`trait-perks-art-prompts.md`);
  they replace ROUND4-WIRE's turret and ship and the PixelLab crown;
- the burning ground (`src/art/fx/ground-fire.webp`; `battle-feel-art-prompts.md`) and Ilyra's guardian
  (`src/art/fx/ilyra-guardian.webp`; `ilyra-art-prompts.md`);
- the eight temperaments (`src/art/nemesis-temper/`; `nemesis-depth-art-prompts.md`), in place of the PixelLab eight;
- the roster's Sort and Filter medallions and the War Council's pull tab (`src/art/ui/buttons/sort.webp`, `filter.webp`,
  `pack-tab.webp`, `pack-tab-ready.webp`; `heroes-filter-art-prompts.md`);
- the battlefields' traps, hazards and props and the field's creatures (`src/art/living-fields/traps.png`, `life.png`) and the lands'
  set pieces (`src/art/land-identity/lands.webp`) (`land-identity-art-prompts.md`);
- the stone golem (`src/art/units/golem_stone.png`; `licence-replace-art-prompts.md`), repainted whole on the same grid: the sheet it
  replaces kept batareya's poses, whose licence was never confirmed, and is gone.

## ART-WIRE-6b: the kept relics and the relic pieces (`docs/notes/art-wire-6b.md`)

The owner's art, original work made for this game with AI image generation from the prompts in the notes named, packed and cut only,
never repainted:

- the 17 kept relics' icons and their glow layers (PR #862, `art-source/kept-relics/`; `relic-fx-art-prompts.md`), packed to
  `src/art/relics/<id>.webp` and `<id>-glow.webp` by `tools/art-wire-6b/pack.py`;
- the Hall's Bellows and the Fire Warden's Bucket (PR #873, `art-source/relics/`; `kept-relics-5-art-prompts.md`), `src/art/relics/`;
- the Reliquary, the Relic Altar and the Unique frame's painted base (PR #863, `art-source/relic-fx/`; `relic-fx-art-prompts.md`):
  `src/art/castle-remake/reliquary.webp`, `src/art/fx/relic/relic-altar.webp` and `frame-unique.webp`;
- Ayame's and Edmund's calm standing idles (PR #872, `art-source/calm-idles/`; `calm-idles-art-prompts.md`), laid into their sheets by
  `tools/art-wire-heroes/lay-idles.py`;
- the awakened Demon Swordsman's rear attack in-betweens (PR #871, `art-source/hero-attack-inbetweens/`; `rear-art-prompts.md`), packed by
  `tools/attack-redraw/pack-hero-inbetweens.py`.

## ART-WIRE-7: the Dealer, the medals, the castle gates, the opening and the White Werewolf (`docs/notes/art-wire-7b.md`)

The owner's art, original work made for this game with AI image generation from the prompts in the notes named, cut, resized and
converted only, never repainted:

- the Gloaming Dealer (PR #884, `art-source/shop/gloaming-dealer.png`; `loose-ends-art-prompts.md`), `src/art/shop/gloaming-dealer.webp`
  by `tools/shop/import-shop-art.py`;
- the eight achievement medals (PR #884, `art-source/ui/achievement-medals.png`; `loose-ends-art-prompts.md`),
  `src/art/ui/release/achievement-medal-<theme>.webp` by `tools/art-wire-7/cut.py`;
- the Summoning Sanctum, the Hall of Heroes and the Eidolon Shrine (PR #883, `art-source/castle-gates/gate-buildings.png`;
  `castle-gates-art-prompts.md`), `src/art/castle-remake/{sanctum,heroHall,shrine}.webp` by `tools/art-wire-7/cut.py`;
- the opening backdrop and the summoning's dais (PR #882, `art-source/first-hour-2/`; `first-hour-2-art-prompts.md`),
  `src/art/first-hour/opening-backdrop.webp` (it replaces the starter pick's gatehouse, `starter-backdrop.webp`, now gone) and
  `summon-dais.webp` by `tools/art-wire-7/cut.py`;
- the White Werewolf at twice the density (PR #869, `art-source/foe-hires/werewolf_white.png`), with the foe sheets above.

## War Table Keep miniatures (`src/art/war-table/keep-0.webp` to `keep-5.webp`)

Six progressive hand-painted gothic stone keep miniatures for the War Table (`art/consistency-pass-1`, `docs/notes/art-consistency-pass-1.md`): original art made for this game.

## Art Consistency Pass 2 — Battlefield terrain props, liquid tiles & foe faces

Original hand-painted dark-gothic fantasy assets made for this game (`art/consistency-pass-1`, `docs/notes/art-consistency-pass-1.md`):
- `src/art/terrain/` (`barrel.png`, `wall1.png`, `wall2.png`, `wall3.png`, `crystal.png`, `planks.png`) and `src/art/areas/common/` (`water.png`, `ice.png`, `lava.png`) replacing the legacy pixel-pack terrain props and liquid tiles;
- 13 painted foe portraits in `src/art/foe-faces/` (`boneVolley`, `forestBoss2`, `gorgon1`, `gorgon2`, `gorgon3`, `minotaur2`, `minotaur3`, `orcArcher`, `orcBrute`, `satyr2`, `satyr3`, `wolfBlack`, `wolfRed`).

## Art Consistency Pass 3 — Final 8 foe faces & 59 painted UI icons

Original hand-painted dark-gothic fantasy assets made for this game (`art/consistency-pass-1`, `docs/notes/art-consistency-pass-1.md`):
- Final 8 painted foe portraits in `src/art/foe-faces/` (`crystalGolem`, `demon`, `ironGolem`, `magmaGolem`, `yokaiCrow`, `yokaiMonk`, `yokaiSeer`, `yokaiWitch`), completing 100% painted foe-portrait coverage across all 47 foe sheets;
- 9 painted dungeon/room icons in `src/art/rogue/`, 14 painted floor-twist icons in `src/art/twists/`, and 36 painted hero talent icons in `src/art/talent/` replacing legacy 16×16 and 32×32 pixel packs (saved as WebP).
