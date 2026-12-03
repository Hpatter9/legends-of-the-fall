# King First: art prompts

The art the King First design needs that neither the packs nor `src/art/` have ([../design/king-first.md](../design/king-first.md),
section 10). Each goes to `hpatter9/legends-of-the-fall` on the branch `art/king-first`, under `art-source/king-first/`. Until it lands the
page uses the existing spell emblems, the ornate menu's frames and plain stand-ins, and the new spells borrow old spells' looks (as KING-SPELLS
batch 4 did).

The style throughout: the game's painted dark-fantasy look, as the existing king's spell emblems (`src/art/fx/kings/icons.webp`) and the ornate
menus (gold filigree on deep navy and parchment), readable on an upright phone. Transparent background, no text, no letters, no numbers.

## The new spell emblems (three sheets now, five later)

One sheet per school. The first three are needed for build phase 2; the other five with their kings (phase 5).

```text
Painted spell emblems for Legends of the Last Keep, a dark-fantasy auto-battler. Output art-source/king-first/emblems-steel.png, 1280 × 256,
transparent background, no text. Five round emblems side by side, 256 × 256 each, each a disc with a thin gold rim and a dark steel-grey
field, the symbol painted large and centred, lit from the top left, in the same style as the game's existing spell emblems (painterly,
rich, high contrast, readable at 48 pixels). Left to right: Shield Bash (a round iron shield striking forward with a white impact flash),
Spear Throw (a single spear in flight, motion streaks), Pike Wall (a row of three upright pikes in front of a wooden barricade), Iron Skin
(a steel gauntlet with a hard metallic sheen and small sparks glancing off it), Unbroken (a cracked crown held together by bands of
golden light). Palette: steel, iron, gold and white.
```

```text
Painted spell emblems for Legends of the Last Keep, a dark-fantasy auto-battler. Output art-source/king-first/emblems-fire.png, 1792 × 256,
transparent background, no text. Seven round emblems side by side, 256 × 256 each, each a disc with a thin gold rim and a deep ember-red
field, the symbol painted large and centred, in the same style as the game's existing spell emblems (painterly, rich, high contrast, readable
at 48 pixels). Left to right: Ember (a single glowing firebolt), Hearthfire (a warm hearth flame cupped in two hands, soft gold healing
light), Cinders (a scatter of bright sparks falling), Flame Leap (a figure's silhouette leaping out of a ring of fire), Phoenix Ash (a phoenix
rising from a pile of glowing ash), Inferno (the ground cracking open with a column of fire), Heat Haze (a shimmering, rippled heat mirage
over a small shield). Palette: crimson, orange, gold and black.
```

```text
Painted spell emblems for Legends of the Last Keep, a dark-fantasy auto-battler. Output art-source/king-first/emblems-sun.png, 1024 × 256,
transparent background, no text. Four round emblems side by side, 256 × 256 each, each a disc with a thin gold rim and a warm teal-and-gold
field (the Sun Viper's colours), the symbol painted large and centred, in the same style as the game's existing spell emblems (painterly, rich,
high contrast, readable at 48 pixels). Left to right: Sunspark (a small bright mote of sunlight with a thread of green healing light), Viper
Strike (a golden serpent's fangs striking, a drop of green venom), Radiance (a sunburst whose rays fall like gentle rain), Dawn (a sun rising
over a horizon, figures rising with it in silhouette). Palette: gold, teal, white and venom green.
```

The other five sheets follow the same prompt with their spells and colours: Ice (six: Ice Shard, Frost Armour, Hail, Mending Frost,
Glacier, Absolute Zero; pale blue and silver), Storm (six: Spark, Squall, Static, Sea Spray, Ball Lightning, Eye of the Storm; slate and
electric cyan), Thorns (six: Thorn Dart, Rosewater, Briar Lash, Thorn Mantle, Wilt, The Garden's Due; rose and dark green), Stars (six:
Moonbeam, Falling Star, Gravity Well, Comet, Time Slip, Eclipse; violet and silver), Death (five: Grave Bolt, Bone Spear, Death Mark, Corpse
Burst, Army of the Dead; bone, gilt and sickly green). Each sheet is 256 wide per emblem, 256 tall.

