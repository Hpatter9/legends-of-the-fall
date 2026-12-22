# INTRO-FILM: the game's intro, a film shot in Blender

**Status:** the owner chose the shadow play as the intro ([intro-shadow.md](intro-shadow.md)), and it is `src/films/intro.mp4` now. This film's
file, its kit (`tools/intro-film/`) and its art prompts are gone; the note stays as the record of what it gave the Eidolon films' kit.

> **The second cut replaces this one:** [intro-film-v2.md](intro-film-v2.md) (34 s, `intro-v2.mp4`): parallax through the paintings,
> moving warlords, volume fire, modelled ravens and the five heroes at dawn. The first cut below stays as a record. Since this note:
> - **The hook is decided:** the film plays after the title card's **Begin**, so it starts with sound, then the king's pick.
> - **The kit took back its pieces:** `face_camera`, `dark_ground`, the raven and the props, music in pieces and the size-following
>   rate are in `tools/eidolon-film/`; `tools/intro-film/props.py` and `post.py` are gone.

The game's first moment: one film of 42 s, played on a new save's first launch, before the title card and the king's pick. It is built
like a trailer: the fallen realm, the last keep standing alone, the dark closing in on the war table, the armies' lords, the king's plea,
the ravens carrying it out, the heroes who answer, and the title. It is made the way the Eidolon films are (EIDOLON-FILM,
[eidolon-film.md](eidolon-film.md)): the owner's paintings as lit cards in a real 3D set, moving cameras with depth of field, fog, fire,
smoke, embers and ash, a graded finish, few words, and the game's own music and cues. Nothing is wired into the game here (that is
EIDOLON-FILM-WIRE's player; the hook is below).

## The film

[`intro.mp4`](../samples/intro-film/intro.mp4): 720 x 1280, 24 frames a second, 42.25 s, H.264 and AAC, **6.6 MB** (about 2.35 MB for
15 s, as the brief asks). Contact sheet: [`intro-sheet.jpg`](../samples/intro-film/intro-sheet.jpg) (one still a shot).

| # | Shot | Length | What it shows | Words |
| --- | --- | --- | --- | --- |
| 1 | The fallen realm | 4.5 s | The camera cranes down into the ruined hall of the old kings at dusk (`land-ruins`). A snapped column frames the left edge and a fallen drum lies in the foreground. Fires burn in the scorched floor, whose cracks glow. Smoke rolls up, and ash and embers drift. | *The realm has fallen.* |
| 2 | The last keep | 5 s | The key art of the last keep (`key-last-keep`), with mist drifting through its valley in two layers. Ravens circle its towers and lightning breaks twice behind it. The camera pushes in and up. | *One keep still stands.* |
| 3 | The war table | 5.5 s | By candlelight, the keep's piece stands at the heart of the war table's map. The nine armies' pieces slide in on it one by one. The dark spreads over the map from its edges with a rim of embers before it. The camera sinks towards the keep. | *Nine armies close in.* |
| 4–6 | The lords | 3 x 1.75 s | Three quick cuts: the Lich King in the graveyard, the Demon Lord in the volcano and the Orc Warlord in the war camp. Each strides out of the haze in his own land, lit from behind, and the camera is low and pushing in. | (none) |
| 7 | The plea | 4.5 s | Night on the war table: the king's letter sealed in red wax beside the map, lit by one candle, its smoke rising. The camera sinks to the seal, which is still warm. | *The king seals one last plea…* |
| 8 | The ravens | 5 s | High over the realm at dusk, fourteen ravens burst up past the lens and fan out over the lands to the horizon. The camera tilts up after them. | *…carried by raven to every land.* |
| 9 | The heroes | 5.5 s | Dawn over the highlands. The knight, samurai, archer, paladin and ranger stand on a ridge and the camera trucks low along them. | *And heroes answer.* |
| 10 | The title | 7 s | The keep again at first light, lit warm, with ravens wheeling and embers rising. The camera pulls back and down as the name comes up. | **LEGENDS OF THE / LAST KEEP** |

