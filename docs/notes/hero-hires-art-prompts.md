# HERO-HIRES: prompts for the 45 awakened pictures

The owner asked for more pixels in the hero art (docs/notes/hero-hires.md). 45 of the 70 awakened pictures
(`src/art/heroes/awakened-<id>.webp`) are exact 4x nearest blow-ups of a small pixel figure (about 149 x 140 for the Knight). An AI
upscale of those figures was tried and rejected: Real-ESRGAN's anime models, run from the figures, smoothed the gear well but
redrew the faces (the Knight's eyes, the Samurai's nose and mouth: `docs/samples/hero-hires/awakened-upscale-trial.webp`, each row
the picture now, the anime x4plus model, the animevideo v3 model). A face of about 30 pixels does not hold enough to upscale. So
each is to be repainted at twice the game's size in the look of the twenty newer heroes' awakened pictures, which were made the same
way (Prompt 5 of [twenty-heroes-art-prompts.md](twenty-heroes-art-prompts.md)).

Each prompt stands alone: paste everything inside its fence into a new Codex conversation. Each adds one PNG under
`art-source/hero-hires/awakened/` on its own branch, `art/hero-hires-<id>`, and opens one pull request. The builder then halves each to
the game's size, writes it over `src/art/heroes/awakened-<id>.webp` and checks the face box (`src/heroFaceRules.ts`): the canvas
and the framing are the old picture's, so the face boxes should hold.

The references named in each prompt are on main: the hero's own picture now (the pose, the gear and the colours to keep), its plain
painted portrait (the face to keep: `src/art/heroes/<id>-portrait.webp`) and two of the twenty newer pictures (the look to reach).
This list is written by `tools/hero-hires/prompts.py`.

