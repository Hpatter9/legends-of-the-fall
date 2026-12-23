# DUCHESS-EIDOLON: art prompts (Duchess, the seventh Eidolon)

Duchess is to be one goat everywhere, and the seventh Eidolon (the design: `docs/design/duchess-eidolon.md`). **17 images in all**, on the
branch `art/duchess-eidolon`, under `art-source/duchess-eidolon/`. The same prompts are in `docs/art-needed.md`, to be pasted from there. Both
are written by `python3 tools/duchess-eidolon/prompts.py` (change the words there, never here), so that she is described word for word the
same in each.

**The turnaround comes first, alone.** Every later image is matched to it, so it wants the owner's yes before the next is painted.

## The images, in order of need

| # | File | Canvas | What it is for |
| --- | --- | --- | --- |
| 1 | `turnaround.png` | 1536 x 1024 | The master sheet: the grown goat from four sides, and her four ages |
| 2 to 5 | `look-1.png` to `look-4.png` | 1536 x 1024 each | Her four looks (0, 2, 4 and 6 bound): walk, stand, lie down, stand vigil. The camp, the castle map, the tavern, the scenes, and the board when she walks to a hero |
| 6 | `face.png` | 1024 x 1024 | Her face on quests, letters and stories (`src/art/quests/duchess-face.png`, 128 px) |
| 7 | `figure.png` | 1536 x 1536 | The Eidolon's painting, as `<id>-figure.webp` of the other six (900 px tall): the call, the binding, the silhouette before |
| 8 | `card.png` | 1024 x 1024 | Her card, as `<id>-card.webp` (256 px): the horn's fan, the picker, the gallery, the call's close shot |
| 9 | `motion-gather.png` | 24 frames of 384 | The call: she takes it all on her horns, and bleats |
| 10 | `motion-lower.png` | 18 frames of 384 | The call: she lowers her head |
| 11 | `motion-charge.png` | 24 frames of 384 | The call: she runs through the board |
| 12 | `place-bare.png` | 1536 x 768 | The seventh place on the Eidolons page, bare, with hoof prints before it |
| 13 | `place-filled.png` | 1536 x 768 | The same place once she has come |
| 14 | `pieces.png` | 1536 x 1024 | The five pieces of her chain, in one sheet of cels: a ring, a child's shoe, a broken sword, a letter, a crown |
| 15 | `fight-beast.png` | 1920 x 1600 | The great beast on the board (the 1 in 1,000 visit) |
| 16 | `fight-goat.png` | 1536 x 1024 | The goat on the board (her trial, where she must reach the top), and her bleat |
| 17 | `keepsakes.png` | 768 x 256 | The garland, the mourning ribbon and the iron bell, in place of the three earned hats |

## Why these and no more

- **The grids.** Her sheet on the board today is 128 px cels (`src/art/units/duchess_goat.png`) and her walking strip 48 px frames
  (`src/art/duchess/goat.png`). The new cels are 256 px: twice the board's, as FOE-HIRES's sheets are, and the camp's and castle's small
  strips are cut down from the same sheet. So one sheet a look does for every place she is seen.
- **Facing.** Every sprite and strip faces right; the game mirrors it for the other way, as it does for the other fighters.
- **Three strips, not five or six.** She walks on in the call as `look-4.png`, because it should be the very goat the player knows. The game
  grows her into the great beast through mist, and stills her afterwards by playing the lowering backwards. Her effects (mist, streams of
  light, dust) are made in Blender, as the other six's are.
- **The fight sheet of the goat** leaves out her walk and stand: `look-4.png` has them at the same size.
- **The Crown Terrace's eight poses** of the soft white kid (`src/art/crown-terrace/duchess-0.webp` to `-7.webp`) are drawn nowhere now
  that the castle is a map, so nothing replaces them.
- **The Shop's three costumes** (18 to 20, open): they were painted on the goat she used to be, so once the switch is on she goes without them and the Shop does not sell them. A cape and a helm
  must bend with her, so each is a whole sheet, over her third look: she is shown grown whenever she wears one.

**Landed:** 1 to 17, all of them, cut and wired in by `tools/duchess-eidolon/pack.py` (`docs/notes/duchess-eidolon.md`, "Her art"). Nothing is shown to players while the switch `SEVENTH` is off.
