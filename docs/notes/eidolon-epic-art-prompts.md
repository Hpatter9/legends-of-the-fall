# EIDOLON-EPIC: art prompts (the six Eidolons' painted motions)

The six Eidolons' calls are being redone (EIDOLON-EPIC, `docs/notes/eidolon-epic.md`): after the painting shows, the animated Eidolon comes
on screen and performs its attack. The creatures' own motions are painted strips (these prompts); the attack's effects (fire, light, ice,
lightning, stone, shadow, and the smoke, dust, steam and embers) are made in Blender by a builder, so **a strip draws the creature only**:
no flame jet, no ground, no dust cloud, no cast shadow.

Every strip goes to `hpatter9/legends-of-the-fall` on the branch `art/eidolon-epic`, under `art-source/eidolon-epic/`, named
`<eidolon>-<beat>.png`. Until a strip lands, the game stands the existing painting in (`src/art/eidolons/<eidolon>-figure.webp`), moved and
posed by code, so every show already plays end to end.

Every strip:

- **A single horizontal strip of square frames**, the frame size and count each prompt gives (most are 256 x 256 px; Vaelkhar's head
  384 x 384), on a **fully transparent background**. Frames read left to right.
- **The creature the same size in every frame and every strip of that Eidolon**, standing (or lying) on one baseline: its feet (or its
  belly) on a line the prompt names, centred left to right on its body. A creature that moves across the screen is drawn **moving in place**:
  the game slides it.
- **Smooth motion**: 12 to 24 frames, each a small step from the last, no frame repeated. A strip marked "loop" runs seamlessly from its
  last frame back to its first.
- **The same creature as its painting** (the reference: open it first): its build, colours, markings and finish. The game's style: dark
  gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark outline, lit from the top left. No text, no logo, no watermark;
  original work.

Facing: "facing right" is a side view looking to the right (the game mirrors a strip to go left). "Facing up-left" means turned towards
the foes, who stand up the screen and to the left on the isometric board: the creature three-quarters towards the viewer, looking up and to
the left.

| Eidolon | Painting (reference) | Strips |
| --- | --- | --- |
| Askel, the Cinderhound | `src/art/eidolons/askel-figure.webp` (and its card `src/art/eidolons/askel-card.webp`) | sprint, turn, rear, blast, run-off |
| Aurelan, the Lion of Dawn | `src/art/eidolons/aurelan-figure.webp` (and its card `src/art/eidolons/aurelan-card.webp`) | walk, leap, land, turn, emblem, slam |
| Nivra, the Rime Wyrm | `src/art/eidolons/nivra-figure.webp` (and its card `src/art/eidolons/nivra-card.webp`) | slither, turn, tail-slap, leap-up, dive |
| Voltara, the Copper Goddess | `src/art/eidolons/voltara-figure.webp` (and its card `src/art/eidolons/voltara-card.webp`) | stride, plant, lift, key-wind, walk-off |
| Gorm, the Quarry Titan | `src/art/eidolons/gorm-figure.webp` (and its card `src/art/eidolons/gorm-card.webp`) | build, step, slam, crumble |
| Vaelkhar, the Dragon King | `src/art/eidolons/vaelkhar-figure.webp` (and its card `src/art/eidolons/vaelkhar-card.webp`) | eyes, emerge, roar, breath, sink |

30 strips in all. The old Gemini sprite sheets (`src/art/eidolons/sprites/<eidolon>.png`) show the gaits at a small size and may
help with the motion; the painting is the look to match.

## Askel, the Cinderhound (`askel`)

Reference: `src/art/eidolons/askel-figure.webp`. A huge hound of cracked black cinder-stone with glowing orange-red lava running in the cracks, burning eyes, flames streaming off its back, mane and tail.

