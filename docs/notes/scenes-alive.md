# SCENES-ALIVE: the painted films' paintings brought to life

The owner wants every cinematic animated the way the Lich King's entrance now is (`anime-pilot.md`). The mp4 films in `src/films/` are
another builder's. This note covers the painted motion comics (CINE-PAINTED, `cine-painted.md`), which the bond, awaken, earned, oath,
firstBoss, castle and quest stories run on. Before this change, each panel was a still land painting with a still figure painting over it
and a Ken Burns glide. Now the land and the figures move.

## The design: one loop per painting, not per shot

`node tools/cine-painted/audit.mjs` counts 333 films and 1,037 shots, but only 174 figures and 18 lands. The free video Space allows
about five runs a day, so each painting gets one loop:

- **A land:** one seamless ambient loop of about 4 s (mist, leaves, water, fire, snow, light), with the camera still. The painting goes in
  as both the first frame (`input_image`) and the last (`end_image`), so the clip ends where it began.
- **A figure:** one idle loop of about 4 s (breathing, cloth and hair stirring, glows flickering), made the same way. The figure goes in on
  a flat key colour, chosen as the one of green, magenta or blue furthest from the painting's own hues. It is keyed back to clear afterwards.
- **The panel** plays the land's loop and the figures' loops in place of the stills. The glide, the parallax, the cuts, the words, the
  captions and the speaker's face in the box stay as they were. A panel shows the still painting when:
  - the painting has no loop yet;
  - reduced motion is on;
  - the battery saver is on, or the automatic cool mode (`saverOn`);
  - a loop has not loaded, or will not play. The still stays underneath until the loop's first frame is drawn.

## The files

- `tools/scenes-alive/paintings.py`: each painting's source (as `paintedArt.ts` finds it), its loop's name and what moves in it (the
  prompts: `LAND_MOTION`, `FIG_MOTION`, with defaults for the rest).
- `tools/scenes-alive/gen.py <key> [--seed N] [--dur 4] [--dry]`: prepares the painting (a land at 544 x 816; a figure on its key
  colour), then calls the Space with the same frame at both ends. Output goes to `art-source/scenes-alive/<name>/` (`input.png`,
  `raw.mp4`, `gen.json` with the prompt, seed, key colour and time). `--dry` spends no quota. As in `anime-pilot.md`, the stand-in
  token goes in `Authorization`, and the proxy puts the owner's token there.
- `tools/scenes-alive/pack.py <key>... [--sheet]` writes `src/art/cine/alive/<name>.mp4`:
  - every frame's colours are matched to the still's, so the swap from still to loop does not jump;
  - the end frame is dropped and the last five frames are eased into the first, so the seam does not show;
  - a figure is keyed (distance from the ground's colour, spill taken out, held to the painting's outline grown a little so hair and glows
    can move, and solid inside it), then stacked as colour on top and coverage as grey below;
  - the file is H.264 at 16 fps with no sound, its long side at most 768. `--sheet` writes six keyed frames on black, white and the
    forest to `docs/samples/scenes-alive/<name>-key.jpg`, to check the edges.
- **Format choice:** H.264 MP4 with stacked alpha, the same format for lands and figures. It plays everywhere, including iPhones, and is
  small. Tested on the forest boss's 4 s idle: an animated WebP was 4.6 MB, VP9 with alpha 0.52 MB (no Safari), stacked H.264 0.65 MB.
- **The page:**
  - `render/aliveLoopRules.ts` (pure): `loopName`, `loopsPlay`, `loopUrl`.
  - `render/aliveLoop.ts`: a land's loop is a muted, looping, inline video faded in over its painting. A figure's loop is a WebGL canvas
    in the painting's place: one draw per new video frame turns the lower half back into clear.
  - Each file is fetched whole and played from memory (a blob). The service worker answers whole files, not the byte ranges a video
    asks for, so this keeps offline play working.
  - `PaintedRun.warm` fetches a film's loops ahead with its paintings. A land's loop replaces the painting's ALIVE life where both exist.
- **Offline:** `build.mjs` lists `src/art/cine/alive/*.mp4` (`ALIVE`). It copies them to `cine-alive/`, adds them to the service
  worker's files, and tells the page which exist (`__ALIVE__`). A painting comes alive by adding its file; nothing else changes.
