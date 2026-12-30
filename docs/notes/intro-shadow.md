# INTRO-SHADOW: the game's intro, the legend as a shadow play

The game's intro (`src/films/intro.mp4`), the owner's choice ("use the shadow play as the new intro"). It took the place of the Blender
intro ([intro-film-v2.md](intro-film-v2.md)), of which the owner had said "boring and flat and pieced together really roughly", "too
much slideshow". So there is no painting under a drifting camera anywhere in it: black paper puppets in front of a wall of stained glass,
lit from behind by a light that moves, every scene turning into the next inside the picture.

- **The film:** 720 x 1280, 30 frames a second, 36.5 s, H.264 yuv420p, AAC, faststart, 6.2 MB (the old one was 6.36 MB).
- **Made by** `sh tools/intro-shadow/make.sh`; **checked by** `node tools/intro-shadow/check.mjs`.

## In the game

**Where it plays:** as the old one did (FILM-WIRE-2, [film-wire-2.md](film-wire-2.md)): on a brand-new save, after the title card's Begin
(a tap, so it plays with sound), before the king's pick, once; since the Fall opens the game, after that battle (INTRO-AFTER, [the-fall.md](the-fall.md)), out of the dark and not off the title's painting (`introFilm`, `Meta.films`). With reduced motion the card "The story so far"
offers it with Watch. Nothing else in the game shows the intro, so there is no other place to watch it again. It keeps the old film's name
in the save, so a save that saw that one is not shown this one, and a save that has its king never comes to it.

**The player** (`src/eidolonFilm.ts`), changed for every film:
- **Sound:** as loud as the sound switch and the Music slider say (`filmLevel`); it used to play at full whatever they said. A film is one
  track led by its music, so the Effects slider does not touch it. Safari on an iPhone does not let a page set a video's volume, so
  there the slider's Off and the sound switch count and the steps between do not.
- **A phone that refuses sound** before a tap plays it without, says "Tap for sound" at the top left, and a tap brings it. The video is
  loaded within Begin's own tap, which is what Safari asks for.
