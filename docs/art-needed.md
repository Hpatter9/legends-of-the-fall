# Art needed (the one list for ChatGPT)

This is the single place that lists every piece of art the game is still waiting for. The owner points ChatGPT (or Codex) at this file:
read it top to bottom, open each request's prompt and its references, paint, and open a pull request. Builders add new requests here
(see "Adding a request" at the end) and remove them once the art is wired in.

## How to work through this list (for ChatGPT / Codex)

1. Work in the repository `hpatter9/legends-of-the-fall`, from `main`.
2. Take the requests **in the order of the Priority column** (1 first). Within a request, do every image it lists.
3. For each image: copy its prompt from **The prompts** below (every open prompt is in this file, in full), attach or look at the **references** named there (they are files in this
   repository: open them), and paint exactly the canvas size, transparency and file name the prompt asks for.
4. Save each image under the `art-source/...` path the prompt names. Use **one branch per request** (the branch named in the table) and
   **one pull request per branch** ("Art: <request>"); add images to it in batches if you like. Change no other file.
5. The style is always the game's: dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no text,
   no logos, no watermark, original work. Match the reference pictures.
6. Never draw over or replace a file in `src/`; a builder wires the art in after the pull request is merged.

## The list

| Priority | Request | Images | Prompts (open these) | Branch | What it is for |
| --- | --- | --- | --- | --- | --- |
| 1 | OWNER-LIST D: the Iron Stag, one look (**the owner chooses A or B first**) | 1 (choice B) or 8 (choice A) | [owner-list-d-art-prompts.md](notes/owner-list-d-art-prompts.md#the-iron-stag-one-look-item-4-is-the-stag-king-black-or-white) | `art/iron-stag` | The first ruler is two different men: a Black king in blue and gold on the badge, the king's pick and the films; a white-bearded king in red on the battlefield, the throne and the Crown Terrace (`docs/samples/owner-list-d/iron-stag-contact-sheet.png`). Choice B repaints the one film figure; choice A the atlas, the seated figure and six battlefield strips. Nothing is changed until then |
| 2 | OWNER-LIST D: Raiden's hands | 2 | [owner-list-d-art-prompts.md](notes/owner-list-d-art-prompts.md#raidens-hands-item-5-raiden-drawn-art-screen-his-hands-are-backwards) | `art/owner-list-d` | Raiden's painting and its cut-out with the hands put right: his left hand is painted as a right hand (the back of the hand to us, no thumb, the stick behind it) and his raised right fist sits a quarter-turn wrong on its wrist. The old painting stays until then |
| 1 | RAVENS: the ravens, the seal, the letters, the tokens, the horizon, the Rookery | 10 | [ravens-art-prompts.md](notes/ravens-art-prompts.md) | `art/ravens` | Summoning as ravens sent to heroes (RAVENS stage 4): the ravens in flight, perched and carrying a letter, the king's seal pressed, a letter sealed and opened, a token a class, the Heroes screen's horizon of far campfires and its fire, the heroes' silhouettes a class, and the Rookery's inside (stand-ins until then; cut by `tools/ravens/cut.py`) |
| 1 | The Boon pick (LONG-ROAD 5) | 4 | [long-road-5-art-prompts.md](notes/long-road-5-art-prompts.md) | `art/long-road-5` | The Long Road's mid-boss Boon pick as a full-screen moment: two card frames (an Eidolon's hoard, a Storied Boon), the king's seal the chosen card is swept into, and the screen's backdrop (drawn in the stylesheet until then) |
| 2 | INTRO-FILM: the paintings for the game's intro film | 5 (3 prompts) | [intro-film-art-prompts.md](notes/intro-film-art-prompts.md) | `art/intro-film` | The intro, shot in Blender on the owner's paintings: the last keep in three depth layers (today the key art as one flat picture), the king's hands sealing the plea (today the letter alone), and the five heroes from behind on a ridge (today their portraits facing us) |
| 2 | EIDOLON-FILM, Aurelan: the paintings for Aurelan's films | 6 | [eidolon-film-aurelan-art-prompts.md](notes/eidolon-film-aurelan-art-prompts.md) | `art/eidolon-film-aurelan` | Aurelan's three Blender-shot films: the Rookery's hall at dawn, the Dawn Hill before and after sunrise, Gwen with her lantern, Aurelan walking out of the light, and Kwame on the hillside (re-lit stand-ins from the game's art until then) |
| 2 | EIDOLON-FILM: the paintings for the Eidolon films (a prototype: Askel's chain) | 12 (6 prompts) | [eidolon-film-art-prompts.md](notes/eidolon-film-art-prompts.md) | `art/eidolon-film` | The Eidolon quest films remade as Blender-shot clips on the owner's paintings: the Sanctum and the burning kennels in three depth layers each, the Summoner painted (not pixel art), Askel's three pieces, Askel rising, and Ravi from behind (stand-ins from the game's art until then) |
| 2 | EIDOLON-FILM, Voltara: the Lightning Heights, her pieces, her descent, Kwame in the storm | 6 (4 prompts) | [eidolon-film-voltara-art-prompts.md](notes/eidolon-film-voltara-art-prompts.md) | `art/eidolon-film` | Voltara's three storm films: the Heights in three depth layers (the crystal cavern stands in), her three pieces painted (modelled in Blender until then), Voltara stepping down a bolt, and Kwame soaked and shield raised (his sunlit portrait stands in) |
| 2 | EIDOLON-FILM-Vaelkhar: the Chamberlain, Vaelkhar passing, his five pieces | 3 | [eidolon-film-vaelkhar-art-prompts.md](notes/eidolon-film-vaelkhar-art-prompts.md) | `art/eidolon-film` | Vaelkhar's three films: the Guest Wing's Chamberlain (the Lich King's painting stands in), the Dragon King in side view passing behind the fog in the prologue (his standing figure stands in), and his five pieces on the binding's altar (modelled in Blender until then) |
| 2 | EIDOLON-FILM-Gorm: the paintings for Gorm's films | 10 (5 prompts) | [eidolon-film-gorm-art-prompts.md](notes/eidolon-film-gorm-art-prompts.md) | `art/eidolon-film-gorm` | Gorm's chain as Blender-shot films: the Old Quarry, the hill's roots under the keep and the keep's corner at dawn in depth layers, Gorm rising out of the hill, and his three pieces (modelled stone and the nearest paintings stand in until then) |
| 2 | EIDOLON-FILM-Nivra: the paintings for Nivra's films | 7 (5 prompts) | [eidolon-film-nivra-art-prompts.md](notes/eidolon-film-nivra-art-prompts.md) | `art/eidolon-film-nivra` | Nivra's three Blender-shot chain films: the frost-bitten hunter painted, the Glass Mere in three depth layers, Nivra's three pieces, Nivra rising, and Ayame from behind facing her (the snow land's peaks, modelled pieces, Nivra's one figure and portrait faces stand in until then) |
| 2 | KING-FIRST's 45 royal spells, painted | 8 sheets | [painted-magic-art-prompts.md](notes/painted-magic-art-prompts.md#king-firsts-45-royal-spells-painted-magic-merge-docsnotespainted-magic-mergemd) | `art/painted-magic-kf` | The king's newer spells in the painted battle style of the first 35 (PR #904): one sheet a school, cut by `tools/painted-battle/pack-magic.mjs` |
| 3 | OWNER-LIST D: the Treasury's raven packs | 4 | [owner-list-d-art-prompts.md](notes/owner-list-d-art-prompts.md#the-treasurys-raven-packs-item-1-ravens-are-called-stones-when-gained-from-a-chest) | `art/owner-list-d` | The store builds' four raven packs still show the old purple summoning stones (`src/art/treasury/shop_stones_1..4.webp`); ravens with sealed letters in their place (the old pictures stay until then) |

Every other request has landed and is wired in (the last, PR #900, the Long Road's eight, by LONG-ROAD-ART). New rows go above. The kings' floating discs are made in Blender (the owner's call), not painted.

## The prompts (copy these)

Every open request's prompts, in full, in the list's order. Each fenced block is one image: paste it to ChatGPT as it is, with the reference
files it names attached. (The builders' notes keep the same prompts with their reasoning.)

### OWNER-LIST D: the Iron Stag, one look (`art/iron-stag`; the owner chooses first: paint ONLY choice B's one prompt or choice A's eight; the reasoning in `docs/notes/owner-list-d-art-prompts.md`)

**S-B1. CHOICE B (the white-bearded king in red: one painting). The Iron Stag's film figure (`art-source/cine/ruler-iron_stag.png`)**

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/cine/ruler-iron_stag.png (replacing the old figure).
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Iron Stag as he is drawn in src/art/rulers/iron_stag.png and art-source/king-field/iron_stag-idle-se.png: an older white man with pale weathered skin, white hair and a long full white beard, a gold crown, heavy dark steel plate armour with gold trim, a great red cloak trimmed in ermine with a gold stag on it, and a longsword held point-down before him. The Veteran: old scars, a treasured keepsake and a steady hand. The whole figure from head to feet, standing, three-quarter view facing slightly right, one hand raised in command and the other on the pommel of his sword, filling most of the canvas height (the same place and size as the old figure, reference), warm rim light, on a fully transparent background (a clean cut-out). The face clear and well lit: it is cut out as his portrait.
In the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry). No text, no lettering, no logos, no frame, no UI, no watermark; original work.
```

References: src/art/rulers/iron_stag.png and art-source/king-field/iron_stag-idle-se.png (the man and the costume to paint); src/art/cine/ruler-iron_stag.webp (the old figure: the pose, the place, the size and the finish to keep, NOT the man or the blue surcoat); src/art/crown-terrace/ruler-iron_stag.webp (the same king seated)

**S-A1. CHOICE A (the Black king in blue and gold: eight sheets). The Iron Stag's ruler atlas (`art-source/rulers/iron_stag.png`)**

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/rulers/iron_stag.png.
Repaint the Iron Stag's action atlas for a mobile game: 896 x 1792 px, a grid of 4 columns and 8 rows of 224 x 224 px cells on a fully transparent background, the SAME poses in the same cells as the reference atlas (src/art/rulers/iron_stag.png; the rows are idle, walk, strike, cast, hurt, dead, seated, command; four frames a row), the figure the same size and in the same place in every cell. Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it. Keep the longsword.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: src/art/rulers/iron_stag.png (the atlas: every pose and cell to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)

**S-A2. CHOICE A. The Iron Stag seated, for the Crown Terrace and the keep (`art-source/crown-terrace/ruler-iron_stag.png`)**

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/crown-terrace/ruler-iron_stag.png.
Repaint the Iron Stag seated on his antlered throne, 720 x 926 px on a fully transparent background, the same throne, pose, place and size as the reference (src/art/crown-terrace/ruler-iron_stag.webp, drawn here at twice its size). Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: src/art/crown-terrace/ruler-iron_stag.webp (the throne and the pose to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)

**S-A3. CHOICE A. The Iron Stag on the battlefield: idle-ne (`art-source/king-field/iron_stag-idle-ne.png`)**

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/king-field/iron_stag-idle-ne.png (replacing the old strip).
Repaint this strip: a horizontal strip of 16 animation frames, each 224 x 224 px (the whole image 3584 x 224), on a fully transparent background: the 16-frame idle seen from behind (turned three-quarters away, looking up and to the right). The SAME frames, poses and timing as the reference strip (art-source/king-field/iron_stag-idle-ne.png), frame for frame, the feet at the middle of each frame's bottom edge about 12 px up, the figure about 200 px tall and in the same place in every frame. Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: art-source/king-field/iron_stag-idle-ne.png (the strip: every frame to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)

**S-A4. CHOICE A. The Iron Stag on the battlefield: idle-se (`art-source/king-field/iron_stag-idle-se.png`)**

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/king-field/iron_stag-idle-se.png (replacing the old strip).
Repaint this strip: a horizontal strip of 16 animation frames, each 224 x 224 px (the whole image 3584 x 224), on a fully transparent background: the 16-frame idle seen from the front (turned three-quarters towards us, looking down and to the right). The SAME frames, poses and timing as the reference strip (art-source/king-field/iron_stag-idle-se.png), frame for frame, the feet at the middle of each frame's bottom edge about 12 px up, the figure about 200 px tall and in the same place in every frame. Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: art-source/king-field/iron_stag-idle-se.png (the strip: every frame to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)

**S-A5. CHOICE A. The Iron Stag on the battlefield: cast (`art-source/king-field/iron_stag-cast.png`)**

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/king-field/iron_stag-cast.png (replacing the old strip).
Repaint this strip: a horizontal strip of 12 animation frames, each 224 x 224 px (the whole image 2688 x 224), on a fully transparent background: the 12-frame cast (wind-up, release up and to the right with a burst of #e6bc67 light, recovery). The SAME frames, poses and timing as the reference strip (art-source/king-field/iron_stag-cast.png), frame for frame, the feet at the middle of each frame's bottom edge about 12 px up, the figure about 200 px tall and in the same place in every frame. Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: art-source/king-field/iron_stag-cast.png (the strip: every frame to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)

**S-A6. CHOICE A. The Iron Stag on the battlefield: kneel (`art-source/king-field/iron_stag-kneel.png`)**

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/king-field/iron_stag-kneel.png (replacing the old strip).
Repaint this strip: a horizontal strip of 10 animation frames, each 224 x 224 px (the whole image 2240 x 224), on a fully transparent background: the 10-frame defeat (struck, swaying, sinking to one knee, the head bowed). The SAME frames, poses and timing as the reference strip (art-source/king-field/iron_stag-kneel.png), frame for frame, the feet at the middle of each frame's bottom edge about 12 px up, the figure about 200 px tall and in the same place in every frame. Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: art-source/king-field/iron_stag-kneel.png (the strip: every frame to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)

**S-A7. CHOICE A. The Iron Stag on the battlefield: revive (`art-source/king-field/iron_stag-revive.png`)**

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/king-field/iron_stag-revive.png (replacing the old strip).
Repaint this strip: a horizontal strip of 12 animation frames, each 224 x 224 px (the whole image 2688 x 224), on a fully transparent background: the 12-frame raising of one hero (the sword planted, the free hand raised, #e6bc67 light gathering in the palm; the last four frames loop). The SAME frames, poses and timing as the reference strip (art-source/king-field/iron_stag-revive.png), frame for frame, the feet at the middle of each frame's bottom edge about 12 px up, the figure about 200 px tall and in the same place in every frame. Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: art-source/king-field/iron_stag-revive.png (the strip: every frame to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)

**S-A8. CHOICE A. The Iron Stag on the battlefield: rise (`art-source/king-field/iron_stag-rise.png`)**

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/king-field/iron_stag-rise.png (replacing the old strip).
Repaint this strip: a horizontal strip of 10 animation frames, each 224 x 224 px (the whole image 2240 x 224), on a fully transparent background: the 10-frame raising of the whole party (the sword planted, both arms raised wide, light gathering in both hands). The SAME frames, poses and timing as the reference strip (art-source/king-field/iron_stag-rise.png), frame for frame, the feet at the middle of each frame's bottom edge about 12 px up, the figure about 200 px tall and in the same place in every frame. Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: art-source/king-field/iron_stag-rise.png (the strip: every frame to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)

### OWNER-LIST D: Raiden's hands (`art/owner-list-d`, files under `art-source/heroes-20/`)

**R1. Raiden's painting, the hands put right (`art-source/heroes-20/warDrummer.png`)**

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/heroes-20/warDrummer.png (replacing the old painting).
Repaint this upright 1024 x 1536 hero painting for a mobile game, keeping EVERYTHING as it is in the reference (src/art/heroes/warDrummer.webp) except the two hands: Raiden, Thunder of the Keep, a broad-shouldered Japanese taiko drummer with a topknot and a white headband, an open dark-blue happi coat with gold wave patterns over lacquered red samurai shoulder guards and tassets, dark hakama, black and gold greaves; a great oxhide taiko drum on a wooden frame on his back; on a grassy ridge in a thunderstorm, rings of golden sound rolling out over hills, banners and a far castle. The same pose, the same costume, the same framing, colours, light and background, the figure in the same place and at the same size.
Fix the hands, which are drawn wrong in the reference:
- His LEFT hand (the lower one, at the right of the picture, holding the drumstick that rests on the drum's skin) is painted as a right hand: we see the back of the hand, with no thumb, and the stick passes behind it. Paint a correct LEFT hand closed round the stick in a firm hammer grip: the stick lies across the palm, the four fingers wrap round the FRONT of the stick with their fingertips towards us, and the thumb closes over them on the side nearest the drum (the stick's striking end), the little finger nearest the gold butt cap.
- His RIGHT hand (the raised one, at the top left) sits a quarter-turn wrong on its wrist: the stick runs straight on from the forearm as if it grew out of the bracer. Paint a correct RIGHT fist gripping the stick near its butt end, the wrist cocked back for a downward strike so the stick makes a clear angle with the forearm, the knuckles in a row across the top of the fist, the thumb wrapped round on the side of the striking end, and a short length of the butt showing below the little finger.
Both hands: five fingers each, natural proportions, the same skin tone and the same black and gold bracers as the reference.
In the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry). No text, no lettering, no logos, no frame, no UI, no watermark; original work. A full painted scene: no transparency.
```

References: src/art/heroes/warDrummer.webp (the painting to keep: change only the hands); docs/samples/owner-list-d/raiden-hands.png (the two hands as they are now, enlarged); src/art/awakened/awakened_warDrummer.png (his sprite: how he holds the sticks)

**R2. Raiden's cut-out, the same figure (`art-source/heroes-20/warDrummer-cutout.png`)**

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/heroes-20/warDrummer-cutout.png (replacing the old cut-out).
The same figure as the corrected art-source/heroes-20/warDrummer.png, alone: Raiden with his drum, its frame and his two drumsticks, the whole figure from head to boots, cut out cleanly on a FULLY TRANSPARENT background, 1024 x 1536, the figure in the same place and at the same size as in the old cut-out (reference). Both hands as corrected in that painting: the left hand (at the right of the picture) a true left hand with its fingers round the front of the stick and its thumb closed over them; the raised right hand a true right fist with the stick at an angle to the forearm. No ground, no storm, no sound rings, no shadow.
In the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry). No text, no lettering, no logos, no frame, no UI, no watermark; original work.
```

References: src/art/heroes/warDrummer-portrait.webp (the old cut-out: the same figure, place and size); the corrected art-source/heroes-20/warDrummer.png from R1

### OWNER-LIST D: the Treasury's raven packs (`art/owner-list-d`, files under `art-source/owner-list-d/`)

**T1. A brace of ravens**

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/owner-list-d/shop_ravens_1.png.
Paint a shop pack picture for a mobile game, 768 x 768 px on a fully transparent background, shown at 192 x 192: "A brace of ravens": two ravens perched side by side on a small gilded perch, each with a sealed letter (red wax) in its beak. The raven is the game's own: a large glossy black raven with a heavy beak, a wedge tail and a blue-violet sheen (look at src/art/ui/sweep/stone.webp). Pack 1 of 4: each richer and fuller than the one before, the same angle and light in all four, the picture centred with a 6% clear margin, a bold silhouette readable at 96 px.
In the game's painted gothic dark-fantasy style: hand-painted, gilded brass and gold trim, rich colour, crisp edges. No text, no numbers, no logos, no frame, no watermark; original work.
```

References: src/art/ui/sweep/stone.webp (the game's raven with its letter); src/art/treasury/shop_stones_1.webp (the old pack picture: the size, the angle and the richness to match, NOT the stones); src/art/treasury/shop_crowns_1.webp (a sister pack's finish)

**T2. A flight of ravens**

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/owner-list-d/shop_ravens_2.png.
Paint a shop pack picture for a mobile game, 768 x 768 px on a fully transparent background, shown at 192 x 192: "A flight of ravens": five ravens taking wing together from a gilded perch, sealed letters in their beaks. The raven is the game's own: a large glossy black raven with a heavy beak, a wedge tail and a blue-violet sheen (look at src/art/ui/sweep/stone.webp). Pack 2 of 4: each richer and fuller than the one before, the same angle and light in all four, the picture centred with a 6% clear margin, a bold silhouette readable at 96 px.
In the game's painted gothic dark-fantasy style: hand-painted, gilded brass and gold trim, rich colour, crisp edges. No text, no numbers, no logos, no frame, no watermark; original work.
```

References: src/art/ui/sweep/stone.webp (the game's raven with its letter); src/art/treasury/shop_stones_2.webp (the old pack picture: the size, the angle and the richness to match, NOT the stones); src/art/treasury/shop_crowns_1.webp (a sister pack's finish)

**T3. An unkindness of ravens**

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/owner-list-d/shop_ravens_3.png.
Paint a shop pack picture for a mobile game, 768 x 768 px on a fully transparent background, shown at 192 x 192: "An unkindness of ravens": a gilded rookery cage-stand crowded with a dozen ravens, several taking off, sealed letters among them. The raven is the game's own: a large glossy black raven with a heavy beak, a wedge tail and a blue-violet sheen (look at src/art/ui/sweep/stone.webp). Pack 3 of 4: each richer and fuller than the one before, the same angle and light in all four, the picture centred with a 6% clear margin, a bold silhouette readable at 96 px.
In the game's painted gothic dark-fantasy style: hand-painted, gilded brass and gold trim, rich colour, crisp edges. No text, no numbers, no logos, no frame, no watermark; original work.
```

References: src/art/ui/sweep/stone.webp (the game's raven with its letter); src/art/treasury/shop_stones_3.webp (the old pack picture: the size, the angle and the richness to match, NOT the stones); src/art/treasury/shop_crowns_1.webp (a sister pack's finish)

**T4. A conspiracy of ravens**

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/owner-list-d/shop_ravens_4.png.
Paint a shop pack picture for a mobile game, 768 x 768 px on a fully transparent background, shown at 192 x 192: "A conspiracy of ravens": a great gilded rookery tower-top with a dark cloud of ravens wheeling up out of it, sealed letters carried among them, a soft gold glow behind: the richest of the four. The raven is the game's own: a large glossy black raven with a heavy beak, a wedge tail and a blue-violet sheen (look at src/art/ui/sweep/stone.webp). Pack 4 of 4: each richer and fuller than the one before, the same angle and light in all four, the picture centred with a 6% clear margin, a bold silhouette readable at 96 px.
In the game's painted gothic dark-fantasy style: hand-painted, gilded brass and gold trim, rich colour, crisp edges. No text, no numbers, no logos, no frame, no watermark; original work.
```

References: src/art/ui/sweep/stone.webp (the game's raven with its letter); src/art/treasury/shop_stones_4.webp (the old pack picture: the size, the angle and the richness to match, NOT the stones); src/art/treasury/shop_crowns_1.webp (a sister pack's finish)

### RAVENS (`art/ravens`, files under `art-source/ravens/`; reasoning and the file table in `docs/notes/ravens-art-prompts.md`)

**1. The ravens in flight**

```
Paint a sprite sheet of a raven in flight for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens): EXACTLY 8 frames
in one row, each frame a 256 x 256 cell, one full wingbeat read left to right (wings high, sweeping down, low, rising back), the bird
flying to the RIGHT in side view, the same size and place in every cell, centred, with a 10% clear margin. A large glossy black raven, its
heavy beak, ragged wedge tail and fingered wing tips clear, a faint blue-violet sheen on the feathers, one small bright eye. Hand-painted
dark gothic fantasy, bold clean silhouette readable at 32 px, crisp edges, no motion blur, no shadow, no ground. Look at
src/art/ui/sweep/stone.webp and src/art/keep-map/sanctum.webp for the game's raven. Output art-source/ravens/raven-fly.png, 2048 x 256,
transparent background, no text.
```

**2. The raven perched**

```
Paint a sprite sheet of a raven perched for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens): EXACTLY 4 frames in
one row, each a 256 x 256 cell, an idle loop: sitting still, turning its head, ruffling its wings, cawing with its beak open. The same
glossy black raven as the flight sheet (heavy beak, wedge tail, blue-violet sheen), side view facing RIGHT, standing on nothing (its feet
on the cell's ground line at 85% of its height), the same size and place in every cell. Hand-painted dark gothic fantasy, bold silhouette
readable at 32 px, crisp edges, no shadow, no perch drawn. Look at src/art/ui/sweep/stone.webp. Output art-source/ravens/raven-perch.png,
1024 x 256, transparent background, no text.
```

**3. The raven carrying a letter**

```
Paint a sprite sheet of a raven flying home with a sealed letter for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/ravens): EXACTLY 8 frames in one row, each a 256 x 256 cell, one full wingbeat as in a flight cycle, the bird flying to the RIGHT in
side view, a folded letter of old cream parchment held in its beak with a round red wax seal on it, the letter swinging a little with the
beat. The same glossy black raven as the flight sheet. Same size and place in every cell, centred, 10% clear margin. Hand-painted dark
gothic fantasy, bold silhouette readable at 32 px, crisp edges, no blur, no shadow. Look at src/art/ui/sweep/stone.webp (the raven with
its letter). Output art-source/ravens/raven-letter.png, 2048 x 256, transparent background, no text.
```

**4. The king's seal pressed into wax**

```
Paint a sprite sheet of the king's seal being pressed into wax for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/ravens): EXACTLY 6 frames in one row, each a 384 x 384 cell, seen from straight above: (1) a pool of molten deep-red wax, glossy; (2)
a gold signet seal descending, its shadow on the wax; (3) the seal pressed in, wax squeezing out round its rim; (4) the seal lifting away;
(5) the pressed seal with a crowned raven crest in relief, still glistening; (6) the finished seal, set and matte with a soft sheen, its
rim puddled and uneven, the crowned raven crest crisp. The wax centred and the same size in every frame. Hand-painted dark gothic fantasy,
rich crimson and gold, crisp edges, readable at 96 px. Look at src/art/ui/sweep/stone.webp for the raven and src/art/relics/stormRing.webp
for the gold. Output art-source/ravens/seal-press.png, 2304 x 384, transparent background, no text, no letters in the crest.
```

**5. The letters, sealed and opened**

```
Paint two letters for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens), side by side, each in a 512 x 768 cell:
LEFT, a sealed letter: a folded sheet of old cream parchment, its edges worn, tied with a thin dark-red ribbon, closed with a round red
wax seal pressed with a crowned raven crest, seen from the front, upright. RIGHT, the same letter opened: the parchment unfolded flat,
upright, its fold creases showing, the broken seal's halves on its top edge, its middle covered in lines of faint brown handwriting that is
NOT readable (scribble strokes only, no real letters or words), a small ink flourish at the foot. Hand-painted dark gothic fantasy, warm
parchment and crimson, crisp edges, readable at 128 px. Look at src/art/ui/page.png for the parchment. Output
art-source/ravens/letters.png, 1024 x 768, transparent background, no legible text.
```

**6. The heroes' tokens, one a class**

```
Paint thirteen small tokens for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens): the keepsake each kind of hero
ties to the raven that brings its answer home. A sheet of 4 columns by 4 rows of 256 x 256 cells, the first 13 used left to right, top to
bottom, the last 3 empty, each token centred with a 12% clear margin, seen from the front, slightly tilted: (1) guardian, a small iron
shield charm on a red ribbon; (2) blade, a broken sword's hilt wrapped in leather; (3) trickster, a jester's silver bell on a purple cord;
(4) marksman, a fletched arrow tied with green thread; (5) caster, a glowing blue rune stone on a chain; (6) beast, a fang on a braided
leather thong; (7) warden, a sprig of oak leaves bound with gold wire; (8) gunner, a brass cartridge and a powder-horn stopper; (9)
assassin, a black feather and a small dagger pin; (10) support, a war drum's tassel with a bell; (11) bulwark, a heavy iron ring with a
rivet; (12) vanguard, a lance pennant's torn red corner; (13) arcanist, a gold coin stamped with a star. Each its own clear silhouette and
colour, readable at 48 px. Hand-painted dark gothic fantasy, gilded brass, rich colour, crisp edges. Look at src/art/ui/sweep/ (the game's
small painted icons) for the look. Output art-source/ravens/tokens.png, 1024 x 1024, transparent background, no text.
```

**7. The horizon of far campfires**

```
Paint a wide horizon for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens), the far edge of the Heroes screen's
field: rolling dark hills and moors at dusk under a deep blue-violet sky, layered in two or three ranges fading into the distance, a road
of pale earth winding in from the far hills to the bottom middle of the picture, and twelve to sixteen tiny campfires scattered over the
far slopes, each a warm orange point with a faint glow and a thread of smoke, a few small lone trees and standing stones in silhouette.
The top 30% is the sky, painted to TRANSPARENT at the very top edge so it blends into the field above; the bottom edge is the near hill's
dark ground, opaque. Wide and calm, no figures, no buildings but a far ruined tower on one hill. Hand-painted dark gothic fantasy, soft
painterly, rich colour. Look at src/art/hero-field/ and src/art/war-table/ for the game's painting. Output art-source/ravens/horizon.png,
2048 x 640, transparent top edge, no text.
```

**8. A far campfire**

```
Paint a sprite sheet of a small far-off campfire for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens): EXACTLY 6
frames in one row, each a 128 x 128 cell, a flicker loop: a little fire of a few logs with orange and gold flames, a warm round glow on the
ground round it and a thin curl of smoke rising, the flames changing shape frame to frame, centred, its base on the cell's ground line at
80% of its height. Seen from a little above, as from far away. Hand-painted, warm, crisp at 48 px. Look at src/art/fx/ (the game's
campfire, rendered) for its colour. Output art-source/ravens/campfire-far.png, 768 x 128, transparent background, no text.
```

**9. The heroes' silhouettes, one a class**

```
Paint thirteen hero silhouettes for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens): a hero still to answer the
keep's call, seen far off at dusk by its campfire. A sheet of 7 columns by 2 rows of 256 x 384 cells, the first 13 used left to right, top
to bottom, the last empty, each a single standing or seated figure in near-black silhouette with only a thin warm rim of firelight down
one side, its feet on the cell's ground line at 90% of its height, facing three-quarters to the viewer: (1) guardian, a knight with a
tall shield; (2) blade, a swordsman with a long blade on the shoulder; (3) trickster, a hooded figure with a curled hat; (4) marksman,
an archer with a bow; (5) caster, a robed mage with a staff; (6) beast, a horned, hulking shape; (7) warden, a druid with an antlered hood
and a crook; (8) gunner, a figure with a long musket; (9) assassin, a cloaked figure crouched with daggers; (10) support, a bard with a
drum; (11) bulwark, a giant in heavy plate; (12) vanguard, a rider's lance planted upright beside a figure; (13) arcanist, a figure holding
a glowing orb, the orb the only bright point. Each readable by its outline alone at 64 px. Hand-painted dark gothic fantasy. Look at
src/art/hero-field/ for the field they stand on. Output art-source/ravens/silhouettes.png, 1792 x 768, transparent background, no text.
```

**10. The Rookery inside**

```
Paint the inside of the Rookery for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens), the backdrop of the screen
where the king sends ravens to call heroes: the top loft of a tall dark stone raven tower at dusk, seen from inside, portrait. Tall gothic
arched openings to a deep blue-violet sky with far hills; timber beams and perches crossing the loft with a dozen black ravens perched,
preening and one taking wing through an opening; rows of nesting holes in the stone walls with straw; a heavy oak table in the lower
middle with a map of parchment, a quill and inkwell, a few sealed letters and a stick of red sealing wax beside a lit candle; iron
lanterns hung on chains casting warm gold light; black banners with a gilt raven. The lower 40% kept calm and darker, with no bright
detail, as the screen's buttons and cards sit over it. Hand-painted dark gothic fantasy, rich colour, painterly, the same hand as the
game's other paintings. Look at src/art/hall/sanctum.png (the painting it replaces) and src/art/keep-map/sanctum.webp (the Rookery from
outside). Output art-source/ravens/rookery.png, 1024 x 1536, opaque, no text.
```

### INTRO-FILM (`art/intro-film`, files under `art-source/intro-film/`; reasoning and the file table in `docs/notes/intro-film-art-prompts.md`)

#### The last keep, in three layers

```
Paint the last keep standing alone for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/intro-film), as THREE separate
upright images of 1024 x 1820 each, the same scene split by depth so a camera can push between them. Output
art-source/intro-film/keep-back.png, keep-mid.png and keep-front.png.
The scene: a great gothic keep of pale stone and gilded spires on a high crag, every window lit gold, banners of deep blue and gold, at dusk
under a burning red and violet sky with storm clouds; far below, a valley in mist; a winding road of torches climbing the crag to its gate;
the land around it dark and broken, the glow of distant fires on the horizon: the realm fallen, the keep the last light in it.
- keep-back.png: the sky, the far horizon with its fires, and the keep on its crag (opaque, fills the canvas).
- keep-mid.png: the valley's mist and the middle slopes with the torch-lit road, on a TRANSPARENT background (only these painted).
- keep-front.png: the near rocks, a dead tree and a broken banner pole at the bottom and one side, on a TRANSPARENT background.
Keep the keep in the upper middle third, so an upright phone shows it whole. Dark gothic fantasy, hand-painted, gilded brass and gold
trim, rich colour, clean silhouettes, no text, no logos, no watermark, original work. Match the look of the references: src/art/cine/key-last-keep.webp,
src/art/war-table/keep-5.webp.
```

#### The king seals the plea

```
Paint the king's hands sealing a letter for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/intro-film) on a 1024 x 1536
upright canvas, opaque. Output art-source/intro-film/king-seal.png.
Seen from above and a little in front: on a dark oak war table at night, by the light of one guttering candle, a folded parchment letter;
a king's gauntleted hand, a heavy gold signet ring on it, presses a seal into a pool of red wax on the letter; the other hand holds the
letter flat. Only hands and forearms in a red and ermine-trimmed sleeve are shown, never a face (the player chooses the king later).
At the table's edge, out of focus, the corner of a parchment map and a black raven's feather. Warm candlelight, deep shadows, wisps of
smoke from the wax. Dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no text, no logos, no
watermark, original work. References: src/art/quest-board/paper-letter-sealed.webp, src/art/war-table/candle.webp,
src/art/war-table/table.webp.
```

#### The heroes on the ridge, from behind

```
Paint five heroes seen from behind for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/intro-film) on a 1024 x 1820
upright canvas with a TRANSPARENT background (only the heroes and the rock they stand on painted). Output
art-source/intro-film/heroes-ridge.png.
Five heroes stand on a rocky ridge with their backs to us, looking out over a valley at dawn (the valley itself is not painted: it is laid
behind them in the film): in the middle a knight in blue and gold plate with a red cloak and a round blue shield with a gold cross; to his
left a samurai in red lacquered armour with a gold crested helmet; to his right an archer in red lacquered armour with long red hair and a
longbow; further left a paladin in white and gold with a sun shield and a mace; further right a ranger in a green hooded cloak with a bow.
Cloaks and hair stirred by wind, the first sunlight catching the edges of their armour from in front of them. Their poses calm and ready.
Dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no text, no logos, no watermark, original
work. References: src/art/heroes/knight-portrait.webp, samurai-portrait.webp, archer-portrait.webp, paladin-portrait.webp,
ranger-portrait.webp.

