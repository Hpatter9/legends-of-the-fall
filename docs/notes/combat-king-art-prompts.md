# COMBAT-KING: art prompts (the king on the field)

The king's painted sheets for the fight (`docs/notes/combat-king.md`): for every ruler an idle in each of the board's four diagonal facings, a cast, a kneel (a lost wave) and a revive (one hero raised by a life; and the whole party at once). Each goes to `hpatter9/legends-of-the-fall` on the branch `art/combat-king`, under `art-source/king-field/`, named `<ruler>-<sheet>.png`. They drop in by that name: the build serves whatever it finds and the field's king plays it (`src/render/kingField.ts`); until then the ruler's own one-way sheet stands in (mirrored to face west, a breath on its idle, its cast frames, its hurt row's crouch for the kneel).

Every sheet: **a single horizontal strip of square frames, 224 x 224 px each** (the ruler sheets' cell), a fully **transparent background**, **the ruler's feet at the middle of each frame's bottom edge** (about 12 px up) and the ruler about 200 px tall, the same size and place in every frame and every sheet, so the frames line up. No text, no ground, no shadow (the game draws the dais). Style: the game's own painted pixel art, as in the ruler's sheet `src/art/rulers/<ruler>.png` (look at it first: same character, outfit, colours and finish; rows are idle, walk, strike, cast, hurt, dead, seated, command), dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from the top left. Original work, no logo, no watermark.

## Iron Stag (`iron_stag`)

The Veteran. Old scars, a treasured keepsake and a steady hand. Reference: `src/art/rulers/iron_stag.png`; the ruler's colour #e6bc67.

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/iron_stag-idle-ne.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Iron Stag, the veteran (old scars, a treasured keepsake and a steady hand), exactly as he is drawn in src/art/rulers/iron_stag.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/iron_stag-idle-nw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Iron Stag, the veteran (old scars, a treasured keepsake and a steady hand), exactly as he is drawn in src/art/rulers/iron_stag.png, turned three-quarters away from the viewer, looking up and to the left (north-west on the board), the back and the left shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/iron_stag-idle-se.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Iron Stag, the veteran (old scars, a treasured keepsake and a steady hand), exactly as he is drawn in src/art/rulers/iron_stag.png, turned three-quarters towards the viewer, looking down and to the right (south-east), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/iron_stag-idle-sw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Iron Stag, the veteran (old scars, a treasured keepsake and a steady hand), exactly as he is drawn in src/art/rulers/iron_stag.png, turned three-quarters towards the viewer, looking down and to the left (south-west), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/iron_stag-cast.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Iron Stag, the veteran (old scars, a treasured keepsake and a steady hand), exactly as he is drawn in src/art/rulers/iron_stag.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Casting a spell at a foe ahead and to the right: frame 1 gathers (the free hand drawn back, a small glow in the ruler's colour #e6bc67), frame 2 raises it high, frame 3 releases (the arm thrust forward and up to the right, a burst of #e6bc67 light leaving the hand), frames 4 to 6 settle back towards the idle pose, the light fading.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/iron_stag-kneel.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Iron Stag, the veteran (old scars, a treasured keepsake and a steady hand), exactly as he is drawn in src/art/rulers/iron_stag.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Defeated: frame 1 staggers, frames 2 and 3 sink, frame 4 drops to one knee, frames 5 and 6 hold on one knee, the head bowed, one hand on the planted weapon or the ground, the cloak pooled behind; the last frame is held under the game's loss card.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/iron_stag-revive.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Iron Stag, the veteran (old scars, a treasured keepsake and a steady hand), exactly as he is drawn in src/art/rulers/iron_stag.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising one fallen hero with a life: frame 1 plants the sword (or standard, staff) point-down before them, frames 2 and 3 raise the free hand open and high, frames 4 to 6 hold it there with a warm #e6bc67 light glowing in the open palm (the game draws the thread of light from the hand to the hero); facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/iron_stag-rise.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Iron Stag, the veteran (old scars, a treasured keepsake and a steady hand), exactly as he is drawn in src/art/rulers/iron_stag.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising the whole fallen party at once: frame 1 plants the weapon, frames 2 and 3 raise both arms high and wide, palms open, frames 4 to 6 hold them up with #e6bc67 light in both hands and a soft glow round the ruler; facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

## Sun Viper (`sun_viper`)

The Seductress. Serpent ink, gold chains and a knowing smile. Reference: `src/art/rulers/sun_viper.png`; the ruler's colour #35d7c4.

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/sun_viper-idle-ne.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Sun Viper, the seductress (serpent ink, gold chains and a knowing smile), exactly as she is drawn in src/art/rulers/sun_viper.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/sun_viper-idle-nw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Sun Viper, the seductress (serpent ink, gold chains and a knowing smile), exactly as she is drawn in src/art/rulers/sun_viper.png, turned three-quarters away from the viewer, looking up and to the left (north-west on the board), the back and the left shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/sun_viper-idle-se.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Sun Viper, the seductress (serpent ink, gold chains and a knowing smile), exactly as she is drawn in src/art/rulers/sun_viper.png, turned three-quarters towards the viewer, looking down and to the right (south-east), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/sun_viper-idle-sw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Sun Viper, the seductress (serpent ink, gold chains and a knowing smile), exactly as she is drawn in src/art/rulers/sun_viper.png, turned three-quarters towards the viewer, looking down and to the left (south-west), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/sun_viper-cast.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Sun Viper, the seductress (serpent ink, gold chains and a knowing smile), exactly as she is drawn in src/art/rulers/sun_viper.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Casting a spell at a foe ahead and to the right: frame 1 gathers (the free hand drawn back, a small glow in the ruler's colour #35d7c4), frame 2 raises it high, frame 3 releases (the arm thrust forward and up to the right, a burst of #35d7c4 light leaving the hand), frames 4 to 6 settle back towards the idle pose, the light fading.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/sun_viper-kneel.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Sun Viper, the seductress (serpent ink, gold chains and a knowing smile), exactly as she is drawn in src/art/rulers/sun_viper.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Defeated: frame 1 staggers, frames 2 and 3 sink, frame 4 drops to one knee, frames 5 and 6 hold on one knee, the head bowed, one hand on the planted weapon or the ground, the cloak pooled behind; the last frame is held under the game's loss card.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/sun_viper-revive.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Sun Viper, the seductress (serpent ink, gold chains and a knowing smile), exactly as she is drawn in src/art/rulers/sun_viper.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising one fallen hero with a life: frame 1 plants the sword (or standard, staff) point-down before them, frames 2 and 3 raise the free hand open and high, frames 4 to 6 hold it there with a warm #35d7c4 light glowing in the open palm (the game draws the thread of light from the hand to the hero); facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/sun_viper-rise.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Sun Viper, the seductress (serpent ink, gold chains and a knowing smile), exactly as she is drawn in src/art/rulers/sun_viper.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising the whole fallen party at once: frame 1 plants the weapon, frames 2 and 3 raise both arms high and wide, palms open, frames 4 to 6 hold them up with #35d7c4 light in both hands and a soft glow round the ruler; facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

## Frost Witch (`frost_witch`)

The Scholar. Silver script, reading glasses and an annotated spellbook. Reference: `src/art/rulers/frost_witch.png`; the ruler's colour #a4d9ff.

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/frost_witch-idle-ne.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Frost Witch, the scholar (silver script, reading glasses and an annotated spellbook), exactly as she is drawn in src/art/rulers/frost_witch.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/frost_witch-idle-nw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Frost Witch, the scholar (silver script, reading glasses and an annotated spellbook), exactly as she is drawn in src/art/rulers/frost_witch.png, turned three-quarters away from the viewer, looking up and to the left (north-west on the board), the back and the left shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/frost_witch-idle-se.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Frost Witch, the scholar (silver script, reading glasses and an annotated spellbook), exactly as she is drawn in src/art/rulers/frost_witch.png, turned three-quarters towards the viewer, looking down and to the right (south-east), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/frost_witch-idle-sw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Frost Witch, the scholar (silver script, reading glasses and an annotated spellbook), exactly as she is drawn in src/art/rulers/frost_witch.png, turned three-quarters towards the viewer, looking down and to the left (south-west), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/frost_witch-cast.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Frost Witch, the scholar (silver script, reading glasses and an annotated spellbook), exactly as she is drawn in src/art/rulers/frost_witch.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Casting a spell at a foe ahead and to the right: frame 1 gathers (the free hand drawn back, a small glow in the ruler's colour #a4d9ff), frame 2 raises it high, frame 3 releases (the arm thrust forward and up to the right, a burst of #a4d9ff light leaving the hand), frames 4 to 6 settle back towards the idle pose, the light fading.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/frost_witch-kneel.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Frost Witch, the scholar (silver script, reading glasses and an annotated spellbook), exactly as she is drawn in src/art/rulers/frost_witch.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Defeated: frame 1 staggers, frames 2 and 3 sink, frame 4 drops to one knee, frames 5 and 6 hold on one knee, the head bowed, one hand on the planted weapon or the ground, the cloak pooled behind; the last frame is held under the game's loss card.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/frost_witch-revive.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Frost Witch, the scholar (silver script, reading glasses and an annotated spellbook), exactly as she is drawn in src/art/rulers/frost_witch.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising one fallen hero with a life: frame 1 plants the sword (or standard, staff) point-down before them, frames 2 and 3 raise the free hand open and high, frames 4 to 6 hold it there with a warm #a4d9ff light glowing in the open palm (the game draws the thread of light from the hand to the hero); facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/frost_witch-rise.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Frost Witch, the scholar (silver script, reading glasses and an annotated spellbook), exactly as she is drawn in src/art/rulers/frost_witch.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising the whole fallen party at once: frame 1 plants the weapon, frames 2 and 3 raise both arms high and wide, palms open, frames 4 to 6 hold them up with #a4d9ff light in both hands and a soft glow round the ruler; facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

## Ash Empress (`ash_empress`)

The Conqueror. Flame tattoos, iron piercings and fearless laughter. Reference: `src/art/rulers/ash_empress.png`; the ruler's colour #ff884d.

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ash_empress-idle-ne.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Ash Empress, the conqueror (flame tattoos, iron piercings and fearless laughter), exactly as she is drawn in src/art/rulers/ash_empress.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ash_empress-idle-nw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Ash Empress, the conqueror (flame tattoos, iron piercings and fearless laughter), exactly as she is drawn in src/art/rulers/ash_empress.png, turned three-quarters away from the viewer, looking up and to the left (north-west on the board), the back and the left shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ash_empress-idle-se.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Ash Empress, the conqueror (flame tattoos, iron piercings and fearless laughter), exactly as she is drawn in src/art/rulers/ash_empress.png, turned three-quarters towards the viewer, looking down and to the right (south-east), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ash_empress-idle-sw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Ash Empress, the conqueror (flame tattoos, iron piercings and fearless laughter), exactly as she is drawn in src/art/rulers/ash_empress.png, turned three-quarters towards the viewer, looking down and to the left (south-west), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ash_empress-cast.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Ash Empress, the conqueror (flame tattoos, iron piercings and fearless laughter), exactly as she is drawn in src/art/rulers/ash_empress.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Casting a spell at a foe ahead and to the right: frame 1 gathers (the free hand drawn back, a small glow in the ruler's colour #ff884d), frame 2 raises it high, frame 3 releases (the arm thrust forward and up to the right, a burst of #ff884d light leaving the hand), frames 4 to 6 settle back towards the idle pose, the light fading.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ash_empress-kneel.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Ash Empress, the conqueror (flame tattoos, iron piercings and fearless laughter), exactly as she is drawn in src/art/rulers/ash_empress.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Defeated: frame 1 staggers, frames 2 and 3 sink, frame 4 drops to one knee, frames 5 and 6 hold on one knee, the head bowed, one hand on the planted weapon or the ground, the cloak pooled behind; the last frame is held under the game's loss card.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ash_empress-revive.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Ash Empress, the conqueror (flame tattoos, iron piercings and fearless laughter), exactly as she is drawn in src/art/rulers/ash_empress.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising one fallen hero with a life: frame 1 plants the sword (or standard, staff) point-down before them, frames 2 and 3 raise the free hand open and high, frames 4 to 6 hold it there with a warm #ff884d light glowing in the open palm (the game draws the thread of light from the hand to the hero); facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ash_empress-rise.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Ash Empress, the conqueror (flame tattoos, iron piercings and fearless laughter), exactly as she is drawn in src/art/rulers/ash_empress.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising the whole fallen party at once: frame 1 plants the weapon, frames 2 and 3 raise both arms high and wide, palms open, frames 4 to 6 hold them up with #ff884d light in both hands and a soft glow round the ruler; facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

## Rose Duchess (`rose_duchess`)

The Schemer. Pearls, rose ink and a pocketful of secrets. Reference: `src/art/rulers/rose_duchess.png`; the ruler's colour #ed91b1.

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/rose_duchess-idle-ne.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Rose Duchess, the schemer (pearls, rose ink and a pocketful of secrets), exactly as she is drawn in src/art/rulers/rose_duchess.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/rose_duchess-idle-nw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Rose Duchess, the schemer (pearls, rose ink and a pocketful of secrets), exactly as she is drawn in src/art/rulers/rose_duchess.png, turned three-quarters away from the viewer, looking up and to the left (north-west on the board), the back and the left shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/rose_duchess-idle-se.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Rose Duchess, the schemer (pearls, rose ink and a pocketful of secrets), exactly as she is drawn in src/art/rulers/rose_duchess.png, turned three-quarters towards the viewer, looking down and to the right (south-east), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/rose_duchess-idle-sw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Rose Duchess, the schemer (pearls, rose ink and a pocketful of secrets), exactly as she is drawn in src/art/rulers/rose_duchess.png, turned three-quarters towards the viewer, looking down and to the left (south-west), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/rose_duchess-cast.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Rose Duchess, the schemer (pearls, rose ink and a pocketful of secrets), exactly as she is drawn in src/art/rulers/rose_duchess.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Casting a spell at a foe ahead and to the right: frame 1 gathers (the free hand drawn back, a small glow in the ruler's colour #ed91b1), frame 2 raises it high, frame 3 releases (the arm thrust forward and up to the right, a burst of #ed91b1 light leaving the hand), frames 4 to 6 settle back towards the idle pose, the light fading.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/rose_duchess-kneel.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Rose Duchess, the schemer (pearls, rose ink and a pocketful of secrets), exactly as she is drawn in src/art/rulers/rose_duchess.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Defeated: frame 1 staggers, frames 2 and 3 sink, frame 4 drops to one knee, frames 5 and 6 hold on one knee, the head bowed, one hand on the planted weapon or the ground, the cloak pooled behind; the last frame is held under the game's loss card.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/rose_duchess-revive.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Rose Duchess, the schemer (pearls, rose ink and a pocketful of secrets), exactly as she is drawn in src/art/rulers/rose_duchess.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising one fallen hero with a life: frame 1 plants the sword (or standard, staff) point-down before them, frames 2 and 3 raise the free hand open and high, frames 4 to 6 hold it there with a warm #ed91b1 light glowing in the open palm (the game draws the thread of light from the hand to the hero); facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/rose_duchess-rise.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Rose Duchess, the schemer (pearls, rose ink and a pocketful of secrets), exactly as she is drawn in src/art/rulers/rose_duchess.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising the whole fallen party at once: frame 1 plants the weapon, frames 2 and 3 raise both arms high and wide, palms open, frames 4 to 6 hold them up with #ed91b1 light in both hands and a soft glow round the ruler; facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

## Moon Oracle (`moon_oracle`)

The Dreamer. Moonstones, crescent ink and dreams written in the stars. Reference: `src/art/rulers/moon_oracle.png`; the ruler's colour #c8b4ff.

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/moon_oracle-idle-ne.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Moon Oracle, the dreamer (moonstones, crescent ink and dreams written in the stars), exactly as she is drawn in src/art/rulers/moon_oracle.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/moon_oracle-idle-nw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Moon Oracle, the dreamer (moonstones, crescent ink and dreams written in the stars), exactly as she is drawn in src/art/rulers/moon_oracle.png, turned three-quarters away from the viewer, looking up and to the left (north-west on the board), the back and the left shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/moon_oracle-idle-se.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Moon Oracle, the dreamer (moonstones, crescent ink and dreams written in the stars), exactly as she is drawn in src/art/rulers/moon_oracle.png, turned three-quarters towards the viewer, looking down and to the right (south-east), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/moon_oracle-idle-sw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Moon Oracle, the dreamer (moonstones, crescent ink and dreams written in the stars), exactly as she is drawn in src/art/rulers/moon_oracle.png, turned three-quarters towards the viewer, looking down and to the left (south-west), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/moon_oracle-cast.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Moon Oracle, the dreamer (moonstones, crescent ink and dreams written in the stars), exactly as she is drawn in src/art/rulers/moon_oracle.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Casting a spell at a foe ahead and to the right: frame 1 gathers (the free hand drawn back, a small glow in the ruler's colour #c8b4ff), frame 2 raises it high, frame 3 releases (the arm thrust forward and up to the right, a burst of #c8b4ff light leaving the hand), frames 4 to 6 settle back towards the idle pose, the light fading.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/moon_oracle-kneel.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Moon Oracle, the dreamer (moonstones, crescent ink and dreams written in the stars), exactly as she is drawn in src/art/rulers/moon_oracle.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Defeated: frame 1 staggers, frames 2 and 3 sink, frame 4 drops to one knee, frames 5 and 6 hold on one knee, the head bowed, one hand on the planted weapon or the ground, the cloak pooled behind; the last frame is held under the game's loss card.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/moon_oracle-revive.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Moon Oracle, the dreamer (moonstones, crescent ink and dreams written in the stars), exactly as she is drawn in src/art/rulers/moon_oracle.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising one fallen hero with a life: frame 1 plants the sword (or standard, staff) point-down before them, frames 2 and 3 raise the free hand open and high, frames 4 to 6 hold it there with a warm #c8b4ff light glowing in the open palm (the game draws the thread of light from the hand to the hero); facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/moon_oracle-rise.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Moon Oracle, the dreamer (moonstones, crescent ink and dreams written in the stars), exactly as she is drawn in src/art/rulers/moon_oracle.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising the whole fallen party at once: frame 1 plants the weapon, frames 2 and 3 raise both arms high and wide, palms open, frames 4 to 6 hold them up with #c8b4ff light in both hands and a soft glow round the ruler; facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

## Storm Corsair (`storm_corsair`)

The Rogue. Compass ink, mismatched rings and one lucky coin. Reference: `src/art/rulers/storm_corsair.png`; the ruler's colour #65c9e8.

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/storm_corsair-idle-ne.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Storm Corsair, the rogue (compass ink, mismatched rings and one lucky coin), exactly as he is drawn in src/art/rulers/storm_corsair.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/storm_corsair-idle-nw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Storm Corsair, the rogue (compass ink, mismatched rings and one lucky coin), exactly as he is drawn in src/art/rulers/storm_corsair.png, turned three-quarters away from the viewer, looking up and to the left (north-west on the board), the back and the left shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/storm_corsair-idle-se.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Storm Corsair, the rogue (compass ink, mismatched rings and one lucky coin), exactly as he is drawn in src/art/rulers/storm_corsair.png, turned three-quarters towards the viewer, looking down and to the right (south-east), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/storm_corsair-idle-sw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Storm Corsair, the rogue (compass ink, mismatched rings and one lucky coin), exactly as he is drawn in src/art/rulers/storm_corsair.png, turned three-quarters towards the viewer, looking down and to the left (south-west), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/storm_corsair-cast.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Storm Corsair, the rogue (compass ink, mismatched rings and one lucky coin), exactly as he is drawn in src/art/rulers/storm_corsair.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Casting a spell at a foe ahead and to the right: frame 1 gathers (the free hand drawn back, a small glow in the ruler's colour #65c9e8), frame 2 raises it high, frame 3 releases (the arm thrust forward and up to the right, a burst of #65c9e8 light leaving the hand), frames 4 to 6 settle back towards the idle pose, the light fading.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/storm_corsair-kneel.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Storm Corsair, the rogue (compass ink, mismatched rings and one lucky coin), exactly as he is drawn in src/art/rulers/storm_corsair.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Defeated: frame 1 staggers, frames 2 and 3 sink, frame 4 drops to one knee, frames 5 and 6 hold on one knee, the head bowed, one hand on the planted weapon or the ground, the cloak pooled behind; the last frame is held under the game's loss card.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/storm_corsair-revive.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Storm Corsair, the rogue (compass ink, mismatched rings and one lucky coin), exactly as he is drawn in src/art/rulers/storm_corsair.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising one fallen hero with a life: frame 1 plants the sword (or standard, staff) point-down before them, frames 2 and 3 raise the free hand open and high, frames 4 to 6 hold it there with a warm #65c9e8 light glowing in the open palm (the game draws the thread of light from the hand to the hero); facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/storm_corsair-rise.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Storm Corsair, the rogue (compass ink, mismatched rings and one lucky coin), exactly as he is drawn in src/art/rulers/storm_corsair.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising the whole fallen party at once: frame 1 plants the weapon, frames 2 and 3 raise both arms high and wide, palms open, frames 4 to 6 hold them up with #65c9e8 light in both hands and a soft glow round the ruler; facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

## Gilded Necromancer (`gilded_necromancer`)

The Eccentric. Runic fingers, linked earrings and a spectral companion. Reference: `src/art/rulers/gilded_necromancer.png`; the ruler's colour #9dd59a.

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/gilded_necromancer-idle-ne.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Gilded Necromancer, the eccentric (runic fingers, linked earrings and a spectral companion), exactly as he is drawn in src/art/rulers/gilded_necromancer.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/gilded_necromancer-idle-nw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Gilded Necromancer, the eccentric (runic fingers, linked earrings and a spectral companion), exactly as he is drawn in src/art/rulers/gilded_necromancer.png, turned three-quarters away from the viewer, looking up and to the left (north-west on the board), the back and the left shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/gilded_necromancer-idle-se.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Gilded Necromancer, the eccentric (runic fingers, linked earrings and a spectral companion), exactly as he is drawn in src/art/rulers/gilded_necromancer.png, turned three-quarters towards the viewer, looking down and to the right (south-east), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/gilded_necromancer-idle-sw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Gilded Necromancer, the eccentric (runic fingers, linked earrings and a spectral companion), exactly as he is drawn in src/art/rulers/gilded_necromancer.png, turned three-quarters towards the viewer, looking down and to the left (south-west), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/gilded_necromancer-cast.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Gilded Necromancer, the eccentric (runic fingers, linked earrings and a spectral companion), exactly as he is drawn in src/art/rulers/gilded_necromancer.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Casting a spell at a foe ahead and to the right: frame 1 gathers (the free hand drawn back, a small glow in the ruler's colour #9dd59a), frame 2 raises it high, frame 3 releases (the arm thrust forward and up to the right, a burst of #9dd59a light leaving the hand), frames 4 to 6 settle back towards the idle pose, the light fading.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/gilded_necromancer-kneel.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Gilded Necromancer, the eccentric (runic fingers, linked earrings and a spectral companion), exactly as he is drawn in src/art/rulers/gilded_necromancer.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Defeated: frame 1 staggers, frames 2 and 3 sink, frame 4 drops to one knee, frames 5 and 6 hold on one knee, the head bowed, one hand on the planted weapon or the ground, the cloak pooled behind; the last frame is held under the game's loss card.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/gilded_necromancer-revive.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Gilded Necromancer, the eccentric (runic fingers, linked earrings and a spectral companion), exactly as he is drawn in src/art/rulers/gilded_necromancer.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising one fallen hero with a life: frame 1 plants the sword (or standard, staff) point-down before them, frames 2 and 3 raise the free hand open and high, frames 4 to 6 hold it there with a warm #9dd59a light glowing in the open palm (the game draws the thread of light from the hand to the hero); facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/gilded_necromancer-rise.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Gilded Necromancer, the eccentric (runic fingers, linked earrings and a spectral companion), exactly as he is drawn in src/art/rulers/gilded_necromancer.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising the whole fallen party at once: frame 1 plants the weapon, frames 2 and 3 raise both arms high and wide, palms open, frames 4 to 6 hold them up with #9dd59a light in both hands and a soft glow round the ruler; facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

## Ember Sovereign (`ember_sovereign`)

The Tyrant King. Blackened gold plate, a mantle of embers and a crown of burning iron. Reference: `src/art/rulers/ember_sovereign.png`; the ruler's colour #ff6a3d.

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ember_sovereign-idle-ne.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Ember Sovereign, the tyrant king (blackened gold plate, a mantle of embers and a crown of burning iron), exactly as he is drawn in src/art/rulers/ember_sovereign.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ember_sovereign-idle-nw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Ember Sovereign, the tyrant king (blackened gold plate, a mantle of embers and a crown of burning iron), exactly as he is drawn in src/art/rulers/ember_sovereign.png, turned three-quarters away from the viewer, looking up and to the left (north-west on the board), the back and the left shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ember_sovereign-idle-se.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Ember Sovereign, the tyrant king (blackened gold plate, a mantle of embers and a crown of burning iron), exactly as he is drawn in src/art/rulers/ember_sovereign.png, turned three-quarters towards the viewer, looking down and to the right (south-east), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ember_sovereign-idle-sw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Ember Sovereign, the tyrant king (blackened gold plate, a mantle of embers and a crown of burning iron), exactly as he is drawn in src/art/rulers/ember_sovereign.png, turned three-quarters towards the viewer, looking down and to the left (south-west), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ember_sovereign-cast.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Ember Sovereign, the tyrant king (blackened gold plate, a mantle of embers and a crown of burning iron), exactly as he is drawn in src/art/rulers/ember_sovereign.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Casting a spell at a foe ahead and to the right: frame 1 gathers (the free hand drawn back, a small glow in the ruler's colour #ff6a3d), frame 2 raises it high, frame 3 releases (the arm thrust forward and up to the right, a burst of #ff6a3d light leaving the hand), frames 4 to 6 settle back towards the idle pose, the light fading.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ember_sovereign-kneel.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Ember Sovereign, the tyrant king (blackened gold plate, a mantle of embers and a crown of burning iron), exactly as he is drawn in src/art/rulers/ember_sovereign.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Defeated: frame 1 staggers, frames 2 and 3 sink, frame 4 drops to one knee, frames 5 and 6 hold on one knee, the head bowed, one hand on the planted weapon or the ground, the cloak pooled behind; the last frame is held under the game's loss card.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ember_sovereign-revive.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Ember Sovereign, the tyrant king (blackened gold plate, a mantle of embers and a crown of burning iron), exactly as he is drawn in src/art/rulers/ember_sovereign.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising one fallen hero with a life: frame 1 plants the sword (or standard, staff) point-down before them, frames 2 and 3 raise the free hand open and high, frames 4 to 6 hold it there with a warm #ff6a3d light glowing in the open palm (the game draws the thread of light from the hand to the hero); facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/ember_sovereign-rise.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Ember Sovereign, the tyrant king (blackened gold plate, a mantle of embers and a crown of burning iron), exactly as he is drawn in src/art/rulers/ember_sovereign.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising the whole fallen party at once: frame 1 plants the weapon, frames 2 and 3 raise both arms high and wide, palms open, frames 4 to 6 hold them up with #ff6a3d light in both hands and a soft glow round the ruler; facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

## Starlit Empress (`starlit_empress`)

The Visionary. Night-blue robes sewn with stars, a crescent circlet and an astrolabe sceptre. Reference: `src/art/rulers/starlit_empress.png`; the ruler's colour #9fb4ff.

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/starlit_empress-idle-ne.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Starlit Empress, the visionary (night-blue robes sewn with stars, a crescent circlet and an astrolabe sceptre), exactly as she is drawn in src/art/rulers/starlit_empress.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/starlit_empress-idle-nw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Starlit Empress, the visionary (night-blue robes sewn with stars, a crescent circlet and an astrolabe sceptre), exactly as she is drawn in src/art/rulers/starlit_empress.png, turned three-quarters away from the viewer, looking up and to the left (north-west on the board), the back and the left shoulder towards us.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/starlit_empress-idle-se.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Starlit Empress, the visionary (night-blue robes sewn with stars, a crescent circlet and an astrolabe sceptre), exactly as she is drawn in src/art/rulers/starlit_empress.png, turned three-quarters towards the viewer, looking down and to the right (south-east), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/starlit_empress-idle-sw.png.
A horizontal strip of 8 animation frames, each 224 x 224 px (the whole image 1792 x 224), on a fully transparent background.
Starlit Empress, the visionary (night-blue robes sewn with stars, a crescent circlet and an astrolabe sceptre), exactly as she is drawn in src/art/rulers/starlit_empress.png, turned three-quarters towards the viewer, looking down and to the left (south-west), the face and chest seen.
Standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/starlit_empress-cast.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Starlit Empress, the visionary (night-blue robes sewn with stars, a crescent circlet and an astrolabe sceptre), exactly as she is drawn in src/art/rulers/starlit_empress.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Casting a spell at a foe ahead and to the right: frame 1 gathers (the free hand drawn back, a small glow in the ruler's colour #9fb4ff), frame 2 raises it high, frame 3 releases (the arm thrust forward and up to the right, a burst of #9fb4ff light leaving the hand), frames 4 to 6 settle back towards the idle pose, the light fading.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/starlit_empress-kneel.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Starlit Empress, the visionary (night-blue robes sewn with stars, a crescent circlet and an astrolabe sceptre), exactly as she is drawn in src/art/rulers/starlit_empress.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Defeated: frame 1 staggers, frames 2 and 3 sink, frame 4 drops to one knee, frames 5 and 6 hold on one knee, the head bowed, one hand on the planted weapon or the ground, the cloak pooled behind; the last frame is held under the game's loss card.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/starlit_empress-revive.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Starlit Empress, the visionary (night-blue robes sewn with stars, a crescent circlet and an astrolabe sceptre), exactly as she is drawn in src/art/rulers/starlit_empress.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising one fallen hero with a life: frame 1 plants the sword (or standard, staff) point-down before them, frames 2 and 3 raise the free hand open and high, frames 4 to 6 hold it there with a warm #9fb4ff light glowing in the open palm (the game draws the thread of light from the hand to the hero); facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/starlit_empress-rise.png.
A horizontal strip of 6 animation frames, each 224 x 224 px (the whole image 1344 x 224), on a fully transparent background.
Starlit Empress, the visionary (night-blue robes sewn with stars, a crescent circlet and an astrolabe sceptre), exactly as she is drawn in src/art/rulers/starlit_empress.png, turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us.
Raising the whole fallen party at once: frame 1 plants the weapon, frames 2 and 3 raise both arms high and wide, palms open, frames 4 to 6 hold them up with #9fb4ff light in both hands and a soft glow round the ruler; facing up and to the right.
The feet at the middle of each frame's bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.
The game's painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from
the top left. No ground, no shadow, no text, no logo, no watermark; original work.
```
