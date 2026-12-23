# DUCHESS-EIDOLON: Duchess, the seventh Eidolon

The design is `docs/design/duchess-eidolon.md` (the owner's choice); the art prompts are `duchess-eidolon-art-prompts.md`. Everything here is behind one switch,
**`SEVENTH`** (`src/sim/seventh.ts`), **on** since 0.810.0 (the owner's word, once her art and her film were in). Off, as the tests of the goat she was turn it, the game has six Eidolons and plays as it did. The tools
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

**Saves:** `SAVE_FORMAT` is 2 from 0.810.0, since an older version would drop her from a keep. A keep with all six bound is offered her chain on the next visit to the Rookery. One that owns any of her
three bought costumes is told so once, in one line (`costumesAnew`, `Meta.costumesTold`), keeps them, and finds them in Settings marked as being made anew. `node tools/duchess-eidolon/saves.mjs` checks
these in the built page, a new save, Start over, and her films and paintings with no connection. Her old files (`src/art/duchess/goat.png`, the hats, the dressed sheets) stay for this one release.

**Not needed:** a hoard for her in `relicSets.ts`. No run draws the hoards, and she has nothing timed for a bound echo to lengthen.

**Frames** (`tools/eidolon-smooth/measure.mjs`, the page slowed four times, software drawing, one run each in one sitting): her call 40 ms a frame on the mean and 83 at
the 95th, beside Gorm's 38 and 67 and Vaelkhar's 40 and 67; 26 pieces on the page at most, beside 29. The one long stop of 2.9 to 3.8 s in each comes
about 7 s after the horn in every Eidolon's measure alike, so it is not hers. A second run after the mist was cut from six pieces to four read 51 and 83 with the fight
alone slower too (24 ms a frame, not 18): the machine, not the call. Not yet measured on a phone.

Her art is the owner's now (see "Her art", below). The bleat is still the great horn's sound; the mist and the lights of today's call are drawn in code.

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

The dead on the Old Road are ordinary foes tinted grey.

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
- **Her great form on the board** (`GREAT` in `seventh.ts`, the owner's yes to it): the rare visit, the Long Barn and Under the Courtyard draw her small until she has come in, in her own story, so
  nothing gives her away; after it she is the great beast there. Her size and colour only. Her odds, level and strength are untouched.
- `node tools/duchess-eidolon/day.mjs 393x852` (`REDUCED=1`) checks and photographs each; `test/duchess-day.test.ts` holds the rules.

The Shop's three costumes are painted on the goat she used to be: once the switch is on she goes without them and they are not sold (`dressedOf`, `iapRules.ts`), until they are painted on her.

## Played through

`node tools/duchess-eidolon/deeds.mjs [seed]`: a bot plays the chain at the Old Road's level through real runs, settled as the page settles them, the save written and read after every wave, and each
wave's count held to a second reading of the deed. Seeds 1 to 3: every deed counted as it was done, and she came in. The Ring took 1 run, the Letter 1, the Sword 1, the Crown 12 to 18 short
ones, the Old Road 1 to 4 tries. **The Shoe asks the most: 5 or 6 runs** (5 to 9 when it asked for 3 lives or fewer). The strongest five clear Elite with 8 to 10 lives left and fall on Legendary, so sending them alone never did it in 40 runs;
the way to it is to go short-handed, as its paper says. The Old Road lost is counted (`ChainState.lost`), and told in other words after the first time.

`node tools/duchess-eidolon/played.mjs [size]` plays the joints between the steps `story.mjs` shows alone: a deed done in the middle of a run and the run going on, the Old Road left half way, the page
loaded again and the walk taken up, the page closed between the top and her coming in, the road walked again with the horn full, and what her call gives a whole party, a hurt one and one nearly dead.
Found by it in 0.810.0 and mended:

- **Two of her.** On the Old Road and in the Long Barn she is on the field as a guest, which only joins as the fight begins, and the goat at the page's edge asked only after her rare visit: one fight in
  four or five she walked in at the edge as well. `onTheField` (`duchessDay.ts`) asks of both, from the moment the fight is set up.
- **The horn on her own road.** Walked again with her bound, the Old Road let the horn call her to where she was walking. Her node is shut there: "She is here already".

- **A piece found under an auto-replay** (any Eidolon's chain) had no card at all. It is owed now (`oweFound` in `noticeRules.ts`), kept on the device, and its cards come at the camp once the replay is over and
  no other card is up.

## Her art

The owner's seventeen paintings (`art-source/duchess-eidolon/`), cut and packed by `python3 tools/duchess-eidolon/pack.py` (numpy, scipy, Pillow). Every stand-in is gone.

- **Mended in the packing:** the crown in the beast's fall (cels 2 and 3 of its last row) and a horn's tip in four frames of `motion-lower`, cut off and left in the next cel, are joined back
  where their edges meet. The bowed cels (each look's last four), painted paler and with no dark outline, are brought to the tone, the spread and the outline of the standing ones; the collar was right
  already. Her fight sheet is brought to her fourth look, which walks and stands for it on the board. No new art is needed for any of it.
- **Loops and feet:** every painted hoof line is on one row; no seam of a loop differs more than about 1.4 times the frames beside it. Her legs go by the ground she covers (`STRIDE`), at the camp, on the map
  and out on the field.
- **Her four looks** are drawn by `src/duchessArt.ts` (one sheet of 24 cels each: walk, stand, lie down, bow), which cel by `goatCel` (`render/duchessRules.ts`): she goes down through the painted
  cels and gets up through them backwards; standing about, she grazes by turns; at a vigil her head is down.
- **What is hung on her:** the packer finds the collar in every cel (`src/duchessArtData.ts`); `src/duchessHungRules.ts` carries each thing there. The garland lies along the collar, the ribbon and
  the bell hang, come round under her neck as she bows, and rest on the ground as she lies. `node tools/duchess-eidolon/hung.mjs` puts all of them in one picture.
- **On the board** she is `duchess_grown` (the Old Road) and `duchess_beast` (the rare visit), at twice the board's density where the device has the memory.
- **Size:** 3.4 MB in all, 1.5 MB of it the call's strips and figure.

## Her call as a film

`tools/shadow-play/films/call-duchess` (8.9 s) and `call-duchess-short` (1.6 s), in the shadow-play kit: `scenes.js` what is seen, a function a shot, their times in `T`; `cast.js` her heath, her
paper, the host and the hearth's light. The shots: close and low in the heather, a goat, the lost things waking round her; the dark behind her gets up and we look up, the small goat and the great
one in one picture; a ring let down on her horn, and lit; whole, with the host large before her; her great face, and 0.35 s of silence; the bleat, the torches out, the men thrown; the charge beside us,
then straight at us. The beast from before is put together from the turnaround's front and her own painted horn, once each way (`beast`). The painting's own light shows through
the paper (`lit`), so her coat is seen. `python3 tools/shadow-play/make.py film call-duchess`, then `sh tools/duchess-eidolon/call.sh` puts both, silent, into `src/callFilms/`; their sounds
are the page's cues (`eidolonShadowRules.ts`), her music the film's own, alone (`src/audio/call/duchess.opus` and `-short`, `tools/eidolon-shadow/score.py`), and her blow on the board is `BLOWS.duchess` , an element of her own (`src/render/blowHeath.ts`). It plays when `CALL_STYLE` is `film`, as the others' do; today's call is unchanged. Her first beat gives back to the heroes and
strikes nobody, so the blow on the board is told on those the next beat will strike (`noteEvents`). `node tools/duchess-eidolon/clip.mjs <out.mp4>` films her at the camp and in a fight.

**Her landing.** The film's last picture is blown away down her lane as dust, and she comes behind it: a low wall of dust and torn heather rolls from the heroes' side to the foes' along the lane
the sim struck (`laneOnPage`, `heathLane`), her horned shape in it (four small cels of her charge, `fx/blow-duchess.webp`), the low sun's warmth following on the ground. Each foe is knocked to its own
side as the wall reaches it; her second hit is dealt just before the nearest is reached (`hits`), so that who falls is known. What she carried goes back in pale lights to the heroes she mended
(`Playing.mended`, `heathLights`), home as the camera is; the one she raised lies until its light comes, and gets up in it. 2.26 s. To look at it: `QUERY='?seventh=1' node tools/eidolon-restage/film.mjs
--style film --pick duchess --hurt --short --shots <dir> --every 66 --from 1300`. **Its cost**, each moment drawn nine times over and the middle taken (`COST=1` with the same words, 25 moments,
software drawing), beside the light she had borrowed from Aurelan in the same sitting: 40 ms a picture against 50 over two runs, and, finished, 45 against 46 in a third; its dearest moment
under the other's each time (53 against 58 in the last).