### EIDOLON-FILM, Aurelan (`art/eidolon-film-aurelan`, files under `art-source/eidolon-film/aurelan/`; reasoning and the file table in `docs/notes/eidolon-film-aurelan-art-prompts.md`)

**1. The Rookery's hall at dawn**

```
Paint the inside of a high gothic hall at dawn for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-aurelan),
upright, 1024 x 1536, opaque. Output art-source/eidolon-film/aurelan/hall.png. The Rookery's great hall seen down its central aisle: tall
pale-gold stone pillars, a raised altar on wide steps at the far end, above it a great rose window of gold and rose-pink glass with the
first sunrise blazing through it, long shafts of golden light slanting down from high lancet windows through a fine haze, dust motes
glittering in the beams, gilded brass rings hanging from the vault, banners of cream and gold with a sun emblem, a polished stone floor
catching the light. Warm, sacred, reverent and bright: never dark; the shadows warm amber, not black. The lower third calm (the camera
starts there). Style: the game's hand-painted gothic fantasy, gilded brass and gold trim, rich colour, no text, no logos, no watermark,
original work. Look at src/art/hall/sanctum.png (the same hall at night, green) and src/art/cine/land-temple.webp for the look.
```

**2. The Dawn Hill, before sunrise**

```
Paint a grassy hill an hour before sunrise for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-aurelan),
upright, 1024 x 1536, opaque. Output art-source/eidolon-film/aurelan/hill.png. Seen from partway up the slope: long wind-combed grass in
the foreground, a worn path winding up to a broad crest with a few old standing stones, and beyond it far hills and a distant castle on a
ridge. The sky the grey-blue of the hour before dawn, a few clouds, a pale fading moon high on one side, and along the eastern horizon behind
the crest a band of warm gold where the sun will rise, just beginning to glow. Low mist in the hollows. Leave the crest's middle open (a great
golden lion will stand there). Style: the game's hand-painted fantasy, soft and luminous, no figures, no text, no logos, no watermark,
original work. Look at src/art/cine/land-plains.webp (the same land at night) for the look.
```