| # | Hero | id | Canvas |
| --- | --- | --- | --- |
| 1 | Minjun, Spark-Forged Blade (Arc Blade) | `arcBlade` | 1160 x 1040 |
| 2 | Natsu, Eye of the High Crags (Archer) | `archer` | 1168 x 1328 |
| 3 | Eirik, Red Axe of the North (Barbarian) | `barbarian` | 1264 x 1072 |
| 4 | Itzel, Caller of the Grey Pack (Beastmaster) | `beastmaster` | 1024 x 1104 |
| 5 | Tiago, Hook of the Salt Isles (Buccaneer) | `buccaneer` | 1272 x 1168 |
| 6 | Selam, Lantern of Mercy (Cleric) | `cleric` | 1288 x 1272 |
| 7 | Aram, Host of the Hungry Steel (Demon Swordsman) | `demonSwordsman` | 1312 x 1008 |
| 8 | Tiziri, Crowned Wyvern Rider (Queen Dragoon) | `dragoon` | 1400 x 1048 |
| 9 | Harrow, Twice-Drowned Captain (Dread Pirate) | `dreadPirate` | 1208 x 1192 |
| 10 | Isla, Voice of the Old Oaks (Druid) | `druid` | 1064 x 1112 |
| 11 | Xanthe, Lady of the Stone Gaze (Gorgon) | `gorgon` | 1064 x 1184 |
| 12 | Maeve, Deadeye of the Marches (Gunslinger) | `gunslinger` | 1064 x 1160 |
| 13 | Luana, Weaver of Mirrors (Illusionist) | `illusionist` | 1024 x 1152 |
| 14 | Kerem, the Marching Wall (Juggernaut) | `juggernaut` | 1216 x 1080 |
| 15 | Kurogane, Iron-Beaked Raider (Karasu Tengu) | `karasu` | 1336 x 1064 |
| 16 | Kohaku, Amber Fox of Many Faces (Kitsune) | `kitsune` | 1072 x 1192 |
| 17 | Kwame, Shield of the Dawn (Knight) | `knight` | 1192 x 1120 |
| 18 | Skerry, Child of the Undertow (Kraken Mate) | `kraken` | 1376 x 976 |
| 19 | Ayame, Smoke on the Rooftops (Kunoichi) | `kunoichi` | 1176 x 1200 |
| 20 | Bataar, Thunder of the Steppe (Lancer) | `lancer` | 1408 x 1144 |
| 21 | Malia, Herald of the Storm (Lightning Mage) | `lightningMage` | 1344 x 1352 |
| 22 | Kian, Bane of the Mighty (Mercenary) | `mercenary` | 1120 x 1160 |
| 23 | Asterion, Horn of the Labyrinth (Minotaur) | `minotaur` | 1496 x 1224 |
| 24 | Seneb, Binder of the Sands (Mummy) | `mummy` | 1272 x 1240 |
| 25 | Jiro, Fist of the Quiet Vow (Ninja Monk) | `ninjaMonk` | 992 x 1200 |
| 26 | Karim, Bearer of Wounds (Paladin) | `paladin` | 1240 x 1088 |
| 27 | Minh, Banner of the Commons (Peasant) | `peasant` | 1456 x 1368 |
| 28 | Linnea, Halo of the Undying (High Priestess) | `priestess` | 1064 x 1080 |
| 29 | Inti, Warden of the Snares (Ranger) | `ranger` | 1040 x 1048 |
| 30 | Vesper, Keeper of the Last Hour (Reaper) | `reaper` | 1000 x 1136 |
| 31 | Rook-7, Brass Sentinel (Rifle Bot) | `rifleBot` | 1256 x 1072 |
| 32 | Seydou, Reader of the Stars (Great Sage) | `sage` | 1216 x 1312 |
| 33 | Kenji, Sword of the Eastern Sea (Samurai) | `samurai` | 1328 x 1112 |
| 34 | Hideo, Holder of the Bridge (Samurai Commander) | `samuraiCommander` | 1272 x 1192 |
| 35 | Dorion, Piper of the Revel (Satyr) | `satyr` | 1056 x 1200 |
| 36 | Hobb, the Unburied (Shambler) | `shambler` | 960 x 1200 |
| 37 | Bastion, Clocktower Cannon (Siege Bot) | `siegeBot` | 1352 x 992 |
| 38 | Adaeze, Starlit Hourglass (Time Witch) | `timeWitch` | 1416 x 1264 |
| 39 | Edmund, the Unbending Verdict (Tyrant) | `tyrant` | 992 x 1168 |
| 40 | Rhys, Brewer of the Long Road (Wanderer) | `wanderer` | 1368 x 1208 |
| 41 | Zofia, Black-Pact Warlock (Warlock) | `warlock` | 1216 x 1336 |
| 42 | Vuk, Hunter of the Full Moon (Werewolf) | `werewolf` | 1264 x 1072 |
| 43 | Ravi, Kindler of Pyres (Fire Wizard) | `wizard` | 1192 x 1280 |
| 44 | Lovell, Wolfsbane Bard (Wolf Bard) | `wolfBard` | 1104 x 1144 |
| 45 | Kazan, Master of the Gale (Yamabushi Tengu) | `yamabushi` | 1232 x 1136 |

## 1. Minjun, Spark-Forged Blade (`arcBlade`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Minjun, Spark-Forged Blade, the Arc Blade: A capacitor: stores the blows he takes and lets them go.

Rules for this task:
- Branch from main as art/hero-hires-arcBlade. Add one PNG, art-source/hero-hires/awakened/arcBlade.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened arcBlade". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1160 x 1040 px (it is halved to the game's 580 x 520), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-arcBlade.webp (580 x 520). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/arcBlade-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 2. Natsu, Eye of the High Crags (`archer`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Natsu, Eye of the High Crags, the Archer: A sniper: volleys from the heights, pins the far ones.

Rules for this task:
- Branch from main as art/hero-hires-archer. Add one PNG, art-source/hero-hires/awakened/archer.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened archer". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1168 x 1328 px (it is halved to the game's 584 x 664), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-archer.webp (584 x 664). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/archer-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 3. Eirik, Red Axe of the North (`barbarian`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Eirik, Red Axe of the North, the Barbarian: A berserker: stronger the more he bleeds.

