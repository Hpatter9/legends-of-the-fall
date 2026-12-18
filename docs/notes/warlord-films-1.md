# WARLORD-FILMS-1: the warlords' arrivals for three armies

The owner, on the EIDOLON-FILM prototype: "These are so much better." These are the first films in that style beyond the Eidolons: the
arrival of each army's warlord (its last boss) the first time a save meets him, for the Orc Warband, the Undead Legion and the Beast
Packs. Two other builders take the other six armies (WARLORD-FILMS-2 and 3). Nothing is wired into the game here (EIDOLON-FILM-WIRE builds
the player); the hook each film needs is below.

Each army has its own feel, and none borrows the Eidolon films' sanctum, fire-pit or altar:
- **The Orc Warband** is brutal and loud: a warcamp at dusk, war drums booming on a beat, the Red Tusk's banners rippling in the fires'
  heat, smoke, the horde marching on the drum, the Warlord walking out of the smoke between pillars of fire. Hot reds and black.
- **The Undead Legion** is cold and slow: a belfry's bell tolling over a graveyard at night, green ghost-light, mist, the dead clawing out
  of cracked green earth, frost running over the ground and the Lich King's staff catching blue. Teal, green and ice blue.
- **The Beast Packs** are wild: autumn plains at dusk, eyes opening in the tall grass, the pack howling on a ridge under the moon, a
  stampede rolling in a wall of dust and the Boar King skidding to a halt out of it. Gold, rust and violet.

## The films

Upright 720 x 1280, 24 frames a second, MP4 (H.264 and AAC) only, in `docs/samples/warlord-films-1/`, each with a contact sheet of six
stills (`<film>-sheet.jpg`).

| Film | Length | MP4 | Render | Contact sheet |
| --- | --- | --- | --- | --- |
| [warlord-orcs](../samples/warlord-films-1/warlord-orcs.mp4) | 15 s | 2.6 MB | about 1 h 50 min | [sheet](../samples/warlord-films-1/warlord-orcs-sheet.jpg) |
| [warlord-undead](../samples/warlord-films-1/warlord-undead.mp4) | 15 s | 2.6 MB | about 1 h 35 min | [sheet](../samples/warlord-films-1/warlord-undead-sheet.jpg) |
| [warlord-beasts](../samples/warlord-films-1/warlord-beasts.mp4) | 15 s | 2.5 MB | about 1 h 10 min | [sheet](../samples/warlord-films-1/warlord-beasts-sheet.jpg) |

Each film has the same three beats: the army's land and mood with its title, the army itself with one line, then the warlord, his name and
his title. The words are the game's own: the army's title and setup line from its story film (`src/sim/sceneFamilies.ts`, shortened), the
boss's name (`src/sim/foes.ts`) and title line (`src/render/bossTitles.ts`). His quote is left to the entrance card that follows the film.

### The Orc Warband: "The Red Tusk Rides" (`warlord-orcs`, 15 s; music `boss`)

1. **The warcamp** (4.5 s): the camp at dusk under a red sky, its painting far behind. The camera trucks low past a war drum booming in the
   foreground (its hide jumping on each beat, the fires flaring with it), through hide banners painted with the Red Tusk's hand, rippling
   in the heat, to orcs rocking to the drum round a bonfire; smoke rolling up, embers. A war horn, then the drums. Title: *The Red Tusk
   Rides* (The Orc Warband).
2. **The horde** (4.5 s): the horde coming on through the smoke, rank on rank of grunts, chieftains and brutes, every step on the drum,
   their banners over them and the camp's fires behind them; the camera low before them, giving ground. *Smoke on the horizon. Drums.*
3. **The Warlord** (6 s): the drums stop. The horde stands aside in two lines; two pillars of fire roar up behind the smoke, and out of it
   walks the Warlord, step by heavy step, to stand over the camera; the earth jolts as he stops, a burst of dust round his feet.
   **ORC WARLORD**, *Lord of the Red Tusk*.

### The Undead Legion: "The Graves Open" (`warlord-undead`, 15 s; music `opening`)