**3. The Dawn Hill, the sun up**

```
Paint the same grassy hill as art-source/eidolon-film/aurelan/hill.png at the moment the sun clears the horizon, for Legends of the Last
Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-aurelan), upright, 1024 x 1536, opaque, in the SAME composition so the two can
be cross-faded. Output art-source/eidolon-film/aurelan/hill-dawn.png. The sun just risen behind the crest, its disc half above the far
hills, long golden rays spreading up into a sky of gold and rose, the clouds lit pink from below, the grass and stones washed in warm gold
light with long soft shadows towards the viewer, the mist glowing. Leave the crest's middle open. Style as the first, no figures, no text,
no logos, no watermark, original work.
```

**4. Gwen Tallow with her lantern**

```
Paint Gwen Tallow, the tavern-keeper, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-aurelan), on a
1024 x 1024 canvas with a TRANSPARENT background. Output art-source/eidolon-film/aurelan/gwen.png. Half-length, from the waist up, facing
three-quarters to the viewer: a strong, kind woman in her sixties with a long silver-grey braid, a rust-red dress with rolled sleeves and a
worn leather apron, as in the reference; she holds up an old tavern lantern of dark iron and brass with glass panes, its candle guttering
low, and looks at it with tired, wry worry. Lit warm from the lantern and from a window behind her. Style: the game's hand-painted portraits,
crisp clean edge round the figure, no text, no logos, no watermark, original work. Look at art-source/eidolons/givers/gwen-tallow.png for
her face, hair and clothes.
```

