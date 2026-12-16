# WAR-TABLE: art prompts (the campaign map on the war table)

The Armies page as a campaign map lying on a war-room table (`docs/notes/war-table.md`): the map painting, the table round it, one table
miniature per army, the mystery piece for an army not yet met, and the table's small things. Each goes to `hpatter9/legends-of-the-fall`
on the branch `art/war-table`, under `art-source/war-table/`, with the file name its prompt gives. They drop in by that name: the game
draws whatever it finds and falls back to its stand-ins (a map and table drawn in code, the Blender pieces in `src/art/war-table/`).

**The pieces' angle.** Every miniature is seen from one fixed angle, the same as the stand-ins: from the south, looking down at about 50
degrees (a 3/4 top-down view, not side-on, not straight down), lit warmly from the upper left as if by candles, with its own soft shadow
falling down and to the right. **Its foot** (the middle of the bottom of its base, where it stands on the map) is at the point the prompt
names, so every piece lines up. Look at the stand-ins in `src/art/war-table/` (`plinth.webp`, `mystery.webp`, `dagger.webp`,
`keepbase.webp`, `candle.webp`, `weight.webp`) for the angle, the size on the canvas and the foot.

**Style, always:** the game's own, dark gothic fantasy, hand-painted, rich colour, gilded brass and gold trim, clean silhouettes, no text,
no letters, no numbers, no logo, no watermark, original work. The pieces are painted table miniatures: carved, painted wood and cast metal
on oak and brass plinths, like a general's campaign pieces.

## The map

The parchment campaign map, tall for an upright phone. The game lays it on the table with a band of oak showing all round, and pans and
zooms over it (at its opening zoom it is about two and a half screens across). The keep's miniature stands at its centre; each army's camp
stands where the table below says, and its land is drawn round it.

