# EIDOLON-SHADOW: the Eidolons' films as shadow plays

The owner's wish: every cinematic told as the new intro is (`intro-shadow.md`), black paper before stained glass. These are the Eidolons' films, in
place of the Blender ones of the same names (`eidolon-film.md`), so the game plays them with no other change (`eidolon-film-wire.md`).

720 x 1280, 24 frames a second, H.264 and AAC, -23 LUFS, each no larger than the film it replaces.

## What each Eidolon has to itself

| | Its glass | How it moves | Its weather | Its surprise |
| --- | --- | --- | --- | --- |
| **Askel** | Banked coal: smoked panes, and the leading between them molten | Everything runs | Embers, heat that bends the air | The window under the floor is his hide, and there is an eye in it |
| **Nivra** | The ice of a mere: long slabs in level beds, night and pearl above the water's line, bottle green going down to black | Everything is slow, and coils | Snow; breath, and rime | The picture turns over: he walks on the ice, then the ice is a ceiling and he hangs from it, with her for a sky |
| **Voltara** | A night of slanted shards; the leading is her copper wire, with current in it | Seen only when lightning strikes: each flash finds the picture changed | Dry grit, then rain on the slant, then rain at last falling straight | She is nearer at every strike; the window's leading runs from her hand |

The creature is always its own painting. What burns in the painting is cut out and shines through the black paper in its own colours; his gallop and
his howl are the painter's own poses (`art-source/eidolon-epic/`).

## Askel: The Hound Comes Home

- **The Hearth Below** (`askel-prologue`, 16.5 s, was 16). The Summoner in her hall hears the floor breathe, and we sink through it to a head as big as
  the hall, asleep. An ear, then the eye. He bursts out and runs under the hills, under the trees and the lit windows, and comes out on the crest to howl.
- **The Kennel Fires** (`askel-part`, 14.5 s, was 14). Along the burning kennels with the red wolves to an iron collar as wide as a cartwheel. The
  Ash-Mane lifts it over his own head: "The fire's kennel is mine." It drops straight past him to the ground. Then the smoke behind him opens its eyes.
- **The binding** (`askel-binding`, 16.5 s, was 16). The heart, the collar, the bell. She rings it, once. Something runs past the windows; runs back,
  nearer; and comes in over the altar. He looks down at her; she holds out her hand; he lowers his head to it, and the collar closes.

## Nivra: Under the Mere

- **Under the Mere** (`nivra-prologue`, 16.5 s). A hunter crosses the ice by lantern: "The pack ran south. Not hunting. Running." The picture turns over, and we
  see what is under his feet. The ice breaks round one great eye.
- **The Glass Mere** (`nivra-trial`, 15.5 s). Ayame walks out to the ice's edge. Nivra goes up and up out of the water and comes down to ask:
  "You have the pieces. Do you have the nerve?" The blades come out. The breath takes the picture with frost, and Ayame is still standing.
- **The binding** (`nivra-binding`, 16.5 s). The scale, the pearl, the breath. The Summoner draws the phial's cork; every fire gutters blue; the floor clears to
  ice with her under it, and she comes up round the pillars to the Summoner's hand.

## Voltara: The Copper Goddess

- **The Dry Storm** (`voltara-prologue`, 16.5 s, was 16.2). A weathercock that will not settle; seven strikes on the same tower and not a drop of rain;
  and in the light of each, a woman on the hills, nearer every time, until the seventh, when she stands over the keep. Then a hand as tall as a door
  against the hall's window. It knocks three times. The Summoner puts her own to the glass, and the wire turns from blue to copper.
- **The Lightning Heights** (`voltara-trial`, 17.6 s, was 16). Kwame climbs; each bolt lands closer. She lets two golems down on copper wires, as a
  puppeteer does; he cuts one from its wires, and she lets the other go. Everything goes dark and silent. Then the great strike, on his raised blade.
  He gets up. She leans down to look: "You did not let go." "Now find me a door."
- **The binding** (`voltara-binding`, 17.6 s, was 17.4). The coil, the clock, the storm in its glass, set down one at a time; the cork drawn, and the
  clock starts again. Three knocks, at a door this time. The bar is lifted. She stoops under the lintel and comes in, the door shuts, the storm stops,
  and it rains.

`voltara.js`, `prep_storm.py` (her cutting) and `sound_storm.py` (her sound) are hers alone; `sound.py` and `make.sh` take in any `sound_*.py`.

## Making them

```bash
python3 tools/eidolon-shadow/prep.py                               # cuts the paper and the light, into work/ (ignored)
sh tools/eidolon-shadow/make.sh askel-prologue:2640 ...            # a film and the most kilobytes it may be; about 2.5 minutes each
node tools/eidolon-shadow/render.mjs --film askel-part --still 0:14:24 --cols 8 --w 250 --sheet x.jpg     # a sheet of stills, to work from
```

`gl.js` each Eidolon's glass and the air they share; `kit.js` the planes, puppets, fire and words; `askel.js` and the rest, an Eidolon each, its films as
functions of the time; `sound.py` the music and cues by time, measured and brought to -23 LUFS.

Things to know:
- **Paper hides the light behind it.** Whatever is drawn by the kit rubs itself out of the light plane first; a shape filled by hand must do the
  same with `block`, or a fire behind it shines through.
- **A head turned at its joint** opens a gap at the throat unless the body keeps a little more than the head took (`cut`).
- **A pose never changes in one frame**: `turned` squeezes the puppet edge-on and opens it as the next pose.
- **Words** stay inside x 85 to 635, which all three phones show.

## Weak, honestly

- The sound is measured, never heard. It needs a listen.
- The Summoner has three poses. She goes from one to the next by turning edge-on, as a paper puppet does (`turned`); her arm does not itself move.