## The tree's band (the King page)

```text
Painted user-interface background for Legends of the Last Keep, a dark-fantasy auto-battler played on an upright phone. Output
art-source/king-first/tree-band.png, 2048 × 768, transparent background, no text. A long horizontal band of old parchment laid over dark
carved stone, the left and right edges designed to tile seamlessly when repeated sideways. Faint engraved lines run across it like the
branches of a family tree, with four soft vertical divisions where columns of the tree sit (no labels). Subtle gold filigree along the top
and bottom edges, matching the game's ornate menus (gold filigree on deep navy). Low contrast in the middle so round icons placed on it stay
readable. Even, soft light.
```

## The node frames

```text
Painted user-interface icons for Legends of the Last Keep, a dark-fantasy auto-battler. Output art-source/king-first/node-frames.png,
1024 × 1280, transparent background, no text. A grid of frames, 256 × 256 each, 4 columns by 5 rows. Columns are the states: locked (dark
iron, a small padlock at the bottom), open (dark iron with a faint gold rim), learnt (bright gold rim), maxed (gold rim with a soft glowing
halo). Rows are the kinds: (1) a spell node, a large round ring meant to hold a spell emblem in its empty centre; (2) an Enhancement node, a
small diamond; (3) a split node, a small diamond with a forked notch; (4) a passive node, a small round stone; (5) the Key Passive, a larger
eight-pointed star frame. Every frame's centre is empty and transparent. Gold filigree in the style of the game's ornate menus.
```

## The king's plate

```text
Painted user-interface frame for Legends of the Last Keep, a dark-fantasy auto-battler played on an upright phone. Output
art-source/king-first/king-plate.png, 1536 × 448, transparent background, no text. A wide horizontal plate for the top of the King page: at
the left a tall arched portrait frame (about 320 × 400) with a small crown at its top and an empty transparent window for the ruler's face; to
its right an empty panel of deep navy with gold filigree edges, holding a long empty experience bar trough (gold rim, dark inside) and a small
round empty badge for the level. Matches the game's ornate menus.
```

## The three king cards (the first pick)

```text
Painted user-interface frame for Legends of the Last Keep, a dark-fantasy auto-battler played on an upright phone. Output
art-source/king-first/king-card.png, 640 × 1088, transparent background, no text. A tall card frame for choosing a ruler: a tall arched
window at the top (about 560 × 640) with an empty transparent inside, for the ruler's painted portrait; below it an empty parchment panel for
words; a crown crest at the top of the arch; gold filigree edges on deep navy, matching the game's ornate menus. One frame only: the game tints
its gem and rim with each ruler's colour.
```

## The three group crests (the hero pick)