1. **The bell** (4.5 s): night. High in a ruined belfry's timbers an old bronze bell swings and tolls twice (the game's chime an octave
   down); the camera sinks past it to the graveyard below: leaning stones in the mist, green ghost-lights drifting, the chapel, its gates and
   green banners and the moon behind (the top of the graveyard's painting). Title: *The Graves Open* (The Undead Legion).
2. **The rising** (4.5 s): low among the graves the earth cracks with green light and the dead climb out of it one after another, the
   skeletons and their Bone Captain, lit green from below, bones clattering. *The graves along the old road have been opened from the
   inside.*
3. **The Lich King** (6 s): frost runs over the ground towards the camera; the mist parts, and between two great stones stands the Lich
   King; his staff's cold flame catches, the ghost-lights circle him, and the camera eases in and up to him. **LICH KING**, *The Frozen
   Crown*.

### The Beast Packs: "The Thundering Herd" (`warlord-beasts`, 15 s; music `battle`)

1. **The grass** (4.5 s): the autumn plains as the sun goes, the camera skimming the tops of the tall grass (26,000 blades, each swaying in
   rolling gusts), leaves blowing through; one pair of amber eyes opens in the dark of it, then another, and another, nine in all,
   blinking. Rustling. Title: *The Thundering Herd* (The Beast Packs).
2. **The howl** (4.5 s): moonrise over a grassy ridge (modelled, the plains' sky and moon behind it); the pack stands along the crest, the
   alpha throws back its head under the moon and howls, and the others lift their heads after it. *The grass lies flat in a line that
   points at the keep.*
3. **The Boar King** (6 s): the ground shakes; a wall of golden dust rolls over the plain towards the camera, the herd dark inside it;
   out of it the Boar King charges through the grass (parting it) and skids to a stop over the camera in a burst of dust and leaves.
   **BOAR KING**, *King of the Thundering Herd*.

## Where each plays: the hook (for the wiring builder)

All three play at one moment: the first time a save meets the army's last boss on his wave (wave 15 of the army's run). That is
`Game.startIntro` in `src/main.ts` (BOSS-ENTRANCE, `docs/notes/boss-entrance.md`), called by the new wave's deploy (`newWave`'s end:
`this.startIntro()`, or `startIntro(true)` after any due story scene). In it, once the boss is found and its entrance key made:

```ts
const ek = entranceKey({ def: boss.def, quest: named ? qb!.id : undefined, nemesis: boss.nem?.id });
```

the first meeting is `!hasMet(this.meta.entrances, ek)` (`bossEntranceRules.ts`). The film goes there, for an army's own warlord (not a
quest battle's boss, not a nemesis), with entrances not off:

```ts
// WARLORD-FILMS: a warlord's first meeting has his film first; the short entrance follows it
const WARLORD_FILMS: Record<string, string> = { orcWarlord: 'warlord-orcs', lichKing: 'warlord-undead', boarKing: 'warlord-beasts' };
const wf = !named && !boss.nem && settings().bossEntrance !== 'off' && !hasMet(this.meta.entrances, ek) ? WARLORD_FILMS[boss.def] : undefined;
if (wf && FILMS_HAD.includes(wf) && !reducedMotion()) {
  this.meta.entrances = withMet(this.meta.entrances, ek);
  saveMeta(this.meta);
  this.sceneHold++;
  void playFilm({ url: `films/${wf}.mp4` }).finally(() => {
    this.sceneHold--;
    this.introduced.delete(key);   // (startIntro keeps a wave from being introduced twice)
    this.startIntro(true);         // (the film just played: the short entrance, `entranceMode(..., filmJustPlayed)`)
  });
  return;
}
```

- **What follows it:** the boss entrance's short version (BOSS-ENTRANCE: the camera on the boss, the title card on the war banner with his
  name, epithet and quote, a shake), then the deploy as ever: the wave waits under both, and the fight starts when Fight! is pressed.
- **Mark it met before it plays**, so a film skipped or a page closed mid-film does not play it again (as the entrance itself does).
- **Not under auto-replay** (`this.auto` already returns earlier), and only with entrances on: "Boss entrances: Off" plays neither.
- **Reduced motion:** the entrance (full, as today) in its place, and the film left to a "Watch" (as EIDOLON-FILM-WIRE's `filmPlan`
  offers it), for instance in the codex's page for the boss.
- **The player:** EIDOLON-FILM-WIRE's `playFilm` (`src/eidolonFilm.ts`) and its build step (`src/films/` to `out/web/films/`, listed for
  offline play, `__FILMS__`) take these as they are, if its `Film` type is loosened to a plain `{ url }` (today it carries an Eidolon
  chain and part) or a `warlordFilm(boss)` is added beside `filmOf`. The files go in `src/films/` as `warlord-orcs.mp4`,
  `warlord-undead.mp4` and `warlord-beasts.mp4`.
- **The other armies' warlords** (WARLORD-FILMS-2 and 3) fit the same table: one more line each.

## How they are made

All in `tools/warlord-films-1/` (`sh tools/warlord-films-1/make.sh` makes all three from nothing; `RESUME=1` carries on a render cut
short). It is built on the shared kit, `tools/eidolon-film/` (`stage.py` and `props.py`), imported and never edited:

