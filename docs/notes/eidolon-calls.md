# EIDOLON-CALLS: the Eidolons' attacks as films, two of each

The owner liked Askel's call as a shadow-play film and asked for the other Eidolons the same way, two kinds of each to choose from. These are films
only, for looking at: nothing in the game plays them, and nothing in `src/` changed. They are in `docs/samples/eidolon-calls/` on the branch, each an
upright 720x1280 film at 24 frames a second with its sound, and a sheet of stills beside it.

- `sh tools/eidolon-shadow/calls.sh nivra a 4.8` renders one, mixes its sound, and writes the film and its sheet.
- The pictures are `nivracall.js` and `voltaracall.js`; the sound is `sound_calls.py`.
- `aurelancall.js` and `gormcall.js` (sound: `sound_calls2.py`; Gorm's stones and hammer: `prep_stone.py`, after `prep.py`; Aurelan's leap and roaring face: `prep_dawn.py`). Both of Aurelan's end on the same
  running pale gold glass (`gold`, `uFill`), edge to edge, for a landing on the board to join.

| film | what it is |
| --- | --- |
| `askel-long` (8.6 s) | The Cinderhound's call with more in it: the coals and the eye; a camp seeing it get up behind their hill; the charge through two ranks and down the slope; the stop, and the ground opening in red lines from under his feet; the breath drawn, every fire leaning in to him and going out; quiet; the breath, over the line and then over the whole field, the window running; and on to us. From 7.95 s it is the shorter film's own ending, picture for picture (the board's landing is joined to it). |
| `nivra-a` (chosen; 8.6 s) | Frozen Deep, the held note. The host marches by torchlight over the ice, and she goes by under it, longer than all of them; they stop, and the torches go out. Her head comes up behind the whole field of them, wider than the window. One man, looking up. She breathes out: the frost over the field, among them, across a banner. Nothing moves. One crack; she brings her head down through them; and the picture itself is a sheet of ice, breaking. |
| `nivra-short` (1.6 s) | Frozen Deep's short cut: her eye under the ice they march on, the frost over the whole field, her head coming down through them, and the breaking. Its last third of a second is the long film's, picture for picture. |
| `nivra-b` | The Avalanche. A mountain for a window, and her body wound round it, a line of torches at its foot. Up her, turn by turn, to her head; quiet; then she goes down it head first and the snow comes after her. It stands up behind the host with her in its crest, throws them, and covers the picture. |
| `aurelan-a` | Dawnbreak Roar. A line of gold on the hill behind a host; the hill lifts its head, and his face is wider than the window. He draws the light back in, eyes shut. Then the roar: his mouth full of light, rings of it over everything, the shadows swinging and shrinking to nothing, the host off its feet. |
| `aurelan-b` | The Sun's Leap. He bounds across the whole night with the dawn pulled after him, leaps out of the sun's disc, and hangs there. His paw blacks out the picture; a pillar of light goes up behind him and widens. |
| `gorm-a` | Landslide. A pebble rolls uphill past a line of men; the hill gets up with them on it; up him to the hammer, which stays up. It falls at us, and the slide comes down over his face, boulder on boulder with fire creeping between, his eyes the last thing in the last gap. A crack runs through it all, edge to edge, and tears open on his fire. |
| `voltara-a` | Overload, the current. Dark, and three strikes; at each she is nearer, till it is her mask and her hand at the glass. The hand closes on the leading, and what is in it goes along the whole line of them, spear to spear. Dark. The bolt. Black, and then its thunder, with every wire of the window burning. |
| `voltara-b` | The Spear of the Storm. One climb from the torches at her hem up to her hand in the cloud, which takes every bolt in the sky till only the spear in it is lit. She throws it at the ground in front of us, and the panes go one after another, outward, until all of them burn. |

No more than three flashes in any second in any of them (`flashes.py`). The sound was measured, not heard.

The owner chose `nivra-a`, and asked for every long call to run at least 8 seconds.

What is weak: in `voltara-a` the soldiers struck by the bolt are few; in
`voltara-b` the first half second is very dark, and her open hand shows a little behind the fist that holds the spear. None has been watched on a phone.

## Voltara again: three new films

The owner asked for three new ones in place of the two above, "more epic", nearer her element. She is a new figure (`prep_copper.py` cuts it, `voltstorm.js`
draws it): her painting cut at the shoulders, elbows, wrists and neck, its copper kept as her light, and toothed rings that turn round her whole body. From the waist
down she is the storm: torn cloud with lightning in it (`stormcloud.js`, a shader of its own: a turning column, a bank, a leg, a whirl; every edge is noise). Her hand near
to is her painted hand, in shadow. Her window is a cold storm, so the copper stands off it.

- `voltstorm-engine`, the Storm Engine (8.8 s): straight up her from the ground, every tick a bolt; past her shoulder, down on the host; in through the rings to the clock in
  her breast; midnight, a second of nothing moving, not the rain; then rings, bolts and army all outwards.
- `voltstorm-walk`, the Lightning Walks (9 s): each step is a leg of cloud with a great bolt for its bone; far off, nearer, and the third over us; the storm drawn into her
  hand; her face, and the hand shutting on the light; the throw.
- `voltstorm-loom`, the Loom (8.8 s): strings of lightning come down and stay; her hand among them; the chord through the ranks, each man's bones lit for an instant; the
  field past her shoulder; the last string drawn, and let go.

The films, whole and with sound, and a sheet of each are in `docs/samples/eidolon-calls-3/`. To make one again: `prep.py`, then
`python3 tools/eidolon-shadow/prep_copper.py` (her figure; it runs `prep_storm.py` too), `node tools/eidolon-shadow/stems.mjs` (the notes of the sound), then
`OUT=docs/samples/eidolon-calls-3 sh tools/eidolon-shadow/calls.sh voltara engine 8.8 voltstorm-engine` (`walk` 9.0, `loom` 8.8). `rough.sh` makes a small silent cut.

Their sound is the game's own recorded cues, and for the notes the instruments its music is played on: the Loom's strings in D, climbing man by man to one chord; the Engine's
ticks, a full second of nothing at midnight, and a low bell under the blow; the Walk's three steps, each lower and louder. Each blow has cracks and breaking in it as well as
thunder, as a phone cannot play the lowest part. Measured at -23 LUFS, never heard. At most two flashes in any second.

What is weak: the painting has no back view, so "past her shoulder" is her face at the side with the host beyond; her head turns only a little; the web of leading each film
ends on is nearly still for its last half second.

### The Lightning Walks, in the game

The owner chose it, and it is Voltara's call, on by her entry in `SHADOW_FILMS` (`src/eidolonShadowRules.ts`), as Askel's and Nivra's are. `src/callFilms/voltara.mp4` (9.0 s, 1.8 MB) and `voltara-short.mp4`
(1.6 s, 0.6 MB: the storm in her hand, the hand shut on it, the throw, the web; its last pictures are the whole film's own) are silent, made by `call.sh`; the page plays
its own cues to them, and the film's drums and strings beside them ("The films' music", below). The Storm Engine and the Loom stay in `docs/samples/` on this branch.

Checked in real fights at 393x852, as a player has it: the strike lands on the cut; at the cut the picture changes by 0.1 of 255, then her landing (`blowVolt.ts`, as it was)
puts the panes out and the wires last; full, short, skipped in each, a wave ended by the strike, less motion (the still call), a phone short of memory, and the server
gone. Flashes, film to landing: 2 in the worst second. Stacked at first as in the film, her cues clipped at the third step and the throw; eased, nothing is at full. Clips:
`docs/samples/eidolon-calls-3/voltara-in-game.mp4` and `-short`. If a call comes before her films have been fetched it is her old call.

## The films' music, in the game

The films were chosen with their drums and strings, and in the game only the cues were heard. Each film's music is now a small file of its own, `src/audio/call/<film>.opus`: the
music alone, none of the film's other sounds, which the page still plays itself. The six come to 233 KB: Askel 70 and 11, Nivra 58 and 12, Voltara 73 and 10.

- **What could be made again.** The three whole films' music, and Voltara's short one: `tools/eidolon-shadow/score.py` cuts them from the tables the films' own sound was mixed from
  (`sound_calls.py`), with their silences. Askel's and Nivra's short cuts were only ever silent, so there was nothing to make again: theirs is new, the roar of Askel's own long
  music and the cold strings of Nivra's.
- **Gorm and Duchess**, added with their films: 54 and 6 KB, 48 and 13 (the ten are 355 KB). Both had music, whole and short, and it is cut from their own tables (`sound_gormnew.py`, his slower and
  lower as in his film; `tools/shadow-play/films/call-duchess*/film.json`).
- **Three recordings the films ask for** (`wallBreak`, `gateHit`, `fuse`) were on the list of cues nothing calls, so they were never loaded and the synth stood in for them. They are loaded now, and
  the test reads the films' tables too.
- **How it plays** (`src/render/filmScore.ts`, `scoreAt` in `sound.ts`). Asked every frame the film's picture is up. It begins where the film is, and is taken up again only if the two
  stand more than 0.15 s apart. Not decoded yet, it joins late; missing, it is not heard; the film waits for neither. A skip, the strike or a held fight lets it go in a tenth of a second. It is
  on the Music slider and silent with the music or the sound off.
- **The battle's track** goes down 20 dB under it (`SCORE` in `audioRules.ts`) and comes back under the landing. That is further than any dip in `DUCKS`, whose -9 dB floor is for music under
  a sound: here one music gives way to another, and two in two keys at once is only noise. The film's music has a bus past the ducker, or its own silence and its own dip would hold it down.

Measured in real fights with the game's own sound (`tools/eidolon-restage/film.mjs`, `--skip`, `--no-music`), all three, whole and short: the music is found within a hundredth of a second of
the film's cut, it stops with a skip, it is gone with the music off, and nothing runs past full (Voltara's third step did at first, so no music is louder than -15.5 LUFS at any moment). Measured, never heard.

## Nothing over a call

A tip came up as Askel's and Nivra's strikes landed. Tips, and every other card, cut-in and speech bubble that is not a warning, now wait from the horn to the end of the landing, for the short
calls too (`src/callHoldRules.ts`): a page's tutorial, a wave's tips, the Decree's first card, the coach's marks, Duchess's arrival, a combo's cut-in, and a boss's signature and change of form
(which waited already). A bubble is not said later, as it is only true of its moment. What warns still shows: a life spent, and the foes tiring.
`node tools/askel-shadow-call/clip.mjs --own --check cards` (and `tip`) tries them in a real fight.