Rules for this task:
- Branch from main as art/hero-hires-barbarian. Add one PNG, art-source/hero-hires/awakened/barbarian.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened barbarian". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1264 x 1072 px (it is halved to the game's 632 x 536), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-barbarian.webp (632 x 536). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/barbarian-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 4. Itzel, Caller of the Grey Pack (`beastmaster`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Itzel, Caller of the Grey Pack, the Beastmaster: A summoner: calls the pack and sets it on a foe.

Rules for this task:
- Branch from main as art/hero-hires-beastmaster. Add one PNG, art-source/hero-hires/awakened/beastmaster.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened beastmaster". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1024 x 1104 px (it is halved to the game's 512 x 552), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-beastmaster.webp (512 x 552). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/beastmaster-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 5. Tiago, Hook of the Salt Isles (`buccaneer`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Tiago, Hook of the Salt Isles, the Buccaneer: A gambler: hooks, and the dice.

Rules for this task:
- Branch from main as art/hero-hires-buccaneer. Add one PNG, art-source/hero-hires/awakened/buccaneer.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened buccaneer". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1272 x 1168 px (it is halved to the game's 636 x 584), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-buccaneer.webp (636 x 584). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/buccaneer-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 6. Selam, Lantern of Mercy (`cleric`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Selam, Lantern of Mercy, the Cleric: A battle priest: her smites heal.

Rules for this task:
- Branch from main as art/hero-hires-cleric. Add one PNG, art-source/hero-hires/awakened/cleric.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened cleric". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1288 x 1272 px (it is halved to the game's 644 x 636), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-cleric.webp (644 x 636). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/cleric-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 7. Aram, Host of the Hungry Steel (`demonSwordsman`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Aram, Host of the Hungry Steel, the Demon Swordsman: A blood pact: pays health for power.

Rules for this task:
- Branch from main as art/hero-hires-demonSwordsman. Add one PNG, art-source/hero-hires/awakened/demonSwordsman.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened demonSwordsman". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1312 x 1008 px (it is halved to the game's 656 x 504), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-demonSwordsman.webp (656 x 504). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/demonSwordsman-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 8. Tiziri, Crowned Wyvern Rider (`dragoon`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Tiziri, Crowned Wyvern Rider, the Queen Dragoon: A dragoon: breathes fire and jumps.

Rules for this task:
- Branch from main as art/hero-hires-dragoon. Add one PNG, art-source/hero-hires/awakened/dragoon.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened dragoon". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1400 x 1048 px (it is halved to the game's 700 x 524), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-dragoon.webp (700 x 524). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/dragoon-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 9. Harrow, Twice-Drowned Captain (`dreadPirate`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Harrow, Twice-Drowned Captain, the Dread Pirate: A bomber: kegs that set off the field's powder barrels.

Rules for this task:
- Branch from main as art/hero-hires-dreadPirate. Add one PNG, art-source/hero-hires/awakened/dreadPirate.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened dreadPirate". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1208 x 1192 px (it is halved to the game's 604 x 596), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-dreadPirate.webp (604 x 596). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/dreadPirate-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 10. Isla, Voice of the Old Oaks (`druid`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Isla, Voice of the Old Oaks, the Druid: A shapeshifter: calls a treant, or becomes one.

Rules for this task:
- Branch from main as art/hero-hires-druid. Add one PNG, art-source/hero-hires/awakened/druid.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened druid". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1064 x 1112 px (it is halved to the game's 532 x 556), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-druid.webp (532 x 556). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/druid-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 11. Xanthe, Lady of the Stone Gaze (`gorgon`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Xanthe, Lady of the Stone Gaze, the Gorgon: A petrifier: stone foes that stay as statues.