### sprint

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/askel-sprint.png.
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Askel, the Cinderhound: a huge hound of cracked black cinder-stone with glowing orange-red lava running in the cracks, burning eyes, flames
streaming off its back, mane and tail, exactly as painted in src/art/eidolons/askel-figure.webp (open it first: the same build, colours,
markings and finish).
Seen in side view, facing right unless the motion turns it; about 150 px long nose to rump and 120 px tall at the shoulder, its feet on a
line 56 px above the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
A full-speed sprint: two whole gallop strides (12 frames each), the body stretched low, legs reaching and gathering, flames streaming back
off the mane and tail, embers shedding. Drawn running in place (the game moves it across the screen).
24 frames, each a small even step from the last (no frame repeated), a seamless loop: the last frame runs back into the first.
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### turn

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/askel-turn.png.
A horizontal strip of 18 animation frames, each 256 x 256 px (the whole image 4608 x 256), on a fully transparent background.
Askel, the Cinderhound: a huge hound of cracked black cinder-stone with glowing orange-red lava running in the cracks, burning eyes, flames
streaming off its back, mane and tail, exactly as painted in src/art/eidolons/askel-figure.webp (open it first: the same build, colours,
markings and finish).
Seen in side view, facing right unless the motion turns it; about 150 px long nose to rump and 120 px tall at the shoulder, its feet on a
line 56 px above the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Skidding to a stop out of a run and turning to face the viewer's left-and-up (where the foes stand): frame 1 still mid-stride facing right,
front paws braced and skidding by frame 6, the body swinging round through three-quarter view, by frame 18 standing square, three-quarters
towards the viewer, facing up-left, head low and growling.
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### rear

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/askel-rear.png.
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Askel, the Cinderhound: a huge hound of cracked black cinder-stone with glowing orange-red lava running in the cracks, burning eyes, flames
streaming off its back, mane and tail, exactly as painted in src/art/eidolons/askel-figure.webp (open it first: the same build, colours,
markings and finish).
Seen in side view, facing right unless the motion turns it; about 150 px long nose to rump and 120 px tall at the shoulder, its feet on a
line 56 px above the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Powering up the fire blast, from the end pose of the turn (three-quarters towards the viewer, facing up-left): crouching, then rearing up on
the hind legs, chest swelling, the lava cracks and the eyes brightening frame by frame, the jaws parting, fire gathering in the throat (a
glow, no jet), then dropping onto the forepaws, head thrust forward, jaws wide, by frame 24. Draw no flame jet: the game adds it.
24 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### blast

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/askel-blast.png.
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Askel, the Cinderhound: a huge hound of cracked black cinder-stone with glowing orange-red lava running in the cracks, burning eyes, flames
streaming off its back, mane and tail, exactly as painted in src/art/eidolons/askel-figure.webp (open it first: the same build, colours,
markings and finish).
Seen in side view, facing right unless the motion turns it; about 150 px long nose to rump and 120 px tall at the shoulder, its feet on a
line 56 px above the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Holding the flamethrower blast: braced on all four legs, head thrust forward and low, jaws wide, the body shuddering with the effort,
shoulders rippling, flank flames whipped back by the force, the lava cracks pulsing bright; three-quarters towards the viewer, facing up-
left. Draw no flame jet from the mouth (the game adds it, from the open mouth). A seamless loop.
24 frames, each a small even step from the last (no frame repeated), a seamless loop: the last frame runs back into the first.
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### run-off

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/askel-run-off.png.
A horizontal strip of 18 animation frames, each 256 x 256 px (the whole image 4608 x 256), on a fully transparent background.
Askel, the Cinderhound: a huge hound of cracked black cinder-stone with glowing orange-red lava running in the cracks, burning eyes, flames
streaming off its back, mane and tail, exactly as painted in src/art/eidolons/askel-figure.webp (open it first: the same build, colours,
markings and finish).
Seen in side view, facing right unless the motion turns it; about 150 px long nose to rump and 120 px tall at the shoulder, its feet on a
line 56 px above the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Turning away and bolting: from the blast pose (facing up-left), shaking the head, wheeling round to face right, and launching into the first
long gallop stride by frame 18 (side view facing right, matching frame 1 of the sprint strip).
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

## Aurelan, the Lion of Dawn (`aurelan`)

Reference: `src/art/eidolons/aurelan-figure.webp`. A great golden lion with a blazing rose-gold sunburst mane, light streaming off him, a small sun emblem on his brow (dark until it lights).

### walk

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/aurelan-walk.png.
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Aurelan, the Lion of Dawn: a great golden lion with a blazing rose-gold sunburst mane, light streaming off him, a small sun emblem on his
brow (dark until it lights), exactly as painted in src/art/eidolons/aurelan-figure.webp (open it first: the same build, colours, markings
and finish).
Seen in side view, facing right unless the motion turns it; about 160 px long and 130 px tall at the mane, its feet on a line 56 px above
the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
A calm, proud walk: two full steps of a stately lion's walk (12 frames each), head high, mane stirring, light streaming softly from the
mane. Walking in place (the game moves him). A seamless loop.
24 frames, each a small even step from the last (no frame repeated), a seamless loop: the last frame runs back into the first.
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### leap

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/aurelan-leap.png.
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Aurelan, the Lion of Dawn: a great golden lion with a blazing rose-gold sunburst mane, light streaming off him, a small sun emblem on his
brow (dark until it lights), exactly as painted in src/art/eidolons/aurelan-figure.webp (open it first: the same build, colours, markings
and finish).
Seen in side view, facing right unless the motion turns it; about 160 px long and 130 px tall at the mane, its feet on a line 56 px above
the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
A great leap over the field: frames 1 to 6 a crouch and gather, frames 7 to 10 the launch, the body stretching out, frames 11 to 20 flying
in a long arc, forelegs reaching forward, mane and tail streaming, frames 21 to 24 forelegs coming down to land. Drawn in place: the whole
lion rises about 60 px in the frame at the top of the arc (frames 14 to 16) and comes back down (the game moves him across).
24 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### land

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/aurelan-land.png.
A horizontal strip of 18 animation frames, each 256 x 256 px (the whole image 4608 x 256), on a fully transparent background.
Aurelan, the Lion of Dawn: a great golden lion with a blazing rose-gold sunburst mane, light streaming off him, a small sun emblem on his
brow (dark until it lights), exactly as painted in src/art/eidolons/aurelan-figure.webp (open it first: the same build, colours, markings
and finish).
Seen in side view, facing right unless the motion turns it; about 160 px long and 130 px tall at the mane, its feet on a line 56 px above
the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Landing heavily from the leap: forepaws strike first (frame 2), the body compressing, hind legs coming down (frame 5), a deep crouch
absorbing the landing (frames 6 to 10), then rising to stand tall facing right (frame 18). No dust (the game adds it).
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### turn

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/aurelan-turn.png.
A horizontal strip of 18 animation frames, each 256 x 256 px (the whole image 4608 x 256), on a fully transparent background.
Aurelan, the Lion of Dawn: a great golden lion with a blazing rose-gold sunburst mane, light streaming off him, a small sun emblem on his
brow (dark until it lights), exactly as painted in src/art/eidolons/aurelan-figure.webp (open it first: the same build, colours, markings
and finish).
Seen in side view, facing right unless the motion turns it; about 160 px long and 130 px tall at the mane, its feet on a line 56 px above
the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Turning from facing right to face the viewer's left-and-up, where the foes stand: a slow, regal turn through three-quarter view, ending
three-quarters towards the viewer, facing up-left, head high, mane blazing.
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### emblem

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/aurelan-emblem.png.
A horizontal strip of 18 animation frames, each 256 x 256 px (the whole image 4608 x 256), on a fully transparent background.
Aurelan, the Lion of Dawn: a great golden lion with a blazing rose-gold sunburst mane, light streaming off him, a small sun emblem on his
brow (dark until it lights), exactly as painted in src/art/eidolons/aurelan-figure.webp (open it first: the same build, colours, markings
and finish).
Seen in side view, facing right unless the motion turns it; about 160 px long and 130 px tall at the mane, its feet on a line 56 px above
the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
The sun emblem on his brow lights up: from standing three-quarters towards the viewer facing up-left, he lifts his head, closes his eyes,
the small sun mark on his brow kindling from a dark mark (frame 1) to a blazing white-gold sun (frame 14), rays of light around it and the
mane flaring brighter, eyes opening glowing white at the end.
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### slam

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/aurelan-slam.png.
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Aurelan, the Lion of Dawn: a great golden lion with a blazing rose-gold sunburst mane, light streaming off him, a small sun emblem on his
brow (dark until it lights), exactly as painted in src/art/eidolons/aurelan-figure.webp (open it first: the same build, colours, markings
and finish).
Seen in side view, facing right unless the motion turns it; about 160 px long and 130 px tall at the mane, its feet on a line 56 px above
the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Rearing and slamming his two front feet into the ground: from the emblem's end pose, rising onto his hind legs (frames 1 to 10), forelegs
raised high, the emblem blazing, mane flared like a sunburst, then driving both forepaws straight down to the ground (frames 11 to 14, the
strike on frame 14), the body jolting with the impact, holding the slammed pose, the head roaring up to the sky (frames 15 to 24). No ground
cracks or light column (the game adds them).
24 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

