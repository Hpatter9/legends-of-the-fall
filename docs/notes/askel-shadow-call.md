# ASKEL-SHADOW-CALL: the whole attack as a shadow play

One of three new ways to show an Eidolon's call in the fight, for the owner to choose between, on Askel alone. The horn is blown; the fight is covered by a
four-second film of the Burning Run in his own glass; the board comes back on the blow, with the foes struck and burning.

**It is off.** `EidolonCall.style` is `'now'` (`CALL_STYLE` in `src/eidolonShadowRules.ts`); `'shadow'` plays this one. Nothing in `src/sim` changed.

## What is seen

- 0 to 0.4 s: the horn, as today.
- 0.4 to 4.4 s, the film: he comes down off the hills at their line; goes through them, each thrown up burning as he passes; leaps over the rest, slowly; and
  comes down on them. His name, and no other words.
- 4.4 to 5.9 s, the board: the numbers, the ground scorched and cracked, a flame on each foe struck, a ring of fire going out. Then the fight.
- A short call (Auto on, or full calls off): the last 1.7 s of the same film, no horn, 2.7 s in all.

The foes are plain shapes of no army: a helm, a cloak, a spear.

## How it is kept safe

- The strike is let through at `STRIKE`, as on every call: the film never touches the fight, and is set to the call's clock, never the other way.
- The film is fetched whole when the fight is armed. Not in hand yet: that call is today's. Will not show in 0.7 s: the strike comes at once.
- Skip drops the film at once and lands the strike. A wave that ends on the strike keeps a second of the blow. Reduced motion keeps the still version.
- The film is silent and its sounds are the page's own cues, so they keep to the Effects slider and no phone refuses to start it. It is in the offline list.
- One bright moment, at the cut.

```bash
npm run web && node tools/askel-shadow-call/clip.mjs [--short]   # a clip of a real fight, with sound, in out/askel-shadow-call/
node tools/askel-shadow-call/clip.mjs --check --dsf 1            # the strike on the cut, a skip, a wave ending on it, reduced motion, the default
```

The film is `call` in `tools/eidolon-shadow/askel.js`.

## Weak, honestly

- **It hides the player's own fight for four seconds.** His foes are not on the screen; the plain ones stand in for them.
- **It is the same film every time.** The short call helps; a player who blows the horn each run will know it by heart.
- **0.95 MB for one Eidolon**, about 6 MB for all six, in every download, even while it is off.
- The camera cannot go close at the blow when the foes stand far apart, and a foe that falls to it leaves only its fire to look at.
- The clip is built a frame at a time and its sound is laid from the cue recordings afterwards. The film's smoothness on a real phone has not been measured, nor
  its sound heard.
