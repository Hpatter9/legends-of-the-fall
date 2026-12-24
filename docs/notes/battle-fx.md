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

## Step B: what is in

Samples: `docs/samples/battle-fx/step-b/`.

- **A burst for each of the seven other elements**, no two of a shape: light a ray that breaks into straight beams, dark three talons raking
  down, earth slabs driven up, wind crescents whipping round the body, forest thorned stems, poison a gobbet that stretches into drops, blood
  long thrown drops. Earth and forest stand on the ground at the struck's feet; the rest are round its middle.
- **A missile for each that is thrown**: light, dark, forest, poison and wind. Nobody in the game throws earth or blood (nor ice), so those
  have none. **A landing** is its element's burst, smaller, as fire's is. Bullets and thrown bones land with the arrow's small hard spark;
  the bullet's own flash and tracer are as they were.
- **When a skill shows its burst**: when it strikes. A cast that strikes no one (a banner, a rally) keeps its own show, and so does an
  ultimate. A skill of blood or wind from one who fights hand to hand keeps the weapon's stroke, with the burst smaller over it (`strokeWith`).
- **A skeleton's fall**, brought forward from step D as the first armies are full of them: the bones hop out, land and lie.
- **The rune ward** is a ring and a glyph on the ground with its light standing up, in place of long arms; **the snare's noose** is thicker
  and larger.
- Out of the download: the eight rendered orbs, the ten element hit sparks and the bones' puff. They lay among larger clips, so
  `drop.py` now lays an atlas tighter (and can be asked to, `px-0 soft-0`): every sharp clip is the same to the pixel; the soft glows are
  saved again, 0.14 of 255 different on average.

**Measured**, against the build before (step A):

- **Cost**, a crowded fight with a light, a dark, a forest, a poison and a wind hero, as step A's was taken: drawing a frame 24.0 ms before,
  21.6 after, and less at every moment; working the effects out 1.9 ms before, 1.7 after; 25 draws a frame in both.
- **Memory on the graphics card**: 4.8 MB of old atlas gone, 4.7 MB of new come. **Download**: about 0.6 MB more.
- **Flashes**: none in the worst second, before or after. The fights' logs are equal (73, 96 and 122 lines, and the traps' 7).
- Looked at with reduced motion and the battery saver together, and at 360x780, 393x852 and 412x915. Not on a real phone.

## Step C, part 1: the heroes' skills

Samples: `docs/samples/battle-fx/step-c1/`.

**A correction to A and B.** They showed a skill by its element alone where it struck, and so dropped what told one skill from another: the
tentacles, the hook, the gaze all became a burst. Step C shows the deed as well.

- **Every skill of every hero and foe (225) has a deed** (`src/render/skillDeeds.ts`; a test holds the table to the kits, so a new skill must be
  given one): what its caster does, one painted picture a kind, pale on the sheet and coloured by the skill's element, with the burst on the
  struck besides. A wave over the ground, a whirl, a rope of power, a hook on its line, a thing thrown, blow upon blow, one stroke, a shield
  stood up, strength rising, a sign struck, a circle that calls, a cloud, a song, straps pulled tight.
- **Runs and blinks** are a painted streak and smoke, from the fight's own events, whatever the skill. **Balls, shells and showers** (`brush` in
  `AREA_PAINT`) fly and burst in the same hand.
- **Where a deed lies.** A ring or a circle is on the ground of every row of tiles it covers, under all who stand there. A sign, straps and notes are round the
  body and thin over it. A shield stands low, so the face looks over it.
- A deed done to someone, where it finds no one, keeps the older show. Ultimates keep theirs whole.
- **Found on the way**: a Warlord's Ground Slam rained arrows, as it shares the volley's event; the ground breaks now. The Barbarian's rage
  stood a red pillar over him; he wears the frenzy's aura at his feet. A stab from behind that kills was still the old crossed "bird".
- **The light burst** is thinner at its heart, so the struck one's face shows (the director's note on step B).
- A skill's own picture is never dropped when the screen is full of small bits (`must`, `particles.ts`).
- Out of the download: 72 painted parts of the spell atlases (`tools/spell-fx/drop-parts.py`). A phone short of memory loads the battle
  effects' sheet at half size (`src/art/fx/brush/half.webp`), as it does the spell atlases.

**Measured**, against the build before (step B):

