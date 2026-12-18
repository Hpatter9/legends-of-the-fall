# EIDOLON-FILM-Vaelkhar: Vaelkhar's chain as three short films

Vaelkhar's set of the Eidolon films, in the house style of Askel's ([eidolon-film.md](eidolon-film.md)): the game's paintings as lit cards in
a Blender set, moving cameras with depth of field, fog, fire, a graded finish, few words, the game's music and cues. His chain is the
capstone, restored by VAELKHAR-CHAIN ([vaelkhar-chain.md](vaelkhar-chain.md)); the films use its ids and its own words.

His own feel, kept apart from the other five Eidolons' films:
- **Shadow and majesty.** Void purple and black; light taken away rather than added: a crack of violet in a dark wall, windows going dark
  one pane at a time, candles going out, the ring's fire sinking as he takes its light.
- **Violet fire**, the kit's flame cards recoloured: a lilac-white heart going to a near-black purple at the tips (`VFire`).
- **A vast shape behind the fog**: in the prologue he is only a dark shape crossing a glowing void, then two gold eyes.
- **Near-silence, then a deep sting**: the music kept low (0.22 to 0.3) under a hum of shadow, and a boss impact as his eyes open.
- **Dry wit**: "THE GUEST HAS NOT CHECKED OUT."; "To the Keep. Re: my things."; "Kneel, little king. No. Do not kneel. Stand, and watch."

## The films

Upright 720 x 1280, 24 frames a second, H.264 and AAC in MP4 (the kit's finish also writes a WebM; only the MP4 ships, as EIDOLON-FILM-WIRE
says). In `docs/samples/eidolon-film/vaelkhar/`, each with a contact sheet of six stills.

| Film | Length | MP4 (H.264 + AAC) | Contact sheet | Render (CPU, lavapipe) | Finish |
| --- | --- | --- | --- | --- | --- |
| [vaelkhar-prologue](../samples/eidolon-film/vaelkhar/vaelkhar-prologue.mp4) | 15.5 s | 1.67 MB | [sheet](../samples/eidolon-film/vaelkhar/vaelkhar-prologue-sheet.jpg) | about 61 min (372 frames, 8 to 12 s a frame; cut by a container restart and carried on with `RESUME=1`) | 4 min |
| [vaelkhar-guestwing](../samples/eidolon-film/vaelkhar/vaelkhar-guestwing.mp4) | 14.5 s | 2.10 MB | [sheet](../samples/eidolon-film/vaelkhar/vaelkhar-guestwing-sheet.jpg) | 54 min (348 frames), dressed and rendered again whole | 4 min |
| [vaelkhar-binding](../samples/eidolon-film/vaelkhar/vaelkhar-binding.mp4) | 19.5 s | 3.39 MB | [sheet](../samples/eidolon-film/vaelkhar/vaelkhar-binding-sheet.jpg) | 100 min (468 frames) at `VTILE=2`, the finer fog grid, with the director's pass | 5 min |

The three are 7.2 MB together; the binding is a little over the house's 2.5 MB for 15 s, its stained glass being fine detail. Each frame was rendered at 4 samples (`SAMPLES=4`) in chunks of 60
(`CHUNK=60`, as the kit's `make.sh` does).

### The prologue, "The Guest's Things" (`vaelkhar-prologue`, 15.5 s)

1. **The Pact Gallery** (5 s): seen along its wall at night, five pointed alcoves receding, an Eidolon in each (Askel, Nivra, Aurelan,
   Voltara, Gorm, their own figures) in its own colour of light with a votive flame at its foot; the camera trucks east past them, motes in
   their light drifting east, and comes to the sixth alcove, empty and dark, as a hairline of violet runs down its back wall. Title: *The
   Guest's Things* (Vaelkhar's chain).
2. **The sixth alcove** (5 s): the Summoner beside it, staff in hand; the crack runs open with violet light, which falls over her; near
   silence. *The sixth alcove, empty since the pacts broke, has cracked.* (The rift's voice is gone, as the chain's giver now is.)
3. **The shape** (5.5 s): the camera pushes into the crack, now a rift with violet fire at its lips; beyond it a void fog lit from deep
   within, and something vast crosses it right to left, a black shape against the glow, slows, and stops; two gold eyes open. The sting.
   **VAELKHAR**, *The Dragon King*.

### The Guest Wing (`vaelkhar-guestwing`, 14.5 s)

