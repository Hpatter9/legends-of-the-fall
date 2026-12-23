# EIDOLON-CALLS 3: three new attacks for Gorm

The owner asked for three new films each for Voltara, Aurelan and Gorm, about 8 seconds, more epic and truer to the element. These are Gorm's. **The owner chose the Hammer Falls:
it is Gorm's call in the game, switched on** (below). The other two stay in `docs/samples/` on this branch.

| film (`gormnew-…`) | seconds | what happens |
| --- | --- | --- |
| `rise` | 8.95 | **The Mountain Stands Up.** Dusk, a camp on a ridge. Birds go up. From the plain, a hand comes out of the hillside, fingers apart, and plants itself; then the other; and the hill gets up, the fire waking in it. The camera climbs through cloud to his face; the eyes open; a held breath; the fist comes down, filling the sky over the men. Ends on his knuckles from edge to edge, fire between them |
| `hammer` | 8.8 | **The Hammer Falls.** A mountain with snow on it. He rises behind it, his face over its peak, and his eyes open; he pulls it up, its roots hanging. He swings it round over a sea of cloud and tears a ring there. A held breath under it: its shadow comes over the men, snow and stones fall from it. It comes down snow first, and the ground comes on at us in a wave of boulders, which fills the picture |
| `close` | 8.9 | **The Earth Closes.** An army files between two cliffs in the mist, and there is a face in the mist. It clears: the cliffs are his hands. A held breath; from among the men, the two walls come in from both sides; from far off, they shut. The air bends, dust runs along the ground, the trees on him are thrown off. Dust, silence; they open, and one green shoot stands in the gap. Ends on two dark walls with a gap of gold between |

## The Hammer Falls, in the game

Gorm is told by it by his entry in `SHADOW_FILMS` (`src/eidolonShadowRules.ts`), as Askel, Nivra and Voltara are by theirs. `src/callFilms/gorm.mp4` (8.8 s, 1.8 MB) and
`gorm-short.mp4` (1.6 s, 0.6 MB: his eyes under it, it comes down, the blow, the whole film's own last pictures) are silent, made by `call.sh`; the page plays its own cues to them.

- **The held breath**, changed as it went in: the mountain hangs over the army from his shoulder, its snow towards us; his arms go back with it by jerks, stones slide off
  his shoulders, and he turns his head and finds us.
- **The landing** (`src/render/blowStone.ts`, `BLOWS.gorm`; 2.28 s, the short call's 1.6). The film's last boulders go on past us (to 300 ms). The mountain comes down among the struck, its
  snow first, their light going as it nears, and lands at 470. One blow: held 90 ms; the ground splits; a ring goes out (`quakeAt`) and throws each tile's slab up, which settles
  (`slabTilt`); the struck are thrown out of it, the nearest highest; the mountain falls to pieces where it stands and its stones roll to a stop (`stoneAt`), low dust and snow over
  them. Then the light and the HUD, and the broken ground closing under the fight. No screen shake.
- **What his strike does** in the sim (`eidolonShapes.ts`): one hit on every foe, harder for those on his line, who are launched for 1.2 s; and the heroes behind a guard and a
  shield. So the landing is one blow and a throw, and the heroes' stone skin shows as the light comes back.
- **Its pieces** are one sheet, `src/art/eidolons/gorm-stones.webp` (1024 x 1408, 180 KB), rendered from the film's own mountain and stones: `node tools/eidolon-shadow/render.mjs
  --film gormnew-sheet --pieces x.png`, then saved as webp at quality 82. Fetched with his films when he is the Eidolon chosen; without it the landing plays with its cracks and the throw.
- **His music alone** is ready as files of its own, its silences in them: `docs/samples/eidolon-calls-3/gorm-music.opus` and `gorm-music-short.opus` (`python3
  tools/eidolon-shadow/sound.py gormnew-hammer --music x.opus`). They are not in the game yet.

Checked in real fights, by his own switch, with `tools/askel-shadow-call/clip.mjs --pick gorm --own --check`: the strike lands on the cut and not before; the short call; a skip; a wave
ended by the strike, its landing still seen whole; less motion (his old call, still); the old call when it is asked for; no tip over it. Also on the orcs, the undead and a boss's wave, at
393x852 and 360x780. Flashes, film to landing: 1 in the worst second. On a throttled machine that draws by software (`eidolon-smooth/measure.mjs`, `eidolon-restage/join.mjs`) his short call's
frames were 79 ms in the middle, Voltara's 86 in the same sitting; no shader is made and his sheet is not handed over during the call. Not measured on a real phone. Clips: `gorm-in-game.mp4`,
`gorm-in-game-short.mp4`.

What is weak: on a crowd standing wide the struck at the edges are thrown half off the screen; the heroes' "Stone skin" words can show dimly under the numbers; the tiles' slabs are grey
stone on every land.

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
- **Dust and cloud** are made of noise (`makeBillows`): small lobes, the edge eaten into rags, lit on the side the sun is on and dark below. Dust (`dust`) is thrown out all at once and
  then slows, streaks and grit going before it. Cloud (`cloud`) is a broad soft layer with a few tall heads.
- **Pushed air** is a bend in the picture (`uRing` in `gl.js`), never a drawn ring.
- **Silence** before each blow is real: `HUSH` empties the mix (rise 6.95 to 7.53 s, hammer 5.72 to 6.43, close 5.12 to 5.84, and again before the shoot).

```bash
python3 tools/eidolon-shadow/prep.py      # once: the land pictures the glass takes its light from, into work/
node tools/eidolon-shadow/render.mjs --film gormnew-rise --still 0.95,2.1,4.3 --cols 3 --w 540 --sheet x.jpg      # gormnew-sheet: the figure alone
node tools/eidolon-shadow/render.mjs --film gormnew-rise --step 2 --out tools/eidolon-shadow/work/rise.mp4       # a rough cut: every other frame
python3 tools/eidolon-shadow/sound.py gormnew-rise tools/eidolon-shadow/work/rise.mp4 rise.mp4
python3 tools/eidolon-shadow/flashes.py rise.mp4
sh tools/eidolon-shadow/gorm3.sh rise 1-rises 8.95       # a film whole, with its sound, its sheet and the flash check
```

Samples: `docs/samples/eidolon-calls-3/`, `gorm-<n>-<name>.mp4`, with its `-sheet.jpg` (the whole film) and `-stills.jpg`; `gorm-titan.jpg` is the figure alone.
