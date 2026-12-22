# ASKEL-SHADOW-CALL: the whole attack as a shadow play

The owner's choice of three new ways to show an Eidolon's call in the fight ("i like the idea behind version 3 make it more intersting with fire breathing"), on
Askel alone. The horn is blown; the fight is covered by a film of eight and a half seconds in his own glass, with his fire breath at its heart; the board comes
back out of the fire, with the foes struck and burning.

**It is off** until the owner has seen it. `EidolonCall.style` is `'now'` (`CALL_STYLE` in `src/eidolonShadowRules.ts`); `'film'` plays this one. Nothing in
`src/sim` changed for it.

**The full call now plays the longer film** (`askel-long` in `eidolon-calls.md`, 8.6 s, the owner's ask that a long call last at least 8), which ends on the same last
pictures; what follows describes the first, 4.45 s, whose shots it grew from.

## What is seen (`call` in `tools/eidolon-shadow/askel.js`; times are the film's)

1. **0.0 to 0.8** Coals under black paper. An eye opens, and the leading of the glass lights outward from it.
2. **0.8 to 1.6** Down a slope at them and at us; the first rank is thrown. His name.
3. **1.6 to 2.55** The breath drawn. The light goes out of the panes and in to his throat, and the soldiers are drawn towards him. The last third of a second is held, in silence:
   the fight's music is let go (`HUSH` in `src/render/audioRules.ts`, `hush` in the film's rules) and comes back slowly under the roar.
4. **2.55 to 3.8** The breath: a river of molten panes from left to right, white at the throat, then gold, then red. The soldiers get their shields up, are lifted, and
   are eaten away at the edges to embers, five of them in the frame, as the camera follows the fire a fifth of a frame to the right. The panes it passes sag and run.
5. **3.8 to 4.45** It turns to us and fills the screen. **The last six frames are fire from edge to edge, going from left to right**, for the blow on the board to be
   joined to. The last of them is torn open on the board itself (`eidolon-restage.md`).

Before it 0.4 s of the horn; after it the board's own 2.2 s: 11.2 s in all with the longer film. **The short call** is a cut of its own (`callshort`): shots 3 to 5 in 1.6 s, no horn, 3.1 s in all.

The head that breathes is his leaping painting, its lower jaw on a hinge; the breath drawn is his own motion strip. The breath is drawn by his glass
(`uBreath`, `uBlast`, `uMelt`, `uReach` in `gl.js`), so it is made of the same panes. The foes are plain shapes of no army.

## For the other films: where the tricks live

