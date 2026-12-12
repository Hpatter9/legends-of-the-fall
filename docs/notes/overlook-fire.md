# The party round the campfire (OVERLOOK-FIRE)

The owner's ask: "The overlook tab. I want the campfire to be in the center of the screen with the heroes standing around it. The
firelight flickering and casting a shadow. With some smoke and embers floating up lazily."

The Battle tab's home page, the Battle Overlook (`src/camp.ts`), had its campfire low at the left edge (the castle's small campfire
picture, `art/castle/campfire.png`, cut apart in code so its flame could wave) and the party wandering the ledge (CLIFF-ROAM,
`docs/notes/cliff-roam.md`). The painting (`art/camp/overlook.png`) has no fire of its own, so nothing needed painting out.

## The fire

- **Rendered in Blender** in the blender-fx style (`tools/blender-fx/campfire/campfire.py`, then `pack.py` beside it): a ring of eleven
  rough stones round a bed of ash, a tepee of five split logs and two lying across, charred black low down with embers glowing in the
  char's cracks, lit from inside the tepee (a warm point light) with a faint cool dusk light from high on the left. The flame is light
  on six sheets facing the camera, tongues climbing through them in one seamless loop of 16 frames (the war table's ghost flame,
  `ranks/flame.py`, in the fire's colours); in the flame's pass the logs and stones are holdouts, so a log in front still hides the
  flame's foot. The camera looks down at 32 degrees, as the ledge is seen, so the ring is about half as deep as it is wide.
- **Packed** at the heroes' pixel density (40 px a Blender unit, so the ring of stones is 55 px across beside heroes about 46 tall):
  each frame shrunk four times with a box filter, its mask cut hard, the base cut to 20 colours and the flame's 16 frames to one
  shared palette of 14, all cropped to one 65 x 70 box. `src/art/camp/campfire-base.webp` (0.9 KB) and `campfire-flame.webp` (4 KB,
  the frames side by side); `src/render/campfireData.ts` holds the box, the frame count and where the ring's middle is in it. Both are
  under the build's `SMALL_ART`, so they ride inside game.js and the fire plays offline with no new entry in the service worker.
- **Drawn** at the fire's spot, its stones and logs, then the flame's frame at 12 a second (the first frame held with motion reduced).
  The old castle campfire picture is no longer drawn here (the castle still uses it).
- **Where**: `fireAt` in the new pure `src/render/fireRing.ts`: the middle of the scene across, 0.755 of it down, on the ledge's flat
  rock, clear of the "Enemy below" plate and the Trial, Daily and Council column at every phone size.

## The ring

`ringSpots(n, w, h)` lays one to five heroes round the fire on an ellipse (its half-width 0.24 of the scene, 78 to 98 px; its depth
0.44 of that), by angle (`RING_ANGLES`), the party's leader first:

| Heroes | Where they stand (0 is the fire's right, 90 nearest us) |
| --- | --- |
| 1 | behind the fire, a little left of it (-100) |
| 2 | at its two sides, a little behind (-160, -20) |
| 3 | the leader behind it, one at each side (-100, 165, 15) |
| 4 | two behind, two in front (-140, -40, 125, 55) |
| 5 | the leader behind, two at its sides, two in front (-100, -158, -25, 125, 55) |

- The one straight behind the fire stands further back than the ring (`BACK_ROOM`, 1.4), so the flame reaches no higher than their
  knees and their face shows over it; a little to the left, so the smoke leaning right clears them.
- Behind and at the sides they face the fire across, their sheet as it is (we see their faces); in front (`view: 'back'`) they show
  their backs, drawn from their view from behind (`rearView`), or their own side view where they have none.
- Sized by depth: 8% smaller at the back of the ring, 8% bigger at its front (`DEPTH_SIZE`), the shrunk sheet drawn once at that size
  and its edge cut hard again so it stays pixel art (`sizeSmall` in `camp.ts`). Everything is sorted by its feet, the fire too, so
  the heroes behind it are drawn before it and those in front after.
- The heroes no longer stroll or turn away (CLIFF-ROAM's wandering ended, and its `cliffRoam.ts` with it); they idle as before (the
  CALM-IDLES tempo), and now and then say something in a bubble or swing their weapon. A tap on a hero opens their card, as before.
- **Duchess** keeps her patch: a strip on the left of the ledge where the old fire was (`duchessGround`), clear of the ring and above
  the earned chests' box. She nibbles, hops and nests on her hay as before; a tap on her is still hers.

## The firelight, shadows, smoke and embers

All of it uses what the game already has: ALIVE's `flicker` (`ambient.ts`, its `fire` kind: a slow breath under a quick gutter,
within about 22% either way, never a strobe), its `puffAt` and `emberAt`, and LAND-IDENTITY's dark layer with pools of light.

- **The dusk**: a cool dark over the ledge, fading in below the valley, with the fire's reach cut out of it (made once a layout), drawn
  over the heroes, the fire and Duchess, so the ground and anyone away from the fire sit in the gloom and the ring stands lit.
- **The pool**: a warm glow on the ground round the fire and a halo in the air round the flame, drawn additively at the flicker's
  brightness.
- **The heroes' fire-facing side**: each frame's shape in the fire's orange, bright on the side towards the fire and gone by the far
  side (all over, softer, for one facing the fire across it), drawn additively at the flicker (`litSide`: full on behind the fire,
  0.7 level with it, 0.35 for a back turned to it). Made once a frame of a sheet is first shown and kept.
- **The shadows**: each hero's frame as a soft shape (a few offset copies, as a 2D canvas's blur filter is not on every phone; dark
  at the feet, fading to the head), laid flat on the ground straight away from the fire from the feet as drawn (`shadowOf`): 1.45
  figures long on the ground, shorter on the screen as it falls back or forward, longer as the flame sinks and shorter as it stands
  taller, and turned a little with the flicker. Drawn under everyone.
