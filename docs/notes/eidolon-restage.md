# EIDOLON-RESTAGE: an Eidolon's call as a scene of its own (Askel, on trial)

The owner: "what can we do for the eidolon summon and attack animations? i feel like it needs improved." Two of the three ways chosen to try,
on Askel only, are here; the third (the attack as a shadow-play film) is another branch's. **Nothing changes for players**: the staging is
`EIDOLON_STYLE` in `src/eidolonRestageRules.ts`, `'today'` until the owner has picked.

| Style | What plays |
| --- | --- |
| `today` | EIDOLON-EPIC's call, as it was (11.2 s) |
| `restaged` | the scene below (5.4 s with its freeze) |
| `glass` | the stained-glass window, then the scene from his leap on (5.9 s) |

The clips: `docs/samples/eidolon-restage/{today,restaged,glass}.mp4` and a contact sheet of each, the same fight and moment.

## What was wrong

Photographed in a real fight: he is a fifth of the screen high at its edge; the board stays in day; his name is printed over the skill
rows; dust and a white ring cover him; the fire passes over the foes' heads and off the screen, and they do not move.

## The scene (`beatsOf`, ms from the horn)

| ms | beat |
| --- | --- |
| 0 to 380 | the horn; the light goes; the HUD slides off (the top bar up, the rows down, the rest fades) |
| 240 to 1060 | he runs across in the dark, small, the ground catching fire behind him |
| 1060 to 1330 | he springs up before us: first only the fire in him, then his rock; the ground bursts as he lands |
| 1300 to 2380 | his name in the dark under him, where the rows were |
| 1480 to 2330 | he draws breath, sparks drawn to his jaws, the camera creeping in |
| 2330 to 2700 | the torrent; the camera leaves with it, and arrives with it |
| 2700 | **the hit**: a freeze (130 ms); each foe catches, nearest first, and is thrown back; its number |
| to 3650 | the torrent holds; the felled char |
| 3850 to 4370 | the camera goes back to the fight's own frame; he runs off, small, the way he came |
| 4250 to 5250 | the light and the HUD come back; the fight runs again; the track and the scorch burn on some 2.6 s and more |

