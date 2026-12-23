# Vaelkhar's three attack films

Three films for the owner to choose between, 9 s each, 720 x 1280. Films only: nothing is wired in or switched on.

- `vael-1`, The Last Night: he lies round the moon, tightens till it goes out, comes down over us and breathes a flood of dark. One lamp, two eyes, the jaws.
- `vael-2`, The Broken Window: he rears up behind the window, breaks it and comes through; the army goes past him into the dark; the glass mends with them in it.
- `vael-3`, The King of Shadows: the men's shadows leave their feet, run together and climb; he rises from them, bows to one man, and his wings close.

The finished films and stills are in `docs/samples/eidolon-calls-3/` on the branch.

## The beast

`tools/shadow-play/dragon/body.js` builds him afresh for every frame as a solid on a skeleton, and draws him with his own depth. `beast(pose)` takes his
spine (ten points, head to tail), which way his back faces, his look, jaw, breath, wings and legs. `broad` gives him the wide chest for the shots where he
faces us; `yaw` turns a pose. `camera`, `render` and `lay` put him into the paper world as one more sheet. `fangs` and `gates` are his teeth and his wings
filling a picture by themselves.

`dragon/world.js` has what stands round him: water that gives him back, dark that runs together (`goo`), smoke (`puff`), thick glass (`slab`) and men with
light on their edges (`rimMan`). `films/vael-poses` shows him in six poses. `dragon/dragon.js` and `prep.py` are the older cut-out dragon; these films no
longer draw it.

The shared glass has one new setting, `uBow` (the window pushed out towards us), off unless a film asks for it. Two frames each of `orcs-warlord` and `witch`
were drawn with and without it and are the same to the pixel.

## To make them

`python3 tools/shadow-play/make.py film vael-1` (then `vael-2`, `vael-3`); `make.py look vael-1 2.8,3.6` for stills;
`python3 tools/eidolon-shadow/flashes.py <film>` for the flash check (at most 3 in any second).

## The King of Shadows, taken further (`films/vael-king`, 10 s)

The owner liked the idea behind the third film, so it was taken on by itself; `vael-1`, `vael-2` and `vael-3` stay as they were. The shadows wake within half a
second and run to one place; a claw takes hold; hundreds of shadow men climb over one another into him (`beast`'s `anchors`, `crowd`, `figure`), and a line of fire
climbs him and leaves him solid (`gate`); the window turns to night pane by pane (`uNight`, off unless asked for); the shadows kneel; the bow, by night, to a man
with a lamp whose own shadow kneels; the breath, that takes the men and leaves their shadows, and then those; the wings.

### The landing (built, off)

`src/render/blowShadow.ts`, the element `shadow`, with its `BlowSpec` (`vaelkhar`) and its own times (`SHADOW`, `riseFrame`, `meeting`) in `src/eidolonBlowRules.ts`.
Nothing plays it until `vaelkhar` has an entry in `SHADOW_FILMS` (`src/eidolonShadowRules.ts`), which waits on the owner; a test says so and changes with that yes.
About 2.2 s; times from the strike:

- 0 to 350 ms: the film ends on the shut wings; they part down the middle, and the board is behind them, dark, the camera close on the foes struck.
- 350 to 800: each foe's own shadow, a flat black copy of the frame it is standing in, stretches over the tiles to the middle of them.
- 800 to 1150: where they meet they rise as his head and two wings over the foes, black, with his eyes and seams alight.
- 1150 to 1250: a held breath.
- 1250: jaws and wings close. The hit, the foes black for a beat, the numbers.
- 1250 to 1700: he comes apart into shadows, and each runs back to its owner; a fallen foe's does not find one, and sinks into the tiles.
- to 2200: the light and the HUD come back; the tiles keep a dark stain that fades.

His head and wings are a strip of sixteen frames drawn once by the film's own beast (`python3 tools/shadow-play/dragon/strike.py` writes
`src/art/eidolons/fx/vaelkhar-rise.webp`), so the phone draws pictures and no solid. A foe standing in the middle, or alone, has its shadow come towards us.

Foes who stand out past his wings (`outliers`: farther from the meeting than about a quarter of his width, the farthest three, none the camera has lost) each have a
thin arm of shadow come out from under his wing as it falls, its talons shut as the hit lands, and drawn back into him as he comes apart (`CLAW`).

### The short call's cut (`films/vael-king-short`, 1.6 s)

The crown lights in the dark, the eyes open, the jaws open on the violet fire; then the long film's own wings close (its scenes, faster), so the landing opens from the
same picture. Its scenes are at the foot of `films/vael-king/film.js`.

### The music by itself

