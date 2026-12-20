# ANIME-PILOT: an army's introduction from a painting

What was made: a 6.6 s army introduction for the Lich King, `docs/samples/anime-pilot/army-intro.mp4`
(720x1280, 24 fps, H.264 with faststart, AAC audio), plus its contact sheet `army-intro-sheet.jpg`. Both are on this
branch only (review samples). The owner narrowed the plan to this one short film, so the intro's other six frames are
still waiting.

- **Clip:** one image-to-video clip from `start/2-lichKing.png`, made on the free Wan 2.2 image-to-video Hugging Face
  Space (ZeroGPU), 5 s long: 81 frames at 16 fps, 480x832 (`clips/2-lichKing.mp4`). It was made with
  `python3 tools/anime-pilot/gen.py 2-lichKing "<prompt>" 5`.
- **Prompt:** "anime film style, cinematic, the Lich King stands in a moonlit graveyard, his robes and frost swirling,
  blue soulfire flares on his staff, his eyes ignite, ghostly spirits rise from the graves around him, skeletal hands
  claw up from the earth, mist rolls in, slow camera push in to his face; his design, clothes and face unchanged".
  The negative prompt and the other settings are in `gen.py`: 6 steps, guidance 1 and 1.
- **Seed:** 1982842371, chosen at random by the Space. The first take was kept. Its face, crown, robes and staff hold
  true, with no melting and no extra limbs. Skeletal hands rise in the foreground, and at about 4.1 s the model cuts
  itself from the full figure to a close-up of the face. It reads as an edit, so I didn't retry.
- **Time and quota:** the clip took 62 s from call to file, so it used roughly a minute of the account's daily ZeroGPU
  allowance (well under a tenth of a free account's daily time).
- **Assembly** (ffmpeg): the clip was scaled to fill 720x1280, taken to 24 fps, and its last frame held for 1.5 s. A dark
  gradient rises at the foot from 3.9 s. Over it, "THE LICH KING" fades in at 4.2 s (Liberation Serif Bold), and
  "The dead march on the Last Keep" fades in at 4.7 s (Liberation Serif Italic). The audio is `src/films/intro.mp4`
  from 9 s to 15.6 s, faded in over 0.8 s and out over 1.3 s.

**The token, a fix to `gen.py`:** the Gradio client moves a token passed to it into an `x-hf-authorization` header.
The proxy fills only `Authorization`, so the Space saw the stand-in token, treated the call as anonymous and refused it
("exceeded your ZeroGPU runs limit"). The script now sends the stand-in in `Authorization`, where the proxy replaces it
with the owner's token. A fourth argument sets a fixed seed for a retry.

## ANIME-PILOT 2: the Undead Legion's warlord film, alive

`docs/samples/anime-pilot/undead-warlord-alive.mp4` is `src/films/undead-warlord.mp4` (15 s, 720 x 1280, 24 fps, H.264, faststart) with
each of its three shots made again by the video Space. The shots' lengths, the dips through black at 4.5 and 9 s, the fades, the
captions, the title and the sound are the shipped film's own. Beside it are `undead-warlord-alive-vs-old.mp4` (the old film on the left)
and `undead-warlord-alive-sheet.jpg`. The clips and their key frames are in `alive/`.

- **Clean plates:** the film's tool is WARLORD-FILMS-1 (`tools/warlord-films-1/` on `claude/warlord-films-1`, with
  `tools/eidolon-film/` from the same commit). Only the six key frames were rendered (`FRAMES=0,107,108,215,216,359`, about 1 min on the
  software driver; no captions are rendered) and graded with the film's own grade. Each shot's first frame went in as `input_image` and
  its last frame as `end_image`, so the camera move starts and ends where it did.
- **Finish:** `tools/anime-pilot/alive.py` (`keys`, `clip`, `finish`). The finish borrows that branch's `post.py` for the dips, fades
  and caption layers. Each 16 fps clip is stretched so its ends land on the shot's ends, then blended to 24 fps by motion
  (`minterpolate`). The sound track is copied from the shipped film.

