# ARMY-BROKEN-FILMS: "an army broken", nine short films

The owner on EIDOLON-FILM's Blender clips: "These are so much better", and they want films in that style across the game, each with its
own feel ([eidolon-film.md](eidolon-film.md)). This is the set for the first time the player beats each army: nine short films of 7.5 s,
one per army (`src/sim/armies.ts`). Its warlord falls, its banner dies its army's way, and its piece topples on the war table. A victory
beat, not a story. Nothing is wired into the game here; the shared film player is EIDOLON-FILM-WIRE's (a full-screen video with Skip,
then the existing card; MP4 from `src/films/`, cached offline). The hook for each is below.

## The films

Upright 720 x 1280, 24 frames a second, MP4 only (H.264 and AAC, `faststart`), in `docs/samples/army-broken-films/`, each with a
contact sheet of six stills (`army-broken-<army>-sheet.jpg`).

| Film | Army | The warlord | The banner | MP4 | Sheet |
| --- | --- | --- | --- | --- | --- |
| [army-broken-orcs](../samples/army-broken-films/army-broken-orcs.mp4) | Orc Warband | topples (lies) | burns | 1.44 MB | [sheet](../samples/army-broken-films/army-broken-orcs-sheet.jpg) |
| [army-broken-undead](../samples/army-broken-films/army-broken-undead.mp4) | Undead Legion | dissolves from his crown | crumbles to dust | 1.33 MB | [sheet](../samples/army-broken-films/army-broken-undead-sheet.jpg) |
| [army-broken-beasts](../samples/army-broken-films/army-broken-beasts.mp4) | Beast Packs | topples, breaks into dust | raked by claws | 1.32 MB | [sheet](../samples/army-broken-films/army-broken-beasts-sheet.jpg) |
| [army-broken-wildwood](../samples/army-broken-films/army-broken-wildwood.mp4) | The Wildwood | topples, breaks into leaf-litter | rots and withers | 1.40 MB | [sheet](../samples/army-broken-films/army-broken-wildwood-sheet.jpg) |
| [army-broken-labyrinth](../samples/army-broken-films/army-broken-labyrinth.mp4) | The Labyrinth | turns to stone, shatters | turns to stone, breaks | 1.36 MB | [sheet](../samples/army-broken-films/army-broken-labyrinth-sheet.jpg) |
| [army-broken-ogres](../samples/army-broken-films/army-broken-ogres.mp4) | Ogre Clans | topples, breaks into snow | pole snaps, falls | 1.16 MB | [sheet](../samples/army-broken-films/army-broken-ogres-sheet.jpg) |
| [army-broken-infernal](../samples/army-broken-films/army-broken-infernal.mp4) | Infernal Host | burns away from his feet | hellfire from its heart | 1.36 MB | [sheet](../samples/army-broken-films/army-broken-infernal-sheet.jpg) |
| [army-broken-yokai](../samples/army-broken-films/army-broken-yokai.mp4) | Yokai Night Parade | burns away in foxfire | blue foxfire | 1.42 MB | [sheet](../samples/army-broken-films/army-broken-yokai-sheet.jpg) |
| [army-broken-golems](../samples/army-broken-films/army-broken-golems.mp4) | Golem Forge | forge-light dies, breaks into dust | red-hot, cools, breaks | 1.38 MB | [sheet](../samples/army-broken-films/army-broken-golems-sheet.jpg) |

Each is 7.5 s (180 frames). The nine together are 12.2 MB (1.2 to 1.4 MB each, about the rate the brief asks for: 2.5 MB for 15 s). Each was sent to the director as it landed.

## The three shots (the same for every army, so the nine sit together as a set)

1. **The fall** (2.5 s). The warlord's painting (`src/art/cine/foe-<boss>.webp`) stands in his land (the army's cine land painting far
   back, fog, the land's own air drifting through it), the camera low and pushing in. The last blow lands as a white flash on him. Then:
   - **topples** (Orcs, Beasts, Wildwood, Labyrinth, Ogres, Golems): he reels, then goes over sideways and a little away, gathering speed,
     with a small bounce where he lands, a burst of the land's dust (snow for the Ogres) and a jolt of the camera, which eases back and
     pans after him to hold him lying across the frame. The Minotaur Champion turns to stone under the blow and shatters where he lands;
     the Forge Titan's forge-light goes out as he falls;
   - **comes apart where he stands** (Undead, Infernal, Yokai): an edge of light eats him (the Lich King from his crown down, in grave
     green; the Demon Lord from his feet up, in hellfire; the Oni King from his feet up, in blue foxfire), what is left of him rising
     off him as motes.
   Caption: *The Orc Warlord falls.* (the boss's name from `src/sim/foes.ts`), high in the sky above him on a dark band (the kit lays a
   line low, where it fell across the warlord's robe; `post.py` moves it, the director's note).
   A toppled warlord breaks up into his dust as he lands, so he is never left lying as a flat painting (the director's note on the first
   cut); the Orc Warlord's film, approved before that note, keeps him lying.
