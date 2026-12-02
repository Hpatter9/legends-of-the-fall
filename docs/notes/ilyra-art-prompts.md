# Ilyra's guardian figure: a ChatGPT prompt

ULT-AUDIT (`docs/notes/ult-audit.md`): Ilyra's Death Denied wants a figure of light that catches each ally. The Blender pipeline is
good at light, rings, fire and shards and poor at figures (a figure modelled of plain solids was tried and taken out), so the figure
is painted art. Until it lands her strike is wings of light and a halo on each ally.

```
Repo hpatter9/legends-of-the-fall, branch art/ilyra-guardian, file art-source/fx/ilyra-guardian.png.

A sprite sheet for a 2D pixel-art tactics game (isometric board, small fighters about 48 px tall, painted pixel art with a dark
outline, in the style of Final Fantasy Tactics effects). Canvas 1536 x 384 px, transparent background, 8 frames in one row, each
frame 192 x 384 px, the figure centred on the same spot in every frame with its feet line at y = 330.

Subject: a guardian angel made of golden-white light, seen from the front and slightly above, about 280 px tall. A hooded,
robed figure with no face detail, a thin halo over its head, two large feathered wings, and both arms held forward and down as
if catching someone who is falling in front of it. Semi-transparent: bright at the edges, the middle see-through so a small
character standing in front of it stays visible.

Frames: 1 a point of light high up; 2 the figure descending, wings folded; 3 wings half open; 4 wings fully spread, arms out
(the held pose); 5 the same, glowing brighter; 6 the same, a few feathers of light drifting down; 7 the figure fading, rising;
8 only a few motes of light.

Palette: warm white, pale gold, a little amber in the shadows; no other colours. Hard pixel edges, no blur, no background, no
ground shadow, no text.
```

## Redo: frames 3 and 4 (ART-WIRE-SMALL)

The sheet is wired (`src/art/fx/ilyra-guardian.webp`), but its frames 3 and 4 (wings half open, wings fully spread) sit off their cells'
middles and the cells' edges cut their left wings, so they are left out and the guardian goes from folded wings straight to frame 5.
Repaint those two as a sheet of their own. Reference: `art-source/fx/ilyra-guardian.png` (frames 2 and 5 are the look and the size).

```
Repo hpatter9/legends-of-the-fall, branch art/ilyra-guardian, file art-source/fx/ilyra-guardian-34.png. Canvas 512 x 384 px, transparent
background, 2 frames in one row, each frame 256 x 384 px, the figure centred in its frame (the halo over x = 128) with its feet line at
y = 330 and both wings wholly inside the frame with 12 px clear at each side. The same guardian of golden-white light as
art-source/fx/ilyra-guardian.png, the same size and style: frame 1 its wings half open, frame 2 its wings fully spread and its arms out
(the pose of that sheet's frame 5, a little less bright). Hard pixel edges, no blur, no ground shadow, no text.
```