- **Cost**, a fight in a dark land with a vampire, a dragoon, a geomancer, a harpooner and a priestess, as before: drawing a frame 25.3 ms before,
  25.1 after: level. While a ring lies on the ground (half a second) a frame costs some 2 to 3 ms more, as it is laid on each row of tiles.
  Working the effects out 2.2 ms in both. The dark over a dark land is a render group of its own now, as the weather is: its cost swung by 2 ms with
  what it happened to be batched with.
- **Memory on the graphics card**: 18.6 MB of old atlas gone, 6.3 MB of new come. **Download**: about 0.8 MB more, most of it the half-size sheet.
- **Flashes**: none in the worst second, before or after. The fights' logs are equal (83, 95 and 96 lines, and 133 with the skills set off).
- Looked at with reduced motion and the battery saver together, and at 360x780, 393x852 and 412x915. Not on a real phone.

## Between the parts: what rises round a fighter while a state lasts, and the half-size sheet

Sample: `docs/samples/battle-fx/status-auras/sheet.jpg`.

- **The status auras' rising pieces are painted** (`brush` in `STATUS_AURAS`; `aura...` clips, loops of eight): the fury's ragged red flames, the
  rally's low ones, leaves for mending, ice at the feet for the slow, shafts for the banner, blades of air for haste, two curved walls for a
  shield. They were frames of 48 px stretched to nearly twice that with their light added over whatever stood behind, so they came out
  as soft balls, some on the fighter beside. The painted ones stay close in at the body's sides, behind it, and add no light. The rings at
  the feet are the rendered ones still; the eight old strips are out of the aura atlas.
- **The half-size sheets have been run** (a phone short of memory; `film.mjs --low`): a real fight, 72 events equal to the full size's, no
  fault; only the half sheets of the effects and spells were asked for. Every picture lies where the full one does, a little softer.

**Measured** against step C part 1: drawing a frame 24.6 ms before, 22.6 after; the effects 1.6 in both. Memory on the graphics card about 1.9 MB more
(2.4 of new, 0.6 of the aura atlas gone), a quarter of that new part on a phone short of memory. Download about 0.2 MB more. No flashes. Not on a real phone.

## Step C, part 2: the king's older spells

Samples: `docs/samples/battle-fx/step-c2/` (a sheet of the ten looked at twice, `changed.jpg`, and one clip).

- **The measure is not the heroes'** (the owner): a king's spell must be the grandest thing on the field as it goes off, and known at a glance. So
  what was a picture of its own stays the older painting: Haste's wings, Foresight's eye, Charm's butterfly, Resurrect's wings, Hex's rift,
  Blink's vortex, Battle Cry's horn, Rally's banner, Smite's pillar, Mirage's mirror and the Wolves' spirit heads (brief now, and high over the
  fight, with a circle and smoke under the wolves themselves); and the poison mist, the ice wall, the bone wall and Starfall's rocks.
- **The rest are drawn in the battle's own hand** (`src/render/kingDeeds.ts`: what each lays on a fighter it touches; `kingTouch` in `fx.ts`
  draws it; `test/king-deeds.test.ts` holds every older spell to one picture and no two to the same): Lance of Dawn, Renewal, Deep Freeze,
  Thunderclap, Snare, Gale, Raise Dead's hands, Wall of Fire, Shatter, Cleanse, Drain Life, Venom Fang.
- **Shield and Bulwark** stand a shield towards the foe, behind the body, its rim showing past it (`shieldFore`): nobody is hidden.
- **The Sunbeam is a shaft of the sun** coming down out of the sky and swept along its row (`kingSun`, the clip `sun`).
- **Starfall no longer floods the board**: its many rocks each filled nine tiles with full orange fire, so that nothing under them could be read.
  They mark their tiles by a thin rim now; the rocks are the show.
- **What left the download**: the king's old spell atlas (`h-kings`, which nothing drew any more), three of thirteen rows of `painted-fields`, four of
  sixteen cells of `painted-command`, three of nine rows of `painted-magic`. Most of what stays in those three is borrowed by the ultimates.
- `film.mjs --spells` casts the king's spells one after another on fighters hard to fell; `weaken` among its `--casts` fells two foes and a hero, for the
  spells that raise the fallen.

