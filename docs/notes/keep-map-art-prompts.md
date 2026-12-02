# KEEP-MAP: art prompts (the fallback)

**The fallback.** Since the owner asked for a Blender-rendered living castle, the main art is rendered in Blender
(`docs/design/keep-map.md`, section 4). These prompts are kept for the case where that look is not approved.

The art for the Castle tab's map (`docs/design/keep-map.md`, section 4b). Twenty-one ChatGPT images, one fenced prompt each. Every
prompt names the branch `art/keep-map`, the file under `art-source/keep-map/`, its canvas and its background, and every prompt
carries the same camera, scale, light and style block, so the pieces fit together. Every prompt also points at
`docs/samples/keep-map/guide.png` (the 1024x1536 world frame, drawn by `python3 tools/keep-map/mockup.py`): attach it as the
layout reference when running the prompt.

Order: images 1 to 9 first (the land and the wall, so the fit can be checked), then 10 to 21. All of them land in one pull
request, "Keep map art". When it is merged, `tools/keep-map/fit.py` (phase 2) fits each layer to the guide, cuts the wall rings
into the six sides' runs and the spokes into the twelve spurs, cuts each sheet into its cells, and writes `src/art/keep-map/` with
its manifest.

| # | File | Canvas | Background | Pieces |
| --- | --- | --- | --- | --- |
| 1 | `countryside.png` (Countryside) | 1024 x 1536 | opaque | 1 |
| 2 | `ground-courtyard.png` (Town ground: courtyard) | 1024 x 1536 | RGBA, transparent outside its band | 1 |
| 3 | `ground-town-inner.png` (Town ground: town-inner) | 1024 x 1536 | RGBA, transparent outside its band | 1 |
| 4 | `ground-town-outer.png` (Town ground: town-outer) | 1024 x 1536 | RGBA, transparent outside its band | 1 |
| 5 | `wall-ring0.png` (Wall ring 0) | 1024 x 1536 | RGBA, transparent background | 6 |
| 6 | `wall-ring1.png` (Wall ring 1) | 1024 x 1536 | RGBA, transparent background | 6 |
| 7 | `wall-ring2.png` (Wall ring 2) | 1024 x 1536 | RGBA, transparent background | 6 |
| 8 | `wall-spokes.png` (Wall spokes) | 1024 x 1536 | RGBA, transparent background | 12 |
| 9 | `wall-kit.png` (Wall kit: tower, gatehouse, scaffold) | 1536 x 512 | RGBA, transparent background | 3 |
| 10 | `keep.png` (The keep, three looks) | 1536 x 512 | RGBA, transparent background | 3 |
| 11 | `building-treasury.png` (Treasury, three looks) | 1536 x 512 | RGBA, transparent background | 3 |
| 12 | `building-barracks.png` (Barracks, three looks) | 1536 x 512 | RGBA, transparent background | 3 |
| 13 | `building-armoury.png` (Armoury, three looks) | 1536 x 512 | RGBA, transparent background | 3 |
| 14 | `building-stable.png` (Stable, three looks) | 1536 x 512 | RGBA, transparent background | 3 |
| 15 | `building-library.png` (Library, three looks) | 1536 x 512 | RGBA, transparent background | 3 |
| 16 | `building-mage-tower.png` (Mage Tower, three looks) | 1536 x 512 | RGBA, transparent background | 3 |
| 17 | `building-chapel.png` (Chapel, three looks) | 1536 x 512 | RGBA, transparent background | 3 |
| 18 | `building-smithy.png` (Smithy, three looks) | 1536 x 512 | RGBA, transparent background | 3 |
| 19 | `building-watchtower.png` (Watchtower, three looks) | 1536 x 512 | RGBA, transparent background | 3 |
| 20 | `building-hall-of-legends.png` (Hall of Legends, three looks) | 1536 x 512 | RGBA, transparent background | 3 |
| 21 | `plot-kit.png` (Plot kit: empty plot, works, level banner) | 1536 x 512 | RGBA, transparent background | 3 |

21 images, 73 pieces in the game.

