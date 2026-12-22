# ASKEL-SHADOW-CALL: the whole attack as a shadow play

The owner's choice of three new ways to show an Eidolon's call in the fight ("i like the idea behind version 3 make it more intersting with fire breathing"), on
Askel alone. The horn is blown; the fight is covered by a film of four and a half seconds in his own glass, with his fire breath at its heart; the board comes
back out of the fire, with the foes struck and burning.

**It is off** until the owner has seen it. `EidolonCall.style` is `'now'` (`CALL_STYLE` in `src/eidolonShadowRules.ts`); `'shadow'` plays this one. Nothing in
`src/sim` changed for it.

## What is seen (`call` in `tools/eidolon-shadow/askel.js`; times are the film's)

1. **0.0 to 0.8** Coals under black paper. An eye opens, and the leading of the glass lights outward from it.
2. **0.8 to 1.6** Down a slope at them and at us; the first rank is thrown. His name.
3. **1.6 to 2.55** The breath drawn. The light goes out of the panes and in to his throat, and the soldiers are drawn towards him. The last third of a second is held.
4. **2.55 to 3.8** The breath: a river of molten panes from left to right, white at the throat, then gold, then red. The soldiers get their shields up, are lifted, and
   are eaten away at the edges to embers. The panes it passes sag and run.
5. **3.8 to 4.45** It turns to us and fills the screen. **The last six frames are fire from edge to edge, going from left to right**, for the blow on the board to be
   joined to. Here they tear open from the left over 0.26 s (`FILM_TEAR_MS`, `.ecFilm.tear`).

Before it 0.4 s of the horn; after it 1.5 s of the board: 6.4 s in all. **The short call** is a cut of its own (`callshort`): shots 3 to 5 in 1.6 s, no horn, 2.6 s in all.

The head that breathes is his leaping painting, its lower jaw on a hinge; the breath drawn is his own motion strip. The breath is drawn by his glass
(`uBreath`, `uBlast`, `uMelt`, `uReach` in `gl.js`), so it is made of the same panes. The foes are plain shapes of no army.

## How it is kept safe

- The strike is let through at `STRIKE`, as on every call: the film never touches the fight, and is set to the call's clock, never the other way.
- The film is fetched whole when the fight is armed. Not in hand yet: that call is today's. Will not show in 0.7 s: the strike comes at once.
- Skip drops the film at once and lands the strike. A wave that ends on the strike keeps a second of the blow. Reduced motion keeps the still version.
- The film is silent and its sounds are the page's own cues, so they keep to the Effects slider and no phone refuses to start it. It is in the offline list.
- The breath blooms once and burns: 1 bright flash at most in any second (`python3 tools/eidolon-shadow/flashes.py src/callFilms/*.mp4`).

```bash
npm run web && node tools/askel-shadow-call/clip.mjs [--short]   # a clip of a real fight, with sound, in out/askel-shadow-call/
node tools/askel-shadow-call/clip.mjs --check --dsf 1            # the strike on the cut, a skip, a wave ending on it, reduced motion, the default
```

`sh tools/eidolon-shadow/call.sh` renders both films (about two minutes).

## Weak, honestly

- **The blow on the board is still the plain one**: small fires on the foes, and the numbers half hidden while the fire tears. The restaged blow is to take its place.
- **It hides the player's own fight** for four and a half seconds, with plain foes standing in for his.
- **The soldiers are blown off the right edge** as they burn, so only the first two or three are seen to go to embers.
- **1.0 MB and 0.48 MB** for one Eidolon, in every download, even while it is off.
- The fight's music goes on, ducked, under the held quiet, so it is quiet and not silent.
- The clips are built a frame at a time, their sound laid from the cue recordings afterwards. The film's smoothness on a real phone has not been measured, nor
  its sound heard.
