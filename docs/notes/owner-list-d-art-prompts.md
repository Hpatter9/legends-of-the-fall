# OWNER-LIST D: art prompts

Two of the owner's faults need new art (`docs/notes/owner-list-d-2.md`); nothing was repainted by a builder. Each fenced block is one
image: paste it to ChatGPT as it is, with the reference files it names attached.

## Raiden's hands (item 5: "Raiden drawn art screen: his hands are backwards")

Raiden is the War Drummer (`warDrummer`). His painting (`src/art/heroes/warDrummer.webp`, shown on his hero page's art and as his
arrival; its cut-out `warDrummer-portrait.webp` is his portrait in the films, the court and the Crown Terrace) has both hands wrong, in
the painting itself (the game does not mirror it: the shipped file matches `art-source/heroes-20/warDrummer.png`):

- **His left hand** (the lower one, at the picture's right, on the stick that rests on the drum) is a right hand: the back of the hand
  faces us, there is no thumb, and the stick passes behind the hand. A left hand on that arm would show its fingers closed round the
  front of the stick and its thumb over them.
- **His right hand** (raised, top left) sits a quarter-turn wrong on its wrist: the stick runs straight on from the forearm, its butt
  cap against the bracer, the knuckles lying along the arm's line.

`docs/samples/owner-list-d/raiden-hands.png` shows both, enlarged. Two files, on the branch `art/owner-list-d`. Once they land:
`src/art/heroes/warDrummer.webp` and `warDrummer-portrait.webp` are made from them as HERO art was (`docs/notes/twenty-heroes.md`), and
`src/art/crown-terrace/hero-warDrummer.webp` is cut from the cut-out (`tools/crown-terrace/pack.py`).

### R1. Raiden's painting, the hands put right (`art-source/heroes-20/warDrummer.png`)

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

### R2. Raiden's cut-out, the same figure (`art-source/heroes-20/warDrummer-cutout.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/heroes-20/warDrummer-cutout.png (replacing the old cut-out).
The same figure as the corrected art-source/heroes-20/warDrummer.png, alone: Raiden with his drum, its frame and his two drumsticks, the whole figure from head to boots, cut out cleanly on a FULLY TRANSPARENT background, 1024 x 1536, the figure in the same place and at the same size as in the old cut-out (reference). Both hands as corrected in that painting: the left hand (at the right of the picture) a true left hand with its fingers round the front of the stick and its thumb closed over them; the raised right hand a true right fist with the stick at an angle to the forearm. No ground, no storm, no sound rings, no shadow.
In the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry). No text, no lettering, no logos, no frame, no UI, no watermark; original work.
```

References: src/art/heroes/warDrummer-portrait.webp (the old cut-out: the same figure, place and size); the corrected art-source/heroes-20/warDrummer.png from R1

## The Iron Stag, one look (item 4: "Is the stag king black or white?")

The Iron Stag (the first ruler a save can choose, `iron_stag`) is two different men in the game's pictures
(`docs/samples/owner-list-d/iron-stag-contact-sheet.png`):

- **A Black man with a grey beard, in a blue and gold surcoat**: his film figure (`src/art/cine/ruler-iron_stag.webp`) and the two
  faces cut from it: the king's badge (`rulers/iron_stag-head.webp`) and the king's pick (`rulers/iron_stag-bust.webp`).
- **A white man with a long white beard, in steel and a red ermine cloak**: his ruler atlas (`rulers/iron_stag.png`: the throne room
  and the old films), seated on the Crown Terrace and the keep (`crown-terrace/ruler-iron_stag.webp`), and all six of his battlefield
  strips (`king-field/iron_stag-*.webp`).

**The owner chooses one; paint only that choice's prompts.** Branch `art/iron-stag`.

- **Choice B, he is the white-bearded king in red** (what the battlefield, the throne and the terrace show): ONE painting, S-B1. The
  badge and the pick are then cut from it again (`python3 tools/king-first/ruler_heads.py`, `python3 tools/king-faces/cut.py`).
- **Choice A, he is the Black king in blue and gold** (what the badge, the pick and the films show): EIGHT sheets, S-A1 to S-A8 (the
  atlas, the seated figure and six strips); the strips are then cut by `tools/combat-king/cut-art.py`, the casting hand measured again.

### S-B1. CHOICE B (the white-bearded king in red: one painting). The Iron Stag's film figure (`art-source/cine/ruler-iron_stag.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/cine/ruler-iron_stag.png (replacing the old figure).
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Iron Stag as he is drawn in src/art/rulers/iron_stag.png and art-source/king-field/iron_stag-idle-se.png: an older white man with pale weathered skin, white hair and a long full white beard, a gold crown, heavy dark steel plate armour with gold trim, a great red cloak trimmed in ermine with a gold stag on it, and a longsword held point-down before him. The Veteran: old scars, a treasured keepsake and a steady hand. The whole figure from head to feet, standing, three-quarter view facing slightly right, one hand raised in command and the other on the pommel of his sword, filling most of the canvas height (the same place and size as the old figure, reference), warm rim light, on a fully transparent background (a clean cut-out). The face clear and well lit: it is cut out as his portrait.
In the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry). No text, no lettering, no logos, no frame, no UI, no watermark; original work.
```

References: src/art/rulers/iron_stag.png and art-source/king-field/iron_stag-idle-se.png (the man and the costume to paint); src/art/cine/ruler-iron_stag.webp (the old figure: the pose, the place, the size and the finish to keep, NOT the man or the blue surcoat); src/art/crown-terrace/ruler-iron_stag.webp (the same king seated)

### S-A1. CHOICE A (the Black king in blue and gold: eight sheets). The Iron Stag's ruler atlas (`art-source/rulers/iron_stag.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/rulers/iron_stag.png.
Repaint the Iron Stag's action atlas for a mobile game: 896 x 1792 px, a grid of 4 columns and 8 rows of 224 x 224 px cells on a fully transparent background, the SAME poses in the same cells as the reference atlas (src/art/rulers/iron_stag.png; the rows are idle, walk, strike, cast, hurt, dead, seated, command; four frames a row), the figure the same size and in the same place in every cell. Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it. Keep the longsword.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: src/art/rulers/iron_stag.png (the atlas: every pose and cell to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)