Rules for this task:
- Branch from main as art/hero-hires-gorgon. Add one PNG, art-source/hero-hires/awakened/gorgon.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened gorgon". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1064 x 1184 px (it is halved to the game's 532 x 592), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-gorgon.webp (532 x 592). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/gorgon-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 12. Maeve, Deadeye of the Marches (`gunslinger`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Maeve, Deadeye of the Marches, the Gunslinger: A quick-draw: slugs through a line, or three fast shots.

Rules for this task:
- Branch from main as art/hero-hires-gunslinger. Add one PNG, art-source/hero-hires/awakened/gunslinger.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened gunslinger". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1064 x 1160 px (it is halved to the game's 532 x 580), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-gunslinger.webp (532 x 580). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/gunslinger-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 13. Luana, Weaver of Mirrors (`illusionist`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Luana, Weaver of Mirrors, the Illusionist: A trickster: decoys, and friends swapped out of danger.

Rules for this task:
- Branch from main as art/hero-hires-illusionist. Add one PNG, art-source/hero-hires/awakened/illusionist.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened illusionist". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1024 x 1152 px (it is halved to the game's 512 x 576), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-illusionist.webp (512 x 576). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/illusionist-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 14. Kerem, the Marching Wall (`juggernaut`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Kerem, the Marching Wall, the Juggernaut: A terrain shaper: quakes, and walls out of the ground.

Rules for this task:
- Branch from main as art/hero-hires-juggernaut. Add one PNG, art-source/hero-hires/awakened/juggernaut.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened juggernaut". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1216 x 1080 px (it is halved to the game's 608 x 540), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-juggernaut.webp (608 x 540). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/juggernaut-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 15. Kurogane, Iron-Beaked Raider (`karasu`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Kurogane, Iron-Beaked Raider, the Karasu Tengu: A thief: dives on the back line and robs it.

Rules for this task:
- Branch from main as art/hero-hires-karasu. Add one PNG, art-source/hero-hires/awakened/karasu.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened karasu". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1336 x 1064 px (it is halved to the game's 668 x 532), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-karasu.webp (668 x 532). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/karasu-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 16. Kohaku, Amber Fox of Many Faces (`kitsune`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Kohaku, Amber Fox of Many Faces, the Kitsune: A shapeshifter: charms a foe, or wears its shape.

Rules for this task:
- Branch from main as art/hero-hires-kitsune. Add one PNG, art-source/hero-hires/awakened/kitsune.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened kitsune". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1072 x 1192 px (it is halved to the game's 536 x 596), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-kitsune.webp (536 x 596). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/kitsune-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 17. Kwame, Shield of the Dawn (`knight`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Kwame, Shield of the Dawn, the Knight: A wall of a man: draws the foes and bashes them back.

Rules for this task:
- Branch from main as art/hero-hires-knight. Add one PNG, art-source/hero-hires/awakened/knight.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened knight". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1192 x 1120 px (it is halved to the game's 596 x 560), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-knight.webp (596 x 560). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/knight-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 18. Skerry, Child of the Undertow (`kraken`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Skerry, Child of the Undertow, the Kraken Mate: A tide-caller: drags foes in and floods the ground.

Rules for this task:
- Branch from main as art/hero-hires-kraken. Add one PNG, art-source/hero-hires/awakened/kraken.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened kraken". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1376 x 976 px (it is halved to the game's 688 x 488), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-kraken.webp (688 x 488). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/kraken-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 19. Ayame, Smoke on the Rooftops (`kunoichi`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Ayame, Smoke on the Rooftops, the Kunoichi: Blinks behind the weak, vanishes in smoke.

Rules for this task:
- Branch from main as art/hero-hires-kunoichi. Add one PNG, art-source/hero-hires/awakened/kunoichi.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened kunoichi". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1176 x 1200 px (it is halved to the game's 588 x 600), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-kunoichi.webp (588 x 600). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/kunoichi-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 20. Bataar, Thunder of the Steppe (`lancer`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Bataar, Thunder of the Steppe, the Lancer: Momentum cavalry: hits harder the further he rides.

