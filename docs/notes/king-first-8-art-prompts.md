# King First 8: art prompts (the king's presence)

The art the king's presence needs that neither the packs nor `src/art/` have (`docs/notes/king-first-8.md`). Each goes to
`hpatter9/legends-of-the-fall` on the branch `art/king-first`, under `art-source/king-first/`. Until it lands the game uses plain stand-ins: a
dais drawn in flat colours (`src/render/kingField.ts`) and each ruler's head cut from its pixel sheet (`tools/king-first/ruler_heads.py`,
`src/art/rulers/<id>-head.png`).

## The king's dais (the field)

```text
Isometric pixel-art prop for Legends of the Last Keep (repo hpatter9/legends-of-the-fall, branch art/king-first), a dark-fantasy auto-battler
on an FF Tactics style height grid, played on an upright phone. Output art-source/king-first/dais.png, 256 x 192, transparent background, no
text. A low royal dais seen from the game's isometric angle (a 2:1 diamond top about 192 pixels across and 96 deep, about 20 pixels of stone
side showing on its two near faces): worn grey stone blocks, a thin gold trim along the top edge, a deep red carpet square inlaid in its
middle, two small iron braziers with low flames at its left and right corners. Nothing standing on it (the ruler is drawn on top by the game).
Match the battlefield's tiles and props in src/art/ (look at src/art/castle/ and src/art/stand/ornate/ for the palette and the pixel size),
lit from the top left.
```

## The ten rulers' heads (the camp's badge, the King page's plate, the moments)

One painted head each, to replace the crops of the pixel sheets. Look at each ruler's sheet `src/art/rulers/<id>.png` for who they are, and at
`src/art/quests/sexton-face.png` for the framing and finish.

```text
Painted portrait for Legends of the Last Keep (repo hpatter9/legends-of-the-fall, branch art/king-first), a dark gothic fantasy auto-battler.
Output art-source/king-first/heads/<id>-head.png, 256 x 256, transparent background, no text. The head, crown and the top of the shoulders of
<the ruler, as their sheet shows them: Iron Stag, Ash Empress, Sun Viper, Frost Witch, Rose Duchess, Storm Corsair, Gilded Necromancer, Moon
Oracle, Ember Sovereign, Starlit Empress>, facing a little to the right, the face filling the middle of the square, readable in a 40-pixel
circle. Hand-painted, rich colour, gilded trim, a clean silhouette, lit from the top left. One image per ruler, ten in all, the file named by
the ruler's id (iron_stag, ash_empress, sun_viper, frost_witch, rose_duchess, storm_corsair, gilded_necromancer, moon_oracle, ember_sovereign,
starlit_empress).
```