- **The smoke**: eight soft puffs from just over the flame's tip, rising and spreading and leaning off to the right with the wind
  over eight seconds. **The embers**: twelve sparks rising lazily from the flame, swaying and fading, a few at a time, a small cross of
  light while bright and a single spark as they die. Both are sums of their index and the clock.

## Cost and the rules

- **30 frames a second** (`sceneFps`, `SCENE_FPS` in `coolRules.ts`; 20 on the battery saver or the automatic cool mode): nothing walks
  here now, and the fire, smoke, embers and idles read the same at 30 as at 60. The camp drew 60 before.
- Paused when hidden (the page's `visibilitychange`, as before). **Reduced motion**: the flame's first frame, a steady glow (no flicker),
  the shadows still, no smoke or embers. The battery saver halves the smoke and embers (ALIVE's `motionPlan`).
- Nothing is made in a frame but the first sight of a hero's frame (its shadow and its lit side, kept).
- `node tools/cool-run/measure.mjs --only camp --runs 3` (a 120 Hz screen, the CPU throttled four times, 412x915 at a ratio of 3),
  the camp idle, each the median of three runs:

| Camp idle | frames/s | busy ms/s (script, style+layout) | canvas Mpx/s | frame mean / worst ms |
| --- | --- | --- | --- | --- |
| before | 59.6 | 420 (173, 78) | 16.7 | 8.1 / 43.5 |
| after | 29.9 | 309 (103, 65) | 8.4 | 7.3 / 34.3 |
| before, saver | 29.9 | 345 (108, 69) | 8.4 | 7.6 / 35.7 |
| after, saver | 20.0 | 300 (80, 68) | 5.6 | 7.1 / 38.5 |

  A frame costs a little more script than before (the shadows, rims, light and particles: about 3.4 ms of script a frame against 2.9),
  but the scene draws half as often, so it costs about a quarter less of the main thread and half the canvas pixels.

## Checks

- `test/overlook-fire.test.ts`: the fire centred on the ledge and clear of the plate and buttons; one to five heroes inside the scene,
  clear of the plate, the buttons, the fire's stones and each other, at the three phones' scene sizes and the shorter ones a weak party's
  line under the scene makes; who stands behind (facing us), at the sides (facing in) and in front (backs to us); nearer drawn bigger;
  Duchess's patch clear; the light's side and the shadow's way, length and sway; 30 and 20 frames a second; the camp's wiring; the
  pictures' sizes against their data.
- `test/overlook.test.ts`: CLIFF-ROAM's two tests of the wandering went with it (the owner's ask replaced it); a test that the fire
  stands in the ledge's middle took their place, and the heroes' first spots are checked a little further back (0.64 of the scene,
  where the ring's back is).
- Shots: `node tools/overlook-fire/shots.mjs` (after `npm run web`) writes `docs/samples/overlook-fire/` at 393x852, 360x780 and
  412x915: `party1-`, `party3-`, `party5-<w>.jpg`; `flicker-<w>-a/b.jpg`, two frames 0.35 s apart; `strip-<w>.jpg`, eight frames of the
  fire, its smoke and embers a quarter second apart; `reduced-<w>.jpg`; and `before-<w>.jpg` (the old overlook, `--before` with
  `ROOT=` an older build).
- Rendering the fire again: `pip install bpy pillow numpy`, then `python3 tools/blender-fx/campfire/campfire.py out/campfire` (about a
  minute on the CPU) and `python3 tools/blender-fx/campfire/pack.py out/campfire`.