Rules for this task:
- Branch from main as art/hero-hires-lancer. Add one PNG, art-source/hero-hires/awakened/lancer.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened lancer". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1408 x 1144 px (it is halved to the game's 704 x 572), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-lancer.webp (704 x 572). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/lancer-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 21. Malia, Herald of the Storm (`lightningMage`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Malia, Herald of the Storm, the Lightning Mage: A storm marker: lightning that marks, then sets the marks off.

Rules for this task:
- Branch from main as art/hero-hires-lightningMage. Add one PNG, art-source/hero-hires/awakened/lightningMage.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened lightningMage". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1344 x 1352 px (it is halved to the game's 672 x 676), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-lightningMage.webp (672 x 676). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/lightningMage-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 22. Kian, Bane of the Mighty (`mercenary`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Kian, Bane of the Mighty, the Mercenary: A bounty hunter: marks the strongest and is paid for it.

Rules for this task:
- Branch from main as art/hero-hires-mercenary. Add one PNG, art-source/hero-hires/awakened/mercenary.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened mercenary". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1120 x 1160 px (it is halved to the game's 560 x 580), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-mercenary.webp (560 x 580). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/mercenary-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 23. Asterion, Horn of the Labyrinth (`minotaur`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Asterion, Horn of the Labyrinth, the Minotaur: A bulldozer: slams foes into walls and each other.

Rules for this task:
- Branch from main as art/hero-hires-minotaur. Add one PNG, art-source/hero-hires/awakened/minotaur.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened minotaur". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1496 x 1224 px (it is halved to the game's 748 x 612), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-minotaur.webp (748 x 612). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/minotaur-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 24. Seneb, Binder of the Sands (`mummy`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Seneb, Binder of the Sands, the Mummy: A puppeteer: binds a foe and walks it into its friends.

Rules for this task:
- Branch from main as art/hero-hires-mummy. Add one PNG, art-source/hero-hires/awakened/mummy.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened mummy". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1272 x 1240 px (it is halved to the game's 636 x 620), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-mummy.webp (636 x 620). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/mummy-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 25. Jiro, Fist of the Quiet Vow (`ninjaMonk`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Jiro, Fist of the Quiet Vow, the Ninja Monk: A combo striker: builds his flow on one foe, then spends it.

Rules for this task:
- Branch from main as art/hero-hires-ninjaMonk. Add one PNG, art-source/hero-hires/awakened/ninjaMonk.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened ninjaMonk". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 992 x 1200 px (it is halved to the game's 496 x 600), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-ninjaMonk.webp (496 x 600). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/ninjaMonk-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 26. Karim, Bearer of Wounds (`paladin`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Karim, Bearer of Wounds, the Paladin: A martyr: takes his friends' wounds on himself.

Rules for this task:
- Branch from main as art/hero-hires-paladin. Add one PNG, art-source/hero-hires/awakened/paladin.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened paladin". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1240 x 1088 px (it is halved to the game's 620 x 544), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-paladin.webp (620 x 544). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/paladin-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 27. Minh, Banner of the Commons (`peasant`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Minh, Banner of the Commons, the Peasant: Formation militia: closes ranks and braces pikes.

Rules for this task:
- Branch from main as art/hero-hires-peasant. Add one PNG, art-source/hero-hires/awakened/peasant.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened peasant". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1456 x 1368 px (it is halved to the game's 728 x 684), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-peasant.webp (728 x 684). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/peasant-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 28. Linnea, Halo of the Undying (`priestess`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Linnea, Halo of the Undying, the High Priestess: A resurrector: mends the worst hurt and watches the dying.