- **Checks:**
  - `node tools/scenes-alive/clip.mjs [web] [out] [--films=...] [--width=393] [--still]` films a story as it plays (`--still` refuses
    the loop files, giving the film as it was). It fails on a page error, or when no loop played.
  - `node tools/scenes-alive/side.mjs <still> <alive> <out>` lays the two recordings side by side.
  - `test/scenes-alive.test.ts`.
  - `tools/cine-painted/shots.mjs` no longer counts a figure's canvas as a pixel canvas.

## Size

The game builds to 511 MB (130 MB of it films). From the stand-in clips used to test the path, a land's loop is about 0.3 MB and a
figure's 0.2 to 0.55 MB. The whole set (18 lands, about 174 figures) would come to roughly 85 MB, about a sixth more. The real clips
move more than the stand-ins, so this is measured again on the pilot's real loops below.

## The pilot: the Frost Witch's quest ("The Annotated Winter")

The three films of her quest (`questBattleData/kings.ts`: `kbWitchMargins`, `kbWitchFootnote`, `kbWitchWinter`, each with its before and
after) show:

- the forest and the swamp;
- her painted face (`giver:kWitch`);
- the Last Reader (`foe:forestBoss3`);
- the party's lead hero, who varies.

The Footnote's foe (`forestBoss2`) has no painting, so that film plays in the pixel player. The pilot is four runs: `land:forest`,
`land:swamp`, `giver:kWitch` and `foe:forestBoss3`.

The path was checked end to end on stand-in clips made locally: the paintings warped a little, never shipped. They were packed, built,
played in the game at 393 x 852 with the land and figure loops together, and filmed beside the stills. The keying held clean on black,
white and the forest. The stand-ins were then taken out, so the game ships with no loops until the real ones are made. The day's free
quota was spent, so the four runs wait for the next day's quota, shared with the films' builder.

```bash
python3 tools/scenes-alive/gen.py land:forest
python3 tools/scenes-alive/gen.py land:swamp
python3 tools/scenes-alive/gen.py giver:kWitch
python3 tools/scenes-alive/gen.py foe:forestBoss3
python3 tools/scenes-alive/pack.py land:forest land:swamp giver:kWitch foe:forestBoss3 --sheet
npm run web && node tools/scenes-alive/clip.mjs && node tools/scenes-alive/clip.mjs --still
node tools/scenes-alive/side.mjs docs/samples/scenes-alive/quest_kbWitchWinter+questAfter_kbWitchWinter-{still,alive}-393.mp4 docs/samples/scenes-alive/witch-side-by-side.mp4
```

## Stage 1: alive in code, on every painted film

The owner, after the design above: "For the many quest ones, make them the best you can for now and animate them as much as possible."
So every painted film now has life made in code, with no quota needed. A generated loop replaces it painting by painting as each one
arrives.

- **The figures breathe and sway** (`render/figureLife.ts`, its numbers in `render/figureLifeRules.ts`). Each figure's painting is drawn
  by a small WebGL canvas in its place, warped each frame:
  - **the breath** (4.2 s, in quickly and out slowly): the feet are planted, everything above the chest rises 0.65% of the figure's
    height, and the chest widens a little. A bust, cut off at the foot of its picture, rises from the shoulders;
  - **the sway**: a slow wave (3.3 s) runs down the loose edges. A mask made once per painting from its outline marks them: strongest
    along the silhouette and in thin parts such as hair, a cape's hem or a staff, nothing deep inside the body;
  - **a light that breathes** with it (2.5%).
  The body (where the head, the chest and the feet are, and whether the picture is a bust) is read from the painting's outline
  (`bodyOf`). Each figure breathes at its own phase (`phaseOf`). They are drawn 20 times a second at three quarters of the stage's
  resolution. The still stays underneath until the first frame is drawn, and comes back if WebGL is missing or lost.
- **Depth:** the figures drift slowly against the land (11 s, 0.4% of the panel, `driftAt`), on top of the glide's parallax, so a still
  shot has depth too.
- **The air:** a shot that names no weather now takes the air of a figure who brings their own (the Frost Witch brings snow) or of its
  land (leaves in the forest, embers in the volcano, dust in the desert, ash in the graveyard...: `airOf`), drawn by the panel's air
  canvas as before.