- **`sets.py`**, the set pieces, built in Python in Blender:
  - war drums: a barrel of dark staves (each seam cut by the angle round its axis), iron hoops, a hide head, laced down its sides with rope;
  - war banners: a pole, a crossbar and a cloth grid rippling in the wind (waves down and across it, more at its free foot), stained and
    hemmed, its foot torn into tongues, and the Red Tusk's hand painted on it: lifted as a mask from the Orc Warband's own war-table piece
    (`src/art/war-table/army-orcs.webp`), red on hide or soot-black on red cloth; a banner seen from its unlit side glows with the
    fires through it (`glow`), the painted cloth and its hand together, never a blank slab;
  - gravestones (arched, pointed, crosses; bevelled slabs of mossed, pitted stone) leaning every way; the two great stones beside the
    Lich (`carved_grave_mat`, `chip`) worked by a mason: a sunken panel framed by a groove, a cross in the head, worn lines of letters,
    grime in the cuts, chipped edges bitten out of the outline, moss thick at the foot, and dark, so the Lich is the brightest thing there;
  - a belfry's bronze bell turned on a lathe (a thick sound-bow, bands, a crown of loops, a clapper) swinging in a ruined timber frame;
  - autumn grass: tens of thousands of blades, each a few bent triangles, gold at the tips with the low sun shining through them, bent by
    rolling gusts and pressed flat round a beast pushing through;
  - eyes in the grass (each pair opening at its own moment, blinking), falling leaves (cupped, tumbling, blown), ghost-lights (green motes
    wandering or circling a point, some with a light of their own);
  - the owner's paintings as cards, turned or tinted as a shot needs; a figure lit from behind gets a rim of light (`halo`: a card behind
    it of the painting's shape spread a few pixels and softened, glowing in the light's colour, so only its edge shows), as the wolves
    against the moon.
- **`film.py`**, the nine shots (three a film); everything moves by functions of the shot's time, so any frame renders alone.
- **`art.py`**, the paintings made ready: every warlord, troop and land from `src/art/cine/`, each cut-out trimmed; the plains', the autumn
  land's and the graveyard's skies as the top of each painting, for a backdrop behind real ground; a delivered painting under a stand-in's
  name in `src/art/warlord-film/` is used in its place.
- **`script.py`**, each film's words and sound, by time: the game's music (`boss`, `opening`, `battle`) under its cues (war horn and drums,
  hooves and rumble, howls, bones, frost and the bell).
- **`post.py`**, the finish: a copy of the kit's (the same grade, dips at the cuts, fades and captions in the game's faces), reading this
  set's script, able to play a cue slower (the bell), and making the MP4 only.

Rendered with EEVEE on this machine's CPU through the software Vulkan driver (lavapipe), at 4 samples a pixel. The three films rendered side by side, each in chunks of 60 frames resumed across one container restart: about 19 s a frame for the Orcs (the warcamp, its fires and smoke, is the heaviest shot of the nine), 16 s for the Undead and 12 s for the Beasts, so about 1 h 50 min, 1 h 35 min and 1 h 10 min of render (one film alone runs at about 12.5 s a frame). The finish (grade, captions, sound, encode) takes about 3 minutes a film. The Beasts film is encoded a little harder (`CRF=28 MAXRATE=1150k`, both now settable on `post.py`) to keep its grass under 2.5 MB; the other two use the defaults (crf 26, 1500k).

The director's first look asked for three fixes, each a re-render of only the shots it touched (the frames of the others kept): the Orcs'
left banner, a blank grey slab at 1.5 s and 11.1 s, given its painted cloth (`glow`; the warcamp and the Warlord shots, 252 frames); the
headstones either side of the Lich carved, chipped, mossed and darkened (the Lich shot, 144 frames); the wolves on the ridge, black blobs,
given a moonlit rim (`halo`; the howl, 108 frames).

### What should go back into the kit

- **`VTILE=4`** as the default. At 8 (the kit's), a dense volume (the graveyard's mist, the stampede's dust) shows the volumes' grid as a
  checker; at 4 it is a fine grain under the film grain, at no cost in time on this machine.
- **Lights' `volume` and `specular_factor`** as arguments of `stage.light`: a big back light lighting a smoke or mist box turned it into a
  flat glowing wall, and its glints on anything glossy into white blobs.
- **`post.py`'s slowed cue** (`(at, file, volume, rate)`) and an MP4-only switch.
- **`sets.py`'s `Banner`, `Grass`, `Leaves`, `Wisps`, `halo`, `carved_grave_mat` and `figure(..., tint, mirror)`**, and `art.py`'s `_top` (a painting's sky for a
  backdrop): any film with banners, a field, autumn or a night of ghost-lights can use them.

## Stand-ins, and the paintings asked for

[warlord-films-1-art-prompts.md](warlord-films-1-art-prompts.md), with a row in [art-needed.md](../art-needed.md), asks for:
- **the herd at a gallop** (war boars and werewolves running): today the stampede's herd is the Boar King's and the wolves' own paintings,
  darkened and repeated in the dust, the weakest part of the Beasts' film;
- **the black and red pack wolves howling**: today the alpha's and the white wolf's paintings, tinted and mirrored;
- **an orc war-drummer**, clubs raised: today nobody beats the drums;
- **the dead clawing out of their graves**: today the skeletons are their standing paintings lifted out of the ground.