Rules for this task:
- Branch from main as art/hero-hires-priestess. Add one PNG, art-source/hero-hires/awakened/priestess.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened priestess". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1064 x 1080 px (it is halved to the game's 532 x 540), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-priestess.webp (532 x 540). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/priestess-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 29. Inti, Warden of the Snares (`ranger`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Inti, Warden of the Snares, the Ranger: A trapper: snares and fields of caltrops.

Rules for this task:
- Branch from main as art/hero-hires-ranger. Add one PNG, art-source/hero-hires/awakened/ranger.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened ranger". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1040 x 1048 px (it is halved to the game's 520 x 524), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-ranger.webp (520 x 524). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/ranger-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 30. Vesper, Keeper of the Last Hour (`reaper`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Vesper, Keeper of the Last Hour, the Reaper: A soul harvester: the foes he reaps rise for him.

Rules for this task:
- Branch from main as art/hero-hires-reaper. Add one PNG, art-source/hero-hires/awakened/reaper.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened reaper". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1000 x 1136 px (it is halved to the game's 500 x 568), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-reaper.webp (500 x 568). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/reaper-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 31. Rook-7, Brass Sentinel (`rifleBot`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Rook-7, Brass Sentinel, the Rifle Bot: A suppressor: bursts, and a lane of fire.

Rules for this task:
- Branch from main as art/hero-hires-rifleBot. Add one PNG, art-source/hero-hires/awakened/rifleBot.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened rifleBot". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1256 x 1072 px (it is halved to the game's 628 x 536), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-rifleBot.webp (628 x 536). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/rifleBot-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 32. Seydou, Reader of the Stars (`sage`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Seydou, Reader of the Stars, the Great Sage: A mana battery: stars, and his friends' pools filled.

Rules for this task:
- Branch from main as art/hero-hires-sage. Add one PNG, art-source/hero-hires/awakened/sage.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened sage". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1216 x 1312 px (it is halved to the game's 608 x 656), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-sage.webp (608 x 656). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/sage-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 33. Kenji, Sword of the Eastern Sea (`samurai`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Kenji, Sword of the Eastern Sea, the Samurai: A duellist: dashes through a line, parries and answers.

Rules for this task:
- Branch from main as art/hero-hires-samurai. Add one PNG, art-source/hero-hires/awakened/samurai.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened samurai". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1328 x 1112 px (it is halved to the game's 664 x 556), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-samurai.webp (664 x 556). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/samurai-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 34. Hideo, Holder of the Bridge (`samuraiCommander`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Hideo, Holder of the Bridge, the Samurai Commander: A banner-bearer: plants a standard that must be knocked down.

Rules for this task:
- Branch from main as art/hero-hires-samuraiCommander. Add one PNG, art-source/hero-hires/awakened/samuraiCommander.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened samuraiCommander". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1272 x 1192 px (it is halved to the game's 636 x 596), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-samuraiCommander.webp (636 x 596). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/samuraiCommander-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 35. Dorion, Piper of the Revel (`satyr`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Dorion, Piper of the Revel, the Satyr: A lure: pipes that hasten friends and gather foes.

Rules for this task:
- Branch from main as art/hero-hires-satyr. Add one PNG, art-source/hero-hires/awakened/satyr.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened satyr". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1056 x 1200 px (it is halved to the game's 528 x 600), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-satyr.webp (528 x 600). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/satyr-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 36. Hobb, the Unburied (`shambler`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Hobb, the Unburied, the Shambler: A corpse-eater: rots his foes and eats the fallen.

Rules for this task:
- Branch from main as art/hero-hires-shambler. Add one PNG, art-source/hero-hires/awakened/shambler.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened shambler". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 960 x 1200 px (it is halved to the game's 480 x 600), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-shambler.webp (480 x 600). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/shambler-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 37. Bastion, Clocktower Cannon (`siegeBot`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Bastion, Clocktower Cannon, the Siege Bot: A stance turret: anchors into siege mode.

