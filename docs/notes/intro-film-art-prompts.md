# INTRO-FILM: the art prompts

The intro ([intro-film.md](intro-film.md)) is shot in Blender on the owner's paintings, each a card at its depth in a 3D scene. Where a
shot wanted a painting the game does not have, the closest one it has stands in:
- **The last keep** (shots 2 and 10): the key art `src/art/cine/key-last-keep.webp`, one flat picture; the camera's push gets its depth only
  from the mist, embers and ravens laid in front of it.
- **The king's plea** (shot 7): no king is shown (the intro plays before the king is chosen), so the shot is the sealed letter
  (`src/art/quest-board/paper-letter-sealed.webp`) on the war table by the war table's candle.
- **The heroes** (shot 9): their portraits, facing the camera, standing in a row; nothing shows them looking out at what they answered.
- **The ravens** are modelled in Blender (a lofted body, fingered wings that beat). The RAVENS request (`art/ravens`, row 1 of
  [art-needed.md](../art-needed.md)) already asks for the painted ravens; the films need no more.

`tools/intro-film/prep.py` takes a delivered painting in place of its stand-in by name (`src/art/intro-film/<name>.png`): `keep.png`
replaces the key art whole; the layer splits and the two new shots need a few lines in `film.py`.

| File (under `art-source/intro-film/`) | Canvas | Replaces | Used in |
| --- | --- | --- | --- |
| `keep-back.png`, `keep-mid.png`, `keep-front.png` | 1024 x 1820 each | the key art as one flat picture | shot 2 (the last keep) and shot 10 (the title) |
| `king-seal.png` | 1024 x 1536 | the letter alone | shot 7 (the plea) |
| `heroes-ridge.png` | 1024 x 1820 | the heroes' portraits facing us | shot 9, or a last beat before the title |

## 1. The last keep, in three layers

```
Paint the last keep standing alone for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/intro-film), as THREE separate
upright images of 1024 x 1820 each, the same scene split by depth so a camera can push between them. Output
art-source/intro-film/keep-back.png, keep-mid.png and keep-front.png.
The scene: a great gothic keep of pale stone and gilded spires on a high crag, every window lit gold, banners of deep blue and gold, at dusk
under a burning red and violet sky with storm clouds; far below, a valley in mist; a winding road of torches climbing the crag to its gate;
the land around it dark and broken, the glow of distant fires on the horizon: the realm fallen, the keep the last light in it.
- keep-back.png: the sky, the far horizon with its fires, and the keep on its crag (opaque, fills the canvas).
- keep-mid.png: the valley's mist and the middle slopes with the torch-lit road, on a TRANSPARENT background (only these painted).
- keep-front.png: the near rocks, a dead tree and a broken banner pole at the bottom and one side, on a TRANSPARENT background.
Keep the keep in the upper middle third, so an upright phone shows it whole. Dark gothic fantasy, hand-painted, gilded brass and gold
trim, rich colour, clean silhouettes, no text, no logos, no watermark, original work. Match the look of the references: src/art/cine/key-last-keep.webp,
src/art/war-table/keep-5.webp.
```

## 2. The king seals the plea

```
Paint the king's hands sealing a letter for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/intro-film) on a 1024 x 1536
upright canvas, opaque. Output art-source/intro-film/king-seal.png.
Seen from above and a little in front: on a dark oak war table at night, by the light of one guttering candle, a folded parchment letter;
a king's gauntleted hand, a heavy gold signet ring on it, presses a seal into a pool of red wax on the letter; the other hand holds the
letter flat. Only hands and forearms in a red and ermine-trimmed sleeve are shown, never a face (the player chooses the king later).
At the table's edge, out of focus, the corner of a parchment map and a black raven's feather. Warm candlelight, deep shadows, wisps of
smoke from the wax. Dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no text, no logos, no
watermark, original work. References: src/art/quest-board/paper-letter-sealed.webp, src/art/war-table/candle.webp,
src/art/war-table/table.webp.
```

## 3. The heroes on the ridge, from behind

```
Paint five heroes seen from behind for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/intro-film) on a 1024 x 1820
upright canvas with a TRANSPARENT background (only the heroes and the rock they stand on painted). Output
art-source/intro-film/heroes-ridge.png.
Five heroes stand on a rocky ridge with their backs to us, looking out over a valley at dawn (the valley itself is not painted: it is laid
behind them in the film): in the middle a knight in blue and gold plate with a red cloak and a round blue shield with a gold cross; to his
left a samurai in red lacquered armour with a gold crested helmet; to his right an archer in red lacquered armour with long red hair and a
longbow; further left a paladin in white and gold with a sun shield and a mace; further right a ranger in a green hooded cloak with a bow.
Cloaks and hair stirred by wind, the first sunlight catching the edges of their armour from in front of them. Their poses calm and ready.
Dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no text, no logos, no watermark, original
work. References: src/art/heroes/knight-portrait.webp, samurai-portrait.webp, archer-portrait.webp, paladin-portrait.webp,
ranger-portrait.webp.
```
