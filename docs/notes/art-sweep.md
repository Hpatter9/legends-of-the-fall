# ART-SWEEP: the code-drawn and stand-in icons, ranked

## Wired in (the art landed in PR #724)

The seven sheets in `art-source/art-sweep/` are cut by `python3 tools/art-sweep/cut.py` into 51 small WebP files in `src/art/ui/sweep/`
(64 px for the icons and badges, 96 px for the coin's pile and purse and the tomes, 128 px for the chests: about three times the size each
is drawn, for a phone's pixels; 208 KB in all). `build.mjs` serves them as `ui/sweep/<name>.webp` and lists them in the service worker.

- **The names and the glyphs** are `src/sweepIconRules.ts` (pure, tested in `test/art-sweep.test.ts`): `SWEEP_ICONS`, `sweepUrl`, and
  `iconRuns`, which cuts a line of words into its words and the pictures its glyphs stand for (★☆◇●○▲▼✓🔒♛⚔☠✦; `◆` only where the
  caller says what it means, as the stylesheets use it as an ornament) and, asked to, its sums ("+53 gold" is the coin and "+53"). So the
  rules that write "Inti ▲", "★★☆" or "✓ Done" are unchanged; only where they are shown changed.
- **On the page**, `src/sweepIcons.ts`: `sweepImg`, `iconText` / `iconEl` / `iconNodes` (a line drawn with its pictures), `moneyText` (its
  sums too), `setSum` (a sum with its currency before it, kept when nothing changed: the fight's top bar), `iconHtml` (for the views that
  write their markup whole). `src/sweepIcons.css` draws them smooth (they are paintings, not pixel art) and an em high in a line.
- **On the board**, `src/render/sweepTextures.ts`: the high-ground arrow beside a number (`fx.ts`), the picked hero's chevron, a nemesis's
  dread skull and scars (`unitView.ts`). Until a picture has loaded the old drawn shape stands in, so nothing waits on a file.

Where each went:

| What | Now |
| --- | --- |
| The coin | the fight's top bar (`setSum`), Hire's price, the wave's summary and star pay, "+N" flying to the top bar, the recycle question, the Calamity's prices, a gold item in the shop; the Shop medallion wears the purse, a gold IAP the pile |
| Army weakness / resistance | the bench card's badge (`warRoom.css`), the War Room's rows, the deploy chip, the field card's note and the lists' "Strong vs" flags |
| Upgrade chevron | `.upMark` (`rankUps.css`) on every hero card, the Upgrades list and button, the hero page |
| High-ground arrow, picked chevron | the board (`sweepTextures.ts`) |
| Stat arrows | the equip view's changes, the gear plates, the live stats panel |
| Merge badge | the bench card's merge mark in every phase (it took the place of `combat-icon-merge.png` at deploy, for one look); the held hero's "Merge → ★★" tag |
| Crowns, stones, shards, XP, trophy | `ICONS` in `menuArt.ts` (every price, reward, chest and quest line that used the pack icons), the Sanctum's and the old summoning's "stones held", the hero page's XP and shards, the recap's XP, the Last Stand's crown |
| Rank stars, gems, pips | every hero card, the hero page, Rank up and its list, the recap and the JRPG recap, quest lines and the quest-complete card, the Armies page's stars, rules and chests, the camp's lines, the trait chips and pips, the Hall's and the spellbook's rank pips, the Nemesis board's might, the trial and the Calamity's steps |
| Lock, tick, skull, scars, MVP crown, swords, campfire | the locked tab, the codex, the settings' locked choices, the unit card; every "✓"; the bench's dread mark and a nemesis's plate; the recaps' MVP, the Last Stand's throne room and the King's crest; the field banner and "March to battle"; the bench's "Rested" |
| Chests, tomes | `chestPicture` (the stash, the Armies page, rewards, wave cards, the shop), the Rift Cache, the Calamity's treasure node; `TOME_ICON` |

Left as they are, on purpose: `◆` as a heading ornament and `✦` as a title flourish in the stylesheets; `✕` on a close button and in the
spell hint that names it; `⚒` on the Keep map's works (drawn on its canvas, and no sheet has a hammer); `♥` on the recap's lives; `◇` for an
unseen room on the Calamity's dungeon map; the boss crown on the Calamity's map legend (a map marker, pixel art like the map); the trophy
wall's `badgeIcon` emoji and the old canvas tavern's emotes, neither of which is drawn. The old pack files (`ic-*.png`, `chest-*.png`,
`tome-*.png`) stay in `src/art/ui/` for the map legend and the tools that read them.

What ran: `npm run typecheck`; `npm test` (full); `npm run web`; `node tools/art-sweep/wire-shots.mjs` on this build and on main's at
393x852, 360x780 and 412x915 (each place cropped to its element; it fails on a missing place or a painted icon that did not load). The
before and after crops are `docs/samples/art-sweep/before/` and `after/`, side by side in `docs/samples/art-sweep/compare-<width>.png`.

## The audit (before the art)

The owner's ask (2026-11-30): "The green arrow on a unit looks pretty tacky. Let's have ChatGPT fix that with some drawn art. Same with
coin, there needs to be an art for that. Review anything else, icons, materials, etc. that needs new art."

This is an audit only: nothing is wired in yet. The prompts are in `docs/notes/art-sweep-art-prompts.md`; the screenshots are in
`docs/samples/art-sweep/` (taken at 393x852 by `node tools/art-sweep/shots.mjs [fresh|mid|fight]`, which writes full screens to
`docs/samples/art-sweep/raw/`; that folder is not committed, and the crops here were cut from it).

## What the green arrow is

There are two green arrows on or by a unit, and both are code-drawn:

1. **The army-weakness mark on a bench card** (the one the owner means: it sits on the hero). A pale-green CSS disc with a `▲` text
   glyph, top right of the card, on every hero whose class the army faced is weak to; a pink disc with `▼` for a class it resists.
   `src/main.ts:4624-4625` adds it (`arrowOf` in `src/armyWeaknessRules.ts:28`), `src/warRoom.css:78-80` draws it. Seen on the deploy
   bench and the bench between waves in every army run (`01-green-arrow-bench-deploy.png`, `01-green-arrow-bench-after-wave.png`).
   The same `▲`/`▼` glyphs mark the War Room's Weak to / Resists rows (`src/warRoom.css:69-70`, `07-armies-weak-resist-crowns.png`),
   the deploy chip ("vs Orc Warband ▲2", "Inti ▲ · Natsu ▲", `src/armyWeaknessRules.ts:41-42`) and the lists' flags
   (`src/armyMatchView.ts:60`, `:82`).
2. **The high-ground arrow beside a damage number.** A blow struck from higher ground carries a small green triangle (a Pixi
   `Graphics` polygon, `0x9be37a` with a dark stroke) beside its number: `src/render/fx.ts:4076-4082`. Seen many times a fight
   (`02-green-arrow-high-ground.png`).

The third arrow over a unit is gold, not green: the **upgrade-ready chevron** (`.upMark`, a CSS gold gradient square with an SVG
chevron, `src/rankUps.css:4-6`) on every hero card in the roster, the party, the Upgrades list and the hero page (16 uses across
`menuHeroes.ts`, `party.ts`, `rankUpList.ts`, `tavern.ts`; `08-roster-upmark-stars.png`). And the **picked hero's chevron** in a fight
(HERO-LIVE-STATS: a gold Pixi polygon, `src/render/unitView.ts:587-590`).

## Where gold is shown, and what draws it

Gold is the run's currency. It has no picture anywhere a player sees it in an army run:

| Where | What draws it | Code |
| --- | --- | --- |
| The fight HUD's "37 gold" (every deploy and fight) | text only | `src/main.ts:5121` |
| The wave's summary "+53 gold · +17 crowns · 0:16" | text only | `src/main.ts:5184` |
| "+N gold" flying up (a wave's stars, a sale, a reward) | text only | `src/main.ts:3780`, `:3921`, `:4521` |
| "Hire · 30" | text, beside the painted Hire medallion | `src/main.ts:5127` |
| "Recycle the ★★ Knight for 12 gold?" | text | `src/main.ts:4496` |
| The Calamity map's purse | `ic-gold.png` (a 32 px pack pile of coins) | `src/towerView.ts:287`, `:341`, `:1105` |
| The camp's next-army line | `ic-gold.png` | `src/home.ts:886` |
| The camp's Shop medallion | `ic-gold.png`, a stand-in (`src/shop.css:13` says so) | `src/home.ts:296` |
| A gold IAP item's picture | `ic-gold.png` | `src/iapView.ts:150` |
| The tavern's coin emote over Hester | code-drawn 7x7 pixels | `src/tavern.ts:115`: **not on screen**. The canvas tavern (`Tavern` in `tavern.ts`) is no longer built; `PaintedTavern` took its place, and Hester's news is the painted `badge-shop.webp` |

The painted button kit has a `gold.webp` and a `coin.webp` medallion (`src/art/ui/buttons/`), but they are 96 px medallions in a brass
ring, too busy at the 16 to 20 px a coin sits inline beside a number. The packs in `hpatter9/chronos-assets` have coins
(`assets/craftpix-net-376431-free-crystal-caves-2d-platformer-tileset/PNG/Collectable Object/*Coin*`,
`assets/craftpix-901245-free-underwater-world-2d-game-objects/PNG/Bonus/Coin.png`), but they are bright cartoon platformer coins, not
this game's painted gothic style. So the coin needs new art.

## The ranked list

Ranked by how often a player sees it and how badly it clashes with the painted UI round it. "Places" counts the code lines that show
it (outside the simulation).

| # | What | Where a player sees it | What draws it now | Places | Already in `src/art/` or the packs? | Prompt |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Army-weakness ▲/▼ disc on a hero** (the green arrow) | the bench at every deploy and between waves of an army run; the War Room; the deploy chip | CSS disc + `▲`/`▼` glyph: `src/warRoom.css:78-80`, `src/main.ts:4625`; glyphs `src/warRoom.css:69-70`, `src/armyWeaknessRules.ts:41-42`, `src/armyMatchView.ts:60`, `:82` | 6 | No. `g-up.webp`/`g-down.webp` are 96 px medallions, too big for an 18 px corner badge | B |
| 2 | **The gold coin** | the fight HUD every wave, the wave's summary, "+N gold", Hire's price, the Calamity's purse, the Shop medallion | text only; `ic-gold.png` (32 px pack pile) as a stand-in | 11 | No (see above) | A |
| 3 | **High-ground arrow beside a damage number** | several times every fight | Pixi `Graphics` polygon, `src/render/fx.ts:4076-4082` | 1 (but drawn constantly) | No. The pack's `pixel-effects/preview-x4/gold-levelup-16-*` is a 16 px pixel sparkle, not a clean arrow | B |
| 4 | **Rank stars and awakening gems ★☆◆◇** | every hero card in the roster, the hero page, Rank up, the recap, quest results, the Armies page's stars | text glyphs: `src/menuHeroes.ts:128`, `:464`, `src/rankUpView.ts:43`, `src/rankUpList.ts:31`, `src/recapView.ts:166`, `src/questCompleteRules.ts:319`, `src/armiesView.ts:65`, `:269`, `:291`, `:308`, `:411`, `src/main.ts:3770`, `:4018`, `src/home.ts:712`, `:869`, `src/unitInfo.ts:126`, `src/heroLive.ts:146`, `src/riseRules.ts:95` | about 30 | Partly: `g-star.webp`/`g-star-empty.webp` are medallions (too big inline); `combat-icon-star.png` is a spark, not a rank star. The victory banner's stars are already painted | D |
| 5 | **Upgrade-ready chevron** (gold) | every hero card in the roster and party, the Upgrades list, the hero page's portraits | CSS gradient square + SVG chevron, `src/rankUps.css:4-6` | 16 | No | B |
| 6 | **Inline currency: crowns, stones, shards, XP** | Armies "First clear 👑 765", the Shop's and stalls' prices, the chest stash, quest rewards, wave cards, the Summoning Sanctum's "◆ 260 held" | `ic-crown.png`, `ic-stone.png` (32 px pack pixel art, unlike the painted chips beside them); a `◆` glyph for stones (`src/hall.ts:418`); shards and XP are words only | about 20 (`armiesView.ts:228`, `shopView.ts:80`, `:112`, `:114`, `chestStash.ts:129-130`, `:245-246`, `stallView.ts:125`, `:303`, `calClear.ts:117`, `:132`, `questComplete.ts:46-47`, `jrpgResults.ts:53`, `waveCardView.ts:48`, `iapView.ts:150`) | Painted medallions `crowns.webp`/`stones.webp` exist for the top bar; no bare inline icon | C |
| 7 | **Small marks: tick, lock, dread skull, nemesis scars, MVP crown, crossed swords** | locked tabs and codex entries, done quests and chests, the dread mark on a bench card, a nemesis's name plate, the recap's MVP, the party's "⚔ March to battle" | glyphs and emoji: `🔒` `src/pixel.css:593`, `src/settings.ts:705`, `src/codexView.ts:191`, `:207`, `src/unitInfo.ts:192`; `✓` 15 lines (`src/armiesView.ts:297`, `:318`, `src/calMap.ts:189`, `src/menuHeroes.ts:604`, `src/rankUpList.ts:248`...); `☠` `src/main.ts:4620` + `src/nemesis.css:41`, `src/render/unitView.ts:296`; `✕` scars `src/render/unitView.ts:294`; `♛` `src/recapView.ts:197`, `src/jrpgRecapView.ts:227`, `src/standView.ts:1642`, `:1964`, `src/home.ts:966`; `⚔` `src/party.ts:119`, `:133`, `src/index.html:138` | about 30 | `g-tick`, `g-lock`, `g-close` medallions (too big inline); `combat-icon-skull.png` is a good skull at 64 px but a little busy at 12 px. The `🔒` emoji is drawn by each phone's own emoji font, so it looks different on every phone | E |
| 8 | **Chests** (bronze, silver, gold, daily) | the Armies page's chest row, the chest stash, quest rewards, wave cards, the shop | `src/art/ui/chest-*.png`: 84x39 pack pixel strips (closed and open), small pixel art among painted plates | 22 | `stall-chests.webp` is a medallion; no painted chest | F |
| 9 | **XP tomes** | chest reveals, quest rewards, the hero page's "Use tome", the stalls | `src/art/ui/tome-*.png`: 16 px DawnLike books, scaled up (`src/tomeArt.ts`) | 7 | `stall-tomes.webp` is a medallion; no painted tome | G |
| 10 | **Trait pips ● ○** and the might pips | the trait card's ladder, the deploy chip, the Nemesis board | glyphs: `src/traitHelp.ts:23`, `src/traitCardRules.ts:48`, `src/nemesisView.ts:64`, `src/statsPanel.ts:63` | 4 | No | D |
| 11 | **Picked hero's chevron** (fight) | over a hero tapped mid-fight (HERO-LIVE-STATS) | Pixi polygon, `src/render/unitView.ts:587-590` | 1 | No | B |
| 12 | **Merge-ready ⇧** outside deploy, and "Merge ⇧" | a bench card between waves; the tag over a held hero | glyph: `src/main.ts:4626`, `src/index.html:945` (deploy already wears the painted `combat-icon-merge.png`, `src/paintedDeployment.css:64-66`) | 2 | Yes: `combat-icon-merge.png`. Cheapest fix: use it in every phase, no new art | none |
| 13 | **Stat ▲/▼ beside numbers** | gear plates, the equip view, the live stats panel | coloured text glyphs: `src/gearRules.ts:105`, `:108`, `src/equipView.ts:128`, `src/heroLive.ts:176` | 4 | Text reads fine here; the inline arrows in sheet B can replace them if wanted | B (optional) |

### Checked and fine as they are

- Red-dot notices, count badges, the quest seal and Hester's shop coin on the tabs: painted (`badge-new`, `badge-count`,
  `badge-quest`, `badge-shop`, `src/paintedButtons.css:96-103`).
- The top bar's crowns and stones chips, every tab, the fight's medallions, the hearts (lives), the victory stars: painted.
- Spell, gear, rune, glyph, remedy and set-emblem pictures: painted (`src/gearUiArt.ts`, the spellbook).
- Class ores (`src/art/ui/ore/`): pack pixel icons, used small and in pixel-art places; not worth a pass now.
- Status and buff icons in a fight and in the live stats: the ailments' atlas and the painted combat motifs (`heroLiveRules.ts:167`).
- Health bars: plain bars, as every game in the genre draws them.
- The trophy wall's `badgeIcon` emoji (`src/trophyWall.ts`): defined but never drawn.
- `BUILDING_ICON` (`src/menuArt.ts:25`, with the broken-looking `items/lucky_coin.png`): warmed but never shown.

## What was run

- `npm run web`, then `node tools/art-sweep/shots.mjs` (a fresh save's starter pick and first deploy; a mid-game save's camp tabs,
  tavern, armies, codex, quests, roster, hero page; an army fight frame by frame and the bench after it), all at 393x852.
- No game code changed, so no typecheck or tests were needed.