**5. Aurelan, the Lion of Dawn, walking out of the light**

```
Paint Aurelan, the Lion of Dawn, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-aurelan), on a 1024 x
1280 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/aurelan/aurelan.png. A huge, regal golden lion striding
towards the viewer, seen from the front and a little below, head high and calm, mouth closed or just parted, his great mane of living gold
streaked with rose-pink flame-light, a halo of golden rays behind his head, motes of light falling from him; powerful and gentle, a god of
dawn rather than a beast. All of him in the picture, paws to halo. Lit from behind by a sunrise (a bright gold rim round him) and softly
from the front. Style: the game's hand-painted fantasy, rich gold and rose, crisp clean edge round the figure, no text, no logos, no
watermark, original work. Look at src/art/eidolons/aurelan-figure.webp and src/art/eidolons/aurelan-card.webp for him.
```

**6. Kwame on the hillside**

```
Paint Kwame, the knight, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-aurelan), on a 768 x 1152
upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/aurelan/kwame.png. Full length, standing on a slope and
looking up and to one side at something huge and bright, sword lowered, shield on his arm, cape stirring in a dawn wind; the warm gold of a
sunrise lighting his face and armour from the front, the cool blue of the hour before dawn on his back. His armour, blue and white surcoat
with a gold cross, red cape and blue shield as in the reference. Style: the game's hand-painted heroes, crisp clean edge round the figure,
no text, no logos, no watermark, original work. Look at src/art/heroes/knight-portrait.webp for him.
```

### EIDOLON-FILM (`art/eidolon-film`, files under `art-source/eidolon-film/`; reasoning and the file table in `docs/notes/eidolon-film-art-prompts.md`)

**1. The Sanctum at night, in three layers**

```
Paint the inside of a gothic sanctum at night for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film), as THREE
separate upright images of 1024 x 1820 each, the same scene split by depth so a camera can move between them. Output
art-source/eidolon-film/sanctum-back.png, sanctum-mid.png and sanctum-front.png.
BACK (opaque, no transparency): the far end of the hall: a raised stone altar on steps, a great rose window of green glass above it lit
faintly from outside, hanging rings of gilded brass, green glints, deep shadows, the vault lost in darkness; the floor of the far aisle
running to the bottom edge.
MID (transparent background): only the hall's middle depth: two rows of tall dark stone pillars receding along the aisle, iron braziers on
stems between them with low fires, their warm light on the pillars' near faces; nothing behind them (transparent where the back shows).
FRONT (transparent background): only what is nearest the viewer: the edges of two huge pillars at the left and right borders and the worn
flagstones of the floor across the bottom fifth, a few cracks in them with a faint orange glow deep inside; everything else transparent.
Style: the game's dark gothic fantasy, hand-painted, gilded brass and gold trim, green and gold against near-black, clean edges on every
cut-out part, no text, no logos, no watermark, original work. Look at src/art/hall/sanctum.png and src/art/cine/land-temple.webp for the
hall's look and palette.
```

**2. The Summoner, painted**

```
Paint the Summoner, keeper of the old pacts, standing full figure for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/eidolon-film), on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/summoner.png.
A tall robed priestess in deep green and cream robes with gold embroidery and emerald clasps, her face shadowed under a deep hood, one hand
raised palm out as if feeling heat from below, the other holding a tall gilded staff topped by a crescent and a green crystal. Three-quarter
view facing left, feet at the bottom of the canvas with a little margin, the whole figure inside the canvas, lit from below by warm orange
firelight and from behind by a cool green rim light. Hand-painted dark gothic fantasy (not pixel art), crisp clean silhouette, no ground,
no shadow on the ground, no text. Look at src/art/hall/summoner-active.png for her costume and src/art/heroes/cleric.webp for the
painting style.
```

**3. The burning kennels at dusk, in three layers**

```
Paint the old kennels of the first kings burning on a hill at dusk for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/eidolon-film), as THREE separate upright images of 1024 x 1820 each, the same scene split by depth. Output
art-source/eidolon-film/kennels-back.png, kennels-mid.png and kennels-front.png.
BACK (opaque): a blood-red autumn sky at dusk over rolling hills and distant mountains, dark woods, columns of smoke rising and leaning in
the wind, the far ridge lit from below by fire.
MID (transparent background): only the ridge of the hill across the middle: the black, charred timber frames of long kennel sheds and
broken palisade posts, burning with tall orange fires that have burned for three hundred years, sparks rising; nothing above the smoke
line (transparent).
FRONT (transparent background): only the nearest ground across the bottom quarter: scorched earth, fallen red leaves, a snapped iron
chain and a few glowing embers; everything else transparent.
Style: the game's dark gothic fantasy, hand-painted, rich reds and orange against black, clean edges on every cut-out part, no figures,
no text, no logos, no watermark, original work. Look at src/art/cine/land-autumn.webp and src/art/cine/land-volcano.webp for the palette.
```

**4. Askel's three pieces**

```
Paint three relics side by side for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film) on a 1536 x 512
canvas with a TRANSPARENT background, each centred in its own 512 x 512 cell. Output art-source/eidolon-film/askel-pieces.png.
LEFT, the Ember of his Heart: a fist-sized coal, black and cracked, glowing orange-gold from inside, a few sparks.
MIDDLE, the Kennel Collar: a heavy old iron collar for a huge hound, scorched black, studded, its brass buckle stamped with a crowned
crest, warm as a hearth-stone (a faint red glow at its edges).
RIGHT, the Kennel Bell: a small bronze hand bell, worn and dented, on a loop of old leather.
Each seen from the front, slightly from above, the same size in its cell. Hand-painted dark gothic fantasy, crisp edges, readable at 96 px,
no ground, no shadow, no text. Look at src/art/eidolons/askel-card.webp for the colours.
```

**5. Askel rising**

```
Paint Askel, the Cinderhound, rising for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film) on a 1024 x 1536
upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/askel-rising.png.
A colossal wolf-hound of black cracked stone and living fire, rearing upright on its hind legs out of a pit of flame, chest towards the
viewer, head thrown back in a howl, eyes burning gold, its mane a mass of orange flame streaming upwards, embers torn from its fur; the
flames of the pit at the bottom edge fading to transparent. Lit from below by its own fire. Hand-painted dark gothic fantasy, the same
creature as src/art/eidolons/askel-figure.webp and src/art/eidolons/askel-card.webp, crisp silhouette, no ground, no text.
```

**6. Ravi, facing the Ash-Mane**

```
Paint Ravi, the young fire wizard, standing full figure for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/eidolon-film) on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/ravi.png.
Seen from behind and to one side (three-quarter back view) so the viewer looks past him, facing into the distance on the right, staff
raised and burning, red coat and wide hat whipping in a hot wind, rim-lit orange by fires ahead of him. Feet at the bottom of the canvas,
the whole figure inside. Hand-painted dark gothic fantasy, crisp silhouette, no ground, no text. Look at src/art/heroes/wizard.webp for his
look.
```

### EIDOLON-FILM, Voltara (`art/eidolon-film`, files under `art-source/eidolon-film/`; reasoning and the file table in `docs/notes/eidolon-film-voltara-art-prompts.md`)

**1. The Lightning Heights in a storm, in three layers**

```
Paint the Lightning Heights in a thunderstorm at night for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/eidolon-film), as THREE separate upright images of 1024 x 1820 each, the same scene split by depth so a camera can move between them.
Output art-source/eidolon-film/heights-back.png, heights-mid.png and heights-front.png.
BACK (opaque, no transparency): a high mountain shelf above a far, tiny gothic keep on its hill; a huge storm sky the colour of a bruise
(violet, indigo, slate blue), clouds piled and churning, lit from inside in places, one far fork of white lightning; the far ridges
spiked with tall violet crystals catching the light.
MID (transparent background): only the middle depth: crags of black wet rock with clusters of tall violet and electric-blue crystals
growing out of them, faintly glowing from inside, rain-slick, their edges caught by a cold white rim light; nothing behind them.
FRONT (transparent background): only what is nearest: a lip of black wet rock across the bottom fifth with puddles reflecting violet light,
two or three big crystal shards at the left and right borders; everything else transparent.
Style: the game's dark gothic fantasy, hand-painted, rich violet-blue palette with white-hot highlights, clean edges on every cut-out part,
no rain drawn in (the film adds it), no text, no logos, no watermark, original work. Look at src/art/cine/land-crystal.webp (its crystals)
and src/art/cine/key-last-keep.webp (the keep and the painting style).
```

**2. Voltara's three pieces**

```
Paint three relics side by side for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film) on a 1536 x 512
canvas with a TRANSPARENT background, each centred in its own 512 x 512 cell. Output art-source/eidolon-film/voltara-pieces.png.
LEFT, the Copper Coil: a coil of bright copper wire wound round and round like a wedding band, its two loose ends curling away, a faint
blue spark crawling on it. MIDDLE, the Stopped Clock-Face: a round face of old white enamel, crazed with fine cracks, black Roman hours,
in a copper bezel, ONE copper hand stopped a little past the half hour, no other hand. RIGHT, the Storm-Glass: a round-bellied flask of
blown glass with a long neck, corked and sealed in red wax, a small dark-blue storm swirling inside it with tiny white bolts.
Seen from a little above, three-quarter view, each lit by cool blue light from above and warm copper light from the front, a soft glow
where they shine. Hand-painted dark gothic fantasy, crisp clean silhouettes, no ground, no shadows on the ground, no text. Look at
src/art/eidolons/voltara-figure.webp (her copper) and src/art/relics/copperTorc.webp and src/art/relics/wyrmVial.webp for the relic style.
```