1. **The corridor** (5 s): the keep's oldest wing by moonlight, a once-grand guest wing three hundred years under dust: faded plum damask
   over oak panelling, the old kings' portraits in gilt frames, side tables with burnt-down candles, shut oak doors in carved stone frames
   (fluted pilasters, a stepped cornice) down both walls, cold shafts from the high
   windows, dust hanging in them, and down the long runner rug one perfectly straight clean line in the dust, where its wine red and gold still show; the camera low, gliding down
   the line to the last door, where a figure stands. Title: *The Guest Wing*.
2. **The Chamberlain** (5 s): at the last door (a pointed arch over its cornice, a gilt crest with a violet stone), violet leaking round
   its edges; the camera pushes in; he turns a page of his ledger, then
   shouts: the frame jolts, the sconces gutter, dust shakes down from the vault, the violet at the door flares. *"THE GUEST HAS NOT CHECKED
   OUT."*, the Chamberlain.
3. **The letter** (4.5 s): the last doors swing open on violet light; the camera moves through into the guest's room, papered, his own
   portrait on its far wall, to a small round table draped in velvet with a gold fringe, a cushion on it, and on that a letter sealed in
   violet wax. *"To the Keep. Re: my things."*, in violet wax.

### The binding (`vaelkhar-binding`, 19.5 s)

1. **The pieces and the windows** (6 s): it opens on three tall lancet windows, stone tracery (a mullion, two lights' pointed heads, an
   oculus) round leaded glass of irregular panes in deep jewel colours (violet, crimson, gold, deep blue), a figure in each in gold and
   violet (the Summoner, the Dragon King, Aurelan), their light falling in coloured shafts; the camera tilts down to the carved altar
   (a stepped plinth, mouldings, fluted corner pilasters, a frieze of panels and the dragon king's crest in a gilt ring) with his five pieces on it (the Black Scale, its cracks pulsing
   violet; the Unanswered Letter; the Crown-Tine; the Violet Seal; the Open Ledger's page) and candles at its corners; the windows go dark, one pane at a time, from
   the top, the coloured shafts dimming with them. *The scale, the letter, the tine, the seal, the ledger.*
2. **The crown of fire** (4.5 s): the last panes go out, the candles one after another; a beat of black (about 0.3 s); then a ring of
   violet fire stands up round the altar and rises tall, its flames rising and falling like a crown's points, filling the frame's lower
   third, and the camera rises a little to show it whole. *For a moment, the whole keep is under a crown.*
3. **The Dragon King** (9 s): in the dark behind the altar two gold eyes open, high up (the sting); the ring leans in and flares, and he is
   lit from below, wings spread, his halo of violet fire burning; the camera low, tilting up to him; then the fire sinks back, the darkness
   his. **VAELKHAR**, *The Dragon King*; *"Kneel, little king. No. Do not kneel. Stand, and watch."*; **Bound**, *The sixth alcove is full*.

## Where each plays (for the wiring)

EIDOLON-FILM-WIRE ([eidolon-film-wire.md](eidolon-film-wire.md)) plays a chain's films by file name from `src/films/`, its battle films keyed
by battle (`src/eidolonFilmRules.ts`: `FILM_PARTS`, `filmBattle(c, 'part' | 'trial')`). This branch has `origin/claude/eidolon-film` merged
in, and the films are in `src/films/`:

| Film | In the game as | Hook | Then |
| --- | --- | --- | --- |
| The prologue | `src/films/vaelkhar-prologue.mp4` | `prologueCard` in `src/eidolonCineRules.ts` (`filmOf('vaelkhar', 'prologue')`): the Summoner's plaque ("The sixth alcove has cracked") and the quest log's read-again (`home.ts` `chainStory`), once Gorm's binding opens the chain | the prologue's card |
| The Guest Wing | `src/films/vaelkhar-part.mp4` | `battleCard('guestWing')` (`filmOfBattle`: the chain's battle part, part `vaelkhar2`), over its deploy | the battle's card, then its fight |
| The binding | `src/films/vaelkhar-binding.mp4` | `bindingCard` in `src/eidolonCineRules.ts` (`filmOf('vaelkhar', 'binding')`): the binding at the Summoner (`home.ts` `bind`) once his trial is won, and its replay from the Pact Gallery ("Watch the binding") | the binding's card (Vaelkhar is bound) |

`vaelkhar-trial.mp4`, before the trial on the Black Summit, is free for a fourth film if one is wanted. The three add about 6 MB to the
offline cache.

## How they are made

In `tools/eidolon-film/vaelkhar/`, on the shared kit (`stage.py`, `props.py`, `prep.py`, `post.py`, `sheet.py`), none of which is changed:
`sh tools/eidolon-film/vaelkhar/make.sh [film ...]` (`RESUME=1` carries on a render cut short), into `docs/samples/eidolon-film/vaelkhar/`.

- **`kit.py`**, his set's pieces:
  - his paintings added to the kit's sources (his figure and card, the other five's figures, the Chamberlain), and where his eyes are in
    his figure, for the glow laid on them in the dark (`eyes`);
  - `stone`, the kit's stone with a larger grain (the kit's, nine to a metre, shimmers into a mesh on a wall many metres across);
  - violet fire (`VFire`);
  - pointed gothic arches from code (`arch_points`, `arch_frame`): the gallery's alcoves and the windows' tracery;
  - lancet windows of small panes (`Lancet`), each its own glass, going out one at a time from the top with a flicker;
  - a wall that cracks (`crack_wall_mat`): a jagged line down it that glows violet at its lips and opens, see-through where it is open;
  - the guest wing: a dusty floor with one clean line down it (`dust_floor_mat`), oak plank doors with iron straps, rivets and a ring
    pull, hinged to open (`door`), stone frames, a velvet cushion;
  - his five pieces modelled, not plain shapes: the Black Scale (a domed teardrop of black horn, its cracks lit violet), the letter (folded
    paper with a lathe-turned blob of violet wax), the Crown-Tine (a curved golden spike turned with banded collars), the Violet Seal, the
    ledger's page (torn, curled, rows of a large hand).
