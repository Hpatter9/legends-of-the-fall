# SHADOW-PLAY: how the game's films are made

Every cinematic is a shadow play: black paper puppets, cut from the game's own paintings, before a wall of stained glass lit from behind. A film
is **one folder** in `films/`: `film.js` (the play) and `film.json` (its figures, lands, music, cues). Everything else is here and shared.

| File | What |
|---|---|
| `engine.js` | the stage: planes, camera, easing, small paper and light (trees, fire, banners, hair, ice, shards, breath), captions, nameplates, `play()` |
| `glass.js` | the three shaders: the glass, the air (light, haze, weather, clear stuff), the page (kicks, a turned leaf, shut boards, a gust, a fade; the lens) |
| `puppet.js` | joints and cloth: `buildRig`, `drawPuppet`, `drawFrame` (a walk cut from a battle sheet), `at` (a point of a part, on the canvas) |
| `render.mjs` | steps a film's page in Chromium and pipes the frames to ffmpeg |
| `make.py` | the commands |
| `films/swatches` | every glass pattern, growth and weather by number, for choosing |
| `films/witch` | the Frost Witch: the fullest example (close profile, puppets that act, walks, ice, the book's page) |

The intro (`tools/intro-shadow/`) came first and keeps its own glass and play; it uses the kit's joints and `render.mjs`.

## Making one

```bash
npm install                                                   # once: the fonts
python3 tools/shadow-play/make.py cut  orcs-warlord           # after adding a figure to film.json
python3 tools/shadow-play/make.py look orcs-warlord 1,2.5,4   # stills, 10 s: films/orcs-warlord/work/stills/sheet.jpg
python3 tools/shadow-play/make.py run  orcs-warlord           # the whole film at 6 frames a second, a minute: work/run.jpg
python3 tools/shadow-play/make.py film orcs-warlord           # finished (about 20 s a second of film): src/films/<name>.mp4 and a contact sheet
python3 tools/shadow-play/make.py sound orcs-warlord          # the sound again, the picture as it is
python3 tools/shadow-play/make.py mend  orcs-warlord 3.5 5    # only those seconds drawn again, set into the finished film
```

1. **Read** what the present film or scene tells, where it plays (`src/storyFilmRules.ts`), the character's own words.
2. **Choose a look nobody has** (the table below): pattern, palette, weather, a kind of movement, one surprise.
3. **Cut and joint the figures.** Lay a grid over the painting to read the joints. `film.json`: `"orc": ["src/art/cine/foe-orcWarlord.webp", 1, 3]`
   (file, scale, blur in px: 2 to 4 for a 1024 px painting). `film.js`: `{ foot: [x, y], parts: { arm: { poly: [...], pivot: [x, y], r: 60 } } }`,
   all in the painting's own pixels. `r` keeps a disc of black at the joint; `keep: true, wave: {...}` makes the part cloth that hangs and
   waves; `drawn: { head: 'M ...' }` puts a drawn outline in a part's place (a profile, where the painting looks at us).
4. **Write the scenes**: `fn(t, G, A)` draws on the planes (`far`, `behind`, `mid`, `clear`, `nearRaw`, `glow`) and sets the glass (`G`) and the air
   (`A`); `glass()` and `air()` in `engine.js` list every setting. `before(t, P)` draws what stands before the picture and works the page.
5. **Look** at stills, then `run`, then `film`; then the finished film at full size from first to last.
6. **Sound**: `music: [file, from, at, length, volume, fade in, fade out]`, `cues: [at, cue, volume, speed]`. `make.py` sets every film to -23 LUFS.

`kbps` in `film.json` is the picture's rate: 1150 is about 2.3 MB for 15 s. `"sample": "docs/samples/..."` keeps a film out of `src/films/`.

## The rules of the house

- 720 x 1280, 30 frames a second. A phone crops up to 72 px a side: **faces, hands, eyes and words inside x 85 to 635**.
- Captions are short, at the foot, whole from their last letter till they leave (`captions`, two lines at most, about 22 letters a line).
- Nothing held still for more than a second; no two films open the same way; the magic, or the one thing that matters, is the brightest colour.
- The figure is the character's own painting, never a stock silhouette.
- Credits: `credits-map.json` and CREDITS.md cover `src/films/*.mp4`; a new source (a pack, a track) needs its own words there.

## Lessons

- **`ember`, `mist` and `fire` take places on the screen** (`toScreen(cam, ...)`, `at(m.part, ...)`); `light` takes one in the scene. The wrong one is right
  until the camera moves.
- **Look for the holes**: a bright slit at a shoulder or a waist as a part turns. `patch` closes it.
- **Black on black vanishes.** Before a big black figure put the other on `far` (hazed), on `behind` with a glow climbing it (`uFog`), or leave
  glass between them. Most faults of the first drafts were this one.
- **A painting that looks at us has no face as a shadow.** Draw a profile for whoever is seen close: brow, nose, lips, chin, and one thing that
  is theirs (a tusk, glasses, a crown).
- **An arm must leave the outline** to act: move it out with `dx`, `dy` as it turns, or it disappears against the body.
- **Weight:** draw back before a blow, go past the mark and settle (`back`), let cloth and hair arrive late. A shake (`P.uKick`) on what lands.
- **Change the scene inside the picture**: a gust, a cloak, a burst, a page. A plain cut looks like a fault.
- **Do not fade a figure by its alpha**: the leading shows through it. Change its plane's tint.
- **Light is the subject**: put `uLight` where the eye should go; too much of it and glowing lines burn out to white.
- **Cloth drawn small** shows stripes: give its `wave` `step: 6, lap: 9`.
- **Hold back on detail in the dark**: grain and snow over black cost bitrate and read as dirt.
- **A hole where a limb was**: a part cut out of the body leaves light in it; the rig's `patch` (a path) puts the black back.
- **A sun or a moon** is the glass's `uDisc` (`[x, y, r, brightness]`, `uDiscCol`); `uRipple` (`[x, y, r, strength]`) is a ring running out over it.
- Do not run two renders of one film at once: they share its `work/`. A page keeps the `film.js` it loaded.

## Looks taken (add yours before you start)

| Film | Glass | Colours | Weather | Moves | Its surprise |
|---|---|---|---|---|---|
| intro | plain shards | gold, then fire, then every land | dust | wings and cloaks wipe | the sun is a rose window |
| witch | cut ice, tall | blue, violet, white | snow | frost grows, ice breaks | the picture is a page of her book |
| orcs-warlord | 5 a web, as a drum's laced skin | blood, soot | embers | to a drum's beat | the drum's skin is the sun |
| undead-warlord | 1 tall diamonds | grave green to ice | rain that turns to snow | things rise | the dead stand up in the reflection first; their king hangs under the ice |
| beasts-warlord | 3 scales | harvest gold | leaves | a charge, never stopping | the hill is his back, the ruin his crown |
| wildwood-warlord | 0 leaded leaves, warped | moss, sap | fireflies | growth, a turning over | the roots are his antlers, upside down |
| labyrinth-warlord | 6 a maze | sandstone, torchlight | dust | walls slide; a doll's house | its stones make his face |
| ogres-warlord | 2 courses of boulders | slate, firelight | snow | footfalls | he drinks the watch's supper; the wall he breaks is the window |
| yokai-warlord | 3 waves (ringed) | indigo, vermilion | petals | a procession, sideways | it is all on his fan |
| infernal-warlord | 0 as flame | sulphur, crimson; first a parchment | sparks | wings, a wheel of imps | the picture is the contract, and burns |
| golems-warlord | 4 hexagons | brass, molten | sparks | machinery | he is assembled before us; the light is the hammer's |
| `<army>-fall` | its warlord's | its warlord's, turning to day | its warlord's | he falls | see `docs/notes/shadow-play.md` |
| keep-grows-1 to 5 | 1 squares; 5 a sunburst; 0 leaded; 4 frosted; 1 tall, with stars | spring; summer; autumn; winter; night | petals; none; leaves; snow; fireflies | building, five ways | the sun stays in the rose window; the keep is a pop-up; a star is its spire |
| the-long-road | every land's in turn | every land's | every land's | a walk that never stops | the road is the lead in the glass |
| the-ending | 0; nine lights; 5; 5; 5 | dawn; the ruler's own | sparks, fireflies | lights going out, bells | the sun is a window, seen from inside |
| king-gilded_necromancer | 2 courses, in a barrow | grave green, gold | dust, eyes | a descent, a roll called | the lights in the dark are the men |
| king-rose_duchess | 6 a maze | grey, and one red | petals | walls shut and open | the red runs through the window |
| call-duchess, call-duchess-short | 0 long, leaning shards | dusk plum, heather, one hearth | fireflies, wind in the heather | what was lost is hung on a horn, and lit; a held breath; a charge, beside us and then at us | the dark behind the goat is her |
| king-storm_corsair | 3 scales | storm teal; moor, snow, fire; morning | rain, snow | a coin turning | the moon is the coin |
| king-moon_oracle | 5 an astrolabe | lilac, foxfire, black, dawn | motes | rings turning, lines drawn | the stars draw the dream, and are wrong |
| vael-1 | 0 leaded night | indigo; one lamp | stars, smoke | a coil, a swoop over us, jaws | what lies round the moon is him |
| vael-2 | 5 a rose window | noon colours, then violet | shards | glass bows, breaks and mends | the window is his eye |
| vael-hunt | 5 a web at night | violet, black; torchlight at first | none | lights out, chains, everything drawn in | only his eyes are ever seen |
| vael-3 | 1 tall courses | low sun, red and amber | sparks | shadows run, ropes climb, a bow | he is made of the men's shadows |
