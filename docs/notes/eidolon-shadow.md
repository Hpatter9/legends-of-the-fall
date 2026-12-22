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
| **Aurelan** | A rose window of night: its panes open one after another, out from the sun, each its own colour of morning | Slowly, and each film in one unbroken take; everything that stands throws a long shadow, which swings as he rises | Stars, wind in the grass, birds at first light | The hill she climbs in the dark is him, and his mane is the sunrise |
| **Vaelkhar** | The plainest: clear quarries in a diamond net, with a sprig of grey vine on each. He puts it out, a pane at a time | He does not need to: he moves other people's shadows | Snow, or none; what frightens is what stops | Her shadow lets go of her |
| **Gorm** | A wall: thick chunks of cast glass laid in courses, in dark mortar, chipped at their edges; moss, grey, thin dawn gold, and coals in some | Everything is heavy, and rises; the courses grind along each other | Stone dust, chips, a few leaves | He is already in the picture: the hill the keep stands on is his shoulder, and the hall's floor is his hand |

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
  "You have the pieces. Do you have the nerve?" "We said that we would come back." The blades come out. The breath takes the picture with frost, and Ayame is still standing.
- **The binding** (`nivra-binding`, 16.5 s). The scale, the pearl, the breath. The Summoner draws the phial's cork; every fire gutters blue; the floor clears to
  ice with her under it, and she comes up round the pillars to the Summoner's hand.

## Gorm: The Stone That Answered

His story is the chain's as rewritten (`src/sim/eidolonChainData.ts`, `eidolonTrials.ts`); no humour (`docs/design/voice.md`).

- **The Stone That Answered** (`gorm-prologue`, 17.5 s). Duchess strikes one stone at the foot of the wall, dawn after dawn. Then she knocks three times, and it
  knocks three times. She does not step back. We draw away from her, and away, until the hill has a face; and it opens its eyes.
- **The Old Quarry** (`gorm-trial`, 16 s). A knight walks up to a heap of stone, which gets up a block at a time. "Now I will lean on you." The hammer
  comes down, as big as a house, and stops on his shield. "We have been safe on your stones."
- **The binding** (`gorm-binding`, 17 s). The flake, the mark, the stone. The floor swells as a hill does and breaks, and what lifted it is a hand, with the altar and
  the Summoner standing on the palm. It carries them up through the vault to his face.

Duchess is drawn, not cut from a picture (`duchess` in `gorm.js`): old, long-coated, horns swept back, a beard and an iron bell, as
`docs/design/duchess-script.md` has her. Nothing in the film explains her. It can take her new paintings when they land.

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

## Aurelan: The Lion of Dawn

- **The Late Dawn** (`aurelan-prologue`, 17 s). Dusk in the lane, and the lamps go out one after another, Gwen Tallow's not yet. She climbs a hill, and
  her lamp shows gold hair in it. The hill breathes, and her lamp goes out too. An eye opens. He gets up out of the ground, and it is morning.
- **The Dawn Hill** (`aurelan-trial`, 17 s). Minh carries the lamp up against him: a roar that is all light, lances of it coming down, and a second roar, when
  Minh turns their back and keeps the flame in their own shadow, the only dark there is. He comes down to look at it, and breathes on it. "Still burning."
- **The binding** (`aurelan-binding`, 17.4 s). The thread, the crown, the lamp, in a dark hall. The lamp catches, the braziers stand up straight, and he walks
  out of the rose window, its panes opening round him. The crown goes up to him; he lies down by her; and Gwen's lamp lights.

`aurelan.js`, `prep_dawn.py` and `sound_dawn.py` are his alone.

## Vaelkhar: The Dragon King

A shadow play promises that whatever moves on the glass is somebody. He needs no body: he takes the shadow, and what is done to it is done to whoever threw it.

- **The Guest's Things** (`vaelkhar-prologue`, 17 s). Five fires lean east. The Summoner raises her hand, and her shadow does not. It looks round, walks off,
  grows horns and wings, and the window goes out, pane by pane, until there are two eyes. Then the old fire: everyone running, and the guest asleep among
  the flames, waking alone. Then his hand, putting a letter down among the five fires.
- **The Black Summit** (`vaelkhar-part`, 17.5 s). The sun is put out. A hand of shadow, thrown by nothing, comes over the snow and closes on the shadow of
  Kwame, who is dragged by it, thrown down and held up in the air. Kwame puts out the torch: no light, no shadow, nothing to hold. In the dark he opens one
  eye and looks. The wings fold, and the sun comes back.
- **The binding** (`vaelkhar-binding`, 17.6 s). The five things are given back. The windows go out; a ring of violet fire; and he rises in the middle of it. She holds
  up his letter, and he reads it. She starts to kneel, and a hand of the dark lifts her. He gives her shadow back, and it wears a crown.

`vaelkhar.js`, `prep_night.py` and `sound_night.py` are his alone.

## Flashes

These play full screen to everyone, so no second of any film may hold more than three flashes (a rise and a fall of a tenth of full brightness, over the whole
picture). `python3 tools/eidolon-shadow/flashes.py [films]` counts them and fails on a film with more; run it on every new film.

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
- Gorm's hand and hammer are drawn (blocks and seams); his head, his body and his getting up are his paintings.
- The Summoner has three poses. She goes from one to the next by turning edge-on, as a paper puppet does (`turned`); her arm does not itself move.
