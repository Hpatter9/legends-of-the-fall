# MUSIC-REDO: the score made again from licensed music

The owner: "I'm not feeling it." The whole score is to be redone. The first plan had the owner make the tracks in Suno; the owner has
dropped that. The new source is **human-composed music under licences fit for a commercial game on Google Play**: CC0 first, then CC-BY
or OGA-BY (credited on the Credits page and in CREDITS.md), never NC or ND, and, to be safe, never share-alike or GPL. This branch holds
the track list, the candidates for each track, the pipeline that makes any source into what the game plays, the listening page to choose
by, and the wiring that swaps a track in by name. **No music the player hears changes here:** until a chosen track lands, the old one plays.

## What there is

- **The plan:** `src/render/musicPlan.json`. It holds the new score, 17 tracks in place of today's 21.
  - **The score's one sound** (`sound`), and for each track its name, title, priority, loop or once, length, where it plays, its mood,
    a short **brief** to judge candidates by (instruments, tempo, key or mode, energy), and the old ids it replaces.
  - **Merges:**
    - `camp` also takes the old `tavern` theme, which nothing reaches now.
    - `calmap` also takes the old tower map's, which an old save alone can open.
    - The six Calamity heralds share four tracks: II with III, IV with V.
  - **One source.** The docs, the ingest, the listening page and the game all read this one file.
- **The candidates:** `music-source/sources.json`, up to three for each track (51 in all). Where they were sought:
  - **OpenGameArt:** 30 searches (orchestral, dark fantasy, epic, boss, battle, gothic, choir, victory, defeat, lament...), 1,456 music
    pages read with their licences (`tools/music-redo/oga.py`, kept for the next search);
  - **Kevin MacLeod's incompetech:** his whole catalogue's listing (1,443 pieces, all CC-BY 4.0), sifted by instruments and feel;
  - **not searched:** FreePD (closed: its site says so), Free Music Archive (its search builds its results in the browser, so a script
    reads none), itch.io (a Cloudflare check refuses scripted visits) and Pixabay (refuses scripted visits). Any of them can still be
    searched by hand, and a find added to `sources.json`.
  - **Two composers carry the set,** so it sounds like one game: **Alexandr Zhelanov** (20 candidates; OpenGameArt; CC-BY 3.0 and 4.0,
    one OGA-BY 3.0; dark-fantasy orchestral, Diablo-like) and **Kevin MacLeod** (13; incompetech; CC-BY 4.0). Where a CC0 piece fits, it
    is the third candidate (18 CC0 in all: RandomMind, Umplix, yd, Emma_MA, Juhani Junkala, Cethiel, Sorth, TAD, Eldritch Grim,
    CleytonKauffman).
  - **Each candidate** names its title, composer, page, file, licence, licence URL, the credit to give it, and why it fits the brief.
  - `node tools/music-redo/fetch.mjs [ids]` downloads them into `music-source/candidates-src/` (kept out of git), reading each
    OpenGameArt page's licence again first and skipping any that no longer says CC0, CC-BY or OGA-BY; a zip's largest audio file is taken.
  - `node tools/music-redo/candidates.mjs [ids]` makes each into what the game would play: its loop from at most its first 200 s (or its
    sting, cut to half again its length at most), levelled to -18 LUFS, at 32 kbps (an audition copy), into `music-source/candidates/`, with
    what was found in `music-source/candidates.json` (the loop, the tempo, how well the loop's ends match, the seam's step, the loudness).
- **For the owner and the director:** `docs/music-needed.md`, written by `node tools/music-redo/doc.mjs`. It holds:
  - how to choose (fetch, make the candidates, listen, pick one per track, then land it with its credit);
  - the list (priority, name, length, loop or once, status: its number of candidates, Landed, or a Gap);
  - for each track its place, mood and brief, and its candidates with their composer, licence (linked), why, and how the game would play them;
  - today's music, track by track: where it plays, its mood, loop or once, and its new track;
  - landing a track.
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
- **The listening page:** `npm run web && node tools/music-redo/listen.mjs`, then open `/listen-music.html`. For every track: its brief, the
  old track it replaces, the new one once landed, and each candidate (its title linked to its page, its composer and licence, why it was
  picked), each with **Play** (from its start, as the game would), **Seam** (the loop's last six seconds running into its start again,
  through the same Web Audio loop window the game uses), **End** and **Start**, and the figures `candidates.mjs` found. `--shot <file>`
  takes a picture of it (`docs/samples/music-redo/listen-candidates.webp`).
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

## The owner's picks, landed (2026-12-09)

The owner auditioned the candidates and chose 13; for 4 tracks they kept today's music. Each pick's id and title were checked against
`sources.json` (all 13 agree), its source copied to `music-source/<track>.<ext>` (kept out of git, being large: `music-source/picks.json`
says which candidate each is, and `fetch.mjs` gets it again), and taken in by `ingest.mjs`, made exactly as its audition copy was (a loop
from at most the first 200 s) but at 40 kbps.

