# EIDOLON-RESTAGE: the blow a call's film comes back to (Askel and Nivra, on trial)

The owner: "what can we do for the eidolon summon and attack animations? i feel like it needs improved." Three stagings were filmed. The owner
chose the third, the attack as a shadow-play film (`askel-shadow-call.md`), and this branch's blow on the board as what the film comes back
to. The other two, a restaged call and a stained-glass entrance, are in this branch's history (5937eb0e) and no longer in the code.

**On since 0.809.0** (the owner's word): one switch, `CALL_STYLE` in `src/eidolonShadowRules.ts`, is `'film'`; `'now'` is the old calls. An Eidolon with no entry in `SHADOW_FILMS` keeps its old call.

Clips in `docs/samples/eidolon-restage/`, each with a sheet: `askel-wolves.mp4` (his film and its blow, on the Beasts' wolves), `film.mp4` (the same on
the orcs, spread wide), `film-short.mp4`, `nivra.mp4`, `nivra-short.mp4`, and `today.mp4` for the call as it is.

## Two landings (`BLOWS` in `src/eidolonBlowRules.ts`; ms from the strike, which lands on the cut)

| ms | Askel, fire |
| --- | --- |
| 0 to 320 | **The film's own last picture**, still going left to right, tears open from the left, its torn edge burning. Behind it the board is dark, the camera already close on the foes struck |
| 330 to 500 | a held beat: the foes in the air, black with the fire's light along them, over the river still pouring from edge to edge |
| 500 to 1160 | they are thrown along it, never out of the picture; its root leaves the left edge and its end goes off the right |
| 700 on | each foe's number slams down as the fire leaves it, large, none on another |
| 1160 to 1720 | dark, the ground burning, the scorch glowing, embers |
| 1720 to 2200 | the camera goes back to the fight's frame, the light and the HUD come back; the fight runs again |

| ms | Nivra, ice |
| --- | --- |
| 0 to 520 | **The film's own last picture**, a sheet of ice, comes apart along its own cracks (`src/render/iceSlabs.ts`, measured from the film) and falls away in slabs |
| to 900 | behind it the board is blue, and the foes stand white in blocks of ice. Nothing moves: the held breath |
| 700 to 1080 | the cracks run over the ground from one to the next, and up the blocks |
| 1080 | her second hit, as the sim deals it: every block bursts at once |
| 1200 on | the numbers, after |
| 1780 to 2240 | back to the fight, frost on the tiles, melting |

## Aurelan's and Voltara's, in the game

An Eidolon with no film in `SHADOW_FILMS` keeps today's call. Voltara's landing is unchanged from how it was built: it opens the film's own last picture, so its lines meet.

- **Aurelan, light** (`render/blowDawn.ts`). The gold glass draws in to a column over each foe (to 560 ms) and what is left is a shaft of light on it in the
  dark. They stand black in it, their shadows growing long towards us. From 920 they burn away from their edges inwards, and go up the shaft as motes; the numbers
  after; one left standing is itself again. Pale gold, never white. With his film (`eidolon-calls-5.md`) came two things more: the colours of his window lie on
  the ground and slide over the tiles, away from him, and as the camera goes back a shaft of light comes down on each hero he has mended, one after another (`healedAt`).
- **Gorm, stone** (`render/blowStone.ts`), in the game: `eidolon-calls-3.md`.
- **Voltara, lightning** (`render/blowVolt.ts`). The panes go dark first and the wires last (to 320 ms). From 260 a bolt comes down on the highest of them and goes round
  them again and again, each leap sooner than the last and forking thicker (`chainOrder`, `leaps`), with no lull however few they are, till they are one blazing web that
  shakes. At 1140 one great strike from the top of the picture lands among them; they hang in it, each outline alight blue-white, until 1320, and are thrown; the
  current runs outward along the edges of the tiles (`edgesRound` in `eidolonCall.ts`); the numbers after. The shaking is the web's and the bodies', never the screen's.

Both strikes are one hit in the sim, so their damage lands on the cut, as Askel's does. `docs/samples/eidolon-restage/aurelan-landing.mp4` and
`voltara-landing.mp4` are filmed under `aurelan-a` and `voltara-a`, whose own sounds are left out.

## What holds for all of them

- **The camera** comes a good third closer than it did (`CLOSEST` 2.3, `LEAST` 1.32). Where the foes stand too wide for `LEAST` it holds the thickest knot
  of them; the others are struck at the edges, and every number is still shown.
- **The film's length is the film's**: `ms` in `SHADOW_FILMS`, held to the file's own header by a test. Nothing else knows it.
- **Dark from the horn on**; the Eidolon is not in the blow's picture (the film has just shown it).
- **No tip over it**: the tips' bubble ("Royal Counsel") waits from the horn to the end of the landing, one already up put away and shown again after
  (`tipsHeld` in `src/tips.ts`; `clip.mjs --check tip`).
- **Skip**: to the strike, the fire or ice already over the foes on the next frame. Again, to the end.
- **A wave the strike ends**: the result waits for the whole blow, 2.2 s, and nothing is left over it.
- **Reduced motion** keeps today's still version. **No shake, no white ring, no flash.** With damage numbers off in Settings, none are shown.
- **All six of today's calls**: a creature whose strike ended the fight stood over the result (Gorm). It and its effects now fade first
  (`EpicRun.leave`).

## How it is drawn

One layer over the board in its own renderer: `render/blowView.ts` is the scene every landing shares (the camera, the dark and its lights, the struck
drawn again by `UnitView.mirrorBody`, the numbers, the way back), `blowKit.ts` its pieces and shaders, and `blowFire.ts`, `blowIce.ts`, `blowDawn.ts` and `blowVolt.ts` one element each. The
shaders are first drawn, unseen, while the heroes are placed. The fight's own camera stands still (`EidolonCall.staged`). `src/sim` is untouched.

**A new Eidolon's landing** is a `BlowSpec` (its beats, its hits, the camera, the throw, the ground, the sounds), its film in `SHADOW_FILMS`, and one element file with
its picture's opening and its own shader, named in `ELEMENTS`. A film must end on a picture that fills the screen with the element.

## Tools

- `node tools/eidolon-restage/film.mjs [--style now|film] --out x.mp4`: a call in a real fight, picture and the game's own sound on one clock;
  `--pick askel|nivra`, `--shots <dir>` photographs, `--skip 900`, `--short`, `--reduced`, `--size`, `--army`, `--stage`; `--film x.mp4` tries a landing under a film not chosen yet.
- `node tools/askel-shadow-call/clip.mjs --pick askel|nivra --check [full|skip|end|reduced|now] --dsf 1`: the strike on the cut, a skip, a wave ending on it, reduced motion, the default.
- `STYLE=film node tools/eidolon-smooth/measure.mjs --picks askel`: the frames of the show alone. It now skips a warlord's film first: the call
  had been measured under one.

- `python3 tools/eidolon-restage/slabs.py src/callFilms/nivra.mp4`: the slabs cut again from a film's last picture, should it change.

## Smoothness (`measure.mjs`, four times throttled, software renderer, 393 x 852, the two in turn in one sitting)

| | mean frame | 95th | worst | frames over 100 ms |
| --- | --- | --- | --- | --- |
| Askel, today's call | 102 ms | 133 | 283 | 37 of 123 |
| Askel, the film and its blow | 83 | 117 | 400 | 13 of 146 |
| Nivra, today's call | 121 | 167 | 300 | 75 of 114 |
| Nivra, the film and her blow | 84 | 133 | 367 | 16 of 142 |

One sitting, one run of each, before the join was eased.

**The join** was one long frame, about 0.4 s here. What is done ahead of it now: each film's last picture is taken from it as it is fetched, before the fight
(`lastPicture`; if a browser gives none, it is copied on the cut as before); under the film's last 1.3 s that picture is handed to the graphics card and each shader drawn
once over the whole screen, one a frame, the film covering it (`Rehearsal`); the bodies' shader is warmed with the rest. And `noteFoesDown` in `main.ts` had the
page laid out afresh for the foes fallen on that frame, in any fight: it reads the kept box now. The page's own work over the strike's frame and the cut's fell from
about 270 ms to about 115; whole frames there measured 170 to 470 from run to run, this machine's graphics being its processor. This machine does everything on its processor, the film's decoding too; nothing was measured on a phone.

**The join again (EIDOLON-JOIN, FIX-SPEED).** Profiled (`tools/eidolon-restage/join.mjs --profile`), the one heavy thing left was the page being laid out in the
middle of the strike's frame or the cut's, 35 to 70 ms of it here, because something asked for a size just after the page had changed. Now nothing does:

- the screen's size and the canvas's box are kept (`screenSize`, `canvasBox`), and a film call no longer works out a pass it never shows;
- the film is hidden, not taken out; its player is shut 450 ms later. Taken out then, the layout simply came then;
- the numbers are laid some 60 ms after the cut, before the first is due, and a wave that ends on the strike has the page behind it brought up to
  date four frames on, its HUD still away;
- two shaders were built during the call, the bodies' under the film and the renderer's own for large shapes at times on the cut: both are warmed with the rest.

| The page's own work, CPU x4, the middle of five or six, the two builds side by side | Before | After |
| --- | --- | --- |
| Askel, the wave ending on the strike: the strike's frame and the cut's together | 163 ms | 60 ms |
| ... the longest frame from the strike on | 91 | 56 |
| Nivra, the same | 133 | 58 |
| ... the longest frame | 83 | 58 |
| Askel, his foes outliving it: the two frames | 104 | 87 |
| Nivra, the same | 114 | 103 |

**The late frame** (130 to 490 ms, half a second to a second after the strike), traced over some two dozen calls (`join.mjs --late`):

- **Mostly this machine.** Every one had been seen with two builds running side by side. Alone, the worst whole frame was 80 to 177 ms, about half of it the browser
  handing the picture to this machine's software graphics (`Commit`); with two more beside it, 224 to 584 ms, of which the page's thread ran 72 to 195.
- **Ours, mended:** the ailments' sheet was the one large sheet not made ready before the fight, so a visit's first burn or chill, in any fight, decoded its two million
  pixels there and then: 137 to 188 ms, with Nivra's second hit about a second after the strike. It is kept ready now (`statusArt.ts`). And a wave won on the strike was "between
  fights" at once, so any sheet still to go to the graphics card went under the blow, 30 to 84 ms each: none goes while a show is on.
- **Ours, mended, on the strike itself:** Duchess's word on a great blow asked where she stood on that frame, 47 to 55 ms: asked just after it now.
- A visit's first call, alone, two readings each, the longest frame's work: Askel 270 and 200 ms before, 58 and 62 after; Nivra 280 and 165, then 128 and 75.
- **Left:** the first attack drawn from a fighter's sheet in a visit measures two of its frames (`attackCentre` in `sheets.ts`), some 60 ms, much of it likely the
  sheet's own picture being decoded again. Once a sheet, in any fight; making them ahead would hold more pictures for a gain seldom seen.

The pictures are the same (`film.mjs --shots`, to a frame of the camera's ease, as two films of one build differ).

**Memory**, the page's own process, rubbish collected first: a film adds about 30 MB while it plays and gives most of it back (6 to 44 MB more some seconds after, which
is this machine's scatter); its player is gone. Kept for good, an Eidolon: 1.8 MB of last pictures and 2.4 MB of films. The blow leaves 5 to 18 MB on the graphics card, which the
renderer takes back.

Flashes (`flashes.py`, at most in any second): Askel 1, his short call 1, Nivra 3, her short call 1. Nivra's three are inside her film, where the frost goes over the
camp; the landing adds none. Three is the limit, not over it.

Sound (measured from the clips, never heard): the cut and Nivra's burst each stand over what comes before them; a handful of samples in Askel's touch full, and none
in Nivra's.

## Checked

- `npm run typecheck`, `npm run web`; `npm test -- eidolon askel-shadow offline fix-fingers freeze film credits quick-updates light-code` (260 pass), and `eidolon-blow
  askel-shadow-call` again after the last changes, which were to the sounds' levels.
- `clip.mjs --check`, with Askel's film and with Nivra's: the strike on the cut, a skip, a wave ending on it (seen for 2.2 s), reduced motion, today's call as the default.
- Looked at: both on the Beasts' wolves (close) and the orcs (spread wide) and the undead (a boss among them), full and short; a skip in the middle of Askel's film; 360 x 780, 393 x 852, 412 x 915.

## Weak, honestly

- **Foes spread across the whole board stay small**, and on the orcs those at the right are cut by the picture's edge. The wolves are the best case.
- **The round-shouldered orcs still read as lumps**, some as a heart, though their armour now shows in ember light. They are 40 px high.
- A skip's fire is there on the next frame, but with no torn picture: a harder cut than the whole film's.
- Nivra's shards are flat pieces, and for a moment a few stand close about her numbers.
- Her blocks of ice stand a little to one side of the largest foes.
- The offline list now carries about 7.2 MB of these films.
- Aurelan's landing has since been through `clip.mjs --check` and measured beside Voltara's (`eidolon-calls-5.md`). In their clips: 1 (Aurelan) and 2 (Voltara) flashes at
  most in any second, no sample at full.
