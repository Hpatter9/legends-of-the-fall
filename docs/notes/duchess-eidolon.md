# DUCHESS-EIDOLON: Duchess, the seventh Eidolon

The design is `docs/design/duchess-eidolon.md` (the owner's choice); the art prompts are `duchess-eidolon-art-prompts.md`. Everything here is behind one switch,
**`SEVENTH`** (`src/sim/seventh.ts`), **off** until her art is in. Off, the game has six Eidolons and plays, saves and reads as it did. The tools
turn it on with `?seventh` in the page's address (read only under automation).

## Stage 2: the call, "The Long Carry"

**The rule** (`EFFECT.CARRY_*` in `src/sim/eidolons.ts`, `SHAPE.LANE_*` and `CARRY_*` in `eidolonShapes.ts`):

1. On the tick the horn is answered, before any foe is struck: what the heroes have lost is weighed (`lostShare`: the party's missing health as a
   share of all of it, a fallen hero counting as all of its own); every ailment on them is lifted; each hero standing gets back 40% of the health it has lost;
   and the hero longest down stands up at half its health, **for no life** (`raiseFree` in `lives.ts`: no life, no Last Rites, no Vigil).
2. On the next tick she runs. Her lane is three columns wide, where the most foes stand, the whole length of the field. In it a foe takes the common share
   (all of an ordinary foe, 65% of an elite, 45% of a last boss) times `carryMult`: ×1 with a whole party, rising to ×1.2 once 60% of its health is
   gone, and no further. A foe outside the lane takes 0.7 of that.

**The cap** is the same ×1.2 as Vaelkhar's might, once a fight, so being hurt on purpose never wins more than calling him would.

Nothing draws from the fight's streams, and a called fight replays from its log (tested).

### The measure

`node tools/eidolon-epic/power.mjs --riders --seeds 10 --when 0,0.2,0.4,0.6`: every army at four of its waves, ten seeds, the party at level 30, each
Eidolon called at the moment the heroes have lost that share of their health. Fights won, and the health left at the end:

| Call | whole | 20% lost | 40% lost | 60% lost | mean of the four |
| --- | --- | --- | --- | --- | --- |
| No call | 20.7% | 11.3% | 6.5% | 3.6% | 10.5% |
| Askel | 50.4% | 42.1% | 36.5% | 32.5% | 40.4% |
| Nivra | 52.9% | 43.3% | 35.7% | 34.5% | 41.6% |
| Aurelan | 52.1% | 44.1% | 40.4% | 37.1% | 43.4% |
| Voltara | 52.1% | 41.7% | 38.3% | 34.5% | 41.7% |
| Gorm | 54.3% | 45.3% | 40.9% | 38.1% | 44.7% |
| Vaelkhar | 53.6% | 47.4% | 40.4% | 38.1% | 44.9% |
| **Duchess** | **50.0%** | **43.3%** | **39.1%** | **41.8%** | **43.6%** |

The weakest of the seven with a whole party, the best at 60% lost (and her heroes end those fights on 25% of their health, against 9 to 20%), and third on
the mean. The spread from one set of seeds to another is about two points, so her lead at 60% (3.7) is real and the middle order is not to be leaned on. These
fights are the tool's old kind, without a run's ten lives. With them (`LIVES=1` before the command, three seeds, 69 to 84 fights a cell, so good to three or
four points) the order holds and the gaps close, since a fallen hero rises anyway:

| Won, with lives | whole | 20% lost | 40% lost | 60% lost | mean |
| --- | --- | --- | --- | --- | --- |
| the six, lowest to highest | 61.9 to 65.5% | 55.3 to 59.2% | 52.1 to 59.2% | 50.7 to 53.6% | 56.3 to 59.4% |
| Duchess | 61.9% | 56.6% | 52.1% | 55.1% | 56.4% |

**What the design had and the measure changed:** "a lighter strike than the others' when the party is whole". At ×0.8, ×0.9 and ×0.95 an ordinary foe at full health is
left standing on a sliver, and she won 27, 30 and 36% of the fights called whole, against 50 to 54% for the others: not lighter but useless. At ×1 she is the
weakest by a little, as the design meant, because a whole party gives her nothing to mend.

### The page

The new kind of call (`EPIC_IDS`): the rules and times are `DUCHESS`, `duchessGeo`, `duchessGrown` and `duchessPose` in `eidolonEpicRules.ts`, the drawing
`EpicRun.duchess`. In full 10.3 s:

| ms after the horn | beat |
| --- | --- |
| 0 to 2200 | the field dims; the small goat walks on |
| 2700 | the first tick: the burdens lifted. Pale lights leave each hero, the worst hurt first, and drift to her |
| 3800 to 5400 | she grows with each, the goat giving way to the great beast in the mist |
| 5500 | one low bleat, two rings of it, a light shake |
| 6300 to 7950 | she lowers her head and runs through the foes in her lane, thrown aside as she passes; **the hit** at 7450 |
| 8500 to 9900 | the mist settles; the goat is standing where she stood |

Reduced motion: the goat, then the beast, each held still where she stands; no run, no rings, no dust. The page's own goat leaves its edge when she is called
(`begun`), so there are never two. The horn's fan lays seven nodes in its own way (`ringLayout`): one over the horn, three down each side.

**The seventh place** (`seventhPlace` in `eidolonChainView.ts`) stands under the six in the Pact Gallery once the first Eidolon is bound: bare, "An empty place", and
the count still reads "of 6". Bound, she lies in it and the count is seven. The quest log says nothing of her until the six are bound.

**Saves:** `SAVE_FORMAT` is one higher while the switch is on, since an older version would drop her. With it off the number is as it was: no keep can hold her.
As the switch goes on, `UPDATE_SAVE_FORMAT=1 npm test -- save-format` writes the list of names again (the test asks for it).

**Not needed:** a hoard for her in `relicSets.ts`. No run draws the hoards, and she has nothing timed for a bound echo to lengthen.

**Frames** (`tools/eidolon-smooth/measure.mjs`, the page slowed four times, software drawing, one run each in one sitting): her call 40 ms a frame on the mean and 83 at
the 95th, beside Gorm's 38 and 67 and Vaelkhar's 40 and 67; 26 pieces on the page at most, beside 29. The one long stop of 2.9 to 3.8 s in each comes
about 7 s after the horn in every Eidolon's measure alike, so it is not hers. A second run after the mist was cut from six pieces to four read 51 and 83 with the fight
alone slower too (24 ms a frame, not 18): the machine, not the call. Not yet measured on a phone.

### Stand-ins

`tools/duchess-eidolon/stand_in.py` makes her figure, card and place from the Crown Terrace's old goat. The small goat is today's walking strip; the bleat is the great horn's
sound; the mist and lights are drawn once in code. When the strips land: pack them (`tools/eidolon-epic/pack_strips.py`, frames of 384 to 288 px) and turn on `DUCHESS_STRIPS`.
Effects of her own in Blender (mist, the lights, the bleat's ring) are still to be made: Blender is not in this container.

## Stage 3: "What the Goat Carries" and the Old Road

The seventh chain, in the chains' own machinery, behind the same switch. Its words are `docs/design/duchess-script.md`, laid in as written there
(`src/sim/duchessChain.ts`); she never speaks.

- **It opens** once the six are bound, whichever way they came (`sixDone`). Until then the log says nothing of it, and the seventh place on the Eidolons page
  has only its own line, a new one at 1, 2, 4 and 6 bound (`placeWords`). Nobody gives it: the Rookery's plaque reads "A light in the stable".
- **Each binding ends on a bow** (`duchessMoment.ts`): the Eidolon's painting, the small goat, one line. After the sixth, the light in the stable.
- **Five deeds**, all counted in ordinary army runs, so none needs a hero, an army or a mode a save may lack:

  | Part | Deed | How it is counted |
  | --- | --- | --- |
  | The Ring | 5 army waves won with a hero on the field who has fallen in that run | `Cond.risen`; who fell is in the run's record of its waves (`WaveFacts.fe`) |
  | The Shoe | an army cleared with 5 lives or fewer left (a line on its paper says to go with fewer than five heroes) | `livesMost` |
  | The Letter | an army cleared with one hero in every wave, and standing at the end | `together` |
  | The Sword | 3 army waves won with one hero left standing | `lastOne`; a hero sent alone counts, so it never waits on luck |
  | The Crown | army waves won with 15 different heroes | `ChainPart.roll`; never more than the save owns (`partNeed`) |

- **The Old Road** (`climb.ts`, the battle `oldRoad`): her trial is no fight against her. She walks from the heroes' rows to the far edge, round whoever is in
  her way, and waits when every way is barred. Under 35% health she stops once a wave for 4 s and gets a quarter back. The wave is won when she is at the top (or
  every foe is felled) and lost if she falls. Her health is 1.5 times the heroes' mean, so it is as hard at any level. The foes are the dead, drawn grey
  (`Unit.ashen`); the last wave has the Unmourned. No new random numbers, and every other fight is untouched (`climb` and `ashen` are rules of this battle alone).
- **Measured** (`node tools/duchess-eidolon/road.mjs 60 --lives`): 22 of 60 won by a bot, 37%, beside about 30% for the other trials; every win was at the top.
- **The end**: the top, then the ceremony that was not needed, then the page with her in the seventh place. She is chosen for the horn.
- **The cards** are the chains' standard ornate cards (`duchessCards.ts`). The Crown's telling is long, so it takes two, and its deed is never under a scroll.
  Films drop in by file name (`duchess-prologue`, `-part`, `-trial`, `-binding`).
- `node tools/duchess-eidolon/story.mjs 393x852` walks the whole of it in the built page and photographs each step; it fails on a page error, a missing
  file, words off the page or a step that does not lead to the next. `test/duchess-chain.test.ts` holds the rules.

Stand-ins until the art lands: the five things wear gear icons, and the dead are ordinary foes tinted grey.

## Stage 4: day to day

All behind the same switch; with it off she hops, kicks her cabbage and wears her three hats as before.

- **Four looks** by the Eidolons bound (0, 2, 4, 6; her own is not counted): `duchessLook` in `src/sim/duchessDay.ts`, drawn by `walkArt` (`duchessDress.ts`) at the camp, on the
  castle map, in the cutscenes and in the fight. The first time each is seen at the camp a line is said of it, once (`Meta.duchessLook`). A save that comes with six bound hears the last only.
- **The tap**: she bleats and comes a few steps nearer for a while (`comeNearer`). No hop anywhere, nor at a victory. Her hay is as it was.
- **In a fight**, once: she goes to the hero worst hurt and a tenth of its health is mended as she reaches it (`worstHurt`, `goatMend`). If nobody is hurt her once is kept. It takes the
  place of both old effects: the cabbage's tenth, and the startle (a foe held 0.4 s) she did half the time.
- **The vigil**: a hero no life will raise is stood beside until the fight ends (`fallenForGood`, `PageGoat.goTo`). Looks only. Not on the Old Road, nor in a fight she is in.
- **What is hung on her**: the tin crown, the wizard's hat and the quiver are a garland of thyme, a mourning ribbon and an iron bell (`hung` in `duchessRules.ts`): the same ids, earned the
  same ways, so nothing is lost, and the three achievements say so too.
- **The rare visit**: for that one wave she is the great beast (`BEAST` in `unitView.ts`): her size and colour only. Her odds, level and strength are untouched.
- `node tools/duchess-eidolon/day.mjs 393x852` (`REDUCED=1`) checks and photographs each; `test/duchess-day.test.ts` holds the rules.

Stand-ins: `tools/duchess-eidolon/looks.py` draws looks 2 to 4 from the goat of today (`goat-look-2.png` to `-4.png`); the things hung on her are a few pixels each; the beast is her fight sheet at
twice its size. The Shop's three costumes are her old sheets, whatever her look, until they are redrawn.

## Played through

`node tools/duchess-eidolon/deeds.mjs [seed]`: a bot plays the chain at the Old Road's level through real runs, settled as the page settles them, the save written and read after every wave, and each
wave's count held to a second reading of the deed. Seeds 1 to 3: every deed counted as it was done, and she came in. The Ring took 1 run, the Letter 1, the Sword 1, the Crown 12 to 18 short
ones, the Old Road 1 to 4 tries. **The Shoe asks the most: 5 or 6 runs** (5 to 9 when it asked for 3 lives or fewer). The strongest five clear Elite with 8 to 10 lives left and fall on Legendary, so sending them alone never did it in 40 runs;
the way to it is to go short-handed, as its paper says. The Old Road lost is counted (`ChainState.lost`), and told in other words after the first time.