## Nivra, the Rime Wyrm (`nivra`)

Reference: `src/art/eidolons/nivra-figure.webp`. A long serpentine dragon of translucent pale-blue and white ice scales, crystal spines down her back, frost-white eyes, no legs.

### slither

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/nivra-slither.png.
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Nivra, the Rime Wyrm: a long serpentine dragon of translucent pale-blue and white ice scales, crystal spines down her back, frost-white
eyes, no legs, exactly as painted in src/art/eidolons/nivra-figure.webp (open it first: the same build, colours, markings and finish).
Seen in side view, facing right unless the motion turns it; her body about 220 px long laid out, her head and neck about 90 px tall, its
belly on a line 56 px above the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every
frame.
Slithering forward like a snake: S-shaped waves travelling down her long body from head to tail, the head held a little up and steady,
crystal spines catching the light, a faint frost haze trailing. Slithering in place (the game moves her). A seamless loop of one full wave
cycle.
24 frames, each a small even step from the last (no frame repeated), a seamless loop: the last frame runs back into the first.
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### turn

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/nivra-turn.png.
A horizontal strip of 18 animation frames, each 256 x 256 px (the whole image 4608 x 256), on a fully transparent background.
Nivra, the Rime Wyrm: a long serpentine dragon of translucent pale-blue and white ice scales, crystal spines down her back, frost-white
eyes, no legs, exactly as painted in src/art/eidolons/nivra-figure.webp (open it first: the same build, colours, markings and finish).
Seen in side view, facing right unless the motion turns it; her body about 220 px long laid out, her head and neck about 90 px tall, its
belly on a line 56 px above the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every
frame.
An abrupt turn: from slithering to the right, the head whipping round to the viewer's left-and-up, the body coiling after it in a tight
curl, ending coiled, three-quarters towards the viewer, facing up-left, the tail raised high behind her, ready to strike.
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### tail-slap

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/nivra-tail-slap.png.
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Nivra, the Rime Wyrm: a long serpentine dragon of translucent pale-blue and white ice scales, crystal spines down her back, frost-white
eyes, no legs, exactly as painted in src/art/eidolons/nivra-figure.webp (open it first: the same build, colours, markings and finish).
Seen in side view, facing right unless the motion turns it; her body about 220 px long laid out, her head and neck about 90 px tall, its
belly on a line 56 px above the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every
frame.
Slapping the ground with her tail: from coiled facing up-left, the tail drawn back and up high over her body (frames 1 to 9), whipping over
and down in a great arc (frames 10 to 13), slamming the ground on frame 14 with the tail's tip flat on the ground in front of her, the body
jolting, then the tail lifting away (frames 15 to 24). No ice wave (the game adds it).
24 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### leap-up

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/nivra-leap-up.png.
A horizontal strip of 18 animation frames, each 256 x 512 px (the whole image 4608 x 512), on a fully transparent background.
Nivra, the Rime Wyrm: a long serpentine dragon of translucent pale-blue and white ice scales, crystal spines down her back, frost-white
eyes, no legs, exactly as painted in src/art/eidolons/nivra-figure.webp (open it first: the same build, colours, markings and finish).
Seen in side view, her body upright in the frame (a tall frame: 256 wide, 512 high), the same size as in her other strips (her head and neck
about 90 px tall), centred left to right on her body.
Leaping up into the air and off the top of the screen: coiling down tight (frames 1 to 5), then springing straight up, body uncoiling and
stretching out vertically head first (frames 6 to 18). Drawn so that by frame 18 only her tail is in the frame, the rest gone out of the
top. The cell may be taller than wide: see the canvas.
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### dive

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/nivra-dive.png.
A horizontal strip of 18 animation frames, each 256 x 512 px (the whole image 4608 x 512), on a fully transparent background.
Nivra, the Rime Wyrm: a long serpentine dragon of translucent pale-blue and white ice scales, crystal spines down her back, frost-white
eyes, no legs, exactly as painted in src/art/eidolons/nivra-figure.webp (open it first: the same build, colours, markings and finish).
Seen in side view, her body upright in the frame (a tall frame: 256 wide, 512 high), the same size as in her other strips (her head and neck
about 90 px tall), centred left to right on her body.
Diving straight down head first: her body vertical, jaws open, icy spines flared back, coming down from above the top of the frame (frame 1
only the head entering at the top) until the head reaches the bottom of the frame (frame 12) and goes through it, the body following down
out of the bottom by frame 18 (as if into the ground). The cell may be taller than wide: see the canvas.
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