## 1. Countryside

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: Paint the countryside the town stands in, with NO town, wall or buildings on it: the whole hexagonal area inside ring 2 of the guide
is open grassy ground (a gentle rise, a few rocks, worn grass where the town will be), so the town layers can be laid on top. Around it:
a river running down the east side (from the top right to the bottom right, crossing nothing), a dirt road coming up from the bottom
centre to the guide's south edge of ring 0, hedged fields and a windmill in the lower left, a dark wood along the top edge and in the
corners, a few lone trees. Keep the river and the woods outside ring 2. Match docs/samples/keep-map/guide.png exactly: same 1024 x 1536 frame, same centre (512, 800), the wall lines and plot boxes in the same places, so it can be laid over the other layers without moving.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/countryside.png  (1024 x 1536, opaque).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 2. Town ground: courtyard

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: Paint the keep's courtyard, the area inside ring 0 only: flagstones, a well, a small herb bed, a cart track from the south gate to the keep's door, worn stone round the keep's blue box (left bare: the keep is laid on it). Everything outside that band is fully transparent (alpha 0); the band's edges are clean so the game can clip it to the
wall. Ground only: no buildings, no wall, no towers, nothing taller than a bench or a low hedge. Match docs/samples/keep-map/guide.png exactly: same 1024 x 1536 frame, same centre (512, 800), the wall lines and plot boxes in the same places, so it can be laid over the other layers without moving.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/ground-courtyard.png  (1024 x 1536, RGBA, transparent outside its band).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 3. Town ground: town-inner

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: Paint the town between ring 0 and ring 1 only: cobbled streets running out from ring 0 to each of the five plot boxes N1, NE1, SE1, SW1 and NW1, a ring road just inside ring 1, kitchen gardens with rows of vegetables, a fountain in a small square, alleys with washing lines, flower beds and benches, a market square in the south band just inside the gate; along the line of ring 0 paint a paved street (the old wall line, gone once the wall moves out); the plot boxes themselves are bare beaten earth yards (buildings are laid on them). Everything outside that band is fully transparent (alpha 0); the band's edges are clean so the game can clip it to the
wall. Ground only: no buildings, no wall, no towers, nothing taller than a bench or a low hedge. Match docs/samples/keep-map/guide.png exactly: same 1024 x 1536 frame, same centre (512, 800), the wall lines and plot boxes in the same places, so it can be laid over the other layers without moving.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/ground-town-inner.png  (1024 x 1536, RGBA, transparent outside its band).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 4. Town ground: town-outer

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: Paint the town between ring 1 and ring 2 only: streets from ring 1 to each of the five plot boxes N2, NE2, SE2, SW2 and NW2, a ring road just inside ring 2, an orchard, a tiltyard with a fence, a pond with a bench, a herb garden, stone steps, narrow alleys and small yards; along the line of ring 1 paint a paved street (the old wall line); the plot boxes are bare beaten earth yards. Everything outside that band is fully transparent (alpha 0); the band's edges are clean so the game can clip it to the
wall. Ground only: no buildings, no wall, no towers, nothing taller than a bench or a low hedge. Match docs/samples/keep-map/guide.png exactly: same 1024 x 1536 frame, same centre (512, 800), the wall lines and plot boxes in the same places, so it can be laid over the other layers without moving.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/ground-town-outer.png  (1024 x 1536, RGBA, transparent outside its band).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 5. Wall ring 0

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: Paint the castle's curtain wall along the hexagon marked ring 0 in the guide, and nothing else: a thick stone wall with a
crenellated wall-walk, about 26 px thick seen from above, its south-facing faces showing a little stone height. Leave a small gap at
each of the six corners (the circles in the guide): round towers are laid there separately, so do NOT paint towers. Paint the south run
whole too (a gatehouse is laid on its middle separately). The wall's stone matches the other two ring pictures exactly. Everything else
is fully transparent. Match docs/samples/keep-map/guide.png exactly: same 1024 x 1536 frame, same centre (512, 800), the wall lines and plot boxes in the same places, so it can be laid over the other layers without moving.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/wall-ring0.png  (1024 x 1536, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 6. Wall ring 1

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: Paint the castle's curtain wall along the hexagon marked ring 1 in the guide, and nothing else: a thick stone wall with a
crenellated wall-walk, about 26 px thick seen from above, its south-facing faces showing a little stone height. Leave a small gap at
each of the six corners (the circles in the guide): round towers are laid there separately, so do NOT paint towers. Paint the south run
whole too (a gatehouse is laid on its middle separately). The wall's stone matches the other two ring pictures exactly. Everything else
is fully transparent. Match docs/samples/keep-map/guide.png exactly: same 1024 x 1536 frame, same centre (512, 800), the wall lines and plot boxes in the same places, so it can be laid over the other layers without moving.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/wall-ring1.png  (1024 x 1536, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 7. Wall ring 2

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: Paint the castle's curtain wall along the hexagon marked ring 2 in the guide, and nothing else: a thick stone wall with a
crenellated wall-walk, about 26 px thick seen from above, its south-facing faces showing a little stone height. Leave a small gap at
each of the six corners (the circles in the guide): round towers are laid there separately, so do NOT paint towers. Paint the south run
whole too (a gatehouse is laid on its middle separately). The wall's stone matches the other two ring pictures exactly. Everything else
is fully transparent. Match docs/samples/keep-map/guide.png exactly: same 1024 x 1536 frame, same centre (512, 800), the wall lines and plot boxes in the same places, so it can be laid over the other layers without moving.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/wall-ring2.png  (1024 x 1536, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 8. Wall spokes

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: Paint six short straight runs of the same curtain wall (same stone, same thickness, same crenellations as the ring walls), each running
outward along one of the six faint corner lines of the guide, from the ring 0 corner circle to the ring 2 corner circle, passing the ring 1
circle. Leave a small gap at each circle (towers are laid there). Nothing else; everything else fully transparent. Match docs/samples/keep-map/guide.png exactly: same 1024 x 1536 frame, same centre (512, 800), the wall lines and plot boxes in the same places, so it can be laid over the other layers without moving.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/wall-spokes.png  (1024 x 1536, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 9. Wall kit: tower, gatehouse, scaffold

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: A sheet of three 512 x 512 cells, left to right, each piece centred in its cell, the same camera, scale and stone as the ring walls:
(1) a round wall tower about 70 px across with a conical slate roof and a small crimson pennant, its base standing on the cell's centre;
(2) the gatehouse: two squat round towers flanking an arched gate with an open portcullis and timber doors, about 150 px wide, made to sit
on the middle of a south wall run (its wall-walk meets the wall to either side); (3) a 120 px run of the same wall under construction:
half-built stone with timber scaffolding, ladders and a small crane, for a wall run that is going up. Everything else transparent.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/wall-kit.png  (1536 x 512, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 10. The keep, three looks

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: A sheet of three 512 x 512 cells, left to right: the castle's keep as it grows. Each stands on the same footprint, about 160 x 130 px
(the guide's blue box), centred low in its cell with its base about 60 px from the cell's bottom: (1) a squat square stone tower with a
timber hall beside it and one banner; (2) the same keep raised taller, a stone great hall with a red-tiled roof, two turrets; (3) a grand
keep: a tall central donjon with four corner turrets, slate spires, gilded weather-vanes and long crimson-and-gold banners. The same
stone and roofs across all three, so they read as one building growing. Everything else transparent.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/keep.png  (1536 x 512, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 11. Treasury, three looks

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: A sheet of three 512 x 512 cells, left to right: the castle's Treasury as it grows, each standing on the same plot footprint (about 110 x 90
px on the ground, the size of a plot box in the guide), centred in its cell with its base about 80 px from the cell's bottom, its own
small yard or forecourt included on that footprint: (1) a small stone strongroom with an iron-bound door and chests by it; (2) a counting-house with a red-tile roof, barred windows and a guarded door; (3) a grand domed treasury with gilded roof ridges and a vault door. The same materials across all three so they read as
one building growing, and each clearly reads as a Treasury when small on a phone. Everything outside the building and its yard is
transparent.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/building-treasury.png  (1536 x 512, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 12. Barracks, three looks

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: A sheet of three 512 x 512 cells, left to right: the castle's Barracks as it grows, each standing on the same plot footprint (about 110 x 90
px on the ground, the size of a plot box in the guide), centred in its cell with its base about 80 px from the cell's bottom, its own
small yard or forecourt included on that footprint: (1) a timber bunkhouse with a weapon rack outside; (2) a long stone barracks with a drill square and practice dummies; (3) a fortified barracks block with a crenellated roof, a sparring yard and banners. The same materials across all three so they read as
one building growing, and each clearly reads as a Barracks when small on a phone. Everything outside the building and its yard is
transparent.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/building-barracks.png  (1536 x 512, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 13. Armoury, three looks

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: A sheet of three 512 x 512 cells, left to right: the castle's Armoury as it grows, each standing on the same plot footprint (about 110 x 90
px on the ground, the size of a plot box in the guide), centred in its cell with its base about 80 px from the cell's bottom, its own
small yard or forecourt included on that footprint: (1) a small stone storehouse with racks of spears and shields outside; (2) an armoury with a slate roof and a yard of armour stands; (3) a great armoury hall with iron-banded doors and rows of glinting arms in its yard. The same materials across all three so they read as
one building growing, and each clearly reads as a Armoury when small on a phone. Everything outside the building and its yard is
transparent.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/building-armoury.png  (1536 x 512, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 14. Stable, three looks

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: A sheet of three 512 x 512 cells, left to right: the castle's Stable as it grows, each standing on the same plot footprint (about 110 x 90
px on the ground, the size of a plot box in the guide), centred in its cell with its base about 80 px from the cell's bottom, its own
small yard or forecourt included on that footprint: (1) a thatched stable with a paddock rail; (2) a timber-and-stone stable with a hayloft and a fenced paddock; (3) a long royal stable with a clock cupola, a large paddock and a water trough. The same materials across all three so they read as
one building growing, and each clearly reads as a Stable when small on a phone. Everything outside the building and its yard is
transparent.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/building-stable.png  (1536 x 512, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 15. Library, three looks

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: A sheet of three 512 x 512 cells, left to right: the castle's Library as it grows, each standing on the same plot footprint (about 110 x 90
px on the ground, the size of a plot box in the guide), centred in its cell with its base about 80 px from the cell's bottom, its own
small yard or forecourt included on that footprint: (1) a small stone reading house with a round window; (2) a library with tall arched windows and a walled reading garden; (3) a grand library with a domed reading room, a copper roof gone green and a scriptorium wing. The same materials across all three so they read as
one building growing, and each clearly reads as a Library when small on a phone. Everything outside the building and its yard is
transparent.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/building-library.png  (1536 x 512, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 16. Mage Tower, three looks

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: A sheet of three 512 x 512 cells, left to right: the castle's Mage Tower as it grows, each standing on the same plot footprint (about 110 x 90
px on the ground, the size of a plot box in the guide), centred in its cell with its base about 80 px from the cell's bottom, its own
small yard or forecourt included on that footprint: (1) a slim stone tower with a pointed slate roof and a faint blue glow at its window; (2) a taller tower with an outer stair and arcane runes glowing on its stones; (3) a soaring mage tower with a floating crystal above its spire and an observatory balcony, blue light at its windows. The same materials across all three so they read as
one building growing, and each clearly reads as a Mage Tower when small on a phone. Everything outside the building and its yard is
transparent.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/building-mage-tower.png  (1536 x 512, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 17. Chapel, three looks

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: A sheet of three 512 x 512 cells, left to right: the castle's Chapel as it grows, each standing on the same plot footprint (about 110 x 90
px on the ground, the size of a plot box in the guide), centred in its cell with its base about 80 px from the cell's bottom, its own
small yard or forecourt included on that footprint: (1) a small stone chapel with a bell-cote; (2) a chapel with a bell tower, stained-glass windows and a small walled graveyard; (3) a little cathedral with twin spires, a rose window and a cloister garden. The same materials across all three so they read as
one building growing, and each clearly reads as a Chapel when small on a phone. Everything outside the building and its yard is
transparent.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/building-chapel.png  (1536 x 512, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 18. Smithy, three looks

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: A sheet of three 512 x 512 cells, left to right: the castle's Smithy as it grows, each standing on the same plot footprint (about 110 x 90
px on the ground, the size of a plot box in the guide), centred in its cell with its base about 80 px from the cell's bottom, its own
small yard or forecourt included on that footprint: (1) an open-sided forge shed with an anvil and a glowing hearth; (2) a stone smithy with a chimney, a quenching trough and a lean-to; (3) a master forge hall with two chimneys, glowing furnaces and racks of finished blades. The same materials across all three so they read as
one building growing, and each clearly reads as a Smithy when small on a phone. Everything outside the building and its yard is
transparent.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/building-smithy.png  (1536 x 512, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 19. Watchtower, three looks

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: A sheet of three 512 x 512 cells, left to right: the castle's Watchtower as it grows, each standing on the same plot footprint (about 110 x 90
px on the ground, the size of a plot box in the guide), centred in its cell with its base about 80 px from the cell's bottom, its own
small yard or forecourt included on that footprint: (1) a timber lookout on stilts with a ladder; (2) a square stone watchtower with a beacon brazier on top; (3) a tall watchtower with a covered lookout, a signal beacon burning and banners. The same materials across all three so they read as
one building growing, and each clearly reads as a Watchtower when small on a phone. Everything outside the building and its yard is
transparent.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/building-watchtower.png  (1536 x 512, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 20. Hall of Legends, three looks

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: A sheet of three 512 x 512 cells, left to right: the castle's Hall of Legends as it grows, each standing on the same plot footprint (about 110 x 90
px on the ground, the size of a plot box in the guide), centred in its cell with its base about 80 px from the cell's bottom, its own
small yard or forecourt included on that footprint: (1) a small columned shrine with one statue plinth; (2) a hall with a colonnade and two statues of heroes; (3) a grand marble hall of legends with a pediment, four hero statues in its forecourt and gilded doors. The same materials across all three so they read as
one building growing, and each clearly reads as a Hall of Legends when small on a phone. Everything outside the building and its yard is
transparent.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/building-hall-of-legends.png  (1536 x 512, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```

## 21. Plot kit: empty plot, works, level banner

```text
You are painting game art for Legends of the Last Keep, a fantasy auto-battler played as an upright phone web app (repository
hpatter9/legends-of-the-fall). Its Castle tab is becoming a map of a walled castle town seen from above (KEEP-MAP,
docs/design/keep-map.md): the keep in the middle, a hexagonal curtain wall that grows outward in three rings, ten building plots,
heroes walking its streets. Every picture in this set is laid together in code, so they must share one camera, one scale and one light.

The shared look (keep it identical in every picture of the set):
- Camera: a bird's-eye view tilted slightly, looking down at about 55 degrees from the horizontal, orthographic (no perspective
  convergence, no vanishing points), north at the top of the image. Roofs and the tops of walls are seen mostly from above, with a
  little of each south-facing front showing.
- Scale: the reference image docs/samples/keep-map/guide.png (in the repository) is the world frame, 1024 x 1536. The three hexagons are
  the three wall lines (ring 0, ring 1, ring 2), the circles the tower spots, the green boxes the building plots, the blue box the keep.
  A plot box is about 110 world px across; a person would be about 40 px tall.
- Light: warm late-afternoon sun from the upper left (north-west); soft shadows fall to the lower right.
- Style: painted, rich and clean, like a hand-painted strategy-game map; dark-fantasy medieval (grey and honey stone, slate and red
  tile roofs, timber, banners in crimson and gold), saturated but not garish, crisp edges so it reads small on a phone. No text,
  no letters, no numbers, no UI, no frames, no watermark, no people or animals (the game adds its own heroes).

This picture: A sheet of three 512 x 512 cells, left to right, the same camera and scale: (1) an empty building plot, about 110 x 90 px: beaten earth
marked out with four wooden stakes and a rope, a pile of cut stone and a few planks; (2) the same plot with a building going up: timber
scaffolding, a half-built stone shell, a small crane and a stack of materials; (3) a small hanging wooden sign with an iron bracket and
a blank cream plate about 60 x 28 px (the game writes the level on it). Everything else transparent.

Rules for this task:
- Branch: art/keep-map. If it already exists on origin, check it out and add to it; otherwise create it from main.
- Add exactly this one file and change no other file: art-source/keep-map/plot-kit.png  (1536 x 512, RGBA, transparent background).
- Open (or add to) one pull request into main titled "Keep map art", listing the file with one line on what is in it.
```