**3. Voltara stepping down**

```
Paint Voltara, the Copper Goddess, stepping down out of the storm for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/eidolon-film) on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/voltara-descending.png.
The same goddess as src/art/eidolons/voltara-figure.webp (copper and brass armour of coils and clockwork, a blue-and-gold mask over her
eyes, copper hair, a halo of copper rings, blue lightning in glass tubes at her heart), now coming down as if down an invisible stair: one
foot reaching down, arms lowered and open at her sides, palms down, the storm running off her fingers in small blue arcs; her robes and
wires streaming upwards with the wind of her descent. Full figure, the whole of her inside the canvas, front view, lit from above by white
lightning and from below by warm copper light. Hand-painted dark gothic fantasy, crisp clean silhouette, no ground, no text.
```

**4. Kwame in the storm**

```
Paint Kwame, the knight, standing in a thunderstorm for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film)
on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/kwame-storm.png.
The same knight as src/art/heroes/knight-portrait.webp (dark skin, short twisted hair, silver plate with gold trim, white surcoat with a
blue cross, red cloak, blue shield with a gold cross, a long sword) soaked by rain, his cloak heavy and dripping, looking up and to the
right at something huge in the sky, his shield raised above his head against it, sword held low. Full figure, feet at the bottom with a
little margin, lit cold violet-white from above as by a lightning flash, a thin rim of blue light on his armour. Hand-painted dark gothic
fantasy, crisp clean silhouette, no rain drawn in, no ground, no text.
```
### EIDOLON-FILM-Vaelkhar (`art/eidolon-film`, files under `art-source/eidolon-film/`; reasoning and the file table in `docs/notes/eidolon-film-vaelkhar-art-prompts.md`)

**1. The Chamberlain of the Guest Wing**

Paint the Chamberlain of the Guest Wing, full figure, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film),
on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/chamberlain.png.
An undead steward three hundred years at his post: a tall, gaunt skeletal figure in a chamberlain's long tabard of faded violet and
tarnished gold over a coat of RUSTED chain mail, a ring of heavy keys at his belt, a ledger as long as an arm open across one forearm, the
other bony hand holding a polishing cloth raised as if polishing something that is not there. A stiff, dignified, slightly absurd bearing,
chin up, a faint cold violet glow in his eye sockets. Front three-quarter view facing left, feet at the bottom of the canvas with a little
margin, the whole figure inside the canvas, lit by cold blue moonlight from the upper left and a small warm candle glow from the right.
Hand-painted dark gothic fantasy, gilded brass and gold trim, crisp clean silhouette, no ground, no shadow on the ground, no text, no logos,
no watermark, original work. Look at src/art/cine/foe-lichKing.webp for the painting style and src/art/cine/foe-skeleton.webp for the
undead's look.

**2. Vaelkhar passing through the fog**

Paint Vaelkhar the Dragon King seen from the side, moving, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/eidolon-film), on a 1536 x 1024 landscape canvas with a TRANSPARENT background. Output art-source/eidolon-film/vaelkhar-passing.png.
The same black dragon as the reference: black scales with violet light glowing through the cracks between them, great curved black horns,
a golden spiked crown, a halo of violet fire above his head, burning gold eyes. Here he is walking slowly from right to left in full side
profile, head turned a little towards the viewer, wings half-furled and raised over his back, long tail trailing out of the right edge,
huge and heavy. Lit only from behind by a deep violet glow, so he is mostly a dark shape with a violet rim along his back, horns and wing
edges, his eyes and crown catching gold. Hand-painted dark gothic fantasy, clean silhouette, no ground, no background, no sun, no text, no
logos, no watermark, original work. Look at src/art/eidolons/vaelkhar-figure.webp and src/art/eidolons/vaelkhar-card.webp and match them.

**3. Vaelkhar's five pieces**

Paint five objects as one sprite strip for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film), on a 2560 x 512
canvas with a TRANSPARENT background, five cells of 512 x 512 side by side, one object centred in each with a margin. Output
art-source/eidolon-film/vaelkhar-pieces.png.
1. The Black Scale: one dragon's scale as broad as a shield, a domed teardrop of glossy black horn with a ridge down it, violet light
   showing through fine cracks across it.
2. The Unanswered Letter: a folded letter of old cream paper sealed with a blob of violet wax, addressed in a very large, elegant hand.
3. The Crown-Tine: one long golden spike of a dragon's crown, gently curved like a horn, a banded collar at its root with a small violet gem.
4. The Violet Seal: a disc of violet sealing wax the size of a coaster, a dragon's crest pressed into it, cracked through the middle.
5. The Open Ledger: a page torn from an old ledger, its left edge ragged, rows of handwriting and one large final line.
Each seen from slightly above, lit by a cool violet light from the left and a warm candle light from the right. Hand-painted dark gothic
fantasy, gilded gold detail, clean edges, no text that can be read, no logos, no watermark, original work. Look at
src/art/eidolons/vaelkhar-figure.webp for his colours and src/art/gear/gear-128.webp for the game's painted objects.

### EIDOLON-FILM-Gorm (`art/eidolon-film-gorm`, files under `art-source/eidolon-film/`; reasoning and the file table in `docs/notes/eidolon-film-gorm-art-prompts.md`)

**1. The Old Quarry at dusk, in three layers**

Paint the Old Quarry at dusk for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-gorm), as THREE separate
upright images of 1024 x 1820 each, the same scene split by depth so a camera can move between them. Output
art-source/eidolon-film/gorm-quarry-back.png, gorm-quarry-mid.png and gorm-quarry-front.png.
BACK (opaque): the far end of a vast old stone quarry a mile below a castle: grey walls cut back into the hill in great square steps, each
step a sheer face of split stone with moss on its ledge, climbing to a ridge against a dusky amber sky with a few torch-fires on the far
ledges; dust hanging in the low light.
MID (transparent background): only the quarry's two side walls in the middle distance, stepped like giant stairs on each side, rough-cut
blocks, moss and ferns on every ledge, an iron brazier burning on two of the ledges; nothing in the middle (transparent where the back
shows).
FRONT (transparent background): only the nearest ground across the bottom quarter: the quarry floor of broken stone, rubble and a few large
boulders at the left and right edges, grit and chips; everything else transparent.
Style: the game's dark gothic fantasy, hand-painted, warm torchlight and amber dusk against cool grey stone and moss green, clean edges on
every cut-out part, no figures, no text, no logos, no watermark, original work. Look at src/art/cine/land-ruins.webp for the painting style
and src/art/eidolons/gorm-figure.webp for the stone's colour.

**2. The hill's roots under the keep, in three layers**

Paint the cavern under a castle, in the roots of the hill it stands on, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/eidolon-film-gorm), as THREE separate upright images of 1024 x 1820 each, the same scene split by depth. Output
art-source/eidolon-film/gorm-roots-back.png, gorm-roots-mid.png and gorm-roots-front.png.
BACK (opaque): the far end of a low, wide cavern: rough rock walls, a faint orange glow coming up from deep below, like a forge a long way
down, and in the far wall, half lost in shadow, the suggestion of a vast stone face (only a brow and a closed eye, carved by nature, not
obvious).
MID (transparent background): only the cavern's roof and sides in the middle distance: great dressed foundation blocks of the castle set
into the roof, tree roots hanging down between them, old wooden props and two iron torches burning; transparent where the back shows.
FRONT (transparent background): only the nearest rock at the left and right edges and the cavern floor across the bottom fifth, with rubble
and a stream of grit falling from a crack at the top edge; everything else transparent.
Style: the game's dark gothic fantasy, hand-painted, deep umber shadows, warm torchlight, dust in the air, clean edges on every cut-out
part, no figures, no text, no logos, no watermark, original work. Look at src/art/cine/land-forge.webp and src/art/cine/land-dungeon.webp for
the palette.

**3. The keep's corner at dawn, in two layers**

Paint the foot of a castle keep at dawn for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-gorm), as TWO
separate upright images of 1024 x 1820 each, split by depth. Output art-source/eidolon-film/gorm-keep-dawn-back.png and
gorm-keep-dawn-front.png.
BACK (opaque): a cold pink-and-blue dawn sky over green rolling hills and a distant mountain, low mist in the valleys, the first gold light
on the hilltops.
FRONT (transparent background): seen from low down in the grass, the corner of a massive old keep rising out of the frame on the right: huge
weathered dressed blocks with moss in their joints, an iron torch-bracket with a guttering torch, and at the very foot of the corner, half
sunk in the turf, one round grey mossy stone the size of a cartwheel; dewy grass across the bottom edge; transparent everywhere the sky
shows.
Style: the game's dark gothic fantasy, hand-painted, crisp edges on the cut-out part, no figures, no text, no logos, no watermark, original
work. Look at src/art/cine/land-ruins.webp for the painting style and art-source/crown-terrace/duchess.png for the scale of a small goat beside
the stone.

**4. Gorm rising out of the hill**

Paint Gorm, the Quarry Titan, rising out of the hill for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-gorm)
on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/gorm-rising.png.
A colossal titan of grey quarry stone with molten orange seams running between his blocks and glowing eyes, heaving himself up out of the
ground: seen from the waist up, both great fists planted on the earth as he pushes up, turf, moss and small trees sliding off his shoulders,
rubble and dust pouring from him, a rusted chain across his chest; his face grave and patient. The broken ground at the bottom edge fades to
transparent. Lit warm from below by his seams and from behind by dusk. Hand-painted dark gothic fantasy, the same titan as
src/art/eidolons/gorm-figure.webp and art-source/eidolons/dreamina-clean/gorm-card.jpg, crisp silhouette, no text.

**5. Gorm's three pieces**

Paint three relics side by side for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-gorm) on a 1536 x 512
canvas with a TRANSPARENT background, each centred in its own 512 x 512 cell. Output art-source/eidolon-film/gorm-pieces.png.
LEFT, the Ember-Crack: a flake of grey quarry stone the size of a palm, with one jagged crack of glowing orange running through it, a little
heat haze.
MIDDLE, the Mason's Mark: a small dressed block of pale stone with a very large letter G cut deep into its face and, under it, smaller, the
words "built this" chiselled by hand (the only lettering allowed in this image).
RIGHT, the Knocking-Stone: a round grey stone like a small boulder, moss on its top, one side worn smooth and slightly dented where a goat has
butted it every morning.
Each seen from the front, slightly from above, the same size in its cell. Hand-painted dark gothic fantasy, crisp edges, readable at 96 px,
no ground, no shadow. Look at src/art/eidolons/gorm-card.webp for the colours.
### EIDOLON-FILM-Nivra (`art/eidolon-film-nivra`, files under `art-source/eidolon-film/`; reasoning and the file table in `docs/notes/eidolon-film-nivra-art-prompts.md`)

**1. The frost-bitten hunter**

Paint the frost-bitten hunter for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-nivra) on a 1024 x 1536
upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/nivra-hunter.png.
A northern hunter, full figure, standing three-quarters to the viewer in knee-deep snow, a heavy fur cloak white with rime, a longbow
unstrung over his shoulder and a quiver of grey-fletched arrows; a weathered, bearded face, frost in the beard and on the brows, his breath
a faint white cloud; a wolf-pelt hood thrown back; leather and iron, worn and patched. He looks off to the left, uneasy, as a man who has
seen a pack flee something. Cold blue moonlight from the upper left, a warm torch-glow touching his right side.
Style: the game's dark gothic fantasy, hand-painted, rich colour, clean silhouette and clean cut-out edges, no ground shadow painted in, no
text, no logos, no watermark, original work. The face must match src/art/quests/hunter-face.png (the same man). Look at
src/art/eidolons/nivra-figure.webp and src/art/cine/land-snow.webp for the palette.

