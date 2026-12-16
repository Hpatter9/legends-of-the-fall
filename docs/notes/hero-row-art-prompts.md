# Hero Field statues: painted plinth, stone and veiled statue (HERO-ROW part 2)

**Landed:** painted in PR #842 and wired in (HERO-ROW art, [hero-row.md](hero-row.md)); kept for reference.

The locked heroes stand as stone statues in a distant crowd behind the owned heroes' rows on the Hero Field ([hero-row.md](hero-row.md)). Today all three
pieces below are stand-ins drawn in code (`src/heroField.ts`: `plinthOf`, `toStone`, `veiledStone`): a flat grey block, a grey filter
over each hero's first idle frame, and a simple hooded shape. The painted versions replace them; a builder wires them in once they land.
Look at `docs/samples/hero-row/crowd-393.jpg` and `crack-393.jpg` for how they stand today, and at `src/art/ui/hero-field/field.webp`
(the painted spirit plain they stand on) for the light and palette.

## The plinth

```text
Repo Hpatter9/legends-of-the-fall, branch art/hero-row. Paint one stone plinth for a statue on the Hero Field. Save art-source/hero-row/plinth.png: 384 × 112 px, transparent RGBA. REFERENCES (attach them): docs/samples/hero-row/crowd-393.jpg (the grey block under each statue today: this replaces it) and src/art/ui/hero-field/field.webp (the misty silver-blue spirit plain at dusk it stands on). A low, wide block of weathered pale grey stone seen straight from the front and a little above: a slightly wider capstone on top (its top face lit from above, a few chips at its corners), a plain flat front face below it with a sunken panel in its middle (the game writes the hero's progress in that panel, so leave it EMPTY: no letters, no runes, no symbols in it; it should be a smooth, slightly darker recess about 70% of the face's width and 55% of its height), a narrow footing at the bottom. Faint moss or frost in the joints, a cool rim of blue light from the plain on its left edge. The block fills the canvas edge to edge, flat bottom on the bottom row, symmetrical. Dark gothic fantasy, hand-painted, gilded game style matching the references, crisp clean edges, no text, no logos, no watermark, no shadow on the ground, transparent background. Original work.
```

## The stone

```text
Repo Hpatter9/legends-of-the-fall, branch art/hero-row. Paint a seamless stone texture for turning hero sprites into statues. Save art-source/hero-row/stone.png: 256 × 256 px, opaque, tiling seamlessly on every edge. REFERENCES (attach them): docs/samples/hero-row/crowd-393.jpg (the statues today: their sprite turned grey by code, with a little noise) and src/art/ui/hero-field/field.webp (the plain's cool silver-blue light). Weathered pale grey limestone, mid-grey on average (the game multiplies it over each sprite's own shading, so keep it even in brightness, no big light or dark patches): fine grain, a few hairline cracks and pits, faint lichen speckle, a hint of cool blue in the grey. Seen flat, no lighting direction, no edges or borders. Hand-painted to match the references' painterly style. No text, no logos, no watermark. Original work.
```

## The veiled statue (every secret hero)

```text
Repo Hpatter9/legends-of-the-fall, branch art/hero-row. Paint one veiled stone statue that stands for every secret hero on the Hero Field (the game keeps those heroes secret: this one statue is the same for all of them, so it must show NO hero's own shape, weapon, class or colours). Save art-source/hero-row/veiled.png: 192 × 320 px, transparent RGBA. REFERENCES (attach them): docs/samples/hero-row/crowd-393.jpg (the plain hooded shapes at the back of the crowd today: this replaces them, beside the hero statues) and src/art/ui/hero-field/field.webp (the plain it stands on). A standing figure completely hidden under a heavy draped cloth carved in weathered pale grey stone: a deep hood whose opening is only shadow (no face), the cloth falling in long folds from the shoulders to the feet and flaring a little at the hem, no hands, nothing held. A small question mark carved shallowly into the cloth at its breast, softly lit at its edge. Seen from the front, about as tall and wide as the hero statues beside it (the figure filling the canvas's height, its hem flat on the bottom row, its hood's top touching the top), lit from the upper left with a cool rim of blue light from the plain. Dark gothic fantasy, hand-painted, matching the references, crisp clean edges, no plinth (the game stands it on its own), no text, no logos, no watermark, no ground shadow, transparent background. Original work.
```