2. **The banner** (2.25 s). The army's banner on its pole (dark wood or iron, a crossbar with knobs, a brass spearhead and collar), the
   cloth a real hanging cloth moved by the wind, its crest the shield of the army's own war-table piece. It dies its army's way:
   - Orcs: **burns** from its foot up, flames riding the burning edge, embers;
   - Undead: **crumbles to dust**, its colour draining to grey, its weave stiffening, then falling apart in pieces with a grave-green edge;
   - Beasts: **raked by claws**, three tears opening across it at once, the cloth whipping;
   - Wildwood: **rots**, browning and withering inward from its edges, leaves falling;
   - Labyrinth: **turns to stone** and breaks apart in pieces;
   - Ogres: its pole **snaps** at the blow, splinters flying, and the banner goes down over the stump into the snow;
   - Infernal: **hellfire** eats it from its heart outwards, crimson flames in the hole;
   - Yokai: the paper nobori **burns in blue foxfire** from its foot up;
   - Golems: the iron plate **glows red-hot, cools and cracks**, falling apart with sparks.
3. **The table** (2.75 s). The War Room's own table by candlelight (`art-source/war-table/table.png`, the map, the candle, the keep
   at stage 3 and the two neighbouring armies' pieces out of focus behind), the army's piece standing on the map, the camera easing in.
   It rocks, once, twice, and goes over: the owner's painting of the piece toppled (`fallen-<army>.webp`) takes its place under a puff of
   dust, a flash and a jolt. Caption: the army's name and its clear title's word, **ORC WARBAND** / *Routed* (`sceneFamilies.ts`).

Sound: the game's victory music (`src/audio/victory.opus`) under all of it, with the blow, the fall (a slam and thud; stone breaking;
bones; a burning; a hum), the banner's death (fire and crackle, stone, a claw slash, rustling, a crack and slam, a forge's boom and
crack) and the piece's fall (a drum hit) from `src/sfx/cues` (`tools/army-broken-films/script.py`).

## The hook (for the wiring builder)

Each film plays where the army's first-clear scene plays today, and the card that follows today follows it:

- **Where:** `src/main.ts`, the wave's end (`settle`, about line 6009):
  `if (army && this.pay?.firstClear) void this.queueScene({ kind: 'armyClear', army: army.id });`
  `queueScene` (line 1369) asks `dueScene` (`src/sim/sceneRules.ts`) for the unseen scene of the moment, `clear:<army>`
  (`src/sim/sceneFamilies.ts`, `clearScene`), and `playDue` (line 1420) marks it seen, plays it if Cinematics is on
  (`this.scenes.play(this.filmFor(id), players)`) and then shows its end card (`this.endCard(id)`).
- **The swap:** in `playDue`, when `id` is `clear:<army>` and `src/films/army-broken-<army>.mp4` is there, play the film with the shared
  player in place of `this.scenes.play(...)`. Nothing else changes: the scene is still marked seen before it plays, so the film plays
  **once**, at the army's first clear (`firstClear` is per tier in `settleWave`, but the scene is seen after the first, on Normal);
  `queueScene` already skips it in Auto (`this.auto`) and with Cinematics off.
- **What follows:** `this.endCard(id)`, the scene's reveal, `{ kind: 'nextArmy', after: <army> }`: the next army's card if the stars
  open it. Then the run's result as today (`Army defeated!`).
- **The Scenes list:** `momentText` says "The first time an army is cleared."; replaying `clear:<army>` there can play the film too.
- **Files:** `army-broken-<army>.mp4` for `orcs`, `undead`, `beasts`, `wildwood`, `labyrinth`, `ogres`, `infernal`, `yokai`, `golems`
  (the ids in `ARMIES`), into `src/films/` and the service worker's `FILES` (`build.mjs`).

