# BATTLE-FX: the everyday battle effects, painted in one hand

The owner: "Battle effects need updated." A trial drew the most seen effects in two looks (stained glass, painted); the owner chose the
painted one, for the whole game, with two rulings: **the white screen wash goes for good**, and **an old effect sheet leaves the download as
its last use is replaced**. The sweep ships in four steps, A to D (the list at the foot). What is not reached yet keeps its older look.

Samples, on this branch only: `docs/samples/battle-fx/step-a/` (`compare.mp4`, the same fight before and after; `sheet.jpg`, stills of the
same instants).

## What was wrong, worst first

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

## How it is made

- `tools/battle-fx/paint.py` paints every clip by code (numpy and OpenCV; no pack, no paid service) on one sheet,
  `src/art/fx/brush/brush.webp`, each frame cut to what is painted of it, and writes where each lies (`src/render/brushFxData.ts`). It paints
  the king's pieces too (`src/art/fx/king-casts/`), at twice the board's pixels. `--sheet <file.jpg>` lays them on green to look at.
- `src/render/brushFxRules.ts` (pure): how long, how large, which shot, skill, fall, hazard or trap shows which clip. `brushFx.ts` cuts the
  sheet; the `brush...` methods of `fx.ts` lay the clips. `hazardLooks.ts` and `trapLooks.ts` name the clips of the ground's dangers.
- **Over a fighter** a stroke or burst is whole for the rule's brief flash, then thin over the body and whole behind it (ON-FIGHTER). What
  stands on the ground is drawn on its own tile, under whoever stands there; a flame or a geyser is kept low enough to leave the face of the
  fighter behind it clear. A caster's gathering is behind its body.
- **Reduced motion**: each clip is one still picture for its time. **Battery saver**: frost leaves out its far corners.
- The sheet is loaded by address, is in the service worker's list, is kept ready for a fight and let go at the camp (CAMP-REST).

## Step A: what is in

0. The trial's own: blows, criticals, arrows and their mark, fire, frost, lightning, the heal, a fall of flesh.
1. The ground's dangers: rockfall, the fire vent, geyser, spikes, dead hands, stampede, spring, blades, lightning, the current; and the
   traps: spikes, snare, rune ward, brambles, bog, thin and cracked ice, the brazier.
2. The king's casts: one piece in the spell's own element. Five spells send nothing across the field, as they strike the moment they are cast
   (`STRUCK_AT_ONCE`). The white blobs the trial's list blamed on rockfall were mostly this: the frost spell's own pieces, landing late.
3. The wind-ups: one gathering, in the colour of the element cast, in place of puffs, circles and white bursts.

Kept as they were: the Meteor's burst, the owner's royal paintings, the Eidolons, the ultimates' shows, the auras, the numbers and words.
Out of the download: `soft-1.webp`, `ground-fire.webp` and 88 clips of the Blender atlases (`tools/blender-fx/drop.py`, every clip kept
is the same to the pixel). `painted-battle.webp` stays: the ultimates still use its rows.

**Measured**, the same fight from the build before and after (`film.mjs`; the logs of shots, hits, heals and casts are equal):

- **Cost**, a processor held to a quarter, a software renderer, 96 moments of the fight, three runs of each build in turn and each moment's
  best kept: drawing a frame 24.2 ms before, 21.1 after, and less at every moment; working the effects out 2.3 ms before, 1.5 after; the
  graphics card asked to draw 28 times a frame where it was 36. It has not been on a real phone.
- **What that took**: at first the new build cost about 2.5 ms more. The scene was the same; the old effects had happened to cut the last
  batch in two, and without them the weather's two sheets over the whole screen were drawn in one batch with a dozen of the board's pictures,
  where every pixel costs more. The weather is now a render group of its own (`weatherView.ts`).
- **Memory on the graphics card**: about 20 MB of old atlas gone, 18.6 MB of new come. **Download**: about 0.7 MB more.
- **Flashes** in the worst second: 2, 1 and 1 before (the fight, the hazards, the traps); none after.
- Looked at with reduced motion and the battery saver together, and at 360x780, 393x852 and 412x915.

## The whole sweep, in order

Step A is 0 to 3, step B is 4, step C is 5 and 6, step D is 7 and 8.

| | What | Before | Painted |
|---|---|---|---|
| 0 | **What the trial made** | a sheet only the tools load | shipped: in the offline list, among the kept sheets and those let go at the camp, credited (its cost on a real phone is still to be measured) |
| 1 | **Rockfall's blobs**, and the other field hazards (lava flare, geyser, spikes, grasp, stampede, spring, blades, lightning) | white pixel blobs and rings | falling rock and painted dust; the lightning and fire are the trial's; four or five new clips |
| 2 | **The king's orbs**, his spell's flight from his hand | a string of orange discs and a square pixel flash | one flying brand in the spell's element, and a small landing |
| 3 | **The wind-up glows** under a caster and round its hands | soft puffs, circles and white bursts | one gathering stroke, in ten colours; quiet, behind the body |
| 4 | **The other elements**: light, dark, earth, wind, forest, poison, blood | orbs that differ only by colour | for each a missile, a landing and a burst with a shape of its own: ray, claw, shard, crescent of air, thorn, drip, splash; about 21 clips |
| 5 | **Hero skills by family** (158 names in `SKILL_ELEMENT`) | 166 or so signatures over three older kits | by element, most used first: light 29, dark 25, earth 22, fire 21, blood 15, wind 11, ice 11, forest 9, lightning 9, poison 6. Most take the clips of 4 as they are; perhaps 25 to 30 need a clip of their own |
| 6 | **The king's spells** | 45 are the owner's paintings; 34 are older | the 45 **kept**, and Meteor; the older 34 brought to them, a school at a time |
| 7 | **Shields, buffs and ailments** | wards, blocks and status loops of several kinds | the shield's raising, its block and its breaking; Block and Miss; then each ailment's tick. The auras at the feet **kept** |
| 8 | **The remaining falls**: bones, burning away, stone, a hero's light, a boss | several kits | the same last breath, in each one's stuff |

Left alone throughout: the Eidolons' films and landings, the ultimates' full shows, the class auras, the numbers and words.