## Voltara, the Copper Goddess (`voltara`)

Reference: `src/art/eidolons/voltara-figure.webp`. A tall woman of polished copper and brass clockwork, a riveted copper mask over her eyes, a halo ring of copper discs behind her head, copper coils round her arms, a gear-plated skirt, a long copper staff topped with a coil, and a big winding key in her back.

### stride

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/voltara-stride.png.
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Voltara, the Copper Goddess: a tall woman of polished copper and brass clockwork, a riveted copper mask over her eyes, a halo ring of copper
discs behind her head, copper coils round her arms, a gear-plated skirt, a long copper staff topped with a coil, and a big winding key in
her back, exactly as painted in src/art/eidolons/voltara-figure.webp (open it first: the same build, colours, markings and finish).
Seen in side view, facing right unless the motion turns it; about 200 px tall, the staff a little taller, its feet on a line 32 px above the
bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
A clockwork stride: two full steps, each step a little mechanical (a precise tick of a pause at each footfall, then the next step), the
staff in her right hand swinging with the step, the halo discs turning, a few sparks crawling on the coils. Walking in place (the game moves
her). A seamless loop.
24 frames, each a small even step from the last (no frame repeated), a seamless loop: the last frame runs back into the first.
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### plant

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/voltara-plant.png.
A horizontal strip of 18 animation frames, each 256 x 256 px (the whole image 4608 x 256), on a fully transparent background.
Voltara, the Copper Goddess: a tall woman of polished copper and brass clockwork, a riveted copper mask over her eyes, a halo ring of copper
discs behind her head, copper coils round her arms, a gear-plated skirt, a long copper staff topped with a coil, and a big winding key in
her back, exactly as painted in src/art/eidolons/voltara-figure.webp (open it first: the same build, colours, markings and finish).
Seen in side view, facing right unless the motion turns it; about 200 px tall, the staff a little taller, its feet on a line 32 px above the
bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Planting her copper staff: from standing facing right, she turns three-quarters towards the viewer facing up-left, lifts the staff in both
hands and drives its foot into the ground on frame 12 (a jolt through her body, the coils sparking), then stands commanding with one hand on
the planted staff.
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### lift

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/voltara-lift.png.
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Voltara, the Copper Goddess: a tall woman of polished copper and brass clockwork, a riveted copper mask over her eyes, a halo ring of copper
discs behind her head, copper coils round her arms, a gear-plated skirt, a long copper staff topped with a coil, and a big winding key in
her back, exactly as painted in src/art/eidolons/voltara-figure.webp (open it first: the same build, colours, markings and finish).
Seen in side view, facing right unless the motion turns it; about 200 px tall, the staff a little taller, its feet on a line 32 px above the
bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Calling the bolt and driving it down: from the planted pose, she wrenches the staff up and lifts it high over her head in both hands (frames
1 to 10), holding it to the sky, arched back, mask lit, the coils and halo blazing blue-white (frames 11 to 16, the moment the bolt strikes
it), then drives it down with both hands into the ground (frames 17 to 20, the strike on frame 20) and holds, crouched over it (frames 21 to
24). Draw no bolt (the game adds it); a blue-white glow on the staff top from frame 11 to 20 only.
24 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### key-wind

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/voltara-key-wind.png.
A horizontal strip of 18 animation frames, each 256 x 256 px (the whole image 4608 x 256), on a fully transparent background.
Voltara, the Copper Goddess: a tall woman of polished copper and brass clockwork, a riveted copper mask over her eyes, a halo ring of copper
discs behind her head, copper coils round her arms, a gear-plated skirt, a long copper staff topped with a coil, and a big winding key in
her back, exactly as painted in src/art/eidolons/voltara-figure.webp (open it first: the same build, colours, markings and finish).
Seen in side view, facing right unless the motion turns it; about 200 px tall, the staff a little taller, its feet on a line 32 px above the
bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Winding the key on her back: standing three-quarters towards the viewer, the staff tucked under one arm, she reaches over her shoulder with
her free hand and turns the big winding key in her back a full turn in two ratcheting twists (each twist a little jerk of her body), then
shakes out her shoulders, satisfied.
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### walk-off

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/voltara-walk-off.png.
A horizontal strip of 18 animation frames, each 256 x 256 px (the whole image 4608 x 256), on a fully transparent background.
Voltara, the Copper Goddess: a tall woman of polished copper and brass clockwork, a riveted copper mask over her eyes, a halo ring of copper
discs behind her head, copper coils round her arms, a gear-plated skirt, a long copper staff topped with a coil, and a big winding key in
her back, exactly as painted in src/art/eidolons/voltara-figure.webp (open it first: the same build, colours, markings and finish).
Seen in side view, facing right unless the motion turns it; about 200 px tall, the staff a little taller, its feet on a line 32 px above the
bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Turning away and walking off: from standing three-quarters towards the viewer, she turns to face right in three clockwork steps and walks
off with the first steps of her stride (the last frame matching frame 1 of the stride strip).
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

