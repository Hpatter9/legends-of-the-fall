# EIDOLON-CALLS 3: three new attacks for Gorm

The owner asked for three new films each for Voltara, Aurelan and Gorm, about 8 seconds, more epic and truer to the element. These are Gorm's. **Rough cuts and stills only so
far** (half size, 12 frames a second, sound sketched in), waiting for a word before the full renders. Nothing is wired into the game or switched on.

| film (`gormnew-…`) | seconds | what happens |
| --- | --- | --- |
| `rise` | 8.8 | **The Mountain Stands Up.** Dusk, a camp on a ridge. Birds go up. From the plain, a hand comes out of the hillside and plants itself; then the other; and the hill, camp and all, gets up. The camera climbs through cloud to his face; the eyes open; a held breath; the fist comes down. Ends on his knuckles from edge to edge, fire in the cracks |
| `hammer` | 8.8 | **The Hammer Falls.** A mountain with snow on it. He rises behind it, larger than it is, and pulls the top off, its roots hanging. He swings it round over a sea of cloud and it tears a ring there. A held breath with it over the army's heads. It lands, and the ground comes on at us in a wave of boulders, which fills the picture |
| `close` | 8.9 | **The Earth Closes.** An army files between two cliffs in the mist, and there is a face in the mist. It clears: the cliffs are his hands. A held breath; he claps them shut. Dust, silence; they open, and one green shoot stands in the gap. Ends on two dark walls with a gap of gold between |

## How he is made

`tools/eidolon-shadow/titan.js`. He is not a cut picture: a skeleton hung with about 200 solid rocks (each a box struck by many planes), drawn in three dimensions with his own
depth, then laid into the paper world as one more sheet with a little light on it (`Stage.lay`). His limbs are built in courses round a heart of fire, which is seen only where two
rocks do not meet. Moss lies where a face looks up; pines, a tower and an arch stand on his shoulders. Hands and feet go where they are told (`bones`), fingers curl. So the camera can
go round him, under him and up to his eyes, a fist can come at the lens, and a boulder that tumbles really turns.

`gormnew.js` holds the films, `sound_gormnew.py` their sound. The rules they keep (the director's, after the first stills):

- **His size.** He seldom fits in the frame. The camera stands where a soldier stands, spears near us and large; cloud and birds go across his chest; he is paler with height
  (`uHigh`). Nothing of his moves fast but the blow.
- **The window** (`gl.js`, the glass `titan`) is a sky, never a wall of blocks: tall panes, thin leads, with a sun, weather and mountains leaded into them, soft with haze (`uPal`: dusk,
  cold, green). The old Gorm films keep their own glass, `gorm`, as it was.
- **Fire** is only seen deep between stones. The cracks on a stone are cut into it, with depth.
- **Dust and cloud** are many lit rounds laid over one another (`billow`, `dust`, `cloud`, `rags`), rolling out along the ground with grit in them.
- **Silence** before each blow is real: `HUSH` empties the mix (rise 6.95 to 7.53 s, hammer 5.72 to 6.43, close 5.12 to 5.96, and again before the shoot).

```bash
python3 tools/eidolon-shadow/prep.py      # once: the land pictures the glass takes its light from, into work/
node tools/eidolon-shadow/render.mjs --film gormnew-rise --still 0.95,2.1,4.3 --cols 3 --w 540 --sheet x.jpg      # gormnew-sheet: the figure alone
node tools/eidolon-shadow/render.mjs --film gormnew-rise --step 2 --out tools/eidolon-shadow/work/rise.mp4       # a rough cut: every other frame
python3 tools/eidolon-shadow/sound.py gormnew-rise tools/eidolon-shadow/work/rise.mp4 rise.mp4
python3 tools/eidolon-shadow/flashes.py rise.mp4
```

Samples: `docs/samples/eidolon-calls-3/`, `gorm-<n>-<name>-stills.jpg` and `-rough.mp4`.