### S-A2. CHOICE A. The Iron Stag seated, for the Crown Terrace and the keep (`art-source/crown-terrace/ruler-iron_stag.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/crown-terrace/ruler-iron_stag.png.
Repaint the Iron Stag seated on his antlered throne, 720 x 926 px on a fully transparent background, the same throne, pose, place and size as the reference (src/art/crown-terrace/ruler-iron_stag.webp, drawn here at twice its size). Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: src/art/crown-terrace/ruler-iron_stag.webp (the throne and the pose to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)

### S-A3. CHOICE A. The Iron Stag on the battlefield: idle-ne (`art-source/king-field/iron_stag-idle-ne.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/king-field/iron_stag-idle-ne.png (replacing the old strip).
Repaint this strip: a horizontal strip of 16 animation frames, each 224 x 224 px (the whole image 3584 x 224), on a fully transparent background: the 16-frame idle seen from behind (turned three-quarters away, looking up and to the right). The SAME frames, poses and timing as the reference strip (art-source/king-field/iron_stag-idle-ne.png), frame for frame, the feet at the middle of each frame's bottom edge about 12 px up, the figure about 200 px tall and in the same place in every frame. Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: art-source/king-field/iron_stag-idle-ne.png (the strip: every frame to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)

### S-A4. CHOICE A. The Iron Stag on the battlefield: idle-se (`art-source/king-field/iron_stag-idle-se.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/king-field/iron_stag-idle-se.png (replacing the old strip).
Repaint this strip: a horizontal strip of 16 animation frames, each 224 x 224 px (the whole image 3584 x 224), on a fully transparent background: the 16-frame idle seen from the front (turned three-quarters towards us, looking down and to the right). The SAME frames, poses and timing as the reference strip (art-source/king-field/iron_stag-idle-se.png), frame for frame, the feet at the middle of each frame's bottom edge about 12 px up, the figure about 200 px tall and in the same place in every frame. Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: art-source/king-field/iron_stag-idle-se.png (the strip: every frame to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)

