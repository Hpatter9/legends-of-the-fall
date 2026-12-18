# WARLORD-FILMS-3: three warlords' arrivals as films

The owner turned the in-engine story films off ([cine-off.md](cine-off.md)) and, after EIDOLON-FILM's Blender clips
([eidolon-film.md](eidolon-film.md)), asked for films in that style across the game. These are three of them: the warlord's arrival, the
first time a save meets the last boss of the Infernal Host, the Yokai Night Parade and the Golem Forge (the other six armies are
WARLORD-FILMS-1 and 2). Nothing is wired into the game here; EIDOLON-FILM-WIRE builds the player.

Upright 720 x 1280, 24 frames a second, MP4 (H.264 and AAC) only, in `docs/samples/warlord-films-3/`, with a contact sheet of six stills
each (`<film>-sheet.jpg`).

| Film | Warlord | Length | MP4 | Render | Contact sheet |
| --- | --- | --- | --- | --- | --- |
| [infernal-warlord](../samples/warlord-films-3/infernal-warlord.mp4) | Demon Lord, *Master of the Imp Hordes* | 14 s | 2.85 MB | 31 min + 3 min | [sheet](../samples/warlord-films-3/infernal-warlord-sheet.jpg) |
| [yokai-warlord](../samples/warlord-films-3/yokai-warlord.mp4) | Oni King, *Lord of the Night Parade* | 14 s | 2.73 MB | 62 min + 4 min | [sheet](../samples/warlord-films-3/yokai-warlord-sheet.jpg) |
| [golems-warlord](../samples/warlord-films-3/golems-warlord.mp4) | Forge Titan, *Master of the Eternal Forge* | 14 s | 2.62 MB | 53 min + 4 min | [sheet](../samples/warlord-films-3/golems-warlord-sheet.jpg) |

Each film has its own feel, apart from each other and from the Eidolons' (a sanctum's green and firelight):
- the Host is hellish: red sky, ash storm, lava rivers, the boss music;
- the Night Parade is uncanny and cold: moonlight, paper lanterns, cherry petals, the music box of `opening`;
- the Forge is industrial: iron gears, molten metal, sparks and crystal light, under `warend`.

The names and titles are the boss card's own (`src/render/bossTitles.ts`), and the Demon Lord's line is his entrance quote
(`src/bossWords.ts`).

## The films

### The Infernal Host (`infernal-warlord`, 14 s; music `boss`)

1. **The ash plain** (4.5 s): the burnt plain under a red sky, the volcano and the Host's fortress far off (the volcano land's painting),
   a river of lava winding down towards the lens between fire vents, an ash storm blowing across with ash and embers. The camera glides
   low over the river. Title: *The Infernal Host* (*The warlord comes*).