`python3 make.py stem <film>` writes `music.opus` beside a film: its music alone, as loud as it lies in the finished film, with none of the cues, for a page that plays
the cues itself. `films/vael-king/music.opus` and `films/vael-king-short/music.opus` are made; nothing in the game plays or ships them yet.

To see it in a fight under a film not yet chosen: `npm run web`, then
`node tools/eidolon-restage/film.mjs --pick vaelkhar --film docs/samples/eidolon-calls-3/vaelkhar-king.mp4 --out <file.mp4>`; what it costs on a throttled page:
`node tools/eidolon-restage/join.mjs --pick vaelkhar --film <the same> --runs 3`.

## Three in his own glass (`tools/eidolon-shadow/vaelcall.js`; rough cuts, one to be chosen)

The owner, of all the films above: "I think we've gone too far away from the original eidolon stained glass theme." So the Shadow Hunt below is off again, and these are made from his
quest films' own code (`vaelkhar.js`: the diamond net, his cut head, his wings, his ring of fire): pale clear quarries, everything before them flat black paper, yellow eyes, and violet for his
fire alone. The host is the undead's, cut from its battle sheets (`prep_call.py`). `python3 tools/eidolon-shadow/vaelcall.py [hunt|king|last]` renders them, with their sound, into
`docs/samples/eidolon-calls-3/vaelkhar-glass-*.mp4`; `vaelkhar-glass-keys.jpg` has a still of each beside a frame of `vaelkhar-part`.

- **The Shadow Hunt** (`hunt`, 10 s): it opens on the first pane going out, from the top; two eyes behind the net; its leading comes down as hooked chains, into the men's shadows first; the window folds shut
  on one lit pane, and they with it.
- **The King of Shadows** (`king`, 9.6 s): a host goes by a row of windows, its shadows over it on the glass; the shadows stop, and the men do not; they get up as him; his jaws shut, and the
  men drop.
- **The Last Window** (`last`, 9.8 s): a wing goes by outside and the windows go out behind it; one eye fills the last; violet fire takes it pane by pane, and breaks it in; the host is left
  as shadows burnt on the far wall.

The glass has a few more settings for these (`GLASSES.vaelcall`, made from his by substitution, so his films are as they were). No landing until one is chosen.

## The Shadow Hunt (`films/vael-hunt`, 9.5 s, a rough cut)

The owner's choice after these: his call as the game has it today (EIDOLON-EPIC 3 and 4, `docs/notes/eidolon-epic.md`), told as a film. The King of Shadows is kept, off:
his switch is one commit, made and taken straight back (revert the taking back to switch him on). Beats, in seconds:

- 0 to 1.5: a host with torches; the lights go out from the back to the front, till five men stand in rings of light. The window darkens behind something.
- 1.55: two eyes open in it. No body is shown: `beast` is drawn unlit, as a hole in the glass, and the eyes are `dragon/eye.js` (a shader of their own).
- 2.8 to 4.2: hooked chains (`dragon/chain.js`: `shot` is the call's own `chainReach`, faster) spring, bite, hang and snap taut, on one man, on two, and one over the lens.
- 4.2 to 6: every chain, all to him; they glow from his end; his eyes narrow; from 5.45 nothing moves and nothing sounds.
- 6 to 7.34: the men go down through starlit tears, one of them seen close; then light, ground and glass (`uPull`, off unless asked for) are drawn in to a point.
- 7.34 to 9.5: black; the tears close one by one; the eyes come up to us; his name; they shut.

The close shots are a jointed soldier (`dragon/soldier.js`): each plate has its own edge of light, from above and from the pool. The panes come out of their lead and go in with the
rest (`panes`); the point of light is held a quarter of a second in silence before the ring closes. The short cut, `films/vael-hunt-short` (1.8 s), is the same scenes: his
eyes, the chains on one man, and all of it drawn in.

### Its landing (`src/render/blowHunt.ts`, the element `hunt`, `BLOWS.vaelkhar`, `HUNT`)

About 2.3 s, on the sim's own two hits (`SHAPE.DRAG` at the strike, `SHAPE.SPIT` as the living land). Out of the film's black his eyes open over the far edge, the whole width of
the screen, with only a horned dark round them. His chains are in the foes already: one each from him, two from the ground (the saver keeps two in all); they burn from his end and
snap taut at 400 ms; a held breath at 600; all of it is drawn in, and each foe goes down through a starlit tear under its feet (the present call's own `TEAR`, on the tiles; `sunk` cuts
the body at the ground); a ring closes on the point at 1020, and the numbers are read; the living are spat out and land at 1560, on the second hit; the tears seal.

The King of Shadows' landing is `BLOWS.vaelkharKing`, played by nothing. If the owner says yes to the Shadow Hunt, `blowShadow.ts` and `src/art/eidolons/fx/vaelkhar-rise.webp` can go
out of the game with it.