## Gorm, the Quarry Titan (`gorm`)

Reference: `src/art/eidolons/gorm-figure.webp`. A hulking titan of grey quarried stone blocks bound with chains, glowing orange cracks between the blocks, moss on his shoulders, a great stone-block hammer.

### build

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/gorm-build.png.
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Gorm, the Quarry Titan: a hulking titan of grey quarried stone blocks bound with chains, glowing orange cracks between the blocks, moss on
his shoulders, a great stone-block hammer, exactly as painted in src/art/eidolons/gorm-figure.webp (open it first: the same build, colours,
markings and finish).
Seen in three-quarter view, turned to the right and a little towards us unless the motion turns it; about 210 px tall standing, its feet on
a line 20 px above the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Building himself from stone: frame 1 a low mound of rubble and boulders, the mound heaving and rising (frames 2 to 8), boulders grinding up
out of it and stacking into legs, torso, arms and head (frames 9 to 18), the orange cracks between the blocks lighting up one by one, the
stone hammer pulled up out of the rubble into his hand (frames 17 to 20), standing complete and lifting his head, eyes igniting (frames 21
to 24). Dust and grit pour off the blocks as they move (small falling bits only: the game adds the dust clouds).
24 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### step

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/gorm-step.png.
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Gorm, the Quarry Titan: a hulking titan of grey quarried stone blocks bound with chains, glowing orange cracks between the blocks, moss on
his shoulders, a great stone-block hammer, exactly as painted in src/art/eidolons/gorm-figure.webp (open it first: the same build, colours,
markings and finish).
Seen in three-quarter view, turned to the right and a little towards us unless the motion turns it; about 210 px tall standing, its feet on
a line 20 px above the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Two heavy steps towards the viewer's left-and-up (where the foes stand): each step a slow lift of one huge stone foot (frames 1 to 7, then
13 to 19) and a crushing plant (frame 9 and frame 21), the whole body jolting and grit shaking off at each plant, the hammer swinging low in
his hand. Stepping in place (the game moves him).
24 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### slam

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/gorm-slam.png.
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Gorm, the Quarry Titan: a hulking titan of grey quarried stone blocks bound with chains, glowing orange cracks between the blocks, moss on
his shoulders, a great stone-block hammer, exactly as painted in src/art/eidolons/gorm-figure.webp (open it first: the same build, colours,
markings and finish).
Seen in three-quarter view, turned to the right and a little towards us unless the motion turns it; about 210 px tall standing, its feet on
a line 20 px above the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Raising his stone hammer and slamming it down: lifting the hammer in both hands high over his head (frames 1 to 10), a held moment at the
top, the cracks blazing brighter (frames 11 to 13), then smashing it down in a great arc to the ground in front of him (frames 14 to 16, the
impact on frame 16), holding the hammer head on the ground, his body braced and shuddering (frames 17 to 24). No cracks or pillars on the
ground (the game adds them).
24 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### crumble

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/gorm-crumble.png.
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Gorm, the Quarry Titan: a hulking titan of grey quarried stone blocks bound with chains, glowing orange cracks between the blocks, moss on
his shoulders, a great stone-block hammer, exactly as painted in src/art/eidolons/gorm-figure.webp (open it first: the same build, colours,
markings and finish).
Seen in three-quarter view, turned to the right and a little towards us unless the motion turns it; about 210 px tall standing, its feet on
a line 20 px above the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Crumbling back into rubble: from standing with the hammer down, the cracks' glow dying, the blocks loosening, the head and arms falling
apart first (frames 4 to 12), the torso slumping and breaking, the legs giving way, everything tumbling into a low heap of boulders and
rubble that settles (frames 13 to 24, the last frames nearly still). Falling grit only; the game adds the dust.
24 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

## Vaelkhar, the Dragon King (`vaelkhar`)

Reference: `src/art/eidolons/vaelkhar-figure.webp`. A black-scaled dragon with glowing violet cracks between the scales, a crown of black horns, a ring of violet fire like a halo over his crown, violet eyes.