**2. The Glass Mere at the blue hour, in three layers**

Paint the Glass Mere for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-nivra), as THREE separate upright
images of 1024 x 1820 each, the same scene split by depth so a camera can glide between them. Output art-source/eidolon-film/
nivra-mere-back.png, nivra-mere-mid.png and nivra-mere-front.png.
BACK (opaque, no transparency): a great frozen lake at the blue hour under jagged snowy peaks, the sky deep blue going to a thin band of
pale green-white at the horizon, a few stars; the far ice black and glassy, a long pale sheen of sky across it; a ruined watchtower on the
far shore; mist lying low on the ice; the ice running to the bottom edge.
MID (transparent background): only the middle depth: a ring of tall broken ice shards standing up out of the lake, clear blue and white,
frost on their edges, round a dark hole broken open in the ice where black water moves; everything behind them transparent.
FRONT (transparent background): only what is nearest the viewer: a near shelf of cracked ice across the bottom fifth, snow drifted on it,
long white cracks running away from the viewer, two small shards at the left and right edges; everything else transparent.
Style: the game's dark gothic fantasy, hand-painted, cold blue-white palette with deep midnight shadows, clean edges on every cut-out part,
no text, no logos, no watermark, original work. Look at src/art/cine/land-snow.webp and src/art/eidolons/nivra-figure.webp for the land
and the palette.

**3. Nivra's three pieces**

Paint three relics side by side for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-nivra) on a 1536 x 512
canvas with a TRANSPARENT background, each centred in its own 512 x 512 cell. Output art-source/eidolon-film/nivra-pieces.png.
LEFT, the Rime Scale: one great scale shed by an ice wyrm, a curved teardrop of clear blue ice as wide as a shield, ridged, white frost
along its edge, a faint light inside it. MIDDLE, the Mere-Pearl: a black pearl the size of a fist, glossy, a slow swirl of blue light
deep inside it, a small sheen of cold white on its top. RIGHT, the Held Breath: a slim glass phial stoppered with an old cork and wax, full
of white frost-mist that seems to move, rime crawling up the outside of the glass.
Lit from the upper left by cold white light, a little blue glow from each. Style: the game's dark gothic fantasy, hand-painted, clean
cut-out edges, no shadows painted under them, no text, no logos, no watermark, original work. Look at src/art/eidolons/nivra-figure.webp
for the ice's look and src/art/items/ for the game's item painting style.

**4. Nivra rising**

Paint Nivra, the Rime Wyrm, rising for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-nivra) on a 1024 x
1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/nivra-rising.png.
The same ice wyrm as src/art/eidolons/nivra-figure.webp, seen from low and in front, her long body rising straight up out of black water
(cut off at the bottom edge, where the water would be), her head high and turned down towards the viewer, jaws a little open, white breath
pouring from them; water sheeting and dripping off her crystal scales and freezing as it falls; frost-light in her eyes.
Style: the game's dark gothic fantasy, hand-painted, cold blue-white palette, clean cut-out edges, no text, no logos, no watermark,
original work. She must be recognisably the same creature as src/art/eidolons/nivra-figure.webp and nivra-card.webp.

**5. Ayame facing the wyrm**

Paint Ayame, the kunoichi, from behind for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-nivra) on a 1024
x 1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/nivra-ayame.png.
The same heroine as src/art/heroes/kunoichi-portrait.webp, seen from behind and a little to one side, standing her ground on ice, her red
scarf and dark hair blown back towards the viewer by a freezing wind, a kunai in each lowered hand, frost forming on her shoulders; her
face just visible in profile, set and unafraid, looking up at something huge above and ahead of her.
Cold blue light from in front of her (from the wyrm), rimming her edges white. Style: the game's dark gothic fantasy, hand-painted, rich
colour, clean cut-out edges, no ground shadow, no text, no logos, no watermark, original work.

### The Boon pick (`art/long-road-5`, files under `art-source/long-road/`; reasoning in `docs/notes/long-road-5-art-prompts.md`)

**1. A Boon card's frame, an Eidolon's hoard**

```
Paint an empty card frame for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5), for a Boon from an
Eidolon's hoard: a tall playing-card frame of dark aged bronze with fine engraved filigree, a narrow inner bevel, small rivets at the
four corners and a faint violet-silver sheen along the edges (the card is tinted to each Eidolon's colour in the game, so keep the metal
fairly neutral). The middle is fully transparent: only the frame is painted, about 28 px thick on every side, with the corners ornate and
the long edges plain enough to stretch. Look at src/art/ui/page.png and docs/samples/road-boons/pick-393.jpg for the game's look. Output
art-source/long-road/boon-frame-eidolon.png, 256 x 384, transparent background. Hand-painted, crisp edges, no text.
```

**2. A Boon card's frame, a Storied Boon**

```
Paint an empty card frame for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5), for a Storied Boon, the
rarest kind: the same shape and thickness as a hoard's frame (a tall playing card, about 28 px of frame on every side, the middle fully
transparent), but in bright polished gold with raised laurel and crown ornament at the corners, small set gems (one ruby at the top, one
sapphire at the foot) and a warm glow at its edges, so it stands out beside the bronze ones at a glance. The long edges plain enough to
stretch. Look at src/art/relics/stormRing.webp and src/art/relics/voidLens.webp for the gold and gems. Output
art-source/long-road/boon-frame-storied.png, 256 x 384, transparent background. Hand-painted, crisp edges, no text.
```

**3. The king's seal**

```
Paint the king's seal for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5): a round wax seal of deep
crimson red, its edge pooled and uneven as poured wax is, pressed with the keep's crest (a crowned shield with crossed swords, as in
src/art/ui/battle-crest.png) in relief, a little gold leaf caught in the wax, lit warmly from the top left with a soft shadow under it. Seen
straight on. The chosen Boon is swept into it, so it reads as the king's own mark. Output art-source/long-road/king-seal.png, 256 x 256,
transparent background outside the seal. Hand-painted, crisp edges, no text.
```

**4. The Boon pick's backdrop**

```
Paint a tall backdrop for the Boon pick in Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5), a full
phone screen held upright: a dark war tent at night after a battle, seen from inside, a heavy table in the lower half lit by a single
lantern, spoils and a velvet cloth laid on it, banners and shadow above, the middle third left dim and empty so three cards and their words
read clearly over it. Deep browns, crimson and gold, low contrast in the middle. Output art-source/long-road/boon-backdrop.png, 1024 x
1792, opaque. Hand-painted, no text.
```

**KING-FIRST's 45 royal spells, painted** (eight sheets, one a school; references: `src/art/fx/painted-magic.webp`, `src/art/fx/painted-fields.webp`, `art-source/battle-effects/storm.png`).

