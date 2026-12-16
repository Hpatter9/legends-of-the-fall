# BATTLE-VISTA art prompts

What the land looks like far below the board (`docs/notes/battle-vista.md`). The board is a painted plateau, seen from above at the game's isometric angle, and these paintings are what lies around and beneath it: one painting per land, 17 in all. Until a land's painting lands, the game shows a stand-in drawn in code: a deep gradient in the land's colours, drifting mist and the land's motes.

## For the painter (read once)

- **Canvas:** 1024 x 1536 px, portrait, **opaque** (no transparency, no border, no vignette frame). It fills the whole phone screen behind the board. On narrow phones the left and right fifths may be cut off, so put nothing essential there.
- **Where the board sits:** the board will cover a broad diamond-shaped area centred about **512 px across and 600 px down**, about **460 px wide and 300 px tall**. Paint that area as the plain top of a plateau or clifftop: flat, low-contrast ground in the land's colours, with no busy detail, figures or bright lights. From its edges, cliffs fall away on every side to the land far below. Its far (upper) edges meet the land's own rim, which the game draws.
- **Depth:** the land lies far below the plateau. Towards the top of the canvas it recedes into the distance, ending in haze; keep any horizon or sky to the top tenth at most. The bottom quarter is mostly hidden under the hero panel: keep it simple and dark, the deep drop under the near cliff.
- **Angle and light:** seen from above at the same angle as the board (about 30 degrees down, an isometric look), lit from the **top left**, so shadows fall to the lower right.
- **Style:** the game's dark gothic fantasy, hand-painted, rich colour with gilded warm lights, soft atmospheric depth, painterly not photographic, and softer and hazier with distance so the board stays the sharpest thing on the screen.
- **Never:** text, logos, watermarks, UI, figures or creatures in the board's area, a frame or border.
- **Mist and motes:** leave the open air between the plateau and the land below clear enough for the game's own drifting mist, embers, snow and birds, which it lays over the painting.
- **References, open them:** the land's hold sheets `src/art/assault/<hold>/ground.webp` and `faces.webp` (the board's own ground and cliff faces: match their palette and brushwork), and the land's story panel `src/art/cine/land-<land>.webp` (its colours and mood). Each prompt names its own.

**Priority:** the six classic lands first (the lands every run passes through: Highlands, Forest, Snows, Desert, Volcano, Dungeon), then the other eleven.

## Priority 1: the six classic lands

### highlands

The Highlands.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/highlands.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at highlands, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: green upland moors and grey crags far below: heather slopes, a winding river glinting in a deep glen, cloud shadows and thin mist lying in the hollows, ragged pines on the ledges, far ridges fading blue towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/orc/ground.webp, src/art/assault/orc/faces.webp, src/art/cine/land-plains.webp (for the mood; the Highlands has no panel of its own). No text, logos, UI, frame or figures. Original work.
```

### forest

The Forest.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/forest.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at forest, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: an ancient forest far below: a sea of dark treetops, layered and rounded, with white mist drifting between them, a glimpse of a stream in a gap, mossy rock spurs, deeper and bluer towards the top where the forest runs on into haze. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/wildwood/ground.webp, src/art/assault/wildwood/faces.webp, src/art/cine/land-forest.webp. No text, logos, UI, frame or figures. Original work.
```

### snow

The Snows.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/snow.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at snows, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a frozen valley far below: snow-laden pine slopes falling away, a frozen river and a pale lake of cracked ice, wind-blown snow in veils, icy crags, the far slopes fading into a grey-blue snowy haze towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/beasts/ground.webp, src/art/assault/beasts/faces.webp, src/art/cine/land-snow.webp. No text, logos, UI, frame or figures. Original work.
```

### desert

The Desert.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/desert.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at desert, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a sand sea far below: long dunes in warm ochre and rust with blue shadows, wind-cut mesas and the broken tops of buried sandstone ruins, a heat haze and drifting sand towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/labyrinth/ground.webp, src/art/assault/labyrinth/faces.webp, src/art/cine/land-desert.webp. No text, logos, UI, frame or figures. Original work.
```

### volcano

The Volcano.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/volcano.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at volcano, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a lava sea far below: black basalt islands and broken crags in rivers of glowing orange lava, smoke and ash rolling across it, embers rising, a dull red glow lighting the undersides of the smoke, darker and smokier towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/infernal/ground.webp, src/art/assault/infernal/faces.webp, src/art/cine/land-volcano.webp. No text, logos, UI, frame or figures. Original work.
```

### dungeon

The Dungeon.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/dungeon.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at dungeon, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a deep cavern under the earth: the board's plateau is a rock shelf over a great chasm; far below, ancient stone stairways, broken bridges and pillars lost in darkness, a few cold green-blue torches and glowing veins in the walls, blackness at the bottom, the cavern roof's stalactites at the very top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/undead/ground.webp, src/art/assault/undead/faces.webp, src/art/cine/land-dungeon.webp. No text, logos, UI, frame or figures. Original work.
```