All in `tools/eidolon-shadow/`. A film is a part of its Eidolon's module: add `calla: { total, fadeIn: 0, fadeOut: 0, draw, words }` to `films` and render it as
`<name>-calla` (`--still 0:4.4:20 --cols 10 --phone --sheet x.jpg` to look, `call.sh`'s `one` for the way to encode).

- **A stream of molten panes**: `molten(q, k, s)` and `ember(k)` in Askel's glass (`gl.js`). The panes are the same `voro` as the window's, in the stream's own
  coordinates: along it `pow(u, 0.8) - time`, across it divided by its width, so they stretch and run. `k` is the heat (1 white, 0.6 gold, 0.3 red), `s` streaks
  of `fbm` ten times finer across than along. Change `ember`'s four colours for another element. `uBreath` is from where, which way, how far; `uBreathB` how wide at the
  lip, how it opens, how strong.
- **The whole screen in an element**: `uBlast`, the same round a point: `log(distance) - time` and the angle. Put its middle off to one side for a direction.
- **Light going out from a point, and back into it**: `uReach` (from where, how far, what is left beyond).
- **Panes that sag and run**: `uMelt`: the window's own coordinates pulled down by a noise of `x`, before the panes are found.
- **A jaw on a hinge**: `JAWS` and `breather` in `askel.js`. The lower jaw's outline as `poly`, the corner of the mouth as `pivot`, and `cut` a little less than `poly`, so the
  body keeps enough to hide the gap. A picture with its mouth painted open needs only 0.3 more.
- **A foe**: `foe` (no army's; 150 high at scale 1). **A foe eaten away from one side**, lit on that side, its edges burning: `burnt(x, y, s, k, o)`.
- **Paper stands in front of the glass**, so a stream drawn in the glass has the soldiers black against it with nothing more to do.
- **Keep the world dark behind the great light.** The first cut was white all over: the haze, the shafts and the bloom add to the glass. Turn `uHeat`, `uAmb`, `uHaze` and
  `uShaft` down as the light comes up, and keep the brightest colours saturated.
- **A comment inside a shader must have no backtick in it**: the shader is a template string.

## How it is kept safe

- The strike is let through at `STRIKE`, as on every call: the film never touches the fight, and is set to the call's clock, never the other way.
- The film is fetched whole when the fight is armed. Not in hand yet: that call is today's. Will not show in 0.7 s: the strike comes at once.
- Skip drops the film at once and lands the strike. A wave that ends on the strike keeps the whole blow. Reduced motion keeps the still version.
- The film is silent and its sounds are the page's own cues, so they keep to the Effects slider and no phone refuses to start it. It is in the offline list.
- The breath blooms once and burns: 1 bright flash at most in any second (`python3 tools/eidolon-shadow/flashes.py src/callFilms/*.mp4`).

```bash
npm run web && node tools/eidolon-restage/film.mjs --out x.mp4 [--short]   # a clip of a real fight, with the game's own sound
node tools/askel-shadow-call/clip.mjs --check --dsf 1            # the strike on the cut, a skip, a wave ending on it, reduced motion, the default
```

`sh tools/eidolon-shadow/call.sh` renders both films (about two minutes).

## Weak, honestly

- **It hides the player's own fight** for four and a half seconds, with plain foes standing in for his.
- **1.0 MB and 0.48 MB** for one Eidolon, in every download, even while it is off.
- The short cut stays a file of its own. Starting the long film part way would save the 0.48 MB, but it would run 2.85 s and not 1.6 unless it were also played
  faster, and neither the jump nor the speed can be tried on a phone from here; if the jump were late, the call would lose its film.
- The clips are built a frame at a time, their sound laid from the cue recordings afterwards. The film's smoothness on a real phone has not been measured, nor
  its sound heard.

## The other five: what each film's heart would be (proposed; none begun)

**Nivra, Frozen Deep: the held note, and the crack.** Everything slows. Her head comes up out of black water and she does not roar: she breathes out, softly, and
frost goes from pane to pane as fast as writing. The soldiers stop in the middle of a step, white to the lips. Then nothing moves at all, and one crack is heard, a
long way off. *The end:* her eye closes and the picture itself has frozen, a white sheet with us beneath it; the crack runs across it and the sheet falls away in
slabs, and the board is there under the ice, its foes still held in it.

**Voltara, Overload: the dark between the strikes.** We only see her when it flashes, and each time she is nearer. The heart is her hand closing on the leading of
the window: the copper takes the current, and it runs round every pane, down to the ground, and up through every spear and helm in the line, joining them hand to
hand. *The end:* the bolt comes down the middle of the frame, once, and everything is black. A held beat of nothing; then the thunder, and the board comes up out of the
dark with the last of the current crawling over the foes. One flash, since a flickering storm would break the limit.

**Aurelan, Dawnbreak Roar: the shadows turning.** Night, and the soldiers' long shadows lie towards us. A line of gold on the hill, and the hill lifts its head: his
mane is the sunrise. He does not run and he does not strike. He opens his jaws, and the light comes out as the sound does, in rings, opening the rose window pane by
pane; the shadows swing round and shorten to nothing, and the soldiers throw up their arms. *The end:* the frame fills with plain warm light, quite silent, and the light burns out
from the middle like paper, with the board in the hole, the foes blind and the heroes standing straight.

**Gorm, Landslide: the weight.** A line of soldiers on a quiet hillside, and one pebble rolling past their feet, uphill. The hill gets up under them. The heart is one long shot up
the hammer as it rises past the top of the picture, and stays there, and the soldiers all look up. *The end:* it falls at us. The courses of the wall come down in front of our eyes, block on
block, until the frame is walled up, dark and still, with dust in the joints; then the wall gives in the middle, and the board is behind it. The last blocks stay standing round the heroes, which is
his gift to them.

**Vaelkhar, Crown of Night: what stops.** The plainest and the quietest. A lit window, a line of soldiers, snow. He comes in as a man would, at a walk, and never
hurries. The panes go out one at a time. The soldiers' shadows let go of their feet, turn, and kneel to him, and then look back at their owners. The heart is that look. He lifts one hand and
the shadows stand up. *The end:* the dark rises from the bottom of the frame like water till only two violet eyes are left, and they close. Black, and no sound; then the black drains down and
away through the ground of the board, and pulls at the feet of the foes as it goes.