### S-A5. CHOICE A. The Iron Stag on the battlefield: cast (`art-source/king-field/iron_stag-cast.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/king-field/iron_stag-cast.png (replacing the old strip).
Repaint this strip: a horizontal strip of 12 animation frames, each 224 x 224 px (the whole image 2688 x 224), on a fully transparent background: the 12-frame cast (wind-up, release up and to the right with a burst of #e6bc67 light, recovery). The SAME frames, poses and timing as the reference strip (art-source/king-field/iron_stag-cast.png), frame for frame, the feet at the middle of each frame's bottom edge about 12 px up, the figure about 200 px tall and in the same place in every frame. Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: art-source/king-field/iron_stag-cast.png (the strip: every frame to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)

### S-A6. CHOICE A. The Iron Stag on the battlefield: kneel (`art-source/king-field/iron_stag-kneel.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/king-field/iron_stag-kneel.png (replacing the old strip).
Repaint this strip: a horizontal strip of 10 animation frames, each 224 x 224 px (the whole image 2240 x 224), on a fully transparent background: the 10-frame defeat (struck, swaying, sinking to one knee, the head bowed). The SAME frames, poses and timing as the reference strip (art-source/king-field/iron_stag-kneel.png), frame for frame, the feet at the middle of each frame's bottom edge about 12 px up, the figure about 200 px tall and in the same place in every frame. Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: art-source/king-field/iron_stag-kneel.png (the strip: every frame to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)

### S-A7. CHOICE A. The Iron Stag on the battlefield: revive (`art-source/king-field/iron_stag-revive.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/king-field/iron_stag-revive.png (replacing the old strip).
Repaint this strip: a horizontal strip of 12 animation frames, each 224 x 224 px (the whole image 2688 x 224), on a fully transparent background: the 12-frame raising of one hero (the sword planted, the free hand raised, #e6bc67 light gathering in the palm; the last four frames loop). The SAME frames, poses and timing as the reference strip (art-source/king-field/iron_stag-revive.png), frame for frame, the feet at the middle of each frame's bottom edge about 12 px up, the figure about 200 px tall and in the same place in every frame. Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: art-source/king-field/iron_stag-revive.png (the strip: every frame to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)

### S-A8. CHOICE A. The Iron Stag on the battlefield: rise (`art-source/king-field/iron_stag-rise.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/king-field/iron_stag-rise.png (replacing the old strip).
Repaint this strip: a horizontal strip of 10 animation frames, each 224 x 224 px (the whole image 2240 x 224), on a fully transparent background: the 10-frame raising of the whole party (the sword planted, both arms raised wide, light gathering in both hands). The SAME frames, poses and timing as the reference strip (art-source/king-field/iron_stag-rise.png), frame for frame, the feet at the middle of each frame's bottom edge about 12 px up, the figure about 200 px tall and in the same place in every frame. Change only who he is: paint the Iron Stag as he is painted in src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp: an older Black man with dark brown skin, short grey hair and a full grey beard, a scar over the brow and cheek, a tall gold antlered crown, plate armour under a deep blue and gold surcoat with a gold cross and fleur-de-lis, and a red, ermine-trimmed cloak with a gold stag on it.
The game's painted pixel-art style, matching the other rulers' sheets: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

References: art-source/king-field/iron_stag-rise.png (the strip: every frame to keep); src/art/cine/ruler-iron_stag.webp and src/art/rulers/iron_stag-bust.webp (the man and the costume to paint)


## The Treasury's raven packs (item 1: "Ravens are called stones when gained from a chest")

The store builds' Treasury sells ravens (`src/iapRules.ts`: A brace, A flight, An unkindness, A conspiracy of ravens), but its four
pack pictures are still the old purple summoning stones (`src/art/treasury/shop_stones_1..4.webp`). Four pictures, on the branch
`art/owner-list-d`; they drop in over the old files (`src/iapView.ts`), cut to 192 x 192.

### T1. A brace of ravens (`art-source/owner-list-d/shop_ravens_1.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/owner-list-d/shop_ravens_1.png.
Paint a shop pack picture for a mobile game, 768 x 768 px on a fully transparent background, shown at 192 x 192: "A brace of ravens": two ravens perched side by side on a small gilded perch, each with a sealed letter (red wax) in its beak. The raven is the game's own: a large glossy black raven with a heavy beak, a wedge tail and a blue-violet sheen (look at src/art/ui/sweep/stone.webp). Pack 1 of 4: each richer and fuller than the one before, the same angle and light in all four, the picture centred with a 6% clear margin, a bold silhouette readable at 96 px.
In the game's painted gothic dark-fantasy style: hand-painted, gilded brass and gold trim, rich colour, crisp edges. No text, no numbers, no logos, no frame, no watermark; original work.
```

References: src/art/ui/sweep/stone.webp (the game's raven with its letter); src/art/treasury/shop_stones_1.webp (the old pack picture: the size, the angle and the richness to match, NOT the stones); src/art/treasury/shop_crowns_1.webp (a sister pack's finish)

### T2. A flight of ravens (`art-source/owner-list-d/shop_ravens_2.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/owner-list-d/shop_ravens_2.png.
Paint a shop pack picture for a mobile game, 768 x 768 px on a fully transparent background, shown at 192 x 192: "A flight of ravens": five ravens taking wing together from a gilded perch, sealed letters in their beaks. The raven is the game's own: a large glossy black raven with a heavy beak, a wedge tail and a blue-violet sheen (look at src/art/ui/sweep/stone.webp). Pack 2 of 4: each richer and fuller than the one before, the same angle and light in all four, the picture centred with a 6% clear margin, a bold silhouette readable at 96 px.
In the game's painted gothic dark-fantasy style: hand-painted, gilded brass and gold trim, rich colour, crisp edges. No text, no numbers, no logos, no frame, no watermark; original work.
```

References: src/art/ui/sweep/stone.webp (the game's raven with its letter); src/art/treasury/shop_stones_2.webp (the old pack picture: the size, the angle and the richness to match, NOT the stones); src/art/treasury/shop_crowns_1.webp (a sister pack's finish)

### T3. An unkindness of ravens (`art-source/owner-list-d/shop_ravens_3.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/owner-list-d/shop_ravens_3.png.
Paint a shop pack picture for a mobile game, 768 x 768 px on a fully transparent background, shown at 192 x 192: "An unkindness of ravens": a gilded rookery cage-stand crowded with a dozen ravens, several taking off, sealed letters among them. The raven is the game's own: a large glossy black raven with a heavy beak, a wedge tail and a blue-violet sheen (look at src/art/ui/sweep/stone.webp). Pack 3 of 4: each richer and fuller than the one before, the same angle and light in all four, the picture centred with a 6% clear margin, a bold silhouette readable at 96 px.
In the game's painted gothic dark-fantasy style: hand-painted, gilded brass and gold trim, rich colour, crisp edges. No text, no numbers, no logos, no frame, no watermark; original work.
```

References: src/art/ui/sweep/stone.webp (the game's raven with its letter); src/art/treasury/shop_stones_3.webp (the old pack picture: the size, the angle and the richness to match, NOT the stones); src/art/treasury/shop_crowns_1.webp (a sister pack's finish)

### T4. A conspiracy of ravens (`art-source/owner-list-d/shop_ravens_4.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/owner-list-d/shop_ravens_4.png.
Paint a shop pack picture for a mobile game, 768 x 768 px on a fully transparent background, shown at 192 x 192: "A conspiracy of ravens": a great gilded rookery tower-top with a dark cloud of ravens wheeling up out of it, sealed letters carried among them, a soft gold glow behind: the richest of the four. The raven is the game's own: a large glossy black raven with a heavy beak, a wedge tail and a blue-violet sheen (look at src/art/ui/sweep/stone.webp). Pack 4 of 4: each richer and fuller than the one before, the same angle and light in all four, the picture centred with a 6% clear margin, a bold silhouette readable at 96 px.
In the game's painted gothic dark-fantasy style: hand-painted, gilded brass and gold trim, rich colour, crisp edges. No text, no numbers, no logos, no frame, no watermark; original work.
```

References: src/art/ui/sweep/stone.webp (the game's raven with its letter); src/art/treasury/shop_stones_4.webp (the old pack picture: the size, the angle and the richness to match, NOT the stones); src/art/treasury/shop_crowns_1.webp (a sister pack's finish)