- **`dressing.py`**, the Guest Wing's dressing (the director's pass): damask wallpaper (`wallpaper_mat`) over a panelled dado with a rail
  and raised panels; the runner rug with the clean line on it (`rug_mat`); the old kings' portraits (the game's ruler paintings) and the
  guest's (his card) in gilt frames (`portrait`); side tables with turned legs, a candlestick and a dish (`side_table`); carved door frames
  (`carved_frame`, `fluted_mat`); the velvet-draped table (`draped_table`).
- **`films.py`**, the nine shots; **`script.py`**, the words and sound; **`post.py`**, the kit's finish run on this script.

What could go back into the kit: `VFire` (a fire of any colour), `stone`'s grain scale as a parameter of `stone_mat`, `arch_frame`,
`Lancet`, `crack_wall_mat`, `door`, and the dressing (`wallpaper_mat`, `rug_mat`, `portrait`, `side_table`, `carved_frame`, `draped_table`); and `post.py` taking its script by path rather than by import.

## Stand-ins, and the paintings asked for

[eidolon-film-vaelkhar-art-prompts.md](eidolon-film-vaelkhar-art-prompts.md), with a row in [art-needed.md](../art-needed.md):
- **The Chamberlain:** the Lich King's painting stands in (as the battle casts him); the story's "chamberlain in rusted mail" with his
  ledger is asked for. It drops in by name.
- **Vaelkhar passing:** his standing figure slides across the prologue's last shot; a side view of him walking, wings half-furled, is
  asked for.
- **His five pieces, painted:** they are modelled today.
- The Summoner is still the pixel sheet, cut out (Askel's prompts already ask for her painted).

## Checked

- Each film's frames looked at before the full render (small test frames of every shot), and the finished contact sheets and the frames
  between them looked at after. Redone on the way:
  - the stone's grain shimmered into a mesh on the large walls (the kit's grain, nine to a metre), so `stone` makes it larger;
  - the crack's glow was a fat neon tube, so it is now a thin lip with a hard-edged opening;
  - the corridor was too dark and its fog too blocky, so it has a vault fill and thinner fog;
  - The Guest Wing's last shot opened its doors onto a solid wall (the sheet's 13 s still was blank purple), so the end wall now has a
    doorway with a lit room behind it; the letter was redone to show its seal, and the leak of violet round the doors goes once they open.
- The binding was given the director's pass: real lancet windows (`JewelLancet`, `jewel_glass_mat`: the panes a voronoi's cells in a shader,
  each going out in its own turn), coloured shafts, the carved altar (`carved_altar`), the black beat cut to about 0.3 s with a faint violet
  underlight keeping the altar in view through it, and the crown of fire taller in both its shots; rendered at `VTILE=2`.
- The Guest Wing was dressed after the director's note that it read as bare boxes, and its three shots rendered again.
- No game code changed. With the three films in `src/films/`: `npm test -- eidolon-film-wire` (8 pass), `npm run typecheck`, `npm run web`
  (the films copied to `out/web/films/` and listed in the service worker's `FILES`).
- The captions keep within the kit's safe width (`SAFE` in `post.py`), for phones taller than 16:9.
