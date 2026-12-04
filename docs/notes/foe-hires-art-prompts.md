# FOE-HIRES: prompts for the foe sheets painted again at twice the pixel density

The foes read soft or blocky on a phone (docs/notes/foe-hires.md): in a fight the camera stands at about 2.1, so a foe's sheet pixel is two to three device pixels across (a boss's three to four), and the smallest sheets (the werewolves, the skeletons, the satyrs) show their pixels as blocks. Real-ESRGAN was tried on three (docs/samples/foe-hires/esrgan-*.png) and redrew the faces (the orc archer's face became a blank, the skeleton's skull lost its eyes), so it is not wired. Each sheet below is to be painted again at twice the density, on the same grid at twice the size: the builder then halves the scale the sheet is drawn at, so it stands exactly as large as now and its reach and hit box do not move.

Each prompt stands alone: paste everything inside its fence into ChatGPT with the references it names attached. The groups are in the order to paint them: the foes seen most first. This file is written by `tools/foe-hires/prompts.py`; the same prompts are in `docs/art-needed.md`.

## Army foes (`art/foe-hires-army`)

The common foes of the first armies, in nearly every wave: they stand at two to three device pixels a sheet pixel in a fight, so they read blocky.

### Orc Grunt (the orcs)

`src/art/units/hk_orc_grunt.png`, 360 x 340 now, cels 72 x 68.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Orc Grunt (the orcs) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/hk_orc_grunt.png: one RGBA PNG, exactly 720 x 680 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 5 cels, each cel 144 x 136 px (twice the 72 x 68 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 dead, row 5 hurt; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 135 of the cel (the top row is 0) and the body is about 128 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/hk_orc_grunt.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-orcGrunt.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Orc Archer (the orcs)

`src/art/units/hk_orc_archer.png`, 370 x 345 now, cels 74 x 69.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Orc Archer (the orcs) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/hk_orc_archer.png: one RGBA PNG, exactly 740 x 690 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 5 cels, each cel 148 x 138 px (twice the 74 x 69 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 dead, row 5 hurt; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 137 of the cel (the top row is 0) and the body is about 134 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/hk_orc_archer.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Orc Brute and Clan Brute (the orcs, the ogres)

`src/art/units/hk_orc_brute.png`, 490 x 475 now, cels 98 x 95.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Orc Brute and Clan Brute (the orcs, the ogres) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/hk_orc_brute.png: one RGBA PNG, exactly 980 x 950 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 5 cels, each cel 196 x 190 px (twice the 98 x 95 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 dead, row 5 hurt; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 187 of the cel (the top row is 0) and the body is about 182 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/hk_orc_brute.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Skeleton (the undead)

`src/art/units/skeleton_warrior.png`, 756 x 390 now, cels 108 x 78.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Skeleton (the undead) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/skeleton_warrior.png: one RGBA PNG, exactly 1512 x 780 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 7 cels, each cel 216 x 156 px (twice the 108 x 78 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 153 of the cel (the top row is 0) and the body is about 116 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/skeleton_warrior.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-skeleton.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Bone Archer and Bone Volley (the undead)

`src/art/units/skeleton_archer.png`, 1350 x 375 now, cels 90 x 75.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Bone Archer and Bone Volley (the undead) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/skeleton_archer.png: one RGBA PNG, exactly 2700 x 750 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 15 cels, each cel 180 x 150 px (twice the 90 x 75 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 147 of the cel (the top row is 0) and the body is about 128 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/skeleton_archer.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Skeleton Spearman (the undead)

`src/art/units/skeleton_spearman.png`, 882 x 470 now, cels 126 x 94.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Skeleton Spearman (the undead) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/skeleton_spearman.png: one RGBA PNG, exactly 1764 x 940 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 7 cels, each cel 252 x 188 px (twice the 126 x 94 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 185 of the cel (the top row is 0) and the body is about 164 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/skeleton_spearman.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Black Werewolf (the beasts)

`src/art/units/werewolf_black.png`, 1254 x 450 now, cels 114 x 90.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Black Werewolf (the beasts) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/werewolf_black.png: one RGBA PNG, exactly 2508 x 900 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 11 cels, each cel 228 x 180 px (twice the 114 x 90 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 177 of the cel (the top row is 0) and the body is about 114 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/werewolf_black.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Red Werewolf (the beasts)

`src/art/units/werewolf_red.png`, 1254 x 450 now, cels 114 x 90.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Red Werewolf (the beasts) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/werewolf_red.png: one RGBA PNG, exactly 2508 x 900 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 11 cels, each cel 228 x 180 px (twice the 114 x 90 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 177 of the cel (the top row is 0) and the body is about 114 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/werewolf_red.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### White Werewolf (the beasts)

`src/art/units/werewolf_white.png`, 1254 x 450 now, cels 114 x 90.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the White Werewolf (the beasts) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/werewolf_white.png: one RGBA PNG, exactly 2508 x 900 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 11 cels, each cel 228 x 180 px (twice the 114 x 90 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 177 of the cel (the top row is 0) and the body is about 114 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/werewolf_white.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-wolfWhite.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Grove Satyr (the wildwood)

`src/art/units/satyr_1.png`, 576 x 340 now, cels 72 x 68.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Grove Satyr (the wildwood) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/satyr_1.png: one RGBA PNG, exactly 1152 x 680 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 144 x 136 px (twice the 72 x 68 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 133 of the cel (the top row is 0) and the body is about 130 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/satyr_1.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-groveSatyr1.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Grove Satyr, the second (the wildwood)

`src/art/units/satyr_2.png`, 640 x 355 now, cels 80 x 71.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Grove Satyr, the second (the wildwood) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/satyr_2.png: one RGBA PNG, exactly 1280 x 710 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 160 x 142 px (twice the 80 x 71 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 139 of the cel (the top row is 0) and the body is about 132 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/satyr_2.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Grove Satyr, the third (the wildwood)

`src/art/units/satyr_3.png`, 704 x 335 now, cels 88 x 67.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Grove Satyr, the third (the wildwood) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/satyr_3.png: one RGBA PNG, exactly 1408 x 670 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 176 x 134 px (twice the 88 x 67 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 133 of the cel (the top row is 0) and the body is about 132 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/satyr_3.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Imp (the infernal army)

`src/art/units/hk_imp.png`, 370 x 325 now, cels 74 x 65.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Imp (the infernal army) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/hk_imp.png: one RGBA PNG, exactly 740 x 650 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 5 cels, each cel 148 x 130 px (twice the 74 x 65 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 dead, row 5 hurt; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 127 of the cel (the top row is 0) and the body is about 122 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/hk_imp.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-hellImp.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

## Bosses (`art/foe-hires-bosses`)

The armies' bosses, drawn half as large again as a foe: the smallest sheets stand at three to four device pixels a sheet pixel.

### Alpha Werewolf (the beasts' boss)

`src/art/units/alpha_werewolf.png`, 1254 x 450 now, cels 114 x 90.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Alpha Werewolf (the beasts' boss) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/alpha_werewolf.png: one RGBA PNG, exactly 2508 x 900 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 11 cels, each cel 228 x 180 px (twice the 114 x 90 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 177 of the cel (the top row is 0) and the body is about 120 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/alpha_werewolf.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-alphaWolf.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Gorgon Queen (a boss)

`src/art/units/gorgon_queen.png`, 2272 x 470 now, cels 142 x 94.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Gorgon Queen (a boss) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/gorgon_queen.png: one RGBA PNG, exactly 4544 x 940 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 16 cels, each cel 284 x 188 px (twice the 142 x 94 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 171 of the cel (the top row is 0) and the body is about 156 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/gorgon_queen.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-gorgonQueen.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Nine-Tails (the yokai's boss)

`src/art/units/nine_tails.png`, 1460 x 415 now, cels 146 x 83.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Nine-Tails (the yokai's boss) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/nine_tails.png: one RGBA PNG, exactly 2920 x 830 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 10 cels, each cel 292 x 166 px (twice the 146 x 83 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 163 of the cel (the top row is 0) and the body is about 164 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/nine_tails.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-nineTails.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Minotaur Champion (the labyrinth's boss)

`src/art/units/minotaur_champion.png`, 1728 x 475 now, cels 144 x 95.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Minotaur Champion (the labyrinth's boss) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/minotaur_champion.png: one RGBA PNG, exactly 3456 x 950 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 12 cels, each cel 288 x 190 px (twice the 144 x 95 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 173 of the cel (the top row is 0) and the body is about 152 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/minotaur_champion.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-minotaurChampion.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Bone Captain (the undead's boss)

`src/art/units/bone_captain.png`, 756 x 390 now, cels 108 x 78.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Bone Captain (the undead's boss) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/bone_captain.png: one RGBA PNG, exactly 1512 x 780 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 7 cels, each cel 216 x 156 px (twice the 108 x 78 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 143 of the cel (the top row is 0) and the body is about 122 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/bone_captain.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-boneCaptain.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Orc Chieftain (the orcs' first boss)

`src/art/units/orc_chieftain.png`, 490 x 475 now, cels 98 x 95.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Orc Chieftain (the orcs' first boss) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/orc_chieftain.png: one RGBA PNG, exactly 980 x 950 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 5 cels, each cel 196 x 190 px (twice the 98 x 95 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 dead, row 5 hurt; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 173 of the cel (the top row is 0) and the body is about 154 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/orc_chieftain.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-orcChieftain.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Orc Warlord (the orcs' last boss; a Calamity herald)

`src/art/units/hk_orc_warlord.png`, 730 x 590 now, cels 146 x 118.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Orc Warlord (the orcs' last boss; a Calamity herald) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/hk_orc_warlord.png: one RGBA PNG, exactly 1460 x 1180 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 5 cels, each cel 292 x 236 px (twice the 146 x 118 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 dead, row 5 hurt; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 235 of the cel (the top row is 0) and the body is about 202 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/hk_orc_warlord.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-orcWarlord.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Devil Leader (the infernal army's boss; a Calamity herald)

`src/art/units/devil_leader.png`, 1104 x 590 now, cels 138 x 118.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Devil Leader (the infernal army's boss; a Calamity herald) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/devil_leader.png: one RGBA PNG, exactly 2208 x 1180 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 276 x 236 px (twice the 138 x 118 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 235 of the cel (the top row is 0) and the body is about 222 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/devil_leader.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-devilLeader.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Boar King (a boss; a Calamity herald)

`src/art/units/boar_king.png`, 1072 x 620 now, cels 134 x 124.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Boar King (a boss; a Calamity herald) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/boar_king.png: one RGBA PNG, exactly 2144 x 1240 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 268 x 248 px (twice the 134 x 124 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 247 of the cel (the top row is 0) and the body is about 236 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/boar_king.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-boarKing.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

## Golems and Vaelkhar (`art/foe-hires-golems`)

Sheets drawn soft (little detail for their size): the golems army and Vaelkhar's trial.

### Stone Golem (the golems)

`src/art/units/golem_stone.png`, 1056 x 635 now, cels 132 x 127.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-golems. Repaint the foe sprite sheet of the Stone Golem (the golems) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/golem_stone.png: one RGBA PNG, exactly 2112 x 1270 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 264 x 254 px (twice the 132 x 127 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 253 of the cel (the top row is 0) and the body is about 218 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/golem_stone.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-stoneGolem.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Magma Golem (the golems)

`src/art/units/golem_magma.png`, 1104 x 645 now, cels 138 x 129.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-golems. Repaint the foe sprite sheet of the Magma Golem (the golems) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/golem_magma.png: one RGBA PNG, exactly 2208 x 1290 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 276 x 258 px (twice the 138 x 129 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 257 of the cel (the top row is 0) and the body is about 224 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/golem_magma.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Iron Golem (the golems; the Calamity's Warden)

`src/art/units/golem_iron.png`, 1056 x 645 now, cels 132 x 129.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-golems. Repaint the foe sprite sheet of the Iron Golem (the golems; the Calamity's Warden) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/golem_iron.png: one RGBA PNG, exactly 2112 x 1290 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 264 x 258 px (twice the 132 x 129 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 257 of the cel (the top row is 0) and the body is about 238 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/golem_iron.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Vaelkhar, the Shadow King (his trial)

`src/art/units/eidolon_vaelkhar.png`, 756 x 565 now, cels 126 x 113.

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-golems. Repaint the foe sprite sheet of the Vaelkhar, the Shadow King (his trial) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/eidolon_vaelkhar.png: one RGBA PNG, exactly 1512 x 1130 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 6 cels, each cel 252 x 226 px (twice the 126 x 113 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 225 of the cel (the top row is 0) and the body is about 222 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/eidolon_vaelkhar.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```