### eyes

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/vaelkhar-eyes.png.
A horizontal strip of 12 animation frames, each 384 x 384 px (the whole image 4608 x 384), on a fully transparent background.
Vaelkhar, the Dragon King: a black-scaled dragon with glowing violet cracks between the scales, a crown of black horns, a ring of violet
fire like a halo over his crown, violet eyes, exactly as painted in src/art/eidolons/vaelkhar-figure.webp (open it first: the same build,
colours, markings and finish).
Seen as his head and neck only, seen from the front and a little from below, as if looming over the viewer: only the head and the top of the
neck, fading into darkness below and at the sides, about 300 px across the horns, the head's centre about the middle of each frame.
Two huge eyes opening in total darkness: only the eyes and a faint violet glow round them are visible, the rest black. Frame 1 closed (two
faint violet slits), the lids opening slowly (frames 2 to 10), frames 11 and 12 fully open, glowing violet with slit pupils, a faint rim of
light catching the edge of the brow scales and the tips of the crown of horns.
12 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### emerge

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/vaelkhar-emerge.png.
A horizontal strip of 18 animation frames, each 384 x 384 px (the whole image 6912 x 384), on a fully transparent background.
Vaelkhar, the Dragon King: a black-scaled dragon with glowing violet cracks between the scales, a crown of black horns, a ring of violet
fire like a halo over his crown, violet eyes, exactly as painted in src/art/eidolons/vaelkhar-figure.webp (open it first: the same build,
colours, markings and finish).
Seen as his head and neck only, seen from the front and a little from below, as if looming over the viewer: only the head and the top of the
neck, fading into darkness below and at the sides, about 300 px across the horns, the head's centre about the middle of each frame.
His head sliding forward out of the black, horns first: frame 1 only the eyes and the tips of the horns lit; frame by frame the head pushes
forward out of the darkness towards the viewer, the crown of horns, the brow, the long snout, the jaw and the top of the neck coming into
violet light, the edges still dissolving into black smoke that rolls off the scales; by frame 18 the whole head and the top of the neck lit,
growing a little larger in the frame as it comes closer. The bottom and the sides of the neck fade into darkness (only the head and neck are
ever seen).
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### roar

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/vaelkhar-roar.png.
A horizontal strip of 18 animation frames, each 384 x 384 px (the whole image 6912 x 384), on a fully transparent background.
Vaelkhar, the Dragon King: a black-scaled dragon with glowing violet cracks between the scales, a crown of black horns, a ring of violet
fire like a halo over his crown, violet eyes, exactly as painted in src/art/eidolons/vaelkhar-figure.webp (open it first: the same build,
colours, markings and finish).
Seen as his head and neck only, seen from the front and a little from below, as if looming over the viewer: only the head and the top of the
neck, fading into darkness below and at the sides, about 300 px across the horns, the head's centre about the middle of each frame.
A roar: from the emerged pose, the head draws back a little (frames 1 to 4), then thrusts forward and the jaws open wide in a huge roar
(frames 5 to 9), held with the head shaking, the throat and the cracks between the scales blazing violet, the crown fire flaring (frames 10
to 15), the jaws closing (frames 16 to 18).
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### breath

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/vaelkhar-breath.png.
A horizontal strip of 24 animation frames, each 384 x 384 px (the whole image 9216 x 384), on a fully transparent background.
Vaelkhar, the Dragon King: a black-scaled dragon with glowing violet cracks between the scales, a crown of black horns, a ring of violet
fire like a halo over his crown, violet eyes, exactly as painted in src/art/eidolons/vaelkhar-figure.webp (open it first: the same build,
colours, markings and finish).
Seen as his head and neck only, seen from the front and a little from below, as if looming over the viewer: only the head and the top of the
neck, fading into darkness below and at the sides, about 300 px across the horns, the head's centre about the middle of each frame.
Drawing breath and breathing: the head rears back and up, chest and neck swelling, violet light gathering in the throat and showing through
the scales of the neck (frames 1 to 12, brighter each frame), then the head snaps down and forward, jaws wide (frames 13 to 15), and holds
the breath pose, the head trembling with the force (frames 16 to 24; frames 16 to 24 loop seamlessly). Draw no fire from the mouth (the game
adds the torrent): only the violet glow deep in the open jaws.
24 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### sink

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic. Save as art-source/eidolon-epic/vaelkhar-sink.png.
A horizontal strip of 18 animation frames, each 384 x 384 px (the whole image 6912 x 384), on a fully transparent background.
Vaelkhar, the Dragon King: a black-scaled dragon with glowing violet cracks between the scales, a crown of black horns, a ring of violet
fire like a halo over his crown, violet eyes, exactly as painted in src/art/eidolons/vaelkhar-figure.webp (open it first: the same build,
colours, markings and finish).
Seen as his head and neck only, seen from the front and a little from below, as if looming over the viewer: only the head and the top of the
neck, fading into darkness below and at the sides, about 300 px across the horns, the head's centre about the middle of each frame.
Sinking back into the dark: the jaws closing, the head drawing back and down into the darkness, the light fading off the snout, then the
horns, then the brow, smoke closing over the scales (frames 1 to 14); the eyes are the last thing seen, closing slowly (frames 13 to 18),
frame 18 all black but two faint violet slits.
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

## Redraws (the four ghosted strips)
Four of the landed strips have frames drawn as ghosts or smears (found frame by frame while wiring them in, `docs/notes/eidolon-epic.md`).
Each is redrawn whole, the same size, frame count, timing and poses, with clean in-betweens. These go on the branch `art/eidolon-epic-2`,
replacing the file of the same name under `art-source/eidolon-epic/`; the game picks them up when a builder packs them again
(`tools/eidolon-epic/pack_strips.py`). Until then the game plays the strips as they are.

