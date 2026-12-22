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

## Smoothness (`measure.mjs`, four times throttled, software renderer, 393 x 852, the two in turn in one sitting)

| | mean frame | 95th | worst | frames over 100 ms |
| --- | --- | --- | --- | --- |
| today's call (two runs) | 102, 102 ms | 150, 150 | 350, 733 | 37, 31 |
| the film and its blow (two runs) | 84, 91 | 150, 167 | 350, 333 | 9, 15 |

Its worst frame is the join, where the film's last picture is copied. This machine does everything on its processor, the film's decoding too;
nothing was measured on a phone. Flashes (`tools/eidolon-restage/flashes.py`): one at most in any second, in both cuts.

## Checked

- `npm run typecheck`, `npm run web`; `npm test -- eidolon askel-shadow offline fix-fingers freeze film` (215 pass), and `eidolon askel-shadow` again after
  the last fix (a skipped film's blow never began: it does now).
- `clip.mjs --check`: the strike on the cut, a skip, a wave ending on it (seen for 1.7 s), reduced motion, today's call as the default.
- Looked at: 360 x 780, 393 x 852, 412 x 915; the orcs' green field (foes spread wide), the Beasts' bright autumn (three wolves close), the Infernal
  fort (a boss and his crowd, six large numbers); full, short, skipped, and a wave the strike ends.

## Weak, honestly

- **Foes spread across the whole board stay small**: the camera must hold them all. The orcs are the worst case, the wolves the best.
- Burnt black, some foes are only a lump (the round-shouldered orcs); those with wings, limbs or weapons read at once.
- A skip leaves a quarter of a second of dark before the blow.
- As the light returns the last of the numbers may lie under a boss's bar for a moment.
- The fire on the board is drawn by code and is not of the film's glass; the torn picture carries one into the other.
- Beats after the blow are quick by design (1.7 s): the ground's burning is mostly seen once the fight runs again.
- Its sound is the game's own, measured and never heard. The film's roar and the blow's boom come to full level together on the cut.