- **Put away and back:** the film and its deadline wait, and go on from there.
- **Never a blank wait:** a film with no first frame in 4 s, or one that begins and stands still for 4 s, is given up on. Until the first
  frame the intro shows the title's own painting (`still`), with Skip up and answering from the first moment. The film is fetched while the
  title is read (`warmIntro`, behind the game's own loading), so on a slow connection it is usually in by Begin; if not, the 4 s hold and
  the player goes on. An intro given up on counts as seen, as before (it is marked as it starts), and is not played next time.
- **The hand-over** (the intro alone): the king's pick is raised whole under the film's last picture (`#kingPick` no longer fades in, which
  let the loading screen show through), and the picture fades off it in a third of a second, taps going to the pick at once.
- **Skip**, Back and Escape end it at once, the sound fading over 0.2 s (not on an iPhone, where it stops, the page's volume being ignored).
- As before: a film that is missing or broken goes on at once; the game's
  own sound is stopped under it; the service worker keeps it for offline play.

**On the phone:** a phone crops up to 72 px a side of the 720 (at 412 x 915). Every caption, eye, face and the title is inside x 85 to 635
and clear of Skip.

## The beat sheet

| Time | What is seen | How it becomes the next |
|---|---|---|
| 0.0 to 4.6 | Dark glass. A flame catches behind it and its light spreads pane by pane: the realm, gold, green and blue, the keep small on its rock, villages and a mill along the horizon, a flight of birds. Cut into the stage's front: **Once, the realm was whole.** | The light itself turns red. |
| 4.6 to 10.4 | The villages catch, right to left, with embers and thin plumes of smoke the glass shows through; the host marches along the horizon and behind the keep's rock, never before its towers: files of spearmen with banners, and between them, one at a time with sky round each, a minotaur, a werewolf and an orc brute; a siege tower rolls by far behind in the haze. Pane by pane the glass goes from the realm's colours to fire, then dark and cracked from the top down. **Then the nine armies came.** | The host never stops marching; the spears of the nearest rank rise at the frame's foot. |
| 10.4 to 16.4 | Three warlords heave up behind the keep, standing to the ground with the fire's glow climbing their legs, one after another: the Demon Lord (his wings open, eyes of ember), the Minotaur (his axe swings up to his shoulder, eyes of green), and behind and above them the Lich King, a red shadow in the smoke with eyes and a staff of cold blue. **One keep still stood.** | The Lich King's cloak falls across the frame, ragged hem first. |
| 16.4 to 22.5 | The cloak is the night: blue glass with stars for panes, the keep's whole outline, one lit window in its highest tower. We go in to it: the old king's shadow on amber glass, crowned, standing at a lectern by a candle. He bows his head and writes, a quill in his hand; presses the seal, the only red in the frame. He straightens, throws up his hand, and ravens burst out at us as the camera falls back into the night. **Its old king sent one last plea...** | A raven's wing wipes the frame. |
| 22.5 to 29.2 | Four lands, a pane of glass each, a wing between them, on the music's beat: snow (the Harpooner), desert (the Wizard), forest (the Archer), sea (the Sea Reaver). In each a raven crosses, the hero looks up after it from a crouch and rises, weapon lifting. **...to every land.** | A wing. |
| 29.2 to 32.5 | A ridge at dawn. The sun that rises behind it is a rose window; the five come up over the crest (the Banneret in the middle, her banner flying) and raise their weapons as colour floods back into the glass. **And legends answered.** | We go into the sun until its gold hub fills the frame. |
| 32.5 to 36.5 | We come back out of the hub: it is the rose of a great window, the keep's outline before it, and cut out of the dark under it the name, **LEGENDS OF THE LAST KEEP**, with the five as figures of light. Held about 2.5 s. | |

Six lines and the name, each on a plane of its own over everything else (`LEGEND` in `film.js`, `uWords` in `gl.js`), so no paper, wipe or change of scene covers it, lit one
letter after another, and set on the screen at one height and size whatever the camera does. None is laid over the picture as a subtitle. 

## The art, all the game's own

No new painting. Every figure is the outline of a painting or sheet the game already has, cut by `tools/intro-shadow/prep.py` (the alpha
smoothed until it reads as cut paper):

| In the film | From |
|---|---|
| The Lich King, the Demon Lord, the Minotaur | `src/art/cine/foe-lichKing.webp`, `foe-demonLord.webp`, `foe-minotaurChampion.webp` |
| The Harpooner, Wizard, Archer, Sea Reaver, Banneret | `src/art/heroes/<id>-portrait.webp` |
| The old king (his cloak and open hand; the head is a profile drawn for the window, crown, nose and beard) | `src/art/cine/ruler-iron_stag.webp`, jointed at the neck and the shoulder (the director's call: an outline has no colours, so the painting whose colours are wrong may lend its shape) |
| The keep | the war table's keep, `src/art/war-table/keep-5.webp` |
| The marching host | walk cycles from `src/art/units/hires/`: the skeleton spearman, the minotaur champion, the black werewolf, the orc brute (and the orc grunt for the nearest soft heads) |
| The ship on the sea pane | `art-source/ult-showcase/dread-pirate-ghost-ship.png` |
| The glass's colours | the land paintings `src/art/cine/land-*.webp`: plains (the realm), volcano (the fire), graveyard (the night), snow, desert, forest, oasis (the sea), and desert again for the dawn |
| Drawn in code | the ravens (jointed wings), the land's shapes (hills, pines, palms, waves), smoke, banners, siege towers, the lectern |

**The puppets** (`puppet.js`): each painted figure is split at its joints by hand (`RIGS`): head, weapon arm, wings, cloth. A part is the
outline inside a polygon plus a disc at its pivot, the body the outline without the polygon but with the disc, so a part turns on its
joint and the black stays whole. Cloth parts (the Banneret's banner, the Archer's hair, the Wizard's robe) are drawn in strips, each a
little later than the last, so they wave from where they are held. Poses have weight: the warlords come up in two heaves with their
heads bowed and lifting last; a hero rises with an overshoot, then the weapon follows.

**The glass** (`gl.js`, a fragment shader): irregular leaded panes (a Voronoi pattern with true lead width, saddle bars across), one flat
jewel colour a pane taken from the land painting behind it, streaks and seeds in the glass, thicker and darker towards the lead. It is
lit from behind by a light with a place: the panes near it burn, and it breathes slowly (never faster than about 0.7 Hz). Panes can be
unlit until the light reaches them, change painting one pane at a time, and die: dark, cold and cracked. The night's stars are single
pale panes. The king's lancet is amber quarries on the diamond; the rose is foiled rings round a hub.

**The air** (`gl.js`, the second shader): the far plane of paper is hazed in the light rather than black (the Lich King, distant
hills); light spills round the black paper's edges, through dust, and in shafts from the light through whatever the paper leaves open;
the nearest plane is large and soft. Slits of colour (eyes, the seal, a staff's flame) burn over the black. A little grain and a dither
keep the dark gradients from banding after encoding.

## The sound

The game's own music and cues as one arc (`tools/intro-shadow/sound.py`): `solemn` under the realm; `villain` from the first fire to the
cloak; one held breath at the letter (`camp`, the theme as a music box, very low, with a candle, a quill and the seal's press); then
`victory`, the theme's hook, from the first land, laid so three of its beats fall on each land's pane and its last chord on the title.
Cues: a blow and a rumble for each warlord, wings and a great horn for the ravens, a wing between the lands. Measured: -23 LUFS
integrated, near the camp's music after it (about -25; the game's other films are at -18 to -21).

I cannot hear sound: the mix was placed by the tracks' written tempos and measured levels, not by ear. It needs a listen.

## Rendering it again

```bash
npm install                       # the game's fonts
sh tools/intro-shadow/make.sh     # about ten minutes: prep, two renders side by side, the encode, the sound, the sheet
```

- `prep.py` cuts the paper and saves the glass's colours into `tools/intro-shadow/work/` (ignored by git).
- `film.html` + `film.js` + `gl.js` + `puppet.js`: the film as a page (how a puppet turns is the shared kit's, `tools/shadow-play/`). `FILM.frame(t)` draws the frame at `t` seconds and returns it;
  nothing reads a clock, so it renders the same every time.
- `node tools/shadow-play/render.mjs tools/intro-shadow` steps the page in the installed Chromium and pipes the frames to ffmpeg (`--from`,
  `--to`; `--still 12.5,14` writes those frames to `work/stills/`).
- `sound.py` builds the mix and muxes it.
- The scenes' times are `T` at the top of `film.js`, and again in `sound.py`; change both together.

## What is still weak, honestly

- **The sound is unheard.** I cannot hear; the mix is placed by tempo and measured for level. The joins between the four pieces of music
  (5 s, 16.5 s, 22.5 s) and the weight of each cue need a listen.
- **The king is a head and shoulders.** His head is a profile now, but his cloak, cut from a painting of him facing us, still fills the
  window's lower left as one black mass.
- **The Lich King is dark, not black.** His head and staff stand dark against the fire; his robe pales towards the ground (`uFarDark`),
  so that the keep reads in front of him.
- **The Demon Lord and the Minotaur are cut by the frame's sides,** so that the Lich King and the keep have the middle to themselves:
  on a phone, which crops a little more, each keeps its head, eyes and inner wing or axe.
- **The marching host is four walk cycles, not nine armies.** Spearmen make up most of it, with one minotaur, werewolf and orc brute; a
  beast's outline joins the keep's rock for a moment as it goes behind it.
- **The smoke is slight.** Solid paper smoke read as rocks, so it is now thin, soft, see-through plumes and embers: easy to miss.
- **Each hero has under two seconds,** and a painted portrait can only do so much as a puppet: a crouch, a look up, a rise with an
  overshoot, the weapon lifting, hair, robe or banner moving. No walk, no attack. The Sea Reaver's anchor barely moves.
- **The five on the ridge stand close,** overlapping below the shoulders; the heads, weapons and banner read, the bodies make one mass.
  Their raise of weapons is small.
- **The ridge's first half second is dim,** before the rose sun is up, and the forest pane is framed by more black (a trunk, far
  trees) than the other three.
- **A few frames of near black** as the cloak, and each wing, crosses: the frame is black for one frame between the lands, and for up to five (0.17 s) at the cloak.
- **The keep's rock is a plain mound,** and the land's shapes (hills, pines, palms, waves, the lectern) are drawn in code: simple.
- **The glass is one pattern.** Every scene's panes are the same irregular leading at different sizes; only the king's lancet and the
  rose are designed windows. No tracery, no figures in the glass.
- The film is 36.5 s, half a second over the 28 to 36 asked for, so that the victory theme's last chord lands on the title.

## Traps

- **Black on black vanishes.** Check every new figure against what is behind it: the Lich King is on the hazed `far` plane, the other two
  warlords on the `back` plane with a glow climbing them, the march goes behind the keep's rock.
- **Do not fade a plane by its alpha:** the glass's pattern shows through the figure. Use the back plane's glow (`uFog`) or the far plane's tint.
- **Captions** are on a plane of their own over everything, by the film's clock (`LEGEND`); nothing in a scene can cover them.
- **A phone crops 72 px a side:** keep faces, eyes and words inside x 85 to 635.
- **Grain costs bitrate** (0.022 now), and a page that is rendering keeps the `film.js` it loaded: stop it before rendering again.

## With more time, or with new art

- **A listen, and a sound pass** by someone who can hear it; perhaps one bell for the seal and a held silence before the ravens.
- **Painted cut-outs made for this** would lift it most: the old king in profile, standing and bowed over a letter, split at the joints; each hero in a side-on action pose
  with the weapon clear of the body; the three warlords with wings and arms spread; a raven sheet; the keep in true elevation.
- **Jointed legs and a real walk** for the heroes, so the five can stride up the ridge instead of rising behind it.
- **Designed windows:** gothic tracery round each land's pane, and the lands' own scenes leaded as pictures rather than taken a pane
  at a time from the paintings.
- **Nine armies in full:** the beast, yokai, infernal and wildwood sheets too, each army its own rank and banner.
- A 1080 x 1920 cut for the store listing: the page is resolution-free, only the canvas size and the layers change.
