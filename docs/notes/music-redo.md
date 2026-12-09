# MUSIC-REDO: the score made again, in Suno

The owner: "I'm not feeling it." The whole score is to be redone. The owner makes the tracks in Suno, on a paid plan so the game may use
them, the way ChatGPT paints the art. This branch makes that easy and readies the game to take the files. **No music the player hears
changes here:** until a new track lands, the old one plays.

## What there is

- **The plan:** `src/render/musicPlan.json`. It holds the new score, 17 tracks in place of today's 21.
  - **Shared parts.** The whole score's sound (`common`), its shared motif (`motif`, a five-note call described in words) and what to
    keep out (`exclude`).
  - **Each track:** its name, title, priority, loop or once, target length, where it plays, its mood, its Suno style, and the old ids
    it replaces.
  - **Merges:**
    - `camp` also takes the old `tavern` theme, which nothing reaches now.
    - `calmap` also takes the old tower map's, which an old save alone can open.
    - The six Calamity heralds share four tracks: II with III, IV with V.
  - **One source.** The docs, the ingest and the game all read this one file.
- **For the owner:** `docs/music-needed.md`, written from the plan by `node tools/music-redo/doc.mjs`. It holds:
  - how to make and upload (Custom, Instrumental on, two takes, WAV, `music-source/<file name>` on a `music/<name>` branch, a PR
    "Music: <name>", nothing else changed);
  - the list (priority, file name, length, loop or once, status, the old tracks it plays for);
  - every prompt in full (title, style, exclude styles);
  - today's music, track by track: where it plays, its mood, loop or once, and its new track.

  Every style fits Suno's 1000-character box (661 to 819).
- **The ingest:** `node tools/music-redo/ingest.mjs [ids] [--src DIR] [--kbps N] [--dry]` takes each `music-source/<id>.<wav|mp3|flac|m4a|ogg>`:
  1. **Looping or trimming.** `tools/music-redo/loop.py` handles each kind of track.
     - **A loop.**
       - **Tempo:** read from the autocorrelation of its onsets.
       - **End of the steady music:** where the loudness falls 8 dB under the song's middle, before any fade or ending.
       - **Choosing the loop:** among loops [A, B] with B near that end, at least half the song and 20 s long, it takes the one whose
         few seconds before A sound most like the few before B. Sound is compared as band spectra, frame by frame, and a whole
         number of bars is preferred.
       - **Lining up:** B is nudged to the sample where the two waveforms line up.
       - **The file:** 0.1 s of silence (the page's `LOOP_START`), the song to B, its last 0.25 s crossfaded (equal power) into the
         music before A, then 1.2 s more from A. The game plays the intro once and loops [A, B], as it already does for a track with
         an intro (`loopWindow`).
     - **A sting:** the silence round it is trimmed.
  2. **Levelling:** to -18 LUFS with true peaks under -1 dBTP. This is `tools/epic-music/loudness.mjs`'s `level`. A peaky master that
     Opus pushes over has its own peaks held down first.
  3. **Encoding:** to Opus at 40 kbps, into `src/audio/redo/<id>.opus`.
  4. **Measuring on a phone:** as the old files are, so the page's trims treat it alike.
  5. **Writing:** into `src/render/redoManifest.ts`.
  6. **The record:** `docs/music-needed.md` is written again (the track marked Landed), and what was found is kept in
     `tools/music-redo/ingested.json`: the tempo, the loop, how well its ends match, and the seam's step.

  `--dry` does it all into `/tmp/music-redo` and changes nothing.
- **The listening page:** `npm run web && node tools/music-redo/listen.mjs`, then open `/listen-music.html`. For every track it offers:
  - **Play,** from its start, as the game plays it;
  - **Seam:** the loop's last six seconds running into its start again, through the same Web Audio loop window the game uses;
  - **the end alone and the start alone;**
  - **Old,** the track it replaces;
  - what the ingest found.

  A track not landed is listed as needed. `--shot <file>` takes a picture of it (`docs/samples/music-redo/listen-standins.webp`, from
  the stand-in test).
- **The wiring:** `src/render/musicRedo.ts` (pure).
  - `redoOf(id)` gives the landed file that plays for an old id (`town` is the camp's), or null.
  - `epicOf` and `loadSting` in `epicMusic.ts` ask it first. So do `playbackLufs` and `stingGain` in `audioMix.ts`, which take the
    new file's own measures for their trims.
  - `build.mjs` copies `src/audio/redo/*.opus` to `audio/redo/` and lists each in the service worker, so the new music plays offline.
  - **What does not change.** Only the file behind an id changes. Which id plays when is untouched (`battleMusic.ts`):
    - the battle track runs from wave to wave;
    - the boss track takes a boss's wave;
    - the victory sting leads into the triumph loop;
    - every place keeps its music, and every scene its score.
  - The shipped manifest is empty.

## Tested end to end

- **Stand-ins** (`python3 tools/music-redo/standin.py <dir>`), test tones that are never shipped:
  - a "song": a soft intro, then a 4-chord progression four times, then an ending that fades;
  - a "sting" with silence round it.
- **The ingest found:**
  - the loop at 15.45 to 71.45 s of the 80 s song: after the intro, before the fade, 120 BPM, its ends matching perfectly and its seam
    step 0.002;
  - the sting trimmed to 5.03 s;
  - both levelled to -18 LUFS, at -1.1 and -10.1 dBTP.
- **In the browser** (`node tools/music-redo/e2e.mjs`, after `npm run web`): the camp played `audio/redo/camp.opus` and the victory sting
  `audio/redo/victory.opus`. Neither old file was fetched, and the service worker listed both.
- **Taken out again:** the stand-ins were removed, the manifest emptied and the game built again. The same check then found the old
  `camp.opus` and `victory.opus` playing.
- **Tests:** `test/music-redo.test.ts` checks:
  - the plan: 15 to 25 tracks, every old id replaced exactly once, a sting for a sting and a loop for a loop;
  - every prompt: under 1000 characters, with the shared sound and motif, its tempo, key or mode, "instrumental", and a loop's "no
    fade out";
  - the docs: every track by file name, status and prompt;
  - the resolver, both shipped and with a track landed;
  - every landed entry levelled;
  - the build serving `audio/redo/`.

## Landing a track (for builders)

1. **Ingest:** `node tools/music-redo/ingest.mjs <id>`.
2. **Listen:** `npm run web` and `node tools/music-redo/listen.mjs` to hear the seam.
3. **Re-run, if needed:** if the loop's ends do not match well (the page marks a match under 0.8 or a seam step over 0.05), run the
   ingest again on a different take, or on the take extended.
4. **Test:** `npm test -- music`.
5. **Commit:** `src/audio/redo/`, `src/render/redoManifest.ts`, `tools/music-redo/ingested.json` and `docs/music-needed.md`.
6. **Once every track has landed:** the old files in `src/audio/` (and their rows in `tools/epic-music/loudness.json`, `epicManifest.ts`)
   can go, with the synth fallback's mapping (`SYNTH_OF`) kept for a browser that cannot decode Opus.