## Priority 2: the other eleven lands

### plains

The Plains.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/plains.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at plains, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: rolling farmland and grassland far below: hedged fields, a dirt road, a mill and a few small roofs, copses of trees, a lazy river, golden light and long soft cloud shadows, haze towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/orc/ground.webp, src/art/assault/orc/faces.webp, src/art/cine/land-plains.webp. No text, logos, UI, frame or figures. Original work.
```

### autumn

The Autumn Woods.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/autumn.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at autumn woods, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: autumn woodland far below: treetops in rust, gold and crimson, a winding brook, fallen-leaf clearings, low golden mist, the far woods fading into warm haze towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/beasts/ground.webp, src/art/assault/beasts/faces.webp, src/art/cine/land-autumn.webp. No text, logos, UI, frame or figures. Original work.
```

### swamp

The Mire.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/swamp.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at mire, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a drowned mire far below: dark green-black pools, twisted mangrove-like trees and hanging moss, reed beds, low poisonous green mist lying on the water, a few pale will-o'-the-wisp lights, murkier towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/wildwood/ground.webp, src/art/assault/wildwood/faces.webp, src/art/cine/land-swamp.webp. No text, logos, UI, frame or figures. Original work.
```

### graveyard

The Graveyard.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/graveyard.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at graveyard, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a fog-filled valley far below: crooked dead trees, leaning headstones and mausoleums, a ruined chapel spire rising out of the fog, cold blue-green moonlight on the fog's surface, a black iron fence line, the fog thickening towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/undead/ground.webp, src/art/assault/undead/faces.webp, src/art/cine/land-graveyard.webp. No text, logos, UI, frame or figures. Original work.
```

### ruins

The Ruins.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/ruins.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at ruins, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: the ruins of a fallen city far below: broken colonnades, roofless halls and toppled statues half swallowed by scrub and sand, a dry aqueduct, late warm light, dust in the air, haze towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/labyrinth/ground.webp, src/art/assault/labyrinth/faces.webp, src/art/cine/land-ruins.webp. No text, logos, UI, frame or figures. Original work.
```

### temple

The Temple.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/temple.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at temple, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a jungle temple valley far below: stepped stone temple tops rising out of a dense green canopy, vine-hung cliffs, a waterfall falling into mist, humid haze towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/labyrinth/ground.webp, src/art/assault/labyrinth/faces.webp, src/art/cine/land-temple.webp. No text, logos, UI, frame or figures. Original work.
```

### crystal

The Crystal Caves.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/crystal.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at crystal caves, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a deep crystal cavern: the board's plateau is a rock shelf over a vast cave; far below, clusters of violet and blue crystals glowing in the dark, glowing veins running through the rock walls, an underground lake reflecting them, blackness between, stalactites at the very top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/golems/ground.webp, src/art/assault/golems/faces.webp, src/art/cine/land-crystal.webp. No text, logos, UI, frame or figures. Original work.
```

### forge

The Forge.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/forge.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at forge, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a great underground forge far below: channels of molten metal, black iron machinery, chains and gantries, smelting fires and sparks, smoke rising and a deep orange glow from below, darker towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/golems/ground.webp, src/art/assault/golems/faces.webp, src/art/cine/land-forge.webp. No text, logos, UI, frame or figures. Original work.
```

### shrine

The Shrine.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/shrine.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at shrine, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a mountain shrine valley at dusk far below: red torii gates and pagoda roofs among pines and cherry trees, stone lanterns lit, a stream and stone steps, violet dusk mist, drifting petals, haze towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/yokai/ground.webp, src/art/assault/yokai/faces.webp, src/art/cine/land-shrine.webp. No text, logos, UI, frame or figures. Original work.
```

### warcamp

The War Camp.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/warcamp.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at war camp, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a sprawling orc war camp far below: rings of hide tents and wooden palisades, siege towers, watch fires and smoke, trampled mud tracks, banners, a red-brown haze of dust and smoke towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/orc/ground.webp, src/art/assault/orc/faces.webp, src/art/cine/land-warcamp.webp. No text, logos, UI, frame or figures. Original work.
```

### oasis

The Oasis.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/oasis.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at oasis, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a desert oasis far below: a still turquoise pool ringed by date palms, white stone wells and a few tents, golden dunes all round, heat haze and a pale sky-blue glare towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/labyrinth/ground.webp, src/art/assault/labyrinth/faces.webp, src/art/cine/land-oasis.webp. No text, logos, UI, frame or figures. Original work.
```