- **Mist:** a low mist drifts over the misty lands (forest, swamp, graveyard, snow, shrine, temple, ruins, dungeon, crystal, the
  highlands: `mistOf`), as two banks moved by the compositor.
- **When it is off:** reduced motion, the battery saver and the automatic cool mode turn all of it off, so the panels are as they were.
  A figure with a generated loop plays its loop instead.
- **Checks:**
  - `test/scenes-alive.test.ts` covers the breath, the drift, the body found in a painting, the air and the mist;
  - a page with only the warp, rendered at breath out and breath in: the boss's feet stay on the same row (595) while the head and
    chest move up and out by 2 to 3 px;
  - `node tools/scenes-alive/perf.mjs [web]` plays three films at 393 x 852 with the processor slowed four times and counts the
    frames.
- **Cost:** this machine's browser draws WebGL in software, on the slowed processor, so it overstates a phone's graphics cost. There:

  | Film | main | alive |
  | --- | --- | --- |
  | The Frost Witch | 14.4 frames/s, p95 150 ms | 13.3 frames/s, p95 133 ms |
  | The knight and the peasant's bond | 16.8 frames/s, p95 83 ms | 11.1 frames/s, p95 133 ms |
  | The knight's awakening | 17.5 frames/s, p95 83 ms | 12.1 frames/s, p95 117 ms |

  Drawing at 30 frames a second and full resolution cost about a third more, so the figures are drawn at 20 and three quarters. The
  worst single frames (0.3 to 0.6 s, against 0.3 s on main) come at a cut, when a new painting is handed to WebGL.

### Stage 1's samples (on this branch only)

All are in `docs/samples/scenes-alive/`, at 393 x 852. Each `-side-by-side-393.mp4` has the film as it is on main on the left and alive
on the right. They are made by `clip.mjs` (main built from its own worktree, then `--still`) and `side.mjs`.
- `frost-witch-side-by-side-393.mp4`: The Annotated Winter, before and after.
- `bond-knight-peasant-side-by-side-393.mp4`: the knight and the peasant's first tale.
- `awaken-knight-side-by-side-393.mp4`: the knight's awakening.

The single recordings are beside them (`<film>-<still|alive>-393.mp4`).

### Still to come (stage 2)

- a speaker's figure leaning in and brightening while they talk;
- glints and eye glows from a painting's brightest spots;
- small entrance and exit moves;
- then the generated loops, as planned above.

## The list (most seen first)

The order: the lands, the ten rulers, the Duchess, the quest givers, then the heroes and the foes. "Waiting" means no loop yet: the
still shows.

| Painting | Key | Loop | Seed | Notes |
| --- | --- | --- | --- | --- |
| The Wildwood | `land:forest` | waiting (pilot) | | |
| The swamp | `land:swamp` | waiting (pilot) | | |
| The Frost Witch's face | `giver:kWitch` | waiting (pilot) | | on green |
| The Last Reader | `foe:forestBoss3` | waiting (pilot) | | on blue |
| The other 14 lands and the Overlook | `land:autumn`, `crystal`, `desert`, `dungeon`, `forge`, `graveyard`, `oasis`, `plains`, `ruins`, `shrine`, `snow`, `temple`, `volcano`, `warcamp`, `highlands` | waiting | | |
| The painted places | `land:place:sanctum`, `place:throneHall`, `place:lastKeep` | waiting | | the loop name is `land-place-<id>` |
| The ten rulers | `king:<ruler>` (ash_empress, ember_sovereign, frost_witch, gilded_necromancer, iron_stag, moon_oracle, rose_duchess, starlit_empress, storm_corsair, sun_viper) | waiting | | the player's ruler's own figure |
| The Duchess | `duchess` | waiting | | |
| The quest givers | `giver:<id>` (gwen, notice, pedlar, pilgrim, messenger, hunter, patron, ruler, spoils, shepherd, gaoler, smith, sexton, pawnbroker, lantern, herald, clock, falconer, archivist, lost, kNecro, kRose, kCorsair, kOracle, oswy, teal, pim, widow, sorrel) | waiting | | |
| The heroes | `hero:<kind>`, `awake:<kind>` | waiting | | |
| The foes | `foe:<id>` (the 27 painted besides forestBoss3) | waiting | | |
| The Eidolons | `eidolon:<id>` (askel, aurelan, gorm, nivra, vaelkhar, voltara) | waiting | | |