**Measured** against the build before it, a fight with nine of these spells cast in eleven seconds, three runs of each: drawing a frame 29.3 ms before,
30.3 after, with the same number of draws (the runs of one build differ by up to 6 ms, so level as far as this machine can tell); the effects 3.2
and 2.9. (A first cut laid circles over every row of tiles and cost 5 to 8 ms a frame while they lay there: the summoning circles keep to one tile
now, and only the Earthquake's ring is laid across the rows.) Memory on the graphics card slightly less, download about 0.8 MB less. No flashes. The
fights' logs are equal. Looked at with reduced motion and the battery saver together at 393x852; the half-size mode, 360x780 and 412x915 were looked at before
the second pass only. Not on a real phone.

## Step D: the small things, and the remaining falls

Samples: `docs/samples/battle-fx/step-d/`. These happen many times a second, so each is small, at the side of the body, gone within a third of a second, and
never whole over a fighter (`test/hit-sparks.test.ts`).

- **An ailment's tick** (`tick`, `tickClip`): a lick of flame, bubbles, drops of blood, a violet curl, on one side of the body and then the other.
- **A miss** is three strokes of air bowed past the body; **a block** a short steel arc with three sparks on the side the blow came from (`parry`).
- **A shield** (`watchShield`; no event tells of one, so the fight is asked each tick): raised, a small plate stands behind the body towards the foe, unless a
  skill or a spell has already shown one; struck, a glint on that side, three a second at most; broken, its rim flies apart. One that runs out just fades.
  A frozen fighter's ice shatters by the same clip.
- **Falls**: a demon burns away in one tall flame and ash, a gorgon breaks into stones, and so do golems and what else is made of stone (they fell as flesh
  before; their sound is stone's too), a hero goes up in quiet strokes of light. A boss's fall is its own kind's, larger, with a ring through the ground.
- **What left**: the last rendered falls and the block's spark, out of the Blender atlas.
- **Left as they are**: the ailments' standing looks round a body (their own atlas), and small puffs of dust underfoot.
- `film.mjs --parade small:<what>,fall:<fighter>` sets each off.

**Measured**: drawing a frame 25.1 ms before, 25.2 after with the new build run first; 24.3 and 25.1 with it run second: level, but for the order of the runs.
The same number of draws. No flashes; the fights' logs are equal. The painted sheet is 2048x3808 now, about 2.4 MB more on the graphics card, a quarter of that on a phone short of memory; download
about 0.3 MB more. Looked at with reduced motion and the battery saver, in the half-size mode at 360x780, and at 412x915. Not on a real phone.

## The whole sweep, in order

Step A is 0 to 3, step B is 4, step C is 5 (part 1) and 6 (part 2), step D is 7 and 8.

| | What | Before | Painted |
|---|---|---|---|
| 0 | **What the trial made** | a sheet only the tools load | shipped: in the offline list, among the kept sheets and those let go at the camp, credited (its cost on a real phone is still to be measured) |
| 1 | **Rockfall's blobs**, and the other field hazards (lava flare, geyser, spikes, grasp, stampede, spring, blades, lightning) | white pixel blobs and rings | falling rock and painted dust; the lightning and fire are the trial's; four or five new clips |
| 2 | **The king's orbs**, his spell's flight from his hand | a string of orange discs and a square pixel flash | one flying brand in the spell's element, and a small landing |
| 3 | **The wind-up glows** under a caster and round its hands | soft puffs, circles and white bursts | one gathering stroke, in ten colours; quiet, behind the body |
| 4 | **The other elements**: light, dark, earth, wind, forest, poison, blood | orbs that differ only by colour | a burst for each with a shape of its own (ray, claw, slab, crescent of air, thorn, drip, splash), and a missile for the five that are thrown |
| 5 | **Hero skills by family** (158 names in `SKILL_ELEMENT`) | 166 or so signatures over three older kits | by element, most used first: light 29, dark 25, earth 22, fire 21, blood 15, wind 11, ice 11, forest 9, lightning 9, poison 6. Most take the clips of 4 as they are; perhaps 25 to 30 need a clip of their own |
| 6 | **The king's spells** | 45 are the owner's paintings; 34 are older | the 45 **kept**, and Meteor; of the older 34, those that were a picture of their own **kept**, the rest drawn in the battle's hand |
| 7 | **Shields, buffs and ailments** | wards, blocks and status loops of several kinds | the shield's raising, its block and its breaking; Block and Miss; then each ailment's tick. The auras at the feet **kept** |
| 8 | **The remaining falls**: bones, burning away, stone, a hero's light, a boss | several kits | the same last breath, in each one's stuff |

Left alone throughout: the Eidolons' films and landings, the ultimates' full shows, the class auras, the numbers and words.
