# Handoff: INTRO-SHADOW (branch `claude/intro-shadow`)

A video sample of a new intro, a shadow play before stained glass. **A sample only:** nothing in the game is wired to it,
`src/films/intro.mp4` is untouched, `package.json` and `src/updates.ts` are untouched, no pull request. Read
`docs/notes/intro-shadow.md` first: the beat sheet with times, the art used, the sound, the weak list.

## What is done

- The whole film, 36.5 s, 720 x 1280, 30 fps, H.264 yuv420p + AAC, faststart, 7.5 MB, -19.4 LUFS (peak -2.8 dBFS):
  `docs/samples/intro-shadow/intro-shadow.mp4`, with `intro-shadow-sheet.jpg` (4 frames a second).
- A look test cut from the same render (10.4 to 22.9 s): `look-test.mp4`, `look-test-sheet.jpg`.
- The last pass (captions, march, warlords) is described in the next table; the film on the branch's head has it. Nothing was left running or unfinished when this was written, so there is no WIP commit.

## The director's last notes

| Note | State |
|---|---|
| The first caption ran off the screen | **Answered.** Every caption is drawn on the screen, not in the scene (`legend()` in `film.js`): baseline y 1200 (the king's two lines at 1010 and 1064), 42 px, centred. Checked in full-size stills at 1.5, 2.1 and 2.7 s. |
| The smoke read as black rocks | **Answered, but slight.** `plume()` now draws five thin plumes (two blurred layers, about 30% and 55% dark, under about 60 px wide, none by the keep) and embers. In a still they are faint. If the director still does not see smoke, the fallback they named is glow and embers only: remove the `plume(...)` call in `armies()`. |
| The large front soldiers all looked like one skeleton | **Answered.** Since the last pass there are no larger front figures: `COLUMN` puts one minotaur, werewolf or brute at a time between files of spearmen. The golem is out: it reads as a lump. |
| The caption "One keep still stood." lost its last word | **Answered.** Soft near spears and orc heads on the `near` plane covered it, and "Then the nine armies came." too. Captions now have their own plane over everything (`LEGEND`, `legend(t)`; `uWords` in `gl.js`) and run by the film's clock, so two that were cut off at a scene's change now fade out. |
| Front figures merged with the keep | **Answered.** `vanguard()` is gone. One column (`COLUMN`, each kind's outline width in `KINDS`, `GAP`), all lower than the keep's rock and passing behind it; banners dip there; the siege tower is on the hazed `far` plane. |
| The warlords overlapped | **Answered.** The Demon Lord and the Minotaur are smaller and at the sides, the Lich King stands higher between them, and only spearmen follow in the column's tail. |
| Earlier list (king, warlords to the ground, Minotaur in 60 px, ravens spread, ridge room and weapon raise, first light at once, other armies) | **All in this render.** |

Not answered because not asked, but known weak (also in the note): the king has no profile; under two seconds a hero; sound never heard by the builder; 36.5 s against the 28 to 36 asked for.

## Rendering

```bash
npm install                       # once: the game's fonts come from node_modules/@fontsource
sh tools/intro-shadow/make.sh     # about 10 to 11 minutes on four cores
```

`make.sh`: `prep.py` (10 s), two `render.mjs` side by side on half the film each (about 9 minutes, a second a frame each, software
GL), a two-pass encode at 1500 kb/s, `sound.py`, `sheet.py`. It writes straight into `docs/samples/intro-shadow/`.
For one scene: `python3 tools/intro-shadow/stills.py 12.5,14,15.2 [columns] [cell width]` gives a sheet of stills in under a minute at
`tools/intro-shadow/work/stills/sheet.jpg`. The look test is cut by hand from `work/video.mp4` (the commands are in the git log's
neighbours: `ffmpeg -ss 10.4 -to 22.9 ... ; sound.py look.mp4 look-test.mp4 10.4 22.9; sheet.py`).

## Where each part lives (`tools/intro-shadow/`)

| File | What |
|---|---|
| `prep.py` | Cuts the paper: each painting's alpha blurred and pulled to black (`FIGURES`), the walk cycles as strips (`strip`), the land paintings small for the glass's colours. Writes `work/` (ignored by git). |
| `gl.js` | The two shaders. `GLASS`: leaded panes, the light behind, panes unlit / dead / cracked, stars, the king's lancet, the rose. `COMP`: planes over the glass (far hazed, back with the fire's glow, mid black, glow added, near soft), dust, shafts, grain. |
| `puppet.js` | `RIGS` (each figure's joints, in the painting's own pixels), `drawPuppet`, cloth in strips, `drawFrame` for walk strips, the two ravens. |
| `film.js` | The play. `T` (scene starts), one function a scene (`flame`, `armies`, `lords`, `king`, `lands`, `ridge`, `title`), `BANDS` (the cloak and wing wipes), `frame(t)`. |
| `render.mjs` | Serves the folder, steps `FILM.frame(t)` in Chromium, pipes PNGs to ffmpeg. `--from --to --out --still --step --crf`. |
| `sound.py` | `MUSIC` and `SOUNDS` by time, the mix and mux. Its `T` must match `film.js`'s. |
| `sheet.py`, `stills.py`, `make.sh` | Contact sheet, stills sheet, the whole run. |

## Traps I met

- **Black on black vanishes.** Anything black in front of anything black is gone. That is why the Lich King is on the hazed `far`
  plane, the two near warlords on the `back` plane with a glow climbing them, and the host walks the horizon line rather than the
  ground below it. Check every new figure against what is behind it.
- **Do not erase a plane to fade it.** Lowering a plane's alpha shows the glass pattern through the figure (ghostly). Use the back
  plane's glow (`uFog`) or the far plane's tint instead.
- **Bulky sheets merge.** Golems and brutes shoulder to shoulder become a wall; each kind has its own room in `KINDS`.
- **Captions in scene space move with the camera.** Keep them on the screen (`legend()`).
- **A phone crops about 65 px a side** (`object-fit: cover`). Keep faces, eyes and words inside x 85 to 635.
- **The page loads `film.js` once.** A render already running keeps the old code; kill it before re-rendering (`pkill -f
  tools/intro-shadow/render.mjs`), and never start a second `make.sh` beside a running one: they share `work/a.mp4`.
- **Foreground commands time out at ten minutes**; `make.sh` takes about that, so run it in the background and read
  `work/a.log` and `work/b.log` for progress.
- **Grain costs bitrate.** At the first grain strength 12 s came to 11 MB; it is 0.022 now and the two-pass encode holds 7.5 MB with
  no banding (checked on a brightened night frame).
- **Sound is unheard.** Levels are measured, timing is by the tracks' written tempo (`victory` at 108 beats a minute: three beats a
  land, the last chord at 32.5 s). If scene times move, move `sound.py`'s `T` and cues with them.
- `docs/samples/` is ignored: `git add -f`. Never put a model name in code, comments, docs or commits.