| Shot | Length | Clip | Seed | Time |
| --- | --- | --- | --- | --- |
| The bell (swings and tolls, the camera sinks to the graveyard) | 4.5 s | 4.5 s | 133553000 | 55 s |
| The rising (three skeletons climb out and stand) | 4.5 s | 4.5 s | 1127244602 | 52 s |
| The Lich King (breathes, robes stir, the staff's fire flares, snow) | 6 s | 5 s, slowed to 6 | 1478405824 | 58 s |

Prompts (each with the negative prompt in `alive.py`, which adds "scene cut, transition, new objects, zoom"):
- bell: "anime film style, cinematic, an old bronze bell swings heavily back and forth in a ruined belfry and tolls, the camera sinks
  smoothly past it down to a misty graveyard at night, green ghost-lights drift, mist rolls between the gravestones; one continuous
  shot, no cuts, no new objects, the design unchanged"
- rising: "anime film style, cinematic, a misty graveyard at night, the earth cracks with green light and armoured skeleton warriors
  climb up out of the ground and rise to stand, their tattered cloaks stirring, eye sockets glowing, bones rattling, green motes and
  mist drifting; one continuous shot, no cuts, no zoom, the designs unchanged"
- lich: "anime film style, cinematic, a snowy graveyard at night, frost spreads over the ground, the Lich King stands between two great
  gravestones as the cold light rises on him, he breathes slowly, his robes and frost stir in the wind, the blue soulfire on his staff
  flares and flickers, his eyes glow, ghost-lights drift around him, snow falls; slow gentle camera ease in; one continuous shot, no
  cuts, his design, clothes and face unchanged"

All three were kept at the first take, with no morphing. What differs from the old film:
- Between the two pinned ends, the clip's own camera path runs a little ahead of or behind the render's.
- The pictures are softer: the Space makes them at 480 x 832, and they are scaled up.
- The Lich King's light comes up within about half a second of his shot, where the render brings it up over about 1.5 s. A try at
  pinning a key frame at 12 s, in two 3 s pieces, lit him just as early, so it was dropped.

**Quota:** a free account's daily ZeroGPU allowance covered five runs that day, the army introduction included: about 4.5 min of
generation in all. The Space reserves time by the clip's length (57 s for a 3 s clip), and the sixth call was refused with 45 s left.

## FILMS-ALIVE: every film, the same pass

The owner's call: every story film gets the Lich King's pass. Each film's shots, timing, camera, captions, title and sound are kept; only
its painted figures and props are animated, each shot from its first to its last clean frame. The finished film is written over
`src/films/<film>.mp4`, at about its old size, with its side-by-side and sheet in `docs/samples/anime-pilot/<film>/`.

`tools/films-alive/alive.py` does it for any film whose tool is listed in its `FILMS`: `kit`, `keys`, `clip`, `plates`, `finish`. It
renders the key frames raw from the film's own tool on its source commit, so the film's own `post.py` grades and captions the new frames
exactly as it did the old. It then copies the shipped film's sound back on. Shots the tool already animates, and pure camera or title
shots, keep their own frames (`plates`), which saves quota. A shot over 5 s is made from a 5 s clip, slowed. The seeds, times and prompts
are in each film's `log.json`.

The free quota is about five clips a day, so the queue runs about a film and a half a day. It is shared with other builders
(the witch film, 2026-12-19). The Space reserves time before a run by the clip's length (92 s for 4.5 s, 57 s for 3 s) and charges
what the run took (52 to 62 s). On 2026-12-19 the witch film's four runs took 3.8 min, the 77 s left was short of a 4.5 s clip's 92 s,
and the queue made nothing that day. With the whole day (2026-12-20): four clips (49 to 56 s each), then a 5 s clip's
105 s refused with 90 s left.

| # | Film | Tool | Shots to the Space | Status | Seeds |
| --- | --- | --- | --- | --- | --- |
| 1 | undead-warlord | warlord-films-1 | 1, 2, 3 | done (ANIME-PILOT 2) | 133553000, 1127244602, 1478405824 |
| 2 | orcs-warlord | warlord-films-1 | 1, 2, 3 | done 2026-12-20 (2.96 MB, was 2.57; the last shot's embers drawn larger and paler) | 1: 1157554886, 2: 2001833228, 3: 2126410559 |
| 3 | beasts-warlord | warlord-films-1 | 2, 3 (the grass already moves) | shot 2 made; shot 3 next | 2: 1044160990 |
| 4 | wildwood-warlord | warlord-films-2 | 2, 3 | keys rendered | |
| 5 | labyrinth-warlord | warlord-films-2 | 1, 3 (the maze from above is left) | keys rendered | |
| 6 | ogres-warlord | warlord-films-2 | 1, 3 (the bonfire already moves) | keys rendered | |
| 7 | infernal-warlord | warlord-films-3 | 2, 3 | keys rendered | |
| 8 | yokai-warlord | warlord-films-3 | 2, 3 (the lantern stair already moves) | keys rendered | |
| 9 | golems-warlord | warlord-films-3 | 2, 3 | keys rendered | |
| | intro; the nine army-broken films; the Eidolon films; keep-grows-1 to 5; the road; the nine endings | | | to do | |
