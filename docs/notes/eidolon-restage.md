# EIDOLON-RESTAGE: the blow a call's film comes back to (Askel, on trial)

The owner: "what can we do for the eidolon summon and attack animations? i feel like it needs improved." Three stagings were filmed. The owner
chose the third, the attack as a shadow-play film (`askel-shadow-call.md`), and this branch's blow on the board as what the film comes back
to. The other two, a restaged call and a stained-glass entrance, are in this branch's history (5937eb0e) and no longer in the code.

**Nothing changes for players**: one switch, `CALL_STYLE` in `src/eidolonShadowRules.ts`, `'now'` until the owner says otherwise; `'film'` is this.

Clips: `docs/samples/eidolon-restage/film.mp4` (6.6 s of call) and `film-short.mp4` (3 s), beside `today.mp4` (11.2 s).

## The blow (`BLOWS` in `src/eidolonBlowRules.ts`; ms from the strike, which lands on the cut)

| ms | what is seen |
| --- | --- |
| 0 to 300 | **The film's own last picture**, still going left to right, tears open from the left, its torn edge burning. Behind it the board is dark, the camera already on the foes struck, all of them held |
| 300 to 410 | a held beat: the foes in the air, black against the river of fire still pouring over them from edge to edge |
| 410 to 860 | they are thrown along it; its root leaves the left edge and its end goes off the right |
| 500 on | each foe's number slams down as the fire leaves it, large, none on another |
| 860 to 1230 | dark, the ground burning, the scorch glowing, embers |
| 1230 to 1700 | the camera goes back to the fight's frame, the light and the HUD come back; the fight runs again |
| after | the ground burns out over two seconds; the scorch cools longer |

- **The join has no seam**: the video's last picture is copied once into the board's renderer and torn there, and the element is taken away in
  the same frame. Any film whose end goes left to right joins; only the file changes.
- **Dark from the horn on**: the HUD goes with the horn, and the board is never seen bright between the horn and the film.
- **Askel is not in the picture.** With him at the left edge, tried in the restaged call, he took a third of the screen and the foes were specks
  beside him. The film has just shown him; the blow is the foes'.
- **Skip**: through the film (the first call too), to the strike: the blow then begins without the torn picture. Again, to the end.
- **A wave the strike ends**: the result waits for the blow (1.7 s; it waited 1 s, or 2 for a run's last wave) and nothing is left over it.
- **Reduced motion** keeps today's still version. **No shake, no white ring, no flash.** With damage numbers off in Settings, none are shown.
- **All six of today's calls**: a creature whose strike ended the fight stood over the result (Gorm). It and its effects now fade first
  (`EpicRun.leave`).

## How it is drawn

`render/blowView.ts`: one layer over the board in its own renderer, four shaders (the dark and its lights, worked out on a grid; the tear; the
river; one batch of flames, embers and light), the struck drawn again over the fire (`UnitView.mirrorBody`), the numbers set from ten figures
made ahead. The shaders are first drawn, unseen, while the heroes are placed. The camera is the whole stage's; the fight's own stands still
(`EidolonCall.staged`). `src/sim` is untouched.

**For the other five**: a `BlowSpec` each (its beats, the river's height, the throw). What is Askel's alone is the element: the shaders draw fire.

## Tools

- `node tools/eidolon-restage/film.mjs [--style now|film] --out x.mp4`: a call in a real fight, picture and the game's own sound on one clock;
  `--shots <dir>` photographs, `--skip 900`, `--short`, `--reduced`, `--size`, `--army`, `--stage`.
- `node tools/askel-shadow-call/clip.mjs --check --dsf 1`: the strike on the cut, a skip, a wave ending on it, reduced motion, the default.
- `STYLE=film node tools/eidolon-smooth/measure.mjs --picks askel`: the frames of the show alone. It now skips a warlord's film first: the call
  had been measured under one.