### aurelan-leap (frames 21 to 22)

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic-2. Save as art-source/eidolon-epic/aurelan-leap.png (replacing it).
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Aurelan, the Lion of Dawn: a great golden lion with a blazing rose-gold sunburst mane, light streaming off him, a small sun emblem on his
brow (dark until it lights), exactly as painted in src/art/eidolons/aurelan-figure.webp (open it first: the same build, colours, markings
and finish).
Seen in side view, facing right unless the motion turns it; about 160 px long and 130 px tall at the mane, its feet on a line 56 px above
the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
A great leap over the field: frames 1 to 6 a crouch and gather, frames 7 to 10 the launch, the body stretching out, frames 11 to 20 flying
in a long arc, forelegs reaching forward, mane and tail streaming, frames 21 to 24 forelegs coming down to land. Drawn in place: the whole
lion rises about 60 px in the frame at the top of the arc (frames 14 to 16) and comes back down (the game moves him across).
REDRAW: this replaces art-source/eidolon-epic/aurelan-leap.png (open it first: keep its timing, poses, size and baseline exactly). Its frames 21 to 22
show a motion-blur ghost of the lion trailing behind him. Redraw the whole strip so that every frame shows the creature once, as one solid, opaque body: no ghosting, no doubled or
see-through limbs or bodies, no motion blur, no smear frames, no onion-skin trails. The in-betweens are clean drawn poses, each a small
even step between its neighbours.
24 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### aurelan-slam (frames 8 to 11)

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic-2. Save as art-source/eidolon-epic/aurelan-slam.png (replacing it).
A horizontal strip of 24 animation frames, each 256 x 256 px (the whole image 6144 x 256), on a fully transparent background.
Aurelan, the Lion of Dawn: a great golden lion with a blazing rose-gold sunburst mane, light streaming off him, a small sun emblem on his
brow (dark until it lights), exactly as painted in src/art/eidolons/aurelan-figure.webp (open it first: the same build, colours, markings
and finish).
Seen in side view, facing right unless the motion turns it; about 160 px long and 130 px tall at the mane, its feet on a line 56 px above
the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Rearing and slamming his two front feet into the ground: from the emblem's end pose, rising onto his hind legs (frames 1 to 10), forelegs
raised high, the emblem blazing, mane flared like a sunburst, then driving both forepaws straight down to the ground (frames 11 to 14, the
strike on frame 14), the body jolting with the impact, holding the slammed pose, the head roaring up to the sky (frames 15 to 24). No ground
cracks or light column (the game adds them).
REDRAW: this replaces art-source/eidolon-epic/aurelan-slam.png (open it first: keep its timing, poses, size and baseline exactly). Its frames 8 to 11
show a smeared body with the forelegs doubled. Redraw the whole strip so that every frame shows the creature once, as one solid, opaque body: no ghosting, no doubled or
see-through limbs or bodies, no motion blur, no smear frames, no onion-skin trails. The in-betweens are clean drawn poses, each a small
even step between its neighbours.
24 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### nivra-leap-up (frames 9 to 13 and 16)

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic-2. Save as art-source/eidolon-epic/nivra-leap-up.png (replacing it).
A horizontal strip of 18 animation frames, each 256 x 512 px (the whole image 4608 x 512), on a fully transparent background.
Nivra, the Rime Wyrm: a long serpentine dragon of translucent pale-blue and white ice scales, crystal spines down her back, frost-white
eyes, no legs, exactly as painted in src/art/eidolons/nivra-figure.webp (open it first: the same build, colours, markings and finish).
Seen in side view, her body upright in the frame (a tall frame: 256 wide, 512 high), the same size as in her other strips (her head and neck
about 90 px tall), centred left to right on her body.
Leaping up into the air and off the top of the screen: coiling down tight (frames 1 to 5), then springing straight up, body uncoiling and
stretching out vertically head first (frames 6 to 18). Drawn so that by frame 18 only her tail is in the frame, the rest gone out of the
top. The cell may be taller than wide: see the canvas.
REDRAW: this replaces art-source/eidolon-epic/nivra-leap-up.png (open it first: keep its timing, poses, size and baseline exactly). Its frames 9 to 13 and 16
show a doubled, see-through body. Redraw the whole strip so that every frame shows the creature once, as one solid, opaque body: no ghosting, no doubled or
see-through limbs or bodies, no motion blur, no smear frames, no onion-skin trails. The in-betweens are clean drawn poses, each a small
even step between its neighbours.
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### askel-run-off (frames 6 to 7)

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic-2. Save as art-source/eidolon-epic/askel-run-off.png (replacing it).
A horizontal strip of 18 animation frames, each 256 x 256 px (the whole image 4608 x 256), on a fully transparent background.
Askel, the Cinderhound: a huge hound of cracked black cinder-stone with glowing orange-red lava running in the cracks, burning eyes, flames
streaming off its back, mane and tail, exactly as painted in src/art/eidolons/askel-figure.webp (open it first: the same build, colours,
markings and finish).
Seen in side view, facing right unless the motion turns it; about 150 px long nose to rump and 120 px tall at the shoulder, its feet on a
line 56 px above the bottom of each frame (where nothing else says), centred left to right on its body, the same size in every frame.
Turning away and bolting: from the blast pose (facing up-left), shaking the head, wheeling round to face right, and launching into the first
long gallop stride by frame 18 (side view facing right, matching frame 1 of the sprint strip).
REDRAW: this replaces art-source/eidolon-epic/askel-run-off.png (open it first: keep its timing, poses, size and baseline exactly). Its frames 6 to 7
show the turned pose ghosted over the old one. Redraw the whole strip so that every frame shows the creature once, as one solid, opaque body: no ghosting, no doubled or
see-through limbs or bodies, no motion blur, no smear frames, no onion-skin trails. The in-betweens are clean drawn poses, each a small
even step between its neighbours.
18 frames, each a small even step from the last (no frame repeated).
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