| Army | Its lands (from `src/sim/lands.ts` and the army's own) | Its camp on the canvas (x, y px) |
| --- | --- | --- |
| Orc Warband | war camp, highlands | 1398, 1450 |
| Undead Legion | graveyard, dungeon | 1542, 2432 |
| Beast Packs | plains, autumn woods | 668, 2182 |
| The Wildwood | deep forest, swamp | 946, 976 |
| The Labyrinth | temple, ruins | 2018, 1772 |
| Ogre Clans | highlands, snow | 914, 3096 |
| Infernal Host | volcano, desert | 266, 1518 |
| Yokai Night Parade | shrine, forest | 1772, 728 |
| Golem Forge | forge, crystal caverns | 1486, 3508 |

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/map.png.
A tall image, 2320 x 3920 px, an aged parchment campaign map seen from straight above, filling the canvas; its edges a little ragged,
worn and darkened (the corners may curl and fray, and anything past the parchment's edge fully transparent).
The map of a dark fantasy realm around one castle: the castle's own small walled heartland at the exact centre (1160, 1960), left plain
and open (a miniature of the keep stands on it), roads in faded brown ink running out from it to nine regions round it. Each region is
drawn in ink and soft watercolour washes in the old mapmaker's way (little hills, trees, tents, ruins, waves), centred on its point:
the Orc Warband's war camp and highlands at (1398, 1450): palisades, tents and crags;
the Undead Legion's graveyard and dungeons at (1542, 2432): gravestones, crypts, dead trees;
the Beast Packs' plains and autumn woods at (668, 2182): grass and rust-red woods;
the Wildwood's deep forest and swamp at (946, 976): dense pines, reeds and bog pools;
the Labyrinth's temple and ruins at (2018, 1772): columns, a maze of broken walls;
the Ogre Clans' highlands and snow at (914, 3096): white-capped mountains;
the Infernal Host's volcano and desert at (266, 1518): a smoking cone, dunes, red earth;
the Yokai Night Parade's shrines and forest at (1772, 728): torii gates, lanterns among trees;
the Golem Forge's forge and crystal caverns at (1486, 3508): chimneys, anvils, crystals in rock.
Each region about 400 px across, blending into its neighbours; a little space left clear round each point (a miniature stands there).
A narrow strip of sea along the left and right edges with inked waves; a large ornate compass rose low on the left near (420, 3520);
a fine inked border just inside the edge. Warm aged-paper colours (ochre, umber, faded greens and blues), ink lines in sepia.
No text, no letters, no names, no numbers anywhere. The game's style: dark gothic fantasy, hand-painted, rich but faded colour.
Original work, no logo, no watermark. References in the repo: src/art/assault/ (the lands' painted floors) for each land's colours.
```

## The table

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/table.png.
An image of 3000 x 4600 px, fully opaque: a war-room table seen from straight above, filling the canvas. Dark, old, polished oak planks
running up and down, with deep grain, scratches, wax drips and ink stains, and a carved border with brass corner fittings round the
very edge. The middle of the table, a rectangle from (340, 340) to (2660, 4260), is left as plain oak (a map is laid over it).
Round that rectangle, on the oak at the edges only: an ink pot and a quill, a rolled spare map, a few spare wooden tokens, a coil of
cord, a brass spyglass, scattered sand. Warm candlelight from the top left and bottom left edges, the far corners in shadow.
No candles (the game places them), no text, no logo, no watermark. The game's style: dark gothic fantasy, hand-painted, rich colour,
gilded brass. Original work.
```

## The armies' miniatures

Each army's piece: its plaque on an octagonal oak plinth with a brass band, as the stand-in `src/art/war-table/plinth.webp`, and on or
beside it a painted figure of its kind; the plaque's face bears the army's crest (painted, no words). Every one: **640 x 640 px,
transparent background, the foot (the middle of the plinth's base) at (320, 500)**, the plinth about 300 px across, seen from the one
angle above, its shadow down and to the right. Look at the army's boss keepsake (named in each prompt) for its colours and crest.

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/army-orcs.png.
640 x 640 px, fully transparent background. A painted table miniature for a war-room campaign map: an octagonal dark oak plinth with a
brass band, about 300 px across, its base's middle at (320, 500); standing on it, leaning back a little, a carved plaque bearing the
Orc Warband's crest (a crude iron war-standard of tusks and a red hand, painted), and beside it a small painted figure of an orc
warlord with a great cleaver. Seen from the south looking down at about 50 degrees (3/4 top-down), lit warmly from the upper left as by
candles, a soft shadow down and to the right on the transparent ground. Reference: src/art/trophies/orcWarlord.webp and
src/art/war-table/plinth.webp. The game's style: dark gothic fantasy, hand-painted, rich colour, gilded brass, clean silhouette.
No text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/army-undead.png.
640 x 640 px, fully transparent background. A painted table miniature for a war-room campaign map: an octagonal dark oak plinth with a
brass band, about 300 px across, its base's middle at (320, 500); standing on it, leaning back a little, a carved plaque bearing the
Undead Legion's crest (a crowned skull over crossed bones, pale green-white on black, painted), and beside it a small painted figure of
a robed lich with a glowing staff. Seen from the south looking down at about 50 degrees (3/4 top-down), lit warmly from the upper left as
by candles, a soft shadow down and to the right. Reference: src/art/trophies/lichKing.webp and src/art/war-table/plinth.webp. The game's
style: dark gothic fantasy, hand-painted, rich colour, gilded brass, clean silhouette. No text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/army-beasts.png.
640 x 640 px, fully transparent background. A painted table miniature for a war-room campaign map: an octagonal dark oak plinth with a
brass band, about 300 px across, its base's middle at (320, 500); standing on it, leaning back a little, a carved plaque bearing the
Beast Packs' crest (a snarling boar's head over claw marks, painted), and beside it a small painted figure of a great tusked boar king.
Seen from the south looking down at about 50 degrees (3/4 top-down), lit warmly from the upper left as by candles, a soft shadow down
and to the right. Reference: src/art/trophies/boarKing.webp and src/art/war-table/plinth.webp. The game's style: dark gothic fantasy,
hand-painted, rich colour, gilded brass, clean silhouette. No text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/army-wildwood.png.
640 x 640 px, fully transparent background. A painted table miniature for a war-room campaign map: an octagonal dark oak plinth with a
brass band, about 300 px across, its base's middle at (320, 500); standing on it, leaning back a little, a carved plaque bearing the
Wildwood's crest (antlers round a burning leaf, bronze and green, painted), and beside it a small painted figure of a horned forest lord
wreathed in leaves. Seen from the south looking down at about 50 degrees (3/4 top-down), lit warmly from the upper left as by candles,
a soft shadow down and to the right. Reference: src/art/trophies/forestBoss3.webp and src/art/war-table/plinth.webp. The game's style:
dark gothic fantasy, hand-painted, rich colour, gilded brass, clean silhouette. No text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/army-labyrinth.png.
640 x 640 px, fully transparent background. A painted table miniature for a war-room campaign map: an octagonal dark oak plinth with a
brass band, about 300 px across, its base's middle at (320, 500); standing on it, leaning back a little, a carved plaque bearing the
Labyrinth's crest (a bull's horned head inside a maze square, stone and bronze, painted), and beside it a small painted figure of a
minotaur champion with a great axe. Seen from the south looking down at about 50 degrees (3/4 top-down), lit warmly from the upper left
as by candles, a soft shadow down and to the right. Reference: src/art/trophies/minotaurChampion.webp and src/art/war-table/plinth.webp.
The game's style: dark gothic fantasy, hand-painted, rich colour, gilded brass, clean silhouette. No text, no logo, no watermark;
original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/army-ogres.png.
640 x 640 px, fully transparent background. A painted table miniature for a war-room campaign map: an octagonal dark oak plinth with a
brass band, about 300 px across, its base's middle at (320, 500); standing on it, leaning back a little, a carved plaque bearing the Ogre
Clans' crest (a horned skull over a spiked club, frost-white and iron, painted), and beside it a small painted figure of a hulking horned
ogre. Seen from the south looking down at about 50 degrees (3/4 top-down), lit warmly from the upper left as by candles, a soft shadow
down and to the right. Reference: src/art/trophies/hornedOgre.webp and src/art/war-table/plinth.webp. The game's style: dark gothic
fantasy, hand-painted, rich colour, gilded brass, clean silhouette. No text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/army-infernal.png.
640 x 640 px, fully transparent background. A painted table miniature for a war-room campaign map: an octagonal dark oak plinth with a
brass band, about 300 px across, its base's middle at (320, 500); standing on it, leaning back a little, a carved plaque bearing the
Infernal Host's crest (a horned demon's face in flames, crimson and black, painted), and beside it a small painted figure of a winged
demon lord. Seen from the south looking down at about 50 degrees (3/4 top-down), lit warmly from the upper left as by candles, a soft
shadow down and to the right. Reference: src/art/trophies/demonLord.webp and src/art/war-table/plinth.webp. The game's style: dark gothic
fantasy, hand-painted, rich colour, gilded brass, clean silhouette. No text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/army-yokai.png.
640 x 640 px, fully transparent background. A painted table miniature for a war-room campaign map: an octagonal dark oak plinth with a
brass band, about 300 px across, its base's middle at (320, 500); standing on it, leaning back a little, a carved plaque bearing the Yokai
Night Parade's crest (an oni mask over a paper lantern, red and gold, painted), and beside it a small painted figure of a red oni king with
an iron club. Seen from the south looking down at about 50 degrees (3/4 top-down), lit warmly from the upper left as by candles, a soft
shadow down and to the right. Reference: src/art/trophies/oniKing.webp and src/art/war-table/plinth.webp. The game's style: dark gothic
fantasy, hand-painted, rich colour, gilded brass, clean silhouette. No text, no logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/army-golems.png.
640 x 640 px, fully transparent background. A painted table miniature for a war-room campaign map: an octagonal dark oak plinth with a
brass band, about 300 px across, its base's middle at (320, 500); standing on it, leaning back a little, a carved plaque bearing the
Golem Forge's crest (a hammer over an anvil within a cog of glowing crystal, iron and blue, painted), and beside it a small painted figure
of a forge titan of iron and magma. Seen from the south looking down at about 50 degrees (3/4 top-down), lit warmly from the upper left
as by candles, a soft shadow down and to the right. Reference: src/art/trophies/forgeTitan.webp and src/art/war-table/plinth.webp. The
game's style: dark gothic fantasy, hand-painted, rich colour, gilded brass, clean silhouette. No text, no logo, no watermark; original work.
```

## The mystery piece

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/mystery.png.
640 x 640 px, fully transparent background. A painted table miniature for an army not yet discovered: the same octagonal dark oak plinth
with a brass band, about 300 px across, its base's middle at (320, 500), and standing on it a tall cast-brass question mark, a little
tarnished, with a faint shroud of grey mist curling round the plinth's foot. Seen from the south looking down at about 50 degrees (3/4
top-down), lit warmly from the upper left as by candles, a soft shadow down and to the right. Reference: src/art/war-table/mystery.webp.
The game's style: dark gothic fantasy, hand-painted, rich colour, gilded brass, clean silhouette. No text other than the question-mark
shape, no logo, no watermark; original work.
```

## The table's small things

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/keepbase.png.
800 x 640 px, fully transparent background. A wide round plinth for a castle miniature on a war-room table: a low drum of grey stone with
a polished brass rim and an oak top, about 680 px across, its base's middle at (400, 400), its top plain and flat (a castle stands on it).
Seen from the south looking down at about 50 degrees (3/4 top-down), lit warmly from the upper left, a soft shadow down and to the right.
Reference: src/art/war-table/keepbase.webp. The game's style: dark gothic fantasy, hand-painted, gilded brass. No text, no logo, no
watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/dagger.png.
320 x 400 px, fully transparent background. A dagger stabbed into a map, leaning a little to the right: a steel blade half sunk out of
sight, a brass crossguard, a dark leather grip and a brass pommel; the point where it enters the map (its foot) at (120, 340), with a
small tear in the paper round it. Seen from the south looking down at about 50 degrees, lit warmly from the upper left, its shadow down and
to the right. Reference: src/art/war-table/dagger.webp. The game's style: dark gothic fantasy, hand-painted, gilded brass. No text, no
logo, no watermark; original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/seal-beaten.png.
320 x 320 px, fully transparent background. A broken red wax seal pressed onto a map, crossed through with two strokes of black ink, the
mark a general makes on an army beaten; its middle at (160, 170). Seen from above at about 50 degrees, lit from the upper left. Reference:
src/art/war-table/dagger.webp for the angle. The game's style: dark gothic fantasy, hand-painted. No text, no logo, no watermark;
original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/candle.png.
320 x 400 px, fully transparent background. A thick, half-burnt church candle with long wax drips in a small brass dish with a ring
handle, its wick black and unlit (the game draws the flame), the dish's middle (its foot) at (120, 330), the wick's tip at (120, 40).
Seen from the south looking down at about 50 degrees, lit warmly from the upper left, a soft shadow down and to the right. Reference:
src/art/war-table/candle.webp. The game's style: dark gothic fantasy, hand-painted, gilded brass. No text, no logo, no watermark;
original work.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/war-table. Save as art-source/war-table/weight.png.
256 x 256 px, fully transparent background. A brass map weight: a heavy round disc with a stepped top and a knob, engraved with a simple
rope pattern round its rim, its foot at (128, 170). Seen from the south looking down at about 50 degrees, lit warmly from the upper left,
a soft shadow down and to the right. Reference: src/art/war-table/weight.webp. The game's style: dark gothic fantasy, hand-painted,
gilded brass. No text, no logo, no watermark; original work.
```