## How they are made

All in `tools/army-broken-films/` (`sh tools/army-broken-films/make.sh [army ...]` makes them from nothing; `RESUME=1` carries on a
render cut short), on top of EIDOLON-FILM's kit, which is imported and run as it is, never edited:

- **`armies.py`**: each army's own look as data: its land, warlord and fall, its banner (cloth, trim, shape, crest box on its piece),
  how the banner dies, its air (embers, motes, grass, leaves, dust, snow, sparks, petals) and its light.
- **`prep.py`**: the pictures made ready: the paintings, trimmed; the nine banners made from the data, each with the crest cut from the
  shield on the army's war-table piece in a soft gold-ringed medallion. A painting delivered under the same name (or the banner sheets
  and highlands of the prompts) is used in place of a stand-in. `python3 tools/army-broken-films/prep.py <out.jpg>` shows the nine banners.
- **`kit.py`**, the shared kit, over `tools/eidolon-film/stage.py`:
  - `dissolve_mat`: a painting (or a banner) as a card that can come apart: a mask eats it along a field (from its foot up, its crown
    down, its heart out, in cells, from its edges in, or along three claw rakes), with a lit edge and a charred band behind it; its
    colours can be turned (to stone, ash, rot or red heat) keeping their light and dark, and the whole faded (the table's swap);
  - `card` with a hinge at its foot, so it can topple;
  - `Cloth`: a banner as a grid of vertices hanging from its head, moved each frame by travelling waves (gusts, and `stiff` for a
    banner turned to stone or iron);
  - `Drift` and `Burst`: what is in the air, and a puff of dust, chips, snow or splinters, each **one mesh** rewritten every frame
    (`Swarm`);
  - `Flames`: EIDOLON-FILM's flame cards in any colours (the Infernal's crimson, the Yokai's blue foxfire).
- **`film.py`**: the three shots, driven by each army's data.
- **`script.py`**: the words and sounds, in the shape the kit's finish reads.
- **`post.py`**: runs the kit's own finish (`tools/eidolon-film/post.py`: grade, dips at the cuts, captions in the game's faces, sound)
  with this set's script, making the MP4 only.
- The contact sheets are the kit's `sheet.py`.

Render cost on this machine (CPU only, lavapipe, 4 samples, 720 x 1280):
- a frame takes 6 to 9 s alone, 9 to 15 s with two or three films rendering side by side; a film's 180 frames took 20 to 50 minutes
  (Orcs 35 min, Beasts 51, Yokai 52, Golems 39, two or three at once), the nine about four hours of wall time in two to four streams;
- the finish (grade, captions, sound, the MP4) takes about 100 s a film;
- `make.sh` renders in chunks of 60 frames, each a fresh process, carrying on from the last frame on disk (`RESUME=1`): a container
  restart midway lost nothing but the frame in flight.

### What should go back into the kit

- **One mesh per swarm.** EIDOLON-FILM's `Embers` makes one object per ember. Here, a few hundred such objects (embers, dust and a
  burst) with several lights made a frame cost 27 to 40 s; a swarm written into one mesh each frame (`kit.Swarm`) costs nothing.
- **Shadows from the key light alone.** Every other shadowed light (fires, flashes, rims) cost about five seconds a frame on the
  software driver; with shadows on the key light only a frame is 6 to 9 s, and the fires and flashes read as well. (`film.py`'s
  `PROBE=noshadow|keyonly|allshadows` measures it.)
- `dissolve_mat`, `Cloth`, `Flames` (fire in any colour) and `card`'s hinge are general and would serve the Eidolon sets (a binding's
  sigil burning away, a banner, a figure coming apart).
- `post.py`'s wrapper shows how a set can reuse the finish with its own script and only one encoding; the kit's `post.py` could take
  the script module and the encodings as arguments.

## Stand-ins, and the paintings asked for

[army-broken-films-art-prompts.md](army-broken-films-art-prompts.md), with a row in [art-needed.md](../art-needed.md):
- **The nine war banners**, painted (three sheets of three): today each is made in code from its colours with the crest cut from its
  war-table shield, which reads, but is flat cloth with a medallion.
- **The highlands**, the Ogre Clans' land: there is no cine painting of it, and the highlands vista stands in.

Everything else is the owner's own paintings: the nine warlords, the lands, the war table, its map, candle, keep and the nine pieces
standing and toppled.
