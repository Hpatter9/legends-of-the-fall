# BATTLE-FX: the everyday battle effects, a trial in two looks

The owner: "Battle effects need updated." This is a trial, not a sweep: six of the most seen effects and a foe's fall, drawn over again in
two looks for the owner to choose from. **It is off**: the game looks as it did, and neither sheet is in the build.

See `docs/samples/battle-fx/` (this branch only): `compare.mp4` (now, A and B side by side, then the busiest moments at a quarter speed),
`now.mp4`, `glass.mp4`, `painted.mp4` (the whole screen), `sheet.jpg` (stills, each caught at the same instant in all three).

## What is wrong with a fight as it is, worst first

1. **The heavy blow's yellow "bird".** Every heavy blow and arrow from a height puts the same flat yellow cross over whoever is struck. It
   is as large as the fighter, hides it, and looks like a bird or folded paper, not a blow. It comes about every second.
2. **The whole screen goes white.** A blow of a third of a foe's health, a skill's end or a big foe's fall washes the whole board pale.
   The moment it should show is the one that cannot be seen.
3. **A fall is a smudge.** Red smoke, orange smoke and grey smoke in one place; it reads as fire, and the grey hangs on after.
4. **Several looks at once.** Soft smoke, chunky pixels and smooth paint lie on one another in the same second (a cut's red ring over a
   cyan pixel stroke under an orange ball).
5. **Bolts are balls.** The lightning mage's shot is a white ball with a tail; only its colour parts it from the cleric's.
6. **Burning ground looks like lava tiles**: flat, no flame stands up from it.
7. **Arrows are hardly seen**, and the heal's wreath hides the faces of those healed.

What is good, and should be kept in mind: today's **Meteor burst** and **frost crystals** are handsome, and so is the thin blue
lightning, though it is gone in a blink.

## The two looks

Both lay the same moments in the same places for the same times, so only the drawing differs.

- **A, stained glass** (`glass`): the Eidolons' landings made small. Panes of rich colour in dark leads, that part and fly.
- **B, painted** (`painted`): strokes of a loaded brush. A dark edge, a deep colour, a white-hot heart; the paint runs dry in streaks.

| Moment | Its shape, without its colour | Gone in |
|---|---|---|
| Sword blow | one crescent, wiped across the foe along the blow | 0.25 s |
| Critical | a longer crescent and a star of long points | 0.42 s |
| Arrow | an arrow; where it lands, splinters (A) or a small hard spark (B) | 0.22 s |
| Fire | one licking flame with torn tips, standing on the ground | 0.56 s |
| Frost | a fan of straight crystals out of each tile, then broken | 0.64 s |
| Lightning | a forked bolt, and a jagged star where it strikes | 0.3 s |
| Heal | leaves rising either side of the body, a ring at the feet | 0.76 s |
| A foe's fall | shards or dust thrown low, one pale breath rising | 0.78 s |

The heal keeps the middle open, so the face shows. Frost and burning ground are drawn on their tiles' own ground, under whoever stands
there. A stroke, star or burst is whole over a body for the rule's brief flash, then thin over it and whole behind it (ON-FIGHTER). The
whole-screen white is not drawn in either look.

## How it is made

- `tools/battle-fx/paint.py` draws both sheets by code (numpy and OpenCV; no pack, no paid service): `src/art/fx/trial/*.webp`, about 510
  and 420 KB, and `src/render/trialFxData.ts`, where each clip lies. `--sheet <file.jpg>` lays them on green to look at.
- `src/render/trialFxRules.ts` (pure): times, sizes, which shot flies as what. `src/render/trialFx.ts`: the sheet cut into frames.
- `src/render/fx.ts`: `Fx.trial.style` is the switch, `now` unless a tool calls `Fx.trial.wear`. The `trial...` methods stand together;
  each old place asks them first. Bones, burning away, stone and a hero's fall keep their own look, as do holy, leaf, curse and gun shots.
- `tools/battle-fx/film.mjs` films one fight on a clock of its own: the same seed, the king's casts at fixed ticks. The three films' logs
  of 97 shots, hits, heals and casts are equal to the millisecond. `compare.py` lays them side by side.

## Checked

- **Cost**, the page's processor held to a quarter, 90 moments of the crowded fight, two runs of each (one more of glass left out, as the
  machine was busy with other work): drawing a frame 27.5 and 28.4 ms now, 27.9 and 30.7 glass, 27.2 and 29.3 painted: level, within what the machine drifts by. Working the effects out: about
  3.0 ms now, 2.5 and 2.5. The one new sheet holds about 13 MB on the graphics card. This is a software renderer, not a phone.
