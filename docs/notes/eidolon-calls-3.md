# EIDOLON-CALLS 3: three new attacks for Gorm

The owner asked for three new films each for Voltara, Aurelan and Gorm, about 8 seconds, more epic and truer to the element. These are Gorm's. **Stills only so far**: nothing is
rendered whole, has a sound, or is wired into the game.

| film (`gormnew-…`) | seconds | what happens |
| --- | --- | --- |
| `rise` | 8.8 | **The Mountain Stands Up.** Dusk, a camp on a ridge. Birds go up. The ridge is his back: he gets up, the camp pouring off him. The camera climbs through cloud to his face; the eyes open; a held breath; the fist comes down. Ends on his knuckles from edge to edge, fire in the cracks |
| `hammer` | 8.8 | **The Hammer Falls.** Over the clouds he tears a mountain's peak loose by its root and swings it round. A held breath with it over the army's heads. It lands, and the ground comes on at us in a wave of boulders, which fills the picture |
| `close` | 8.9 | **The Earth Closes.** An army files between two cliffs in the mist, and there is a face in the mist. It clears: the cliffs are his hands. A held breath; he claps them shut. Dust, silence; they open, and one green shoot stands in the gap. Ends on two dark walls with a gap of gold between |

## How he is made

`tools/eidolon-shadow/titan.js`. He is not a cut picture: a skeleton hung with about 200 solid rocks (each a box struck by many planes), drawn in three dimensions with his own
depth, then laid into the paper world as one more sheet with a little light on it (`Stage.lay`). His limbs are built in courses round a heart of fire, which is seen only where two
rocks do not meet. Moss lies where a face looks up; pines, a tower and an arch stand on his shoulders. Hands and feet go where they are told (`bones`), fingers curl. So the camera can
go round him, under him and up to his eyes, a fist can come at the lens, and a boulder that tumbles really turns.

`gormnew.js` holds the films; `gl.js` gives his glass three more windows (`uPal`: 0, the old films', is unchanged).

```bash
python3 tools/eidolon-shadow/prep.py      # once: the land pictures the glass takes its light from, into work/
node tools/eidolon-shadow/render.mjs --film gormnew-rise --still 0.95,2.1,4.3 --cols 3 --w 540 --sheet x.jpg      # gormnew-sheet: the figure alone
```

Stills: `docs/samples/eidolon-calls-3/gorm-*.jpg`.