Landed (PR #767): cut by `tools/king-first/faces_crests.py` into `src/art/king/crest-{holy,frontier,knightly}.webp`, on the group pick's cards.

The groups changed (the owner's call, KING-FIRST 7): a new save picks the Holy, the Frontier or the Knightly. The first sheet (the Samurai, the
Restless Dead and the Beasts, PR #732) is not used; this one replaces it.

```text
Painted heraldic crests for Legends of the Last Keep (repo hpatter9/legends-of-the-fall, branch art/king-first), a dark-fantasy auto-battler
played on an upright phone. Output art-source/king-first/group-crests-2.png, 768 x 256, transparent background, no text. Three shield-shaped
crests side by side, 256 x 256 each, in the game's painterly style, readable at 64 pixels, gold rims on all three. Left to right: the Holy (a
white and gold shield with a radiant sun-cross, a burning censer's flame and a mace crossed behind it, soft holy light), the Frontier (a rough
green and leather shield with a wolf's head, a longbow and a notched sellsword's blade crossed behind it, a few arrows stuck in its rim), the
Knightly (a deep blue shield with a silver lance and a war banner crossed behind it and a bull's horns at its top, polished steel and
heraldic red). Even light from the top left.
```

## The five quest kings' faces (KING-FIRST 7)

Each king won by a quest tells it in their own face: on the quest card at the tavern, in the dialogue box of its stories, and on the Quest
complete card. Landed (PR #767): `tools/king-first/faces_crests.py` sizes them to `src/art/king/<id>-face.webp` (the pixel stand-ins are gone). One
painted head-and-shoulders portrait each, as the tavern's other tellers have (look at `src/art/quests/sexton-face.png` and
`src/art/quests/pawnbroker-face.png` for the style and framing, and at the ruler's sheet `src/art/rulers/<id>.png` for who they are).

```text
Painted portrait for Legends of the Last Keep (repo hpatter9/legends-of-the-fall, branch art/king-first), a dark gothic fantasy auto-battler.
Output art-source/king-first/faces/gilded_necromancer-face.png, 512 × 512, transparent background, no text. Head and shoulders of the Gilded
Necromancer, a tall pale sorcerer-king with long pale hair under a thin gold crown, in black and purple robes heavy with gold embroidery and
small gilded skulls, holding up a lantern of green ghost-fire; amused, patient, a creditor who expects to be paid. Hand-painted, rich colour,
gilded trim, a clean silhouette, lit from the lantern. Match the reference faces (sexton-face.png, pawnbroker-face.png) in framing and finish.
```

```text
Painted portrait for Legends of the Last Keep (repo hpatter9/legends-of-the-fall, branch art/king-first), a dark gothic fantasy auto-battler.
Output art-source/king-first/faces/frost_witch-face.png, 512 × 512, transparent background, no text. Head and shoulders of the Frost Witch, a
scholar queen in pale blue and silver, silver script embroidered on her collar, small reading glasses, an annotated spellbook held to her chest,
frost on her shoulders and in her hair; dry, clever, a little impatient. Hand-painted, rich colour, cold light, a clean silhouette. Match the
reference faces (sexton-face.png, pawnbroker-face.png) in framing and finish.
```

```text
Painted portrait for Legends of the Last Keep (repo hpatter9/legends-of-the-fall, branch art/king-first), a dark gothic fantasy auto-battler.
Output art-source/king-first/faces/rose_duchess-face.png, 512 × 512, transparent background, no text. Head and shoulders of the Rose Duchess,
an elegant noblewoman in deep crimson and black, roses woven into her dark hair, a high lace collar, a teacup in one gloved hand; charming,
amused, a guest of uncertain intent. Hand-painted, rich colour, gilded trim, a clean silhouette, warm candlelight. Match the reference faces
(sexton-face.png, pawnbroker-face.png) in framing and finish.
```

```text
Painted portrait for Legends of the Last Keep (repo hpatter9/legends-of-the-fall, branch art/king-first), a dark gothic fantasy auto-battler.
Output art-source/king-first/faces/storm_corsair-face.png, 512 × 512, transparent background, no text. Head and shoulders of the Storm
Corsair, a weathered sea captain-king in a navy greatcoat with gold buttons and a storm-grey tricorn, a gold coin held up between two fingers,
lightning in the sky behind him caught in his eyes; a grin, a gambler's confidence. Hand-painted, rich colour, a clean silhouette, storm light.
Match the reference faces (sexton-face.png, pawnbroker-face.png) in framing and finish.
```

```text
Painted portrait for Legends of the Last Keep (repo hpatter9/legends-of-the-fall, branch art/king-first), a dark gothic fantasy auto-battler.
Output art-source/king-first/faces/moon_oracle-face.png, 512 × 512, transparent background, no text. Head and shoulders of the Moon Oracle, a
serene seer-queen in white and silver robes sewn with tiny stars, a crescent moon circlet, pale eyes that seem to look past the viewer, a faint
halo of moonlight; calm, knowing, quietly amused. Hand-painted, rich colour, cool silver light, a clean silhouette. Match the reference faces
(sexton-face.png, pawnbroker-face.png) in framing and finish.
```
