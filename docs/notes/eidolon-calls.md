# EIDOLON-CALLS: the Eidolons' attacks as films, two of each

The owner liked Askel's call as a shadow-play film and asked for the other Eidolons the same way, two kinds of each to choose from. These are films
only, for looking at: nothing in the game plays them, and nothing in `src/` changed. They are in `docs/samples/eidolon-calls/` on the branch, each an
upright 720x1280 film at 24 frames a second with its sound, and a sheet of stills beside it.

- `sh tools/eidolon-shadow/calls.sh nivra a 4.8` renders one, mixes its sound, and writes the film and its sheet.
- The pictures are `nivracall.js` and `voltaracall.js`; the sound is `sound_calls.py`.
- `aurelancall.js` and `gormcall.js` (sound: `sound_calls2.py`; Gorm's stones and hammer: `prep_stone.py`, after `prep.py`; Aurelan's leap and roaring face: `prep_dawn.py`). Both of Aurelan's end on the same
  running pale gold glass (`gold`, `uFill`), edge to edge, for a landing on the board to join.

| film | what it is |
| --- | --- |
| `nivra-a` | Frozen Deep, the held note. A host by torchlight; her head comes up behind it, wider than the window. She breathes out and the frost goes over every one of them to the horizon. Nothing moves. One crack, and the picture itself is a sheet of ice, breaking. |
| `nivra-b` | The Avalanche. A mountain for a window, and her body wound round it, a line of torches at its foot. Up her, turn by turn, to her head; quiet; then she goes down it head first and the snow comes after her. It stands up behind the host with her in its crest, throws them, and covers the picture. |
| `aurelan-a` | Dawnbreak Roar. A line of gold on the hill behind a host; the hill lifts its head, and his face is wider than the window. He draws the light back in, eyes shut. Then the roar: his mouth full of light, rings of it over everything, the shadows swinging and shrinking to nothing, the host off its feet. |
| `aurelan-b` | The Sun's Leap. He bounds across the whole night with the dawn pulled after him, leaps out of the sun's disc, and hangs there. His paw blacks out the picture; a pillar of light goes up behind him and widens. |
| `gorm-a` | Landslide. A pebble rolls uphill past a line of men; the hill gets up with them on it; up him to the hammer, which stays up. It falls at us, and the slide comes down over his face, boulder on boulder with fire creeping between, his eyes the last thing in the last gap. A crack runs through it all, edge to edge, and tears open on his fire. |

No more than three flashes in any second in any of them (`flashes.py`). The sound was measured, not heard.