- **Short** (Auto on, or the setting off, after an Eidolon's first call): 2.4 s, no run, no name. The horn blows once a fight, so there is
  never a second call in one; the choice between full and short is the one the game had.
- **Skip**: a tap after a quarter of a second, the first call too; to the torrent, or once it has struck, to the end.
- **Reduced motion**: no camera, no run, no window, no throw: the dark, his painting fading in where he stands, the torrent on one frame.
- **A wave the strike ends**: the rest plays quicker, so the blow is seen and he is gone within `BLOW_SEEN_MS` (1.7 s), which the result
  waits for (it waited 1 s, or 2 for a run's last wave).
- **All six today**: a creature whose strike ended the fight stood over the result until its layer was cleared (Gorm). One rule now:
  `EpicRun.leave`: whole for 450 ms, faded by 850, before the call ends.
- **No shake**: `SCREEN_SHAKE` is off, and nothing here adds one. The weight is the freeze, the throw and the camera.

## The window (`glass`)

The shadow films' coal glass (`tools/eidolon-shadow/gl.js`), drawn live: no file. `panesOf` lays out some 130 panes; `render/glassWindow.ts`
draws them as one mesh whose shader knows how far each point is from the leading, so the lead is sharp at any size and burns. Something
runs past behind it, his light with him; he rises, as big as the window, black but for his own fire, the leading in front of him; and at
1.5 s it breaks **along its own lead**, each pane a shard flying out past us, as he comes through.

## How it is drawn

- **Everything is in the board's own picture**, one layer over the board (`render/restageView.ts`): with the HUD gone nothing has to lie over it.
  No page element but his name, the attack's and "Tap to skip"; no canvas of its own, no second graphics context.
- **He is his painting** (`askel-figure.webp`, 900 px, in the game already), moved by a shader: the mane, tail and hocks burn, the chest
  fills, the head and forelegs move. At 386 px wide on a phone of three device pixels that is 1.3 screen pixels a painted one; the run
  strips' 192 px frames would be nearly six. The strip is used only for his run, small and quick.
- **The fire** is drawn by shaders, not sheets: the Blender torrent (448 px long) would be blown up three times. Its heat is stepped a
  little, as paint is laid, to sit with the painting.
- **The struck** are drawn again over the fire (`UnitView.mirrorBody`), so the blow lands on somebody seen.
- **The camera** scales the whole stage; the fight's own camera stands still under it (`EidolonCall.staged`).
- **For the other five**: a `RestageSpec` each (the painting's feet, mouth, throat and eyes, its size and places, its beats). What is still
  Askel's alone: the joints in the hound's shader, and fire as the element. Another needs its own of those two.

Looks only: `src/sim` is untouched, the strike is let through on its one tick as before, and his aim is the same.

## Tools

- `tools/eidolon-restage/film.mjs`: the clips. The page's whole clock is the tool's, and the game's own sound graph is built in an offline
  context on that clock, so picture and sound are what the game plays, at true speed, whatever the machine. `--shots <dir>` photographs.
- `tools/eidolon-restage/flashes.py`: a clip's brightness and its flashes.
- `STYLE=restaged node tools/eidolon-smooth/measure.mjs --picks askel`.

## Smoothness (`measure.mjs --picks askel`, four times throttled, software renderer, 393 x 852; the same build and sitting)

The frames of the show alone, from its first to its last (the tool now reports these). It also skips a warlord's film first: the orcs' film
had come to play over the measured wave, and the call was being measured under it.

| | mean frame | 95th | worst | frames over 100 ms |
| --- | --- | --- | --- | --- |
| today (three runs) | 70, 77, 92 ms | 83, 117, 117 | 233, 233, 467 | 4, 10, 17 |
| restaged, as first built | 79 | 117 | 400 | 4 |
| restaged, now | 73 | 100 | 283 | 4 |
| glass (the last three runs) | 71, 72, 79 | 100, 117, 117 | 317, 333, 350 | 3, 6, 6 |

Restaged is level with today's. **The glass's worst single frame is some 100 ms over today's better runs** (at its first, as the HUD leaves and
the window is first drawn). What helped: the dark worked out at a grid's corners and not at each pixel; the HUD not drawn while it is away;
the board not drawn under whole glass; the numbers set from ten figures made ahead; the shaders first drawn on the board's own canvas while
the heroes are placed. This machine draws everything on its processor; nothing was measured on a phone.

Flashes (`flashes.py`): at most one swing of a tenth of full brightness in any second (the window's breaking); none in `restaged`.

## Checked

- `npm run typecheck`, `npm run web`; `npm test -- eidolon ult film` (278 pass) and `offline fix-fingers freeze quick-updates credits
  release-trim ui-standard new-lines horn` (101 pass, 1 fail: `horn-gift.test.ts`, "the binding's story hands the horn over", which fails on
  the branch this was cut from too: a line was reworded and the test still asks for "next fight").
- Skip before the blow and after it; the last edits after the full runs: `eidolon-restage eidolon-epic eidolons freeze-fix eidolon-smooth` again.
- Looked at frame by frame: 360 x 780, 393 x 852, 412 x 915; the Orc Warband's green field, the Beasts' bright autumn, the Infernal fort;
  foes in a knot, spread, close and far; a wave the strike ends; short; reduced motion; Gorm and a wave his strike ends.
- Offline: no new file (the painting and the strip are in the service worker's list already; the window and the fire are code).

## Weak, honestly

- He is one painting, bent. He breathes, turns his head and paws, but he cannot take a step or open his jaws wider at that size; the run in
  and the run off are the small strips. The join is hidden by the dark and by the camera, not solved.
- His hind feet are cut off by the painting's edge; ground fire covers it.
- Beside the painting the foes and heroes are small: his size makes theirs plain.
- With reduced motion he stands partly off the screen's side, as no camera brings him in.
- In `glass` the run past the window is quick (0.6 s) and his shape there is the small strip.
- The sound is the game's own cues at new moments, measured and never heard.