**The sound** (`tools/intro-film/script.py`) is the game's own music, laid in four pieces crossfaded where they meet:
- `villain` under the realm, the keep and the table;
- `boss` under the lords (the main theme in fragments);
- `camp` under the plea (the theme slowed, on a music box);
- `victory` from the heroes on (the theme's hook on trumpets, horns and violins).

Cues from `src/sfx/cues` sit at their moments: wind and crackle in the ruins, thunder with the lightning, rune slides as the pieces move, a
hit on each lord's cut, paper at the letter, rustles and a whoosh as the ravens burst out, the great horn with the heroes, and a hit and a
chime on the title. Measured: -19.9 LUFS integrated, peaks -3.1 dBFS.

**Words:** the captions echo the title card's line (`TITLE_BEAT` in `src/titleBeat.ts`: "Nine armies have broken the kingdom. One keep still
stands..."), so the film and the card that follows it tell the same story. They are burned in, set in the game's faces and kept inside the
middle 74% of the width (a tall phone crops the sides). The title is a new caption kind, `logo`.

## Where it plays in the game (for the wiring)

**The moment:** a new save's first launch, before anything else. `src/main.ts`, in the start-up (`init`), the block
`if (needsKing(this.meta)) { ... }` (about line 604):

```ts
} else {
  // (FIRST-HOUR-2: the game's name and a line of its story come first)
  await titleBeat();          // <- the intro plays just before this
  await pickKing(this.meta);
}
```

- The film plays at `await titleBeat()`, only on the branch without a seed (a test page with `?seed` skips the king's pick, and should
  skip the film too).
- **What follows it:** the title card (`titleBeat`: the ornate sheet "Legends of the Last Keep" with its line and **Begin**), then
  `pickKing`, then (in `needsStarter`) the `opening` scene and the starter pick.
- The film's end, or Skip, goes on to the title card, as the Eidolon films go on to their cards. The film and the card overlap a little
  (both name the game), and the card's Begin is the first tap the player makes.
- A save that already has its king never sees the film again by itself. A replay belongs in the codex's Scenes or Settings, if the owner
  wants one.

**The player:** EIDOLON-FILM-WIRE's `playFilm` (`src/eidolonFilm.ts`) plays any MP4 by URL. Its `Film` type and its test only know chain
films today, so the wiring needs:
1. widen `Film` to a film by name;
2. let `test/eidolon-film-wire.test.ts` accept `intro.mp4` in `src/films/` (it fails today on a file not named for a chain's film);
3. drop `intro.mp4` into `src/films/`. `build.mjs` then copies it and caches it offline as it does the others.

**Autoplay:** on a first launch the page has had no tap yet, so the film can only start muted. Either play it muted with a "Tap for sound"
mark, or put the title card's Begin first and play the film after the tap, with sound, then go to the king's pick. The second gives the
music its due.

**Reduced motion:** as `filmPlan` does for the chains: offer it behind a "Watch" on the title card, not play it by itself.

## How it is made

`sh tools/intro-film/make.sh` makes it from nothing (`RESUME=1` carries on a render cut short):
- **`film.py`**: the ten shots, on the Eidolon films' stage (`tools/eidolon-film/stage.py`, imported as it is, never edited). Each shot
  builds its scene and moves everything by its time, so any frame renders alone and the same every time.
- **`props.py`**: what the intro models where the game has no painting:
  - **the raven**: a body lofted through its sections from beak to tail, a wedge of a tail, and two-part wings with five fingered
    primaries. The wings beat at the shoulder and the wrist, the downstroke quicker than the up, the hand lagging. The feathers are black
    with a blue-violet sheen.
  - **the broken column**: fluted, snapped off jagged.
  - **rough ground**, and **falling ash**, some of it still glowing.
  - **the war table's map with the dark spreading over it**: a shader whose reach closes from the edges to the keep, behind a rim of
    embers.
- **`prep.py`**: the paintings made ready (cut-outs trimmed, a vista's sky and lands cropped). A painting delivered under its name in
  `src/art/intro-film/` is used in its stand-in's place.
- **`script.py`**: the words and the sound by time.
- **`post.py`**: copied from the Eidolon films' finish and grown. It keeps the same grade, dips at the cuts, fades and captions, and adds
  the `logo` caption, music in several crossfaded pieces, and one encoding (H.264 in MP4) whose rate ceiling follows the frame's size.
- **`sheet.py`**: the contact sheet.

**Paintings used:**
- the places: `cine/key-last-keep`, `cine/land-ruins`, `land-graveyard`, `land-volcano`, `land-warcamp`;
- the skies: `vista/highlands` (its sky and lands);
- the war table: `war-table/table`, `map`, `keep-5`, `keepbase`, `candle`, and the nine `army-*` pieces;
- the letter: `quest-board/paper-letter-sealed`;
- the lords: `cine/foe-lichKing`, `foe-demonLord`, `foe-orcWarlord`;
- the heroes: `heroes/{knight,samurai,archer,paladin,ranger}-portrait`.

All of these are already in the game and credited. No new asset ships.

**Render time:**
- EEVEE on this machine's CPU through lavapipe, 4 samples a pixel.
- The 1,014 frames took about **1 h 45 min** of rendering: two renders side by side, each on half the shots and each about 15 s a
  frame, so about 6.5 s a frame overall. With the opening shot rendered twice, the wall time was about 1 h 55 min.
- The finish (grade, captions, sound, encoding) took **7.5 min**.
- One container restart cut the first render short; it carried on from the frames on disk.

**What should go back into the kit (`tools/eidolon-film/`):**
- `face_camera`, to turn a standing card to a moving camera;
- `dark_ground` (no shine, little bump: a fine bump on a shiny ground sparkles at 4 samples);
- the raven (`props.py`), which the Rookery's films will want;
- `post.py`'s music in pieces and its size-following rate;
- running two renders side by side on split shots, which `make.sh` here does. It halves the wall time on this four-core machine.

## The art asked for

(Withdrawn with the film.) What was asked for:
- the last keep in three depth layers (today the key art is one flat picture);
- the king's hands sealing the plea (today the letter alone; no face, as the king is chosen after);
- the five heroes from behind on a ridge (today their portraits face us).

The painted ravens are already asked for by RAVENS.

## Checked

- I looked at the contact sheet and full-size frames of every shot.
- I reworked the opening shot's column and floor after its first full-size frames read poorly (speckled, like a paper cup), and rendered
  that shot again.
- Earlier passes of small test frames fixed the following:
  - the fog walls over the lords;
  - the washed-out heroes;
  - the ravens' sky running out at the top of the frame;
  - the ember rim's glare on the plea's map.
- ffprobe: 42.25 s, 720 x 1280, 24 frames a second, H.264 and AAC.
- Loudness (EBU R128): -19.9 LUFS, peaks -3.1 dBFS, with no silent stretch.

No game code changed, so typecheck, tests and the web build were not run.