#### Steel (the Iron Stag): Shield Bash, Spear Throw, Pike Wall, Iron Skin, Unbroken

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-iron-stag.png at 1536 × 1920 (5 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Steel (the Iron Stag) school of the king's royal spells. EXACTLY 20 separate illustrations, 4 equal columns by 5 equal rows, seamless TRANSPARENT background. 5 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: cold steel grey, polished silver highlights, deep blue-black shadow, brass rivets and sparks of white. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: SHIELD BASH. Four stages: a heavy round steel shield-shaped shockwave strikes from the left: a small bright clang spark, then a full crescent of white-steel impact with a star-shaped flash and flying rivets, then the crescent cracking into silver shards, then a few spinning brass flecks low by the ground. Row 2: SPEAR THROW. Four stages: a single long steel spear flying left to right with a pale wind streak behind it: first the spear blurred as it is thrown, then the spear sharp and level with its streak, then the spear point striking with a white star, then broken wooden haft pieces and a puff of grey dust. Row 3: PIKE WALL. Four stages: a short wall of iron-tipped pikes rising out of the ground, seen side-on and three pikes wide: points just breaking the earth with dust, pikes half up, the full bristling wall with a gleam on every point, then pikes sinking back with clods of earth. Row 4: IRON SKIN. Four stages: a protective sheen of interlocking steel scales, an EMPTY CENTRE for a character: a ring of silver scales forming at the feet, the scale-shell rising to full height with a bright edge, the shell holding with cold blue glints, then the scales flaking away as grey motes. Row 5: UNBROKEN. Four stages: a defiant upright banner of light with an anvil-shaped steel crest, an EMPTY CENTRE for a character: a small spark of white at the feet, a tall column of silver-blue light with an anvil crest and riveted edge, the column pulsing with a brass halo, then thin silver threads fading upward.
```

#### Fire (the Ash Empress): Ember, Hearthfire, Cinders, Flame Leap, Phoenix Ash, Inferno, Heat Haze

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-ash-empress.png at 1536 × 2688 (7 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Fire (the Ash Empress) school of the king's royal spells. EXACTLY 28 separate illustrations, 4 equal columns by 7 equal rows, seamless TRANSPARENT background. 7 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: deep crimson, molten orange, white-gold cores, charcoal-black edges and grey ash. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: EMBER. Four stages: a compact firebolt: a small spark igniting, a tight comet of white-gold flame with a short crimson tail, the bolt bursting into a cup of flame on the ground, then a few glowing embers and a curl of ash. Row 2: HEARTHFIRE. Four stages: a warm healing hearth-flame, an EMPTY CENTRE for a character: a ring of low golden flames at the feet, the flames rising softly with amber light and floating sparks, a gentle full glow with small heart-shaped embers, then the ring sinking to a soft orange glow. Row 3: CINDERS. Four stages: a cone of blown sparks spreading upward to the right: a tight spray of red sparks at the base, a wide fan of orange cinders with white-hot specks, the fan scattering into drifting glowing ash, then a few last cinders fading. Row 4: FLAME LEAP. Four stages: a ring of fire where a hero lands, seen side-on: a small flare at the centre, a full ring of tall flame erupting outward from the landing with a white-gold core, the ring collapsing into curling flame tongues, then scorched embers on the ground. Row 5: PHOENIX ASH. Four stages: a small phoenix of flame rising from a pile of ash, an EMPTY CENTRE for a character: glowing ash with a single spark, a fiery bird with spread wings of orange and crimson lifting upward, the bird bursting into a shower of golden feathers of flame, then drifting gold feathers and smoke. Row 6: INFERNO. Four stages: a great eruption from cracked ground: glowing cracks splitting the earth, a towering wall of fire with a molten white core and black smoke edges, the eruption breaking into flying lava drops and flame, then smouldering ground with thin smoke. Row 7: HEAT HAZE. Four stages: a shimmering shroud of heat, an EMPTY CENTRE for a character: wavy orange ripples rising at the feet, a tall shimmering column of rippling amber air with pale gold edges, the ripples distorting and spiralling, then a few faint heat wisps.
```

#### Sun (the Sun Viper): Sunspark, Viper Strike, Radiance, Dawn

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-sun-viper.png at 1536 × 1536 (4 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Sun (the Sun Viper) school of the king's royal spells. EXACTLY 16 separate illustrations, 4 equal columns by 4 equal rows, seamless TRANSPARENT background. 4 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: gold and ivory light, amber, warm white cores and emerald-green venom accents. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: SUNSPARK. Four stages: a falling mote of sunlight: a tiny four-pointed star high up, the star diving with a short golden trail, a bright starburst on the ground with ivory rays, then scattered gold motes. Row 2: VIPER STRIKE. Four stages: a striking serpent of light: a coiled golden snake shape glowing on the ground, the serpent lunging upward with fangs of white light and green venom drops, the strike splashing into emerald venom and gold sparks, then a few green drops and gold flecks. Row 3: RADIANCE. Four stages: a gentle healing radiance, an EMPTY CENTRE for a character: soft golden rays opening at the feet, a tall halo of ivory light with warm amber rays, the halo shimmering with drifting gold petals of light, then fading sparkles rising. Row 4: DAWN. Four stages: a sunrise of resurrection: a thin line of gold on the horizon at the ground, a great half sun rising with long ivory rays fanning upward, the rays breaking into golden birds of light flying up, then fading warm motes.
```

#### Ice (the Frost Witch): Ice Shard, Frost Armour, Hail, Mending Frost, Glacier, Absolute Zero

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-frost-witch.png at 1536 × 2304 (6 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Ice (the Frost Witch) school of the king's royal spells. EXACTLY 24 separate illustrations, 4 equal columns by 6 equal rows, seamless TRANSPARENT background. 6 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: pale turquoise, icy white, deep navy edges and diamond glints. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: ICE SHARD. Four stages: a single flying shard of ice: a small frost spark, a long sharp crystal shard with a white edge in flight, the shard shattering on the ground into a star of ice splinters, then tiny diamond flecks. Row 2: FROST ARMOUR. Four stages: a shell of ice armour, an EMPTY CENTRE for a character: frost spreading on the ground, tall translucent ice plates forming a shell with white cutting edges, the shell gleaming with a cold blue glint, then plates cracking and falling as ice flakes. Row 3: HAIL. Four stages: a shower of hailstones from above over a wide area: a few hailstones falling, a dense shower of white hailstones with short streaks, the stones bouncing and shattering into ice chips on the ground, then scattered melting chips. Row 4: MENDING FROST. Four stages: a healing frost bloom, an EMPTY CENTRE for a character: a snowflake glyph glowing at the feet, soft turquoise frost flowers rising round the figure, the flowers releasing a gentle drift of glowing snow, then a few snowflakes fading. Row 5: GLACIER. Four stages: a sheet of glacier ice sweeping sideways along the ground from left to right: thin frost lines, a long low ridge of jagged turquoise ice, the ridge at full height with white crests and mist, then the ice crumbling into slush and glints. Row 6: ABSOLUTE ZERO. Four stages: a deep freeze from the sky: a cold white star overhead, a falling column of pale blue frost light with crystals, a great frost-burst on the ground with radiating ice spikes, then a hanging veil of frozen mist and diamonds.
```

#### Storm (the Storm Corsair): Spark, Squall, Static, Sea Spray, Ball Lightning, Eye of the Storm

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-storm-corsair.png at 1536 × 2304 (6 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Storm (the Storm Corsair) school of the king's royal spells. EXACTLY 24 separate illustrations, 4 equal columns by 6 equal rows, seamless TRANSPARENT background. 6 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: electric sapphire, sea-green, white-blue cores, indigo edges and spray. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: SPARK. Four stages: a small jumping spark: a blue-white point, a crackling zigzag spark leaping down to the ground, a bright star of fine filaments at the contact, then tiny blue forks fading. Row 2: SQUALL. Four stages: a healing rain squall over a wide area: a small dark-blue cloud, the cloud raining soft silver-blue drops with a sea-green glow, the rain splashing in gentle rings on the ground, then a few last drops and mist. Row 3: STATIC. Four stages: a cross-shaped crackle of static along the ground: a spark at the centre, four zigzag arms of static running out in a plus shape, the arms branching and flickering, then fading blue threads. Row 4: SEA SPRAY. Four stages: a protective wave of sea spray, an EMPTY CENTRE for a character: a curl of sea-green water at the feet, a tall wave arching round with white foam and a shimmering shield edge, the wave breaking into spray and droplets, then mist and foam flecks. Row 5: BALL LIGHTNING. Four stages: a rolling ball of lightning moving downward: a crackling small orb, a large bright orb of blue-white energy with arcs whipping round it and a trail, the orb bursting into a web of arcs, then scattered sparks. Row 6: EYE OF THE STORM. Four stages: a lightning strike from a small storm eye above: a tiny swirling indigo cloud eye, a jagged white-blue bolt from the eye to the ground with a burst at its foot, the bolt branching and fading into after-images, then wisps of cloud and sparks.
```

#### Thorns (the Rose Duchess): Thorn Dart, Rosewater, Briar Lash, Thorn Mantle, Wilt, The Garden's Due

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-rose-duchess.png at 1536 × 2304 (6 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Thorns (the Rose Duchess) school of the king's royal spells. EXACTLY 24 separate illustrations, 4 equal columns by 6 equal rows, seamless TRANSPARENT background. 6 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: deep crimson rose, dark thorny green, gold pollen and violet shadow. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: THORN DART. Four stages: a flying thorn dart: a small green sparkle, a long sharp curved thorn flying with a red-tipped point and a short leaf trail, the dart striking with a burst of green poison and red petals, then a few falling petals. Row 2: ROSEWATER. Four stages: a healing spring of rosewater, an EMPTY CENTRE for a character: a ring of pink water at the feet, a fountain of rose-pink water with floating petals rising round the figure, the fountain shimmering with gold pollen, then petals drifting down. Row 3: BRIAR LASH. Four stages: a lash of thorny briars along the ground from left to right: a sprouting tendril, a long whipping briar with sharp thorns and dark leaves cracking across, the briar curling back with flying leaves, then a few thorns and leaves on the ground. Row 4: THORN MANTLE. Four stages: a protective mantle of thorny vines, an EMPTY CENTRE for a character: vines sprouting at the feet, a tall woven shell of thorny vines with crimson roses blooming, the shell glowing with gold pollen, then the vines withering into falling leaves. Row 5: WILT. Four stages: a wave of withering in a diamond shape on the ground: dark violet cracks spreading, a ring of shrivelled black thorns and grey dust rising, petals turning to ash and blowing outward, then faint grey ash. Row 6: THE GARDEN'S DUE. Four stages: a giant rose blooming then snapping shut on its prey: a tight crimson bud rising from the ground, a huge open rose with gleaming thorns and gold light at its heart, the petals snapping closed with a burst of thorns, then scattered petals and thorns.
```

#### Stars (the Moon Oracle): Moonbeam, Falling Star, Gravity Well, Comet, Time Slip, Eclipse

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-moon-oracle.png at 1536 × 2304 (6 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Stars (the Moon Oracle) school of the king's royal spells. EXACTLY 24 separate illustrations, 4 equal columns by 6 equal rows, seamless TRANSPARENT background. 6 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: deep indigo night, silver moonlight, pale violet, starlight white and soft cyan. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: MOONBEAM. Four stages: a slender beam of moonlight from above: a crescent moon spark overhead, a narrow silver beam falling to the ground with a pale violet edge, a moon-shaped impact flare with star flecks, then silver motes. Row 2: FALLING STAR. Four stages: a small falling star landing: a twinkling star high up, the star streaking down with a long silver-cyan trail, a cross-shaped starburst on the ground, then tiny stars scattering. Row 3: GRAVITY WELL. Four stages: a swirling well of gravity on the ground: a small dark point, a spiralling indigo vortex with silver streaks pulled inward and floating debris, the vortex collapsing into a bright point, then a faint ring ripple. Row 4: COMET. Four stages: a comet crossing sideways from left to right: a bright head appearing, a blazing comet with a long silver-violet tail streaking across, the comet passing with sparkling debris, then a fading trail of stardust. Row 5: TIME SLIP. Four stages: a clockwork ripple of time, an EMPTY CENTRE for a character: a small silver clock-face glyph at the feet, a ring of glowing roman-numeral runes turning round the figure, the ring spinning faster with streaks of cyan light, then fading rune sparks. Row 6: ECLIPSE. Four stages: a dark eclipse overhead: a black disc beginning to cover a silver moon, a full eclipse with a blazing violet-white corona and dark rays reaching down, the corona flaring and dimming, then a faint ring of light in the dark.
```

#### Death (the Gilded Necromancer): Grave Bolt, Bone Spear, Death Mark, Corpse Burst, Army of the Dead

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-gilded-necromancer.png at 1536 × 1920 (5 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Death (the Gilded Necromancer) school of the king's royal spells. EXACTLY 20 separate illustrations, 4 equal columns by 5 equal rows, seamless TRANSPARENT background. 5 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: bone ivory, sickly green soul-fire, black and gold, deep violet shadow. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: GRAVE BOLT. Four stages: a bolt of grave magic: a small green soul-spark, a skull-headed bolt of green fire with a black-gold trail, the bolt bursting into green flame with a faint skull face, then wisps of green smoke. Row 2: BONE SPEAR. Four stages: a spear of bone erupting along the ground downward: bone splinters breaking the earth, a long jagged spear of ivory bone thrusting through with gold rings and green fire, the spear cracking apart, then bone chips and dust. Row 3: DEATH MARK. Four stages: a cursed death mark over a foe: a small gold sigil glowing, a large hovering skull sigil of gold and green fire, the sigil slamming down as a burst of black and green flame, then a faint glowing rune on the ground. Row 4: CORPSE BURST. Four stages: a corpse bursting in green soul-fire: a crack of green light on the ground, an explosion of green flame with bone fragments and black smoke, the burst spreading as rings of sickly fire, then smouldering green embers and bones. Row 5: ARMY OF THE DEAD. Four stages: wraiths rising from the ground: a green rune circle opening, a ghostly hooded wraith of green-white smoke rising from the circle with gold eyes, the wraith fully risen with trailing tatters, then the circle closing in green sparks.
```


## Done (kept for reference, nothing to paint)

**The Long Road's eight (PR #900), wired in (LONG-ROAD-ART, `docs/notes/long-road-art.md`):** the signpost on the Battle Overlook and on
the road's way to start from a waystone; the road map's parchment scroll, its waystones unreached and reached and its three stage pins; the
four waystone medals and the road's achievement medal; the waystone's moment over its card; Gravesong's glow behind its relic. The prompts
stay in `docs/notes/long-road-art-prompts.md`.

**The Gloaming Dealer, the achievement medals, the castle gates' three buildings, the opening backdrop, the summoning's dais and the White
Werewolf's sheet (PR #884, #883, #882, #869), wired in (ART-WIRE-7, `docs/notes/art-wire-7b.md`):** the Dealer at Hester's stall; eight
themed medals, one for each achievement; the Summoning Sanctum, the Hall of Heroes and the Eidolon Shrine on their cards and on the Castle
map; the backdrop behind the title card, the king pick and the starter pick; the dais under the new hero on the summoning's reveal; the
White Werewolf at twice the density on the board (its third try, passed by `tools/foe-hires/check.py`). The prompts stay in the notes.

**The kept relics, the Burning Boons, the relic pieces, the last calm idles and the last rear strip (PR #862, #873, #863, #872, #871), wired in
(ART-WIRE-6b, `docs/notes/art-wire-6b.md`):** the 17 kept relics' icons with their glow layers (no stand-in left; the glow breathes behind
each), the Hall's Bellows and the Fire Warden's Bucket, the Reliquary's painting (its building card), the Relic Altar (its card's head) and
the Unique frame's painted base; Ayame's and Edmund's calm idles (off the calmed list); the awakened Demon Swordsman's rear attack
in-betweens. The prompts stay in the notes.

**The rest of rear art 2 and the calm idles (PR #849, #850), wired in (ART-WIRE heroes 2, `docs/notes/art-wire-heroes.md`):** three
rear in-between strips (the Dhampir's attack, the Vampire Lord's attack2, the Werewolf red look's attack) and 17 calm idles, Bataar's and
Astrax's rears among them on their second try; off the calmed list. The prompts stay in the notes.

**Boss entrance: the title card's banner (BOSS-ENTRANCE, PR #851), wired in:** the torn crimson war banner behind a boss's name as it
arrives, packed to `src/art/ui/boss-banner.webp` and laid 9-sliced behind the card's words (`docs/notes/boss-entrance.md`). The prompt
stays in `docs/notes/boss-entrance-art-prompts.md`.

**Rear art 2 and the calm idles (REAR-ART 2, PR #836; CALM-IDLES, PR #837), wired in (ART-WIRE heroes, `docs/notes/art-wire-heroes.md`):** the
Arc Blade's rears (both forms), the awakened Astral Sphinx's and Astrax's, 28 cels each, laid by `tools/rear-audit/pack.py`; 46 rear attack
in-between strips (`pack-hero-inbetweens.py`, laid as drawn, then `register-inbetweens.py`); and 38 calm standing idles laid into their
sheets' idle rows (`tools/art-wire-heroes/lay-idles.py`), Kian and Itzel among them, off the calmed list. The prompts stay in
`docs/notes/rear-art-prompts.md` and `docs/notes/calm-idles-art-prompts.md`.

**Hero Field statues (HERO-ROW), painted (PR #842) and wired in (`docs/notes/hero-row.md`):** the plinth, the stone and the veiled statue in
`art-source/hero-row/`, packed by `tools/hero-row/pack.py` into `src/art/hero-field/statue-*.webp`.
**Foe sheets sharpened (FOE-HIRES), painted (PRs #839, #840, #841, and the second tries #847, #848) and wired in (FOE-HIRES-WIRE, `docs/notes/foe-hires-wire.md`):** 25 of the 26 sheets in `art-source/foe-hires/` checked by `tools/foe-hires/check.py` and packed by `tools/foe-hires/pack.py` into `src/art/units/hires/`: the Orc Grunt, Orc Archer, Orc Brute, Skeleton, Bone Archer, Skeleton Spearman, Black and Red Werewolves, the three Grove Satyrs, the Imp, the Alpha Werewolf, Boar King, Bone Captain, Devil Leader, Gorgon Queen, Nine-Tails, Orc Warlord, Minotaur Champion and Orc Chieftain, the three Golems and Vaelkhar. The White Werewolf is sent back again (above).

**Rear views drawn again and the side-on rears (REAR-AUDIT), painted (PR #803) and wired in (REAR-ART, `docs/notes/rear-art.md`):** the 925
cels in `art-source/rear-views/` laid into 37 rear sheets by `tools/rear-audit/pack.py` (the base Strigoi's with #771's by
`tools/attack-redraw/pack-vampire-wings.py`), each set scaled as one to its sheet's body height about its feet, as most came back drawn
smaller than asked; the Inquisitor's walk 7 and 8; and Orrun's rear alternate in-betweens (`art-source/hero-attack-inbetweens/orrun-rear-alternate.png`,
packed by `tools/attack-redraw/pack-hero-inbetweens.py`). The rear attack in-betweens drawn for the old rear attacks were taken out. The
prompts stay in `docs/notes/rear-views-art-prompts.md` and `docs/notes/rear-audit-art-prompts.md`.

**Blinded, the new ailment (EIDOLON-RIDERS), painted (PR #815) and wired in:** the glare and the eye icon from `art-source/eidolon-riders/blind.png`, cut by `tools/status-fx/import-status-art.py` and laid in the status atlas's blind row in place of the gold stand-ins (`docs/notes/eidolon-riders.md`). The prompt stays in `docs/notes/eidolon-riders-art-prompts.md`.

**Landed and wired in (QUEST-BOARD-ART, `docs/notes/quest-board.md`):** the quest board's 18 paintings (PR #816): the village notice board, the six papers open and sealed (swapped in place as a paper is read), the seal (whole, cracked, broken), the nail and its flag, the stamp's frame (COMPLETE written over it in the game's letters) and the scraps, packed by `tools/quest-board/pack.py` to `src/art/quest-board/`. The prompts stay in `docs/notes/quest-board-art-prompts.md`.

**Painted on 3 December, being wired in:** Nivra's coil and spring (PR #792). Its prompts stay in `docs/notes/eidolon-epic-art-prompts.md`.

**Landed and wired in (BATTLE-VISTA, `docs/notes/battle-vista.md`):** the 17 views below the battlefield (PR #798), packed to `src/art/vista/` by `tools/battle-vista/pack.py` and laid locked to the board, each plateau measured (`tools/battle-vista/plateau.py`) and fitted under the board's tiles. Their prompts stay in `docs/notes/battle-vista-art-prompts.md`.

**The Hero Field's spirit plain and the quest notes (HERO-FIELD), painted (PR #799) and wired in:** the plain packed by
`tools/hero-field/pack.py` to `src/art/hero-field/field.webp`, the Heroes tab's background, with ALIVE life laid over it (its shafts
breathing, its rune ring's stars glowing in turn round the ring, its far stones glinting, mist and motes drifting); the note, its seal and
the board's bundle to `src/art/war-table/quest-*.webp`, pinned on the war table's map (`docs/notes/hero-field.md`). The prompts stay in
`docs/notes/hero-field-art-prompts.md`.

**Landed and wired in (ART-WIRE-5, `docs/notes/art-wire-5b.md`):** the kings' fuller sheets (PR #782, 60 sheets: cut by
`tools/combat-king/cut-art.py`, the 16-frame idles breathing slower and mirrored for the west views, each cast's light leaving the painted
hand), and the nine defeated armies' toppled war-table pieces (PR #787: packed by `tools/war-table/pack.py`, the topple ending on them).
**Landed, not used (REAR-AUDIT):** the Strigoi's seven rear cels facing away (PR #783) and Orrun's rear alternate (PR #784) came back
off-model; both were drawn again in PR #803 (below), and those are wired in. **Landed, being wired in (EIDOLON-EPIC 4):** the four Eidolon redraws with Askel's
in-breath and howl (PR #785).

**The six Eidolons' painted motions (EIDOLON-EPIC), landed (PR #775) and wired in:** the 30 strips, packed by `tools/eidolon-epic/pack_strips.py` to `src/art/eidolons/fx/motion-<id>-<beat>.webp` (6.2 MB) and played by `src/eidolonEpic.ts` from the beats in `src/eidolonEpicRules.ts` `MOTIONS` (`docs/notes/eidolon-epic.md`).

**Landed on 3 December, being wired in now:** the King First quest kings' five faces
and the three groups' crests (PR #767, wired: the faces on the quest cards, the stories and the Quest complete card, the crests on the group pick;
`tools/king-first/faces_crests.py`), and the king on the field's 80 sheets for ten rulers (PR #768, COMBAT-KING; wired by COMBAT-KING-ART: cut and lined up by
`tools/combat-king/cut-art.py`, each ruler on its own magic disc rendered in Blender, `docs/notes/combat-king-art.md`). The keep map
needs no fallback painting: its Blender castle stands.

**Landed and wired in (ART-WIRE-FINAL):** the last 24 alternate attack in-betweens (PR #770, ATTACK-INBETWEENS: 23 strips packed; Orrun's rear alternate left out, as its first cel turns the stag's head side-on, so that row keeps the shared lean) and the Blood Gargoyle's rear wings (PR #771, every cel). The Strigoi's rear sheet keeps its old art until seven cels are redrawn facing away (priority 2 above). See `docs/notes/attack-animation-review.md`, "Final alternates and rear wings".

### Merge flair: fire and dark flame (MERGE-FLAIR): landed and wired in

Every merge plays a short reaction by the hero's kind (`src/mergeFlairRules.ts`, `docs/notes/thumb-hud.md`); its effect strips are
rendered in Blender (`tools/blender-fx/merge/merge.py`, packed into `src/art/fx/merge/atlas.png`). Seventeen of the nineteen read well;
two do not: the dragons' ring of fire and the dark heroes' flame are hard cones in Blender. They were painted (`art-source/merge-flair/`, PR #731) and
are packed into the atlas in place of the renders (`PAINTED` in `tools/blender-fx/merge/pack.py`); the prompts are kept for reference. References: `src/art/fx/merge/atlas.png` (the strips as they are: one row each, `flame` is row 17, `shadow` row 19, 96 px
cells; see `atlas.json`), `docs/samples/thumb-hud/flair-dragon.png` and `flair-dark.png` (how they play on the board), and the aura
atlas `src/art/fx/aura/atlas.png` for the soft, glowing finish the effects share.

```
Repository hpatter9/legends-of-the-fall, branch art/merge-flair. Save as art-source/merge-flair/flame.png.
A horizontal strip of 10 animation frames, each 192 x 192 px (the whole image 1920 x 192), on a fully transparent background.
A ring of fire bursting up round a small hero's feet (the hero is not drawn): seen a little from above, the ring lies flat as an ellipse
about 110 px wide at the bottom of each frame (its centre 154 px down), tongues of flame licking up from it, orange-gold at the roots
and white-yellow at the tips, rising to about 90 px high by frame 4 and falling back, thin embers drifting up; frame 1 a small flicker,
frame 10 a faint glowing ring. Soft-edged glowing flame (not cones, not cartoon spikes), as a painted fire effect in a dark gothic
fantasy game: rich colour, clean silhouette, no text, no logo, no watermark, original work. Match the soft glow of the effects in
src/art/fx/aura/atlas.png.
```

```
Repository hpatter9/legends-of-the-fall, branch art/merge-flair. Save as art-source/merge-flair/shadow.png.
A horizontal strip of 10 animation frames, each 192 x 192 px (the whole image 1920 x 192), on a fully transparent background.
Dark flame rising round a small hero standing at the middle (the hero is not drawn; leave a clear upright gap about 50 px wide and
100 px tall above the point 154 px down): wisps of deep violet and black fire curling up on both sides and behind, edged with a thin
magenta-violet glow, from a dark pool of light on the ground; rising to about 120 px by frame 5, thinning to drifting smoke by frame 10.
Soft-edged, smoky and alive (not cones or spikes), as a painted effect in a dark gothic fantasy game: rich colour, clean silhouette,
no text, no logo, no watermark, original work. Match the soft glow of the effects in src/art/fx/aura/atlas.png.
```

Earlier prompt files whose art has all landed: army war room, the assault holds, battle polish, the Bloodtusk structures, the castle tab,
the royal hall, cosmetics, crown terraces, expansion 2, the living screens, Inti and Minh, the pause medallion, quest complete, the release
audit, relics, the rune bench, the shattered crown, the twenty heroes, the Weekly Trial, the store screens and icon, the party line's
king's banner (PL1, PR #734), King First's eight emblem sheets, tree band, node frames, king's plate and king card (PR #732; wired in
KING-FIRST 7), and the 45 awakened heroes repainted at twice the size (HERO-HIRES, wired as HERO-HIRES-WIRE:
`docs/notes/hero-hires.md`). The castle remake and
the royal hall, cosmetics, crown terraces, the art sweep's coin, arrows, small icons, chests and tomes (ART-SWEEP A to G, wired in:
`notes/art-sweep.md`), expansion 2, the living screens, Inti and Minh, the pause medallion, quest complete, the release
audit, relics, the rune bench, the shattered crown, the twenty heroes, the Weekly Trial, the store screens and icon, the party line's king's banner (PL1, PR #734), the war table (WAR-TABLE, PR #766: wired in by WAR-TABLE-ART). The castle remake and
the Bloodtusk weathering prompts are retired (the castle tab becomes the Keep map; the Assault was withdrawn).
- **Cutscene paintings** (CINE-PAINTED 1 to 55, [cine-painted](notes/cine-painted-art-prompts.md), the owner's PR #725): the 16 lands,
  the 28 foes, the 10 rulers and the Last Keep's title panel, wired by CINE-WIRE (`src/art/cine/`, `src/render/paintedArt.ts`); every
  story film now plays painted.

Wired by ART-WIRE-SMALL (`notes/art-wire-small.md`): the tutorial's pointing hand (FS1), the trait perks' summons, the battlefield
traps, life and set pieces (LAND-IDENTITY; its sheet 3's last row, the small creatures' frames, came back as specks and is not used),
the nemesis temperaments, the ground fire loop, Ilyra's guardian (frames 3 and 4 are cut by their cell's edge and are left out), the
stone golem and the Sort, Filter and pack-tab buttons.
## Adding a request (for builders)

When a change needs art that the packs and `src/art/` don't have:

1. Write the prompts in `docs/notes/<topic>-art-prompts.md` as CLAUDE.md says (one fenced prompt per image or sheet: the repo, the
   `art/<topic>` branch, the file under `art-source/`, the canvas size, a transparent background, the game's style, and a line naming
   the reference files in the repo to look at), and **copy each prompt in full into The prompts section of this file** too: the
   owner pastes from this one file.
2. Add one row to **The list** above: priority (1 = a player sees it all the time or a stand-in looks bad; 2 = often; 3 = rarely), the
   request's name, the image count, a link to the prompts, the branch, and one line on what it is for.
3. Use a plain stand-in in the game until the art lands, and say so in your note.
4. When the art is merged and wired in, move the row to **Done** and take its prompts out of **The prompts**.
