# EIDOLON-FILM, Aurelan: the art prompts

Aurelan's three films ([eidolon-film-aurelan.md](eidolon-film-aurelan.md)) are shot in Blender on the owner's paintings. Where a shot needed
a painting the game does not have, the nearest one was used, re-lit for dawn by `tools/eidolon-film/aurelan/aprep.py`:

- **The Rookery at dawn:** the Rookery's hall (`src/art/hall/sanctum.png`), its green glass and banners turned to gold and rose.
- **The Dawn Hill:** the moonlit plains (`src/art/cine/land-plains.webp`), turned to the hour before sunrise, and a second time to the sun
  up. It is cut into three depth layers in the film.
- **Gwen Tallow:** her painted bust from the quest givers (`art-source/eidolons/givers/gwen-tallow.png`). She holds a tankard, not her
  lantern, and the lantern beside her is modelled.
- **Aurelan:** his one figure (`src/art/eidolons/aurelan-figure.webp`), leaping and roaring. It is used for him descending, standing on
  the crest and walking out of the light.
- **Kwame:** his hero portrait (`src/art/heroes/knight-portrait.webp`).

The three pieces (the thread, the crown, the lantern) are modelled, shaded and lit in Blender and need no painting.

These prompts ask for the paintings that would replace the stand-ins. `aprep.py` takes a delivered painting in place of its stand-in by name
(`src/art/eidolon-film/aurelan/<name>.png`), so once one is copied there the films use it with no code change.

| File (under `art-source/eidolon-film/aurelan/`, copied to `src/art/eidolon-film/aurelan/`) | Canvas | Replaces | Used in |
| --- | --- | --- | --- |
| `hall.png` | 1024 x 1536 | the Rookery's hall, re-lit | the prologue and the binding |
| `hill.png` | 1024 x 1536 | the plains, before sunrise | the trial |
| `hill-dawn.png` | 1024 x 1536 | the plains, the sun up | the trial's last shot |
| `gwen.png` | 1024 x 1024 | Gwen's bust with a tankard | the prologue |
| `aurelan.png` | 1024 x 1280 | Aurelan leaping | every film |
| `kwame.png` | 768 x 1152 | Kwame's portrait | the trial |

## 1. The Rookery's hall at dawn

```
Paint the inside of a high gothic hall at dawn for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-aurelan),
upright, 1024 x 1536, opaque. Output art-source/eidolon-film/aurelan/hall.png. The Rookery's great hall seen down its central aisle: tall
pale-gold stone pillars, a raised altar on wide steps at the far end, above it a great rose window of gold and rose-pink glass with the
first sunrise blazing through it, long shafts of golden light slanting down from high lancet windows through a fine haze, dust motes
glittering in the beams, gilded brass rings hanging from the vault, banners of cream and gold with a sun emblem, a polished stone floor
catching the light. Warm, sacred, reverent and bright: never dark; the shadows warm amber, not black. The lower third calm (the camera
starts there). Style: the game's hand-painted gothic fantasy, gilded brass and gold trim, rich colour, no text, no logos, no watermark,
original work. Look at src/art/hall/sanctum.png (the same hall at night, green) and src/art/cine/land-temple.webp for the look.
```

## 2. The Dawn Hill, before sunrise

```
Paint a grassy hill an hour before sunrise for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-aurelan),
upright, 1024 x 1536, opaque. Output art-source/eidolon-film/aurelan/hill.png. Seen from partway up the slope: long wind-combed grass in
the foreground, a worn path winding up to a broad crest with a few old standing stones, and beyond it far hills and a distant castle on a
ridge. The sky the grey-blue of the hour before dawn, a few clouds, a pale fading moon high on one side, and along the eastern horizon behind
the crest a band of warm gold where the sun will rise, just beginning to glow. Low mist in the hollows. Leave the crest's middle open (a great
golden lion will stand there). Style: the game's hand-painted fantasy, soft and luminous, no figures, no text, no logos, no watermark,
original work. Look at src/art/cine/land-plains.webp (the same land at night) for the look.
```

## 3. The Dawn Hill, the sun up

```
Paint the same grassy hill as art-source/eidolon-film/aurelan/hill.png at the moment the sun clears the horizon, for Legends of the Last
Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-aurelan), upright, 1024 x 1536, opaque, in the SAME composition so the two can
be cross-faded. Output art-source/eidolon-film/aurelan/hill-dawn.png. The sun just risen behind the crest, its disc half above the far
hills, long golden rays spreading up into a sky of gold and rose, the clouds lit pink from below, the grass and stones washed in warm gold
light with long soft shadows towards the viewer, the mist glowing. Leave the crest's middle open. Style as the first, no figures, no text,
no logos, no watermark, original work.
```

## 4. Gwen Tallow with her lantern

```
Paint Gwen Tallow, the tavern-keeper, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-aurelan), on a
1024 x 1024 canvas with a TRANSPARENT background. Output art-source/eidolon-film/aurelan/gwen.png. Half-length, from the waist up, facing
three-quarters to the viewer: a strong, kind woman in her sixties with a long silver-grey braid, a rust-red dress with rolled sleeves and a
worn leather apron, as in the reference; she holds up an old tavern lantern of dark iron and brass with glass panes, its candle guttering
low, and looks at it with tired, wry worry. Lit warm from the lantern and from a window behind her. Style: the game's hand-painted portraits,
crisp clean edge round the figure, no text, no logos, no watermark, original work. Look at art-source/eidolons/givers/gwen-tallow.png for
her face, hair and clothes.
```

## 5. Aurelan, the Lion of Dawn, walking out of the light

```
Paint Aurelan, the Lion of Dawn, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-aurelan), on a 1024 x
1280 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/aurelan/aurelan.png. A huge, regal golden lion striding
towards the viewer, seen from the front and a little below, head high and calm, mouth closed or just parted, his great mane of living gold
streaked with rose-pink flame-light, a halo of golden rays behind his head, motes of light falling from him; powerful and gentle, a god of
dawn rather than a beast. All of him in the picture, paws to halo. Lit from behind by a sunrise (a bright gold rim round him) and softly
from the front. Style: the game's hand-painted fantasy, rich gold and rose, crisp clean edge round the figure, no text, no logos, no
watermark, original work. Look at src/art/eidolons/aurelan-figure.webp and src/art/eidolons/aurelan-card.webp for him.
```

## 6. Kwame on the hillside

```
Paint Kwame, the knight, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-aurelan), on a 768 x 1152
upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/aurelan/kwame.png. Full length, standing on a slope and
looking up and to one side at something huge and bright, sword lowered, shield on his arm, cape stirring in a dawn wind; the warm gold of a
sunrise lighting his face and armour from the front, the cool blue of the hour before dawn on his back. His armour, blue and white surcoat
with a gold cross, red cape and blue shield as in the reference. Style: the game's hand-painted heroes, crisp clean edge round the figure,
no text, no logos, no watermark, original work. Look at src/art/heroes/knight-portrait.webp for him.
```