## New strips (EIDOLON-EPIC 3)

The owner's notes on the clips added beats that no strip shows yet. These go on the same branch as the redraws, `art/eidolon-epic-2`,
under `art-source/eidolon-epic/`. Until each lands, the game stands in for it as its section says.

### askel-inhale

Before his flamethrower Askel draws in a deep breath (the owner's notes on the EIDOLON-EPIC 3 clip): his head pulls back and up, his jaws
part, his chest and ribs swell, the lava cracks brighten from his belly up to his throat, a beat of stillness at the top, then he snaps
forward as the torrent fires. Until this strip lands the game plays his rear strip slowed through the breath, with embers and fire drawn
spiralling into his mouth, a glow building in his throat and heat shimmer round his head (Blender). The game adds the in-drawn embers, the
glow and the shimmer itself, so draw none.

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic-2. Save as art-source/eidolon-epic/askel-inhale.png.
A horizontal strip of 18 animation frames, each 256 x 256 px (the whole image 4608 x 256), on a fully transparent background.
Askel, the Cinderhound: a huge hound of cracked black cinder-stone with glowing orange-red lava running in the cracks, burning eyes, flames
streaming off its back, mane and tail, exactly as painted in src/art/eidolons/askel-figure.webp (open it first: the same build, colours,
markings and finish).
Seen in side view as the turn strip leaves him, three-quarters towards the viewer, facing up-left (turned towards the foes: open
askel-turn.png's last frame and askel-blast.png's first); about 150 px long nose to rump and 120 px tall at the shoulder, its feet on a line
56 px above the bottom of each frame, centred left to right on its body, the same size in every frame.
A deep in-breath before he breathes fire. Frames 1 to 4: from the turn's end pose, the forepaws planting wide, the head starting to pull
back. Frames 5 to 11: the head pulled back and up, the jaws parting wider and wider, the chest and ribcage swelling visibly larger frame by
frame, the lava cracks brightening in a wave from the belly up the chest to the throat, the flames of the mane and tail drawn backwards and
low as if sucked in. Frames 12 to 14: held at the top of the breath, the chest at its fullest, the jaws wide, the throat glowing bright
orange from inside, almost still (only a slight tremble). Frames 15 to 18: the release: the whole body snapping forward and down onto the
forepaws, the head thrust out towards the foes, jaws wide, ending exactly in the pose of askel-blast.png's first frame. Draw no flame jet,
no loose embers, no glow round him: the game adds them.
18 frames, each a small even step from the last (no frame repeated). No ghosting, no doubled or see-through limbs, no motion blur, no smear
frames: every frame is one solid, opaque creature.
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### askel-howl

After his flamethrower, Askel throws his head back and howls for about two seconds (the owner's notes: it must read as a real howl, a rise, a
held howl and a fall). Until this strip lands the game stands in for it from the frames it has, with sound-wave rings off his muzzle,
embers and flame jetting up like a geyser, a faint orange shockwave on the ground and a small push-in of the camera (`src/eidolonEpicRules.ts`
`MOTIONS`). The game adds the rings, embers, geyser of flame and shockwave itself, so draw none.

```text
Repository hpatter9/legends-of-the-fall, branch art/eidolon-epic-2. Save as art-source/eidolon-epic/askel-howl.png.
A horizontal strip of 20 animation frames, each 256 x 256 px (the whole image 5120 x 256), on a fully transparent background.
Askel, the Cinderhound: a huge hound of cracked black cinder-stone with glowing orange-red lava running in the cracks, burning eyes, flames
streaming off its back, mane and tail, exactly as painted in src/art/eidolons/askel-figure.webp (open it first: the same build, colours,
markings and finish).
Seen three-quarters towards the viewer, facing up-left (turned towards the foes, as in the last frame of askel-blast.png: open it); about
150 px long nose to rump and 120 px tall at the shoulder, its feet on a line 56 px above the bottom of each frame, centred left to right on
its body, the same size in every frame.
A long victory howl after his fire, a wolf's howl to the sky. Frames 1 to 5, the rise: from the blast's end pose, the forelegs planting
straight and stiff, the chest pushing out, the head and neck lifting and throwing back until the muzzle points straight up at the sky by
frame 5. Frames 6 to 16, the held howl: the head and neck thrown back, the muzzle to the sky, the jaws open in a long tall howl (the lower
jaw dropped, the lips drawn back off the fangs, the mouth a tall oval, not a snarl), the throat pulsing (swelling and easing every two or
three frames) and glowing orange from inside, the lava cracks pulsing brighter with it, the flames of the mane flaring up and streaming
higher and higher, the tail's flames lifting, a slight tremble through the body; the forelegs stay planted, the chest out. Frames 17 to 20,
the fall: the jaws closing, the head lowering and the chest settling, back to the blast's end pose by frame 20. The feet stay planted on the
line throughout. Draw no flame jet, no loose embers, no rings, no glow round him: the game adds them.
20 frames, each a small even step from the last (no frame repeated). No ghosting, no doubled or see-through limbs, no motion blur, no smear
frames: every frame is one solid, opaque creature.
The game's painted style, matching the reference painting: dark gothic fantasy, hand-painted, rich colour, a clean silhouette with a dark
outline, lit from the top left. No ground, no cast shadow, no text, no logo, no watermark; original work.
```

### nivra-coil-spring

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
