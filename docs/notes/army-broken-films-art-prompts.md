# ARMY-BROKEN-FILMS: the art prompts

The nine "army broken" films ([army-broken-films.md](army-broken-films.md)) are shot in Blender on the owner's paintings: each army's
warlord (`src/art/cine/foe-<boss>.webp`), its land (`src/art/cine/land-<land>.webp`) and its war-table piece, standing and toppled
(`src/art/war-table/army-<army>.webp`, `fallen-<army>.webp`). Two things had no painting, and stand-ins were made:
- **The nine banners.** Each army's banner is made in code from the colours in `tools/army-broken-films/armies.py`, with the crest cut from
  the shield on the army's war-table piece. It reads, but it is flat cloth with a cut-out medallion, not a painted banner.
- **The highlands.** The Ogre Clans' land has no cine painting; the highlands vista (`src/art/vista/highlands.webp`) stands in.

`tools/army-broken-films/prep.py` takes the paintings in place of the stand-ins by file name as soon as they are in `art-source/army-broken-films/`
(the banner sheets cut into their three cells by the armies' order), so the films use them with no code change; render again with
`sh tools/army-broken-films/make.sh`.

| File (under `art-source/army-broken-films/`) | Canvas | Replaces | Used in |
| --- | --- | --- | --- |
| `banners-1.png` (Orcs, Undead, Beasts) | 1536 x 1024 (3 cells of 512 x 1024) | the code-made banners | shot 2 of three films |
| `banners-2.png` (Wildwood, Labyrinth, Ogres) | 1536 x 1024 (3 cells of 512 x 1024) | the code-made banners | shot 2 of three films |
| `banners-3.png` (Infernal, Yokai, Golems) | 1536 x 1024 (3 cells of 512 x 1024) | the code-made banners | shot 2 of three films |
| `land-highlands.png` | 1024 x 1536 | the highlands vista | shot 1 and 2 of the Ogre Clans' film |

## 1. The war banners: Orc Warband, Undead Legion, Beast Packs

```
Paint three war banners for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/army-broken-films), side by side on one
sheet of 1536 x 1024 with a TRANSPARENT background, each banner filling its own 512 x 1024 cell (left, middle, right), hanging straight and
flat as if pinned up to be seen whole, seen from the front, no pole and no crossbar (the film adds them). Output
art-source/army-broken-films/banners-1.png.
LEFT, the Orc Warband: rough blood-red cloth, dark iron-black trim, its foot torn into a ragged swallowtail; the warband's crest large in
its upper half: the red hand between two tusks on a horned, spiked iron boss.
MIDDLE, the Undead Legion: deep violet-black velvet gone to rot, bone-white trim, its foot tattered into strips with moth holes; the crest:
a crowned skull over crossed bones, a pale blue gem in the crown.
RIGHT, the Beast Packs: a stretched, stitched hide, dark brown, its edges uneven, laced with cords at the head; the crest: a crowned boar's
head with great tusks, framed by claw marks.
Each banner with real cloth texture (weave, wear, stains, frayed threads), gold or bronze embroidery round the crest, lit softly from
the upper left. Style: the game's dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no
text, no logos, no watermark, original work. Look at the shields on src/art/war-table/army-orcs.webp, army-undead.webp and
army-beasts.webp: each crest must match its army's shield there.
```

## 2. The war banners: the Wildwood, the Labyrinth, the Ogre Clans

```
Paint three war banners for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/army-broken-films), side by side on one
sheet of 1536 x 1024 with a TRANSPARENT background, each banner filling its own 512 x 1024 cell (left, middle, right), hanging straight and
flat as if pinned up to be seen whole, seen from the front, no pole and no crossbar (the film adds them). Output
art-source/army-broken-films/banners-2.png.
LEFT, the Wildwood: moss-green cloth woven with living ivy and leaves at its edges, bark-brown and gold trim, its foot cut to a leaf's
point; the crest: a flame-shaped spearhead inside a wreath of antlers and thorns.
MIDDLE, the Labyrinth: heavy ochre and bronze cloth, a Greek-key maze border in dark bronze down both sides, its foot straight and
weighted; the crest: a bull's head over a square maze.
RIGHT, the Ogre Clans: thick slate-blue felt, crudely stitched, patched with furs, rough leather trim, its foot ragged; the crest: a
horned ogre skull over a spiked club.
Each banner with real cloth texture (weave, wear, stains, frayed threads), gold or bronze embroidery round the crest, lit softly from
the upper left. Style: the game's dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no
text, no logos, no watermark, original work. Look at the shields on src/art/war-table/army-wildwood.webp, army-labyrinth.webp and
army-ogres.webp: each crest must match its army's shield there.
```

## 3. The war banners: the Infernal Host, the Yokai Night Parade, the Golem Forge

```
Paint three war banners for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/army-broken-films), side by side on one
sheet of 1536 x 1024 with a TRANSPARENT background, each banner filling its own 512 x 1024 cell (left, middle, right), hanging straight and
flat as if pinned up to be seen whole, seen from the front, no pole and no crossbar (the film adds them). Output
art-source/army-broken-films/banners-3.png.
LEFT, the Infernal Host: black silk shot through with ember-red, crimson trim, its foot torn into flame-like tongues singed at the tips;
the crest: a horned demon's face wreathed in red fire.
MIDDLE, the Yokai Night Parade: a tall, narrow nobori standard of cream paper-cloth (it fills only the middle third of its cell, the rest
transparent), a red border, a red sun-disc low on it; the crest: a red oni mask over a paper lantern.
RIGHT, the Golem Forge: not cloth but a hanging plate of dark riveted iron with brass edging, its foot cut to a point; the crest: a hammer
and anvil inside a brass gear ringed with blue forge-light.
Each banner with real texture (weave, wear, scorch marks; the iron plate beaten and rusted), gold or bronze work round the crest, lit
softly from the upper left. Style: the game's dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean
silhouettes, no text, no logos, no watermark, original work. Look at the shields on src/art/war-table/army-infernal.webp,
army-yokai.webp and army-golems.webp: each crest must match its army's shield there.
```

## 4. The highlands, for the Ogre Clans

```
Paint the highlands for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/army-broken-films), one upright image of
1024 x 1536, opaque (no transparency). Output art-source/army-broken-films/land-highlands.png.
A wind-scoured highland pass at dusk: snow on the crags, a path of flat stones climbing between boulders and heather, the ogre clans'
camp far up the slope (rough hide tents, smoke, a great horned skull on a pole), cold blue shadows and a last warm light on the peaks;
the ground across the bottom third open and level enough for a figure to stand on in front of it.
Style: the game's dark gothic fantasy, hand-painted, rich colour, the same look, framing and light as the other land paintings, no text,
no logos, no watermark, original work. Look at src/art/cine/land-snow.webp and src/art/cine/land-warcamp.webp (the framing and palette
of the series) and src/art/vista/highlands.webp (the highlands themselves).
```
