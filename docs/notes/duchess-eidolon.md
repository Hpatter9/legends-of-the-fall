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
