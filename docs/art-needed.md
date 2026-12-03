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
| 1 | **Nivra's coil and spring** (EIDOLON-EPIC 4) | 1 strip | [eidolon-epic, "nivra-coil-spring"](notes/eidolon-epic-art-prompts.md#nivra-coil-spring) | `art/eidolon-epic-2` | The owner's notes on Nivra's call: she must coil down tight and spring straight up off the screen, not drift up and fade (the redrawn leap-up still does). Until it lands the game squashes her slither and turn frames into a coil and launches her straight up, fast, with streaks and ice spray |
| 1 | **The view below the battlefield** (BATTLE-VISTA) | 17 paintings (the six classic lands first) | [battle-vista](notes/battle-vista-art-prompts.md) | `art/battle-vista` | What lies far below the board's clifftop in each land (treetops in mist, a fog-filled valley, a lava sea, a cavern's glowing veins...), seen from the board's own angle; until each lands, a gradient, mist and motes stand in for the old side-on skyline, which clashed with the painted board |
| 1 | **The Hero Field's spirit plain** (HERO-FIELD) | 1 painting | [hero-field, "The spirit plain"](notes/hero-field-art-prompts.md#the-spirit-plain-the-hero-fields-background) | `art/hero-field` | The background of the Hero Field, the page of every hero that took the Tavern's place; until it lands a misty gradient drawn in code stands in |
| 2 | **Quest notes on the war table** (HERO-FIELD) | 3 pieces | [hero-field, "The quest notes"](notes/hero-field-art-prompts.md#the-quest-notes-on-the-war-table) | `art/hero-field` | A pinned parchment note, its wax seal and the quest board's bundle, laid on the war table's map where each quest happens; code-drawn notes stand in |

Every earlier request has landed (3 December, PRs #782 to #787) and is being wired in; the rows above are new. The kings' floating discs are made in Blender (the owner's call), not painted.

## The prompts (copy these)

Every open request's prompts, in full, in the list's order. Each fenced block is one image: paste it to ChatGPT as it is, with the reference
files it names attached. (The builders' notes keep the same prompts with their reasoning.)

### Nivra's coil and spring (`art/eidolon-epic-2`)

The owner's notes on Nivra's call (EIDOLON-EPIC 4): before she leaps off the top of the screen she must coil up and spring, not drift or
hover up. The redrawn leap-up still rises and fades, so this strip replaces it. Until it lands the game stands in with her slither and turn
frames squashed into a coil, then a hard, fast launch straight up with motion streaks and a burst of ice spray (`src/eidolonEpicRules.ts`
`MOTIONS`). The game adds the spray and streaks itself, so draw none.

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic-2. Save as art-source/eidolon-epic/nivra-coil-spring.png.
A horizontal strip of 18 animation frames, each 256 x 512 px (the whole image 4608 x 512), on a fully transparent background.
Nivra, the Rime Wyrm: a long serpentine dragon of translucent pale-blue and white ice scales, crystal spines down her back, frost-white
eyes, no legs, exactly as painted in src/art/eidolons/nivra-figure.webp (open it first: the same build, colours, markings and finish).
Seen in side view, her body upright in the frame (a tall frame: 256 wide, 512 high), the same size as in her other strips (her head and neck
about 90 px tall), her lowest coil resting on a line 30 px above the bottom of each frame in frames 1 to 10, centred left to right on her
body.
A coiled spring straight up. Frames 1 to 8, the coil: from her tail-slap's end pose (open nivra-tail-slap.png's last frame), drawing her long
body down into tight loops stacked on the ground, compressing lower and tighter frame by frame like a spring pressed down, her head pulled
down low and tucked over the coils, eyes fixed upward, the crystal spines bristling. Frames 9 and 10, the burst: the coils unwinding all at
once, her body snapping straight, her head thrusting upward. Frames 11 to 18, the launch: shooting straight up, fast, her body stretched out
vertically head first, rising a large step each frame, so that by frame 14 her head has left the top of the frame and by frame 18 only the
tip of her tail is still in it, at the top. No drifting, no hovering, no fading: every frame a solid body, moving fast.
18 frames, each a clear step from the last (no frame repeated). No ghosting, no doubled or see-through body, no motion blur, no smear frames:
every frame is one solid creature (her translucent ice is fine, but drawn once).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no ice spray, no streaks, no text, no logo, no watermark; original work.
```

### The view below the battlefield (`art/battle-vista`)

The six classic lands first (highlands, forest, snow, desert, volcano, dungeon), then the rest.

#### highlands

The Highlands.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/highlands.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at highlands, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: green upland moors and grey crags far below: heather slopes, a winding river glinting in a deep glen, cloud shadows and thin mist lying in the hollows, ragged pines on the ledges, far ridges fading blue towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/orc/ground.webp, src/art/assault/orc/faces.webp, src/art/cine/land-plains.webp (for the mood; the Highlands has no panel of its own). No text, logos, UI, frame or figures. Original work.
```

#### forest

The Forest.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/forest.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at forest, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: an ancient forest far below: a sea of dark treetops, layered and rounded, with white mist drifting between them, a glimpse of a stream in a gap, mossy rock spurs, deeper and bluer towards the top where the forest runs on into haze. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/wildwood/ground.webp, src/art/assault/wildwood/faces.webp, src/art/cine/land-forest.webp. No text, logos, UI, frame or figures. Original work.
```

#### snow

The Snows.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/snow.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at snows, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a frozen valley far below: snow-laden pine slopes falling away, a frozen river and a pale lake of cracked ice, wind-blown snow in veils, icy crags, the far slopes fading into a grey-blue snowy haze towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/beasts/ground.webp, src/art/assault/beasts/faces.webp, src/art/cine/land-snow.webp. No text, logos, UI, frame or figures. Original work.
```

#### desert

The Desert.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/desert.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at desert, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a sand sea far below: long dunes in warm ochre and rust with blue shadows, wind-cut mesas and the broken tops of buried sandstone ruins, a heat haze and drifting sand towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/labyrinth/ground.webp, src/art/assault/labyrinth/faces.webp, src/art/cine/land-desert.webp. No text, logos, UI, frame or figures. Original work.
```

#### volcano

The Volcano.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/volcano.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at volcano, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a lava sea far below: black basalt islands and broken crags in rivers of glowing orange lava, smoke and ash rolling across it, embers rising, a dull red glow lighting the undersides of the smoke, darker and smokier towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/infernal/ground.webp, src/art/assault/infernal/faces.webp, src/art/cine/land-volcano.webp. No text, logos, UI, frame or figures. Original work.
```

#### dungeon

The Dungeon.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/dungeon.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at dungeon, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a deep cavern under the earth: the board's plateau is a rock shelf over a great chasm; far below, ancient stone stairways, broken bridges and pillars lost in darkness, a few cold green-blue torches and glowing veins in the walls, blackness at the bottom, the cavern roof's stalactites at the very top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/undead/ground.webp, src/art/assault/undead/faces.webp, src/art/cine/land-dungeon.webp. No text, logos, UI, frame or figures. Original work.
```

**Priority 2: the other eleven lands.**

#### plains

The Plains.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/plains.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at plains, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: rolling farmland and grassland far below: hedged fields, a dirt road, a mill and a few small roofs, copses of trees, a lazy river, golden light and long soft cloud shadows, haze towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/orc/ground.webp, src/art/assault/orc/faces.webp, src/art/cine/land-plains.webp. No text, logos, UI, frame or figures. Original work.
```

#### autumn

The Autumn Woods.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/autumn.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at autumn woods, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: autumn woodland far below: treetops in rust, gold and crimson, a winding brook, fallen-leaf clearings, low golden mist, the far woods fading into warm haze towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/beasts/ground.webp, src/art/assault/beasts/faces.webp, src/art/cine/land-autumn.webp. No text, logos, UI, frame or figures. Original work.
```

#### swamp

The Mire.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/swamp.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at mire, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a drowned mire far below: dark green-black pools, twisted mangrove-like trees and hanging moss, reed beds, low poisonous green mist lying on the water, a few pale will-o'-the-wisp lights, murkier towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/wildwood/ground.webp, src/art/assault/wildwood/faces.webp, src/art/cine/land-swamp.webp. No text, logos, UI, frame or figures. Original work.
```

#### graveyard

The Graveyard.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/graveyard.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at graveyard, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a fog-filled valley far below: crooked dead trees, leaning headstones and mausoleums, a ruined chapel spire rising out of the fog, cold blue-green moonlight on the fog's surface, a black iron fence line, the fog thickening towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/undead/ground.webp, src/art/assault/undead/faces.webp, src/art/cine/land-graveyard.webp. No text, logos, UI, frame or figures. Original work.
```

#### ruins

The Ruins.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/ruins.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at ruins, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: the ruins of a fallen city far below: broken colonnades, roofless halls and toppled statues half swallowed by scrub and sand, a dry aqueduct, late warm light, dust in the air, haze towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/labyrinth/ground.webp, src/art/assault/labyrinth/faces.webp, src/art/cine/land-ruins.webp. No text, logos, UI, frame or figures. Original work.
```

#### temple

The Temple.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/temple.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at temple, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a jungle temple valley far below: stepped stone temple tops rising out of a dense green canopy, vine-hung cliffs, a waterfall falling into mist, humid haze towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/labyrinth/ground.webp, src/art/assault/labyrinth/faces.webp, src/art/cine/land-temple.webp. No text, logos, UI, frame or figures. Original work.
```

#### crystal

The Crystal Caves.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/crystal.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at crystal caves, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a deep crystal cavern: the board's plateau is a rock shelf over a vast cave; far below, clusters of violet and blue crystals glowing in the dark, glowing veins running through the rock walls, an underground lake reflecting them, blackness between, stalactites at the very top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/golems/ground.webp, src/art/assault/golems/faces.webp, src/art/cine/land-crystal.webp. No text, logos, UI, frame or figures. Original work.
```

#### forge

The Forge.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/forge.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at forge, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a great underground forge far below: channels of molten metal, black iron machinery, chains and gantries, smelting fires and sparks, smoke rising and a deep orange glow from below, darker towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/golems/ground.webp, src/art/assault/golems/faces.webp, src/art/cine/land-forge.webp. No text, logos, UI, frame or figures. Original work.
```

#### shrine

The Shrine.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/shrine.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at shrine, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a mountain shrine valley at dusk far below: red torii gates and pagoda roofs among pines and cherry trees, stone lanterns lit, a stream and stone steps, violet dusk mist, drifting petals, haze towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/yokai/ground.webp, src/art/assault/yokai/faces.webp, src/art/cine/land-shrine.webp. No text, logos, UI, frame or figures. Original work.
```

#### warcamp

The War Camp.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/warcamp.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at war camp, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a sprawling orc war camp far below: rings of hide tents and wooden palisades, siege towers, watch fires and smoke, trampled mud tracks, banners, a red-brown haze of dust and smoke towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/orc/ground.webp, src/art/assault/orc/faces.webp, src/art/cine/land-warcamp.webp. No text, logos, UI, frame or figures. Original work.
```

#### oasis

The Oasis.

```text
Repo hpatter9/legends-of-the-fall, branch art/battle-vista. Save to art-source/battle-vista/oasis.png, 1024 x 1536 px, portrait, opaque (no transparency, no border). A backdrop for an isometric tactics battle: the view looking down from a high clifftop plateau at oasis, seen from above at about 30 degrees, the same angle as the board, lit from the top left. Leave a broad diamond-shaped plateau top centred at about 512 px across and 600 px down, about 460 px wide and 300 px tall, as plain flat low-contrast ground in the land's colours with no detail, figures or lights (the battle board covers it); from its edges cliffs fall away on every side. Far below and around it: a desert oasis far below: a still turquoise pool ringed by date palms, white stone wells and a few tents, golden dunes all round, heat haze and a pale sky-blue glare towards the top. Keep the bottom quarter simple and dark (the deep drop under the near cliff, mostly hidden by the game's panel); keep any horizon or sky to the top tenth; nothing essential in the left and right fifths. Softer and hazier with distance, with open air left for mist and motes the game adds. Dark gothic fantasy, hand-painted, rich colour, gilded warm lights, painterly, matching the palette and brushwork of src/art/assault/labyrinth/ground.webp, src/art/assault/labyrinth/faces.webp, src/art/cine/land-oasis.webp. No text, logos, UI, frame or figures. Original work.
```

### The Hero Field's spirit plain (`art/hero-field`)

The field is about two upright phone screens wide (the game pans across it and pinches in a little), so the painting is wide but not
panoramic. The heroes stand on it in rows, from about a fifth of the way down to the bottom; the painting needs open, flat-ish ground
there, nothing in the way of small standing figures, and its interest in the sky and the far distance. The game animates it over the top
(drifting motes, slow light shafts, the runes' glow, mist moving), so paint it still, with those places clear to see.

```text
Repository hpatter9/legends-of-the-fall, branch art/hero-field. Save as art-source/hero-field/field.png.
A wide image, 2160 x 2340 px, fully opaque (no transparency), a painted background for a dark gothic fantasy game.
An ethereal spirit plain at dusk where the souls of heroes gather: a broad, gently rolling meadow of pale silver-blue grass seen from a
little above, fading into luminous mist toward a far horizon about a fifth of the way down the canvas. Over the horizon a deep indigo and
violet sky with a faint gold glow low in the middle, and two or three wide, soft shafts of pale gold light falling slantwise from the upper
left across the plain. Ancient standing stones and broken arches, small and far away, stand at the left and right edges of the horizon;
faint glowing runes (pale cyan-gold, abstract carved marks, not letters) float a little above the grass in a loose ring in the lower half
and are carved into the far stones. Low drifting mist banks lie across the plain at three depths. The lower four fifths of the canvas is
open, calm ground with soft light and shadow and nothing standing on it, so small figures can stand in rows over it. Hand-painted,
painterly, rich but soft colour, a sense of quiet, holy wonder; no figures, no animals, no text, no letters, no numbers, no logo, no
watermark, original work.
```

### Quest notes on the war table (`art/hero-field`, priority 2)

Small pieces laid on the war table's parchment map by the game (`src/warTableView.ts`), each at its quest's camp, land or the keep, in
the same light as the table: from the upper left, as if by candles, a soft shadow down and to the right. They are seen from straight above
(the note lies flat on the map), at the map's own scale: a note is about the size of an army's plinth.

```text
Repository hpatter9/legends-of-the-fall, branch art/hero-field. Save as art-source/hero-field/note.png.
A square image, 256 x 256 px, on a fully transparent background. A small folded parchment note, seen from straight above, lying flat and
tilted a few degrees clockwise, about 170 px wide and 190 px tall, centred: aged cream parchment with darkened, slightly ragged edges and
one corner dog-eared, faint lines of ink scribble suggesting writing (no readable letters), and a small iron pin with a round brass head
pushed through its top middle (the pin's head about 26 px across, centred 40 px from the top of the canvas). No wax seal (the seal is a
separate piece). A soft shadow falls down and to the right. Warm candle light from the upper left. Dark gothic fantasy game style,
hand-painted, no text, no logo, no watermark, original work. Match the parchment of src/art/war-table/map.webp.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/hero-field. Save as art-source/hero-field/note-seal.png.
A square image, 96 x 96 px, on a fully transparent background. A small round blob of deep red sealing wax pressed with a simple emblem
(a crossed sword and quill, no letters), seen from straight above, about 64 px across, centred, with a glossy highlight at the upper left
and a soft shadow down and to the right. The game makes it glow when a quest is new or ready, so keep it a plain red seal, not glowing.
Dark gothic fantasy game style, hand-painted, no text, no logo, no watermark, original work. Match src/art/war-table/seal.webp.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/hero-field. Save as art-source/hero-field/note-bundle.png.
A square image, 320 x 320 px, on a fully transparent background. The tavern's quest board as a bundle on a war table, seen from straight
above: five or six parchment notes of different sizes, overlapping at different angles in a loose fan, tied together with a strip of
brown leather or twine, one large iron pin with a brass head through the middle (about 30 px across, at the bundle's centre), a red wax
seal on the top note, about 230 px across in all, centred. A soft shadow down and to the right; warm candle light from the upper left.
Dark gothic fantasy game style, hand-painted, faint ink scribble on the notes but no readable letters, no logo, no watermark, original work.
Match the parchment of src/art/war-table/map.webp.
```

## Done (kept for reference, nothing to paint)

**Landed and wired in (ART-WIRE-5, `docs/notes/art-wire-5b.md`):** the kings' fuller sheets (PR #782, 60 sheets: cut by
`tools/combat-king/cut-art.py`, the 16-frame idles breathing slower and mirrored for the west views, each cast's light leaving the painted
hand), and the nine defeated armies' toppled war-table pieces (PR #787: packed by `tools/war-table/pack.py`, the topple ending on them).
**Landed, held back (REAR-AUDIT):** the Strigoi's seven rear cels facing away (PR #783) and Orrun's rear alternate (PR #784) came back
off-model against the cels they sit with, so neither is wired; the rear views are being audited and redrawn (`docs/notes/rear-views-art-prompts.md`). **Landed, being wired in (EIDOLON-EPIC 4):** the four Eidolon redraws with Askel's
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