- **Flashes** (`tools/eidolon-shadow/flashes.py`), worst second: 1 now, 0 and 0.
- **Reduced motion**: each clip is one still picture for its time; missiles still travel. Looked at with the battery saver too.
- **Sizes**: 393x852 (all three), 360x780 (glass), 412x915 (painted).
- **Off is off**: the fight filmed from the build before and from this one differs over 0.58% of the board's pixels, and this build from
  itself 0.56% (smoke and wandering creatures start in the page's own time).
- `npm run typecheck`, `npm run web`, and the tests touching effects, credits, offline and unshipped art, with `test/trial-fx.test.ts`.
  The full suite was not run, and it has not been on a real phone. The clips have no sound.

## B's second pass

Asked for by the director once B was the pick of both of us; A's drawing is as it was (its bolt and fall run a little longer, as the
times are shared).

- **Lightning**: today's own shape in B's paint. A thin bolt broken at every scale (`crack`), thickest where it leaves, with small forks
  that die away, a white heart in blue; it holds, jumps once and fades. The spark where it lands and the mage's shot are made the same way.
- **Sword stroke**: long and thin, drawn to nothing at both ends, white on its cutting edge and red behind, with two hair-lines of air
  inside the arc. It runs along the arc and what is left runs dry behind it.
- **Arrow's mark**: a small hard spark of crossed needles, about half the size it was, in place of the petals.
- **A fall**: dust rolls out low on both sides and lifts, embers shake loose and drift up, and one thin pale breath rises.
- **Meteor**: today's burst, in both looks; the trial's own is taken out.

Checked again: the three films' logs are equal; drawing a frame 30.5 and 30.1 ms now, 29.5 and 31.6 painted, working the effects out 3.6
and 3.5 ms now, 2.9 and 2.9 painted, measured in the same sitting; no flash in B's worst second; B looked at in the opening four seconds of
the clip at 360x780, 412x915, and with reduced motion and the battery saver together.

**Frost**, after that pass: today's crystal in B's paint. A low splash of points, then one crowded mass, a tall spire with shards stepped
down either side, each with a lit face and a shaded one; it bursts and the splinters fly. It stands on the tiles' ground, so the foes in it
stay clear, which today's does not always do. A is untouched by this. Filmed again (the three logs equal, no flash in B's worst second),
and run at 360x780 and 412x915 without a fault.

## Which I would pick

**B, painted.** It sits in the world with the painted lands and the fighters, reads at arm's length, and its fire is the best single
thing in the trial. A is bolder in a still, but at a fighter's size its leads turn to black outline, and it looks like a sticker laid on
the board; keep glass for the Eidolons, where it is large, and rare.

## What a full sweep would cover, in order

A list only: nothing here is built. It takes B as chosen. Each step can ship by itself, and what is not reached keeps today's look. "Kept"
is what is already good, to be left or only matched in colour.

| | What | Now | In B |
|---|---|---|---|
| 0 | **What the trial made** | a sheet only the tools load | shipped: in the offline list, among the kept sheets and those let go at the camp, credited, its cost measured on a real phone |
| 1 | **Rockfall's blobs**, and the other field hazards (lava flare, geyser, spikes, grasp, stampede, spring, blades, lightning) | white pixel blobs and rings | falling rock and B's dust; the lightning and fire are the trial's; four or five new clips |
| 2 | **The king's orbs**, his spell's flight from his hand | a string of orange discs and a square pixel flash | one flying brand in the spell's element, and a small landing |
| 3 | **The wind-up glows** under a caster and round its hands | soft puffs, circles and white bursts | one gathering stroke, in ten colours; quiet, behind the body |
| 4 | **The other elements**: light, dark, earth, wind, forest, poison, blood | orbs that differ only by colour | for each a missile, a landing and a burst with a shape of its own: ray, claw, shard, crescent of air, thorn, drip, splash; about 21 clips |
| 5 | **Hero skills by family** (158 names in `SKILL_ELEMENT`) | 166 or so signatures over three older kits | by element, most used first: light 29, dark 25, earth 22, fire 21, blood 15, wind 11, ice 11, forest 9, lightning 9, poison 6. Most take the clips of 4 as they are; perhaps 25 to 30 need a clip of their own |
| 6 | **The king's spells** | 45 are the owner's paintings; 34 are older | the 45 **kept**, and Meteor; the older 34 brought to them, a school at a time |
| 7 | **Shields, buffs and ailments** | wards, blocks and status loops of several kinds | the shield's raising, its block and its breaking; Block and Miss; then each ailment's tick. The auras at the feet **kept** |
| 8 | **The remaining falls**: bones, burning away, stone, a hero's light, a boss | several kits | the same last breath, in each one's stuff |

Left alone throughout: the Eidolons' films and landings, the ultimates' full shows, the class auras, the numbers and words.

Two things to settle first: whether the white screen wash goes for good (the trial drops it), and whether the old kits' sheets are taken
out of the download as each step replaces them, which would pay for the new ones.