| Track | Pick | Composer | Licence | As it plays |
| --- | --- | --- | --- | --- |
| battle | You won the battle but not the war | Alexandr Zhelanov | CC-BY 4.0 | loop 5.6 to 53.6 s (48 s), ends match 0.85 |
| boss | Boss Battle Music | Juhani Junkala | CC0 | whole, 123.4 s, as its composer made it to loop |
| victory | Medieval: Victory Theme | RandomMind | CC0 | sting, 15.2 s |
| defeat | Medieval: Defeat Theme | RandomMind | CC0 | sting, 14.1 s |
| triumph | Heroes Theme | Alexandr Zhelanov | CC-BY 3.0 | loop 43.4 to 104.8 s (61 s), ends match 0.93 |
| calmap (and tower) | Dark Castle - Part I | Umplix | CC0 | loop 3.1 to 95.5 s (92 s), ends match 0.88 |
| opening | Unexplored (short version) | TAD | CC0 | whole, 27 s, repeating |
| solemn | Fantasy: Lament for a Warrior's Soul | RandomMind | CC0 | loop 3.1 to 136.0 s (133 s), ends match 0.68 |
| comic | Medieval: Minstrel Dance | RandomMind | CC0 | whole, 56.3 s, as its composer made it to loop |
| warend | Return | Alexandr Zhelanov | CC-BY 3.0 | loop 49.2 to 127.2 s (78 s), ends match 0.63 |
| gorvak | Confrontation (without voice) | Alexandr Zhelanov | CC-BY 4.0 | loop 99.7 to 199.8 s (100 s), ends match 0.56 |
| herald4 (and herald5) | Epic Trial | Eldritch Grim | CC0 | loop 12.1 to 47.8 s (36 s), ends match 0.52 |
| herald6 | A Darkness Opus | Alexandr Zhelanov | OGA-BY 3.0 | loop 55.9 to 196.7 s (141 s) of its first 200 s, ends match 0.67 |

- **Kept as they are:** camp (and tavern), deploy, spire, herald2 and herald3 play their old tracks.
- **Battle:** the source is 56 s in all, so no longer clean loop is in it: the 48 s loop stands.
- **Opening:** too short to find a loop in (39 s). It now plays **whole and repeats**: the silence round it trimmed (27 s left), its
  last second crossfaded into its first (`loop.py`'s `whole`), so after the first time it runs on without a gap or a jump (the seam's
  step 0.002). Holding it (playing it once, then silence until the scene ends) would leave most of the opening film unscored.
- **Boss and comic:** both were made by their composers as seamless loops ("Seamlessly Looping", "Loop_Minstrel_Dance"); the files'
  ends join their starts with a jump smaller than an ordinary step inside the music (0.10 against a typical 0.25 for the boss, 0.04
  against 0.07 for the dance) and with the same loudness either side. They play **whole as made** (`loop.py`'s `native`) rather than
  the shorter windows the loop finder cut for the auditions (which scored 0.55 and 0.32).
- **Levels:** all at -18 LUFS, peaks -1.3 dBTP and under. The heralds IV and V track is almost all bass: on a phone it measures 5.8 LU
  under its plain loudness, and the page's trim, made from the two together, put it 2.9 LU over the target on headphones. The mix now
  counts a track no more than 2.5 LU under its plain loudness (`PLAIN_SPAN` in `audioMix.ts`), which no older file reaches.
- **Credits:** in `CREDITS.md` (the new score's own list under the music) and on the Credits page (`src/data/credits.ts`): Alexandr
  Zhelanov (CC-BY 4.0, CC-BY 3.0, and OGA-BY 3.0 for A Darkness Opus, each credited and linked), Juhani Junkala, RandomMind, Umplix,
  TAD and Eldritch Grim (CC0, named anyway).
- **Tests changed with the requirement:** `epic-music`, `music-loudness` and `audio-mix` read the measures and the file of what plays
  (the landed track's, else the old one's), as the page does.
- **Old files:** the replaced tracks' old files still ship (about 3.7 MB, beside the new score's 6 MB); they can go once nothing points at them.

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

1. **Copy the pick:** its source, `music-source/candidates-src/<candidate>.<ext>`, to `music-source/<track>.<ext>`; then **ingest:** `node tools/music-redo/ingest.mjs <track>`.
2. **Listen:** `npm run web` and `node tools/music-redo/listen.mjs` to hear the seam.
3. **Re-run, if needed:** if the loop's ends do not match well (the page marks a match under 0.8 or a seam step over 0.05), run the
   ingest again on a different take, or on the take extended.
4. **Credit it:** a CC-BY or OGA-BY track's credit (`sources.json`'s `credit`) in `CREDITS.md` and `src/data/credits.ts` (`PLAYER_CREDITS`; `test/store-credits.test.ts` checks the page names every creator), in the same change.
5. **Test:** `npm test -- music credits`.
6. **Commit:** `music-source/<track>.<ext>`, `src/audio/redo/`, `src/render/redoManifest.ts`, `tools/music-redo/ingested.json` and `docs/music-needed.md`.
7. **Once every track has landed:** the old files in `src/audio/` (and their rows in `tools/epic-music/loudness.json`, `epicManifest.ts`)
   can go, with the synth fallback's mapping (`SYNTH_OF`) kept for a browser that cannot decode Opus.
