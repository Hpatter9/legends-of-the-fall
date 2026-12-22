# EIDOLON-RESTAGE: the blow a call's film comes back to (Askel and Nivra, on trial)

The owner: "what can we do for the eidolon summon and attack animations? i feel like it needs improved." Three stagings were filmed. The owner
chose the third, the attack as a shadow-play film (`askel-shadow-call.md`), and this branch's blow on the board as what the film comes back
to. The other two, a restaged call and a stained-glass entrance, are in this branch's history (5937eb0e) and no longer in the code.

**Nothing changes for players**: one switch, `CALL_STYLE` in `src/eidolonShadowRules.ts`, `'now'` until the owner says otherwise; `'film'` is this.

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

- **The camera** comes a good third closer than it did (`CLOSEST` 2.3, `LEAST` 1.32). Where the foes stand too wide for `LEAST` it holds the thickest knot
  of them; the others are struck at the edges, and every number is still shown.
- **The film's length is the film's**: `ms` in `SHADOW_FILMS`, held to the file's own header by a test. Nothing else knows it.
- **Dark from the horn on**; the Eidolon is not in the blow's picture (the film has just shown it).
- **Skip**: to the strike, the fire or ice already over the foes on the next frame. Again, to the end.
- **A wave the strike ends**: the result waits for the whole blow, 2.2 s, and nothing is left over it.
- **Reduced motion** keeps today's still version. **No shake, no white ring, no flash.** With damage numbers off in Settings, none are shown.
- **All six of today's calls**: a creature whose strike ended the fight stood over the result (Gorm). It and its effects now fade first
  (`EpicRun.leave`).

## How it is drawn

One layer over the board in its own renderer: `render/blowView.ts` is the scene every landing shares (the camera, the dark and its lights, the struck
drawn again by `UnitView.mirrorBody`, the numbers, the way back), `blowKit.ts` its pieces and shaders, and `blowFire.ts` / `blowIce.ts` one element each. The
shaders are first drawn, unseen, while the heroes are placed. The fight's own camera stands still (`EidolonCall.staged`). `src/sim` is untouched.

**A new Eidolon's landing** is a `BlowSpec` (its beats, its hits, the camera, the throw, the ground, the sounds), its film in `SHADOW_FILMS`, and one element file with
its picture's opening and its own shader, named in `ELEMENTS`. A film must end on a picture that fills the screen with the element.

## Tools

- `node tools/eidolon-restage/film.mjs [--style now|film] --out x.mp4`: a call in a real fight, picture and the game's own sound on one clock;
  `--pick askel|nivra`, `--shots <dir>` photographs, `--skip 900`, `--short`, `--reduced`, `--size`, `--army`, `--stage`.
- `node tools/askel-shadow-call/clip.mjs --check [full|skip|end|reduced|now] --dsf 1`: the strike on the cut, a skip, a wave ending on it, reduced motion, the default.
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

One sitting, one run of each. Smoother throughout, but **the join is one long frame** (about 0.4 s here), where the film's last picture is copied into the board's
renderer; it falls on a still picture. This machine does everything on its processor, the film's decoding too; nothing was measured on a phone.

Flashes (`flashes.py`, at most in any second): Askel 1, his short call 1, Nivra 3, her short call 1. Nivra's three are inside her film, where the frost goes over the
camp; the landing adds none. Three is the limit, not over it.

Sound (measured from the clips, never heard): the cut and Nivra's burst each stand over what comes before them; a handful of samples in Askel's touch full, and none
in Nivra's.

## Checked

- `npm run typecheck`, `npm run web`; `npm test -- eidolon askel-shadow offline fix-fingers freeze film credits quick-updates light-code` (260 pass), and `eidolon-blow
  askel-shadow-call` again after the last changes, which were to the sounds' levels.
- `clip.mjs --check`, with Askel's: a skip, a wave ending on the strike (seen for 2.2 s), reduced motion, today's call as the default. The check called `full` was not run
  to its end at the new length: the clips show the same thing.
- Looked at: both on the Beasts' wolves (close) and the orcs (spread wide), full and short; a skip in the middle of Askel's film; 360 x 780, 393 x 852, 412 x 915.

## Weak, honestly

- **Foes spread across the whole board stay small**, and on the orcs those at the right are cut by the picture's edge. The wolves are the best case.
- **The round-shouldered orcs still read as lumps**, some as a heart, though their armour now shows in ember light. They are 40 px high.
- A skip's fire is there on the next frame, but with no torn picture: a harder cut than the whole film's.
- Nivra's shards are large flat pieces, and for a moment they cross her numbers.
- Her blocks of ice stand a little to one side of the largest foes.
- The offline list now carries about 4.7 MB of films.