2. **The Host** (4 s): the imps and the devil wait in the red desert (the desert land's painting, pushed red), lit from behind by a sea of
   fire, restless, a lava river running towards us. The camera trucks low past them. *"My imps are hungry, little king. Feed them."*
3. **The Demon Lord** (5.5 s): a wall of fire springs up across the plain from its middle outwards; he walks out through it, the ground
   shaking at each step, the lava flaring at his feet; the camera pushes in and tilts up as he is lit. **DEMON LORD**, *Master of the Imp
   Hordes*.

### The Yokai Night Parade (`yokai-warlord`, 14 s; music `opening`)

1. **The shrine** (4.5 s): the moonlit shrine and its torii (the shrine land's painting, whole); paper lanterns hang along the path, and
   with no hand to light them they kindle one by one, from the gate down towards us, each with a soft glow round it and its own sway
   (`lantern_halo`, `lantern_sway`; no pair near the lens, where they read as flat blots); cherry petals drift. The camera rises slowly. Title:
   *Yokai Night Parade*.
2. **The parade** (4.5 s): fox spirits and the nine-tailed fox pass along the shrine's red-railed terrace, pale as ghosts, foxfire
   circling them; the lanterns before us burn cold and blue as they pass, and the falling petals darken to black. The camera trucks with
   them. *Where the parade walks, the blossom dies.*
3. **The Oni King** (5 s): night at the gate: a red lacquered torii (modelled) over wet black stone, warm lanterns on it, the shrine's
   painting behind, the parade's foxfire and dark petals carried on the air; beyond it he stands, a black shape; a drum-beat, every lantern
   flares blood red and he is lit in full colour (a warm key, the lanterns' red low in front, a red rim), the brightest thing in the night;
   the camera pushes in through the gate. (The director's notes: the first cut's gate stood in a pale blue fog and he read washed out.) **ONI KING**, *Lord of the Night
   Parade*.

### The Golem Forge (`golems-warlord`, 14 s; music `warend`)

1. **The forge** (4.5 s): the forge's hall (the forge land's painting) behind great iron gears turning in the foreground; a crucible tipped,
   molten metal pouring down into a channel that runs towards us in a storm of sparks; a smith's hammer throwing sparks in the dark. The
   camera glides in past the wheels. Title: *The Golem Forge*.
2. **The crystal deep** (4 s): the crystal cave under the forge (the crystal land's painting), crystals (modelled) crowding the foreground
   and pulsing in a slow wave of blue, violet and cyan light; in it the colossus and a stone golem stand dormant. The camera slides through
   the crystals. *Deep under the forge, the stone remembers.*
3. **The Forge Titan** (5.5 s): he stands dark between two great wheels; his furnace heart catches with a burst of sparks and a blow, the
   wheels behind him wind up to speed, the molten channels at his feet flare, and he is lit, towering; the camera low, pushing in and up.
   **FORGE TITAN**, *Master of the Eternal Forge*.

## When each plays (for the wiring)

The three warlords are their armies' last bosses (`src/sim/armies.ts`, wave 15: `demonLord`, `oniKing`, `forgeTitan`). Each film plays the
first time a save meets that boss, at the start of the wave's deploy, in place of the full boss entrance:

- **The code path:** `Game.startIntro` in `src/main.ts` (BOSS-ENTRANCE, [boss-entrance.md](boss-entrance.md)), called as the boss wave's
  deploy opens. It already finds `finalDef = finalBossOf(waveArmyOf(this.run)?.waves, this.run.stage)` and the boss, and builds
  `ek = entranceKey({ def: boss.def, ... })`.
- **The hook:** just before `const mode = entranceMode(...)`, when `finalDef && boss.def === finalDef`, the run is an army run
  (`waveArmyOf(this.run)?.id` is `infernal`, `yokai` or `golems`), it is not a quest's or a nemesis's boss (`!named && !boss.nem`), and
  `!hasMet(this.meta.entrances, ek)` (never met): play `films/<army>-warlord.mp4` (`infernal-warlord`, `yokai-warlord`, `golems-warlord`),
  holding the deploy as `sceneHold` does, then carry on into `entranceMode(..., true /* filmJustPlayed */, ...)`. Not under auto-replay
  (`this.auto`), as the entrance itself.
- **What follows:** the boss entrance's **short** version (the title card on the boss, a shake and a boom: `entranceMode` returns `short`
  when a film has just played), then the deploy and Fight!. `withMet` then marks the boss met, so later meetings get the entrance alone
  (and, as OWNER-LIST A asks, the final boss's full walk-in every later time).
- **Settings:** the films are story films, so they follow the Cinematics switch (`this.scenesOn()`); with it off (the default since
  CINE-OFF) the full entrance plays as today. Boss entrances "Off" should skip the film too.
- **Not the mid-bosses:** CINE-1110's `armyBoss` moment (`firstBossArmy`, `src/sim/firstBossScenes.ts`) is the armies' first boss (the
  devil, the nine-tailed fox, the sapphire colossus, wave 8), a different moment; these films are the warlords at wave 15.

## How they are made

All in `tools/warlord-films-3/` (`sh tools/warlord-films-3/make.sh` makes all three from nothing; `RESUME=1` carries on a render cut
short). They stand on EIDOLON-FILM's kit (`tools/eidolon-film/`), which is used as it is and not edited:
- **`film.py`**, the nine shots, on the kit's `stage.py` (the scene, cards, fire, fog and smoke volumes, embers, cracked ground, the
  camera) and `props.py` (worn metal).
- **`kit3.py`**, the new pieces, each moved by a function of the shot's time like the kit's:
  - lava and molten metal (`lava_mat`: heat churning along the flow, black crust plates riding on it, white-gold where hottest, dim at the
    banks) on ribbons laid along a curve (`ribbon`: a river on the ground, or a pour falling through the air);
  - sparks thrown from a point, falling under gravity, drawn as streaks along their flight (`Sparks`);
  - ash and cherry petals (`Flakes`; a modelled cupped, notched petal, its colour turned towards black by a value: `petal_mat`);
  - paper lanterns (`paper_lantern`: a ribbed paper globe, lacquered caps, a cord, a candle's light; lit, flickering and turned cold blue
    by `lantern_glow`);
  - gear wheels (`gear`: tapered teeth, spokes, a hub), a crucible on its tilt, crystals (`crystal`, `crystal_mat`: a dark six-sided body lit
    from within, brightest at its tip and edges);
  - a painted card that fades or is kept in shadow and then lit (`card_fade`, `card_tint`).
  - In `film.py`: a torii (pillars, tie-beam, swept lintel, black caps), the foxfire wisps.
- **`prep3.py`**, the paintings made ready: the lands cut to their skies and far country (their painted floors would stand up as walls),
  the bosses and their hosts trimmed. A painting delivered later in `src/art/warlord-films/` under its name is used in its place.
- **`script.py`**, each film's words and sound by time, in the kit's form.
- **`post.py`**, the kit's finish (`tools/eidolon-film/post.py`: grade, dips at the cuts, captions in the game's faces, the sound, the
  encodings) run as it is with this folder's script.

Rendered with EEVEE on this machine's CPU through lavapipe, at 4 samples a pixel and a finer volume grid than the kit's (`VTILE=4`; at 8 the
moonlit mist read as a chequer). A frame takes about 6 to 11 s (more with two renders at once); a film's 336 frames 31 to 62 min, the finish 3 to 5 min. The render times in the table are each film's last full render; the Yokai's two re-shot shots took 83 min more, run beside the Golems.

### What should go back into the kit

`lava_mat` / `ribbon`, `Sparks`, `Flakes` (ash, petals, snow), `paper_lantern` / `lantern_glow`, `gear`, `crystal` / `crystal_mat`,
`card_fade` / `card_tint`, and `post.py`'s wrapping (the kit's `post.py` could take the script module as an argument). `film.py`'s
`main()` is the kit's loop; the kit could export it.

## Stand-ins, and the paintings asked for

[warlord-films-3-art-prompts.md](warlord-films-3-art-prompts.md), with a row in [art-needed.md](../art-needed.md):
- the Infernal Host as a crowd (today a dozen of the one imp, some mirrored);
- the Night Parade with its masks, crows and monks (today the fox and the nine-tailed fox repeated);
- the dormant golems (today the colossus and the stone golem);
- the burnt plain in three depth layers (today the volcano land's one painting).

## Checked

- Each film's contact sheet looked at; shots that read poorly in the test renders were redone before the full render (washed-out
  floors, a faceted ridge, black lanterns, pastel crystals, lava that read as sand, the sky's edge in the Demon Lord's shot).
- No game code changed, so no typecheck, build or tests were run.