Rules for this task:
- Branch from main as art/hero-hires-siegeBot. Add one PNG, art-source/hero-hires/awakened/siegeBot.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened siegeBot". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1352 x 992 px (it is halved to the game's 676 x 496), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-siegeBot.webp (676 x 496). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/siegeBot-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 38. Adaeze, Starlit Hourglass (`timeWitch`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Adaeze, Starlit Hourglass, the Time Witch: A time-bender: hastes, slows, and turns a friend's clock back.

Rules for this task:
- Branch from main as art/hero-hires-timeWitch. Add one PNG, art-source/hero-hires/awakened/timeWitch.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened timeWitch". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1416 x 1264 px (it is halved to the game's 708 x 632), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-timeWitch.webp (708 x 632). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/timeWitch-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 39. Edmund, the Unbending Verdict (`tyrant`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Edmund, the Unbending Verdict, the Tyrant: A condemner: names a foe for the whole party.

Rules for this task:
- Branch from main as art/hero-hires-tyrant. Add one PNG, art-source/hero-hires/awakened/tyrant.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened tyrant". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 992 x 1168 px (it is halved to the game's 496 x 584), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-tyrant.webp (496 x 584). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/tyrant-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 40. Rhys, Brewer of the Long Road (`wanderer`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Rhys, Brewer of the Long Road, the Wanderer: An alchemist: draughts for friends, firebrew for foes.

Rules for this task:
- Branch from main as art/hero-hires-wanderer. Add one PNG, art-source/hero-hires/awakened/wanderer.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened wanderer". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1368 x 1208 px (it is halved to the game's 684 x 604), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-wanderer.webp (684 x 604). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/wanderer-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 41. Zofia, Black-Pact Warlock (`warlock`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Zofia, Black-Pact Warlock, the Warlock: A leech: drinks his foes and feeds his friends.

Rules for this task:
- Branch from main as art/hero-hires-warlock. Add one PNG, art-source/hero-hires/awakened/warlock.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened warlock". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1216 x 1336 px (it is halved to the game's 608 x 668), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-warlock.webp (608 x 668). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/warlock-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 42. Vuk, Hunter of the Full Moon (`werewolf`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Vuk, Hunter of the Full Moon, the Werewolf: A shapeshifter: a hunting wolf and a great brute.

Rules for this task:
- Branch from main as art/hero-hires-werewolf. Add one PNG, art-source/hero-hires/awakened/werewolf.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened werewolf". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1264 x 1072 px (it is halved to the game's 632 x 536), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-werewolf.webp (632 x 536). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/werewolf-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 43. Ravi, Kindler of Pyres (`wizard`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Ravi, Kindler of Pyres, the Fire Wizard: A pyromancer: fire that runs from foe to foe.

Rules for this task:
- Branch from main as art/hero-hires-wizard. Add one PNG, art-source/hero-hires/awakened/wizard.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened wizard". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1192 x 1280 px (it is halved to the game's 596 x 640), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-wizard.webp (596 x 640). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/wizard-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 44. Lovell, Wolfsbane Bard (`wolfBard`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Lovell, Wolfsbane Bard, the Wolf Bard: A songweaver: a standing song he switches.

Rules for this task:
- Branch from main as art/hero-hires-wolfBard. Add one PNG, art-source/hero-hires/awakened/wolfBard.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened wolfBard". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1104 x 1144 px (it is halved to the game's 552 x 572), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-wolfBard.webp (552 x 572). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/wolfBard-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```

## 45. Kazan, Master of the Gale (`yamabushi`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of Kazan, Master of the Gale, the Yamabushi Tengu: A reflector: wind that shoves foes and turns arrows.

Rules for this task:
- Branch from main as art/hero-hires-yamabushi. Add one PNG, art-source/hero-hires/awakened/yamabushi.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened yamabushi". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly 1232 x 1136 px (it is halved to the game's 616 x 568), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-yamabushi.webp (616 x 568). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/yamabushi-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```
