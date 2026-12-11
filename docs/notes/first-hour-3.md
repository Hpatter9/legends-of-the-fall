# FIRST-HOUR-3: the camp tour under the Castle's gates

FIRST-HOUR-2's camp tour (`firstStepsRules.ts`, the `camp` steps) pointed at the Recruit, Heroes and Castle tabs as soon as the guided run
ended. Under CASTLE-GATES (`docs/notes/castle-gates.md`) those tabs stay locked until their building stands, so the tour now follows the
gates: first the Castle's free Summoning Sanctum, then Recruit and the first summon, and each later tab as its building goes up. No step
points at a locked tab.

## The tour, in order

Each step is loose: it shows the first time it is due, one at a time, on a clear screen (`currentStep`). A step that teaches a feature names
it (`needs`) and waits while that feature is shut (`CoachScreen.shut`, from `shutFeatures`, which reads `featureOpen`).

| Step | When | Points at | Words |
|---|---|---|---|
| `campContinue` | a run waits | Continue | (as before) |
| `campCastle` | the camp's call says "Raise the Summoning Sanctum" (`CoachScreen.gateCall`, from `campGate`) | the call (`gateCall`), a tap gliding the Castle's map to the Sanctum's spot | **Raise the Sanctum**: "The Castle is open, and its first building is free: the Summoning Sanctum, where stones call new heroes. Tap here to raise it." |
| `campTrophy` | achievements to claim | the trophy | (as before; they pay the stones the first summon spends) |
| `campRecruit` | stones held, the Sanctum standing | the Recruit tab | **Your first summon**: "The Sanctum stands. Tap Recruit and spend a stone: each gives a shard of a hero, and enough shards bring a new one." |
| `campHeroes` | the Hall of Heroes standing | the Heroes tab | **Your heroes**: "The Hall of Heroes stands. Heroes keep their levels after a run: in the Heroes tab, tap one for its skills and rank." |
| `campSpells` (new) | the Mage Tower standing | the Spells tab | **Your king's spells**: "The Mage Tower stands. In the Spells tab, learn your king's spells and set them in the slots; cast them from the spell button in battle." |
| `campBattle`, `campDaily` | the Battle tab | the war table, the Daily | (as before) |

The old `campCastle` (the Castle tab, "raise your first building") is now the Sanctum's step, on the camp's call; nothing points at the
Castle tab. The Relics and the Eidolons have no tab: their building's own card says what each opens the first time it stands
(`home.gateBuilt`, CASTLE-GATES'). The spell's own mark in a fight (`spell`, FIRST-HOUR-2 C) waits for the first fight with the spells
open, so under the gates it comes after the Mage Tower, not in the guided run's first fight.

A test (`first-steps`) walks the tour through the gates and checks that every step pointing at Recruit, Heroes or Spells needs that tab's
feature, and that none points at the Castle tab.

## The 412x915 build-list tap

CASTLE-GATES noted that at 412x915 an emulated touch on a row of a plot's build list did not open its card. Reproduced and narrowed
(`/tmp` probe, not kept): at 412x915 a touch at the row's middle (here y = 663 on the Mage Tower's row) gives pointerdown, touchstart,
pointerup and touchend on the row's own line, but no click, every time and whatever the touch's radius; a touch 12 px lower or 25 px higher
on the same row clicks and opens the card. At 393x852 the middle clicks. `document.elementsFromPoint` puts the row on top there, nothing
moves, no animation runs and the viewport is not scaled, so the page gives no reason to drop the click: it looks like the emulator's
gesture detection over the map's canvas (`touch-action: none`) under the drawer. It should still be tried on a real phone at that size;
the play tool taps a row near its top.

## Two fixes the walk asked for

- **The build list leads with the building the camp calls for.** With the Mage Tower and the Reliquary both offered (6 stars), the camp
  said "Raise the Mage Tower" but the plot's list put the Reliquary first, and the walk built it (shot 420). The gate buildings now come in
  the gates' own order (`buildRows`, `GATE_ORDER`), so the next gate heads the list (`keep-map` and `first-hour-2` tests).
- **No build's card stops a fight.** A gate building finished in real time during a fight and its card ("The Hall of Heroes stands", "The
  king's relics") came up over the fight (shots 396, 436). Now a gate building that stands while a fight runs keeps its card for the next
  deploy screen (first, alone) or the camp (`main.ts` `gateWaiting`).

## The play-through

`tools/new-player/play.mjs` now follows the camp's "Raise the …" call to the Castle (from the Battle tab only), taps the building's spot or
an open plot's "+" and the first row the list offers, then Build, and casts as the spell's mark says (button, spell, a tile above the card).
A fresh save at 393x852, the first king and The Holy, played by touch: 542 shots numbered 001 to 615 in `docs/samples/first-hour-3/` (with `log.json`),
in four legs on one save (the tool stopped and was mended three times; the shots go on in number, and 508 to 598, the stuck legs' repeated
casts, were removed). What it reached, by shot:

| Shot | Moment |
|---|---|
| 001–005 | the title card, the king, the band |
| 006–046 | the guided run: hire, place, merge, the waves; the Orc Warband won at wave 15 (049) |
| 050–053 | the camp after it: the Pause and Daily cards, then the Undead Legion's War Room card and "Your warband" |
| 091 | "Raise the Sanctum", the coach's mark on the camp's call (after run 2: see the diary) |
| 260–263 | the call, the map glided to the Sanctum's spot, its card, "The Summoning Sanctum stands" |
| 265–268 | "Your first summon", Recruit, a stone spent; 271–273 the new hero's reveal; 284–285 the War Council with four |
| 377–379, 396–398 | the Hall of Heroes raised; its card (over a fight, now fixed), the talents and Hero Field cards |
| 414 | "Your heroes" on the Heroes tab, once the Hall stands |
| 417–420 | "Raise the Mage Tower": the plot's list, the Reliquary first (now fixed), the Reliquary raised |
| 436–444 | the Reliquary stands: the king's relics, the first relic, the Relic Altar (6 stars) |
| 466–468, 484 | the Mage Tower raised; "The Mage Tower stands" |
| 485–486 | the second spell slot; "Your king's magic" in the first fight with the spells open |
| 606–608 | the first spell: the fan, aimed, cast; 610 the fan with Ember and Hearthfire |

## Diary: what still jars

1. **The first nudge after the guided run is not the Sanctum.** After the Orc Warband was won, the camp showed the Pause and Daily cards,
   then the next army's War Room card ("Undead Legion", 052) and the War Council: the way on was to march, and the Sanctum's mark only came
   after run 2 (091). The camp's own call ("Raise the Summoning Sanctum") was on the screen, under the cards. The next army's card should
   wait until the Sanctum stands, or the Sanctum's mark come before it.
2. **The Castle's tutorial card comes on a deploy screen** ("The Castle opens", 063, run 2's first deploy), because FIRST-HOUR-2 tells a
   fight's tutorials on the deploy in the first runs. It reads oddly mid-run; it belongs to the camp (the Castle tab, or the camp's call).
3. **Three heroes for a long time.** Until the first summon the band is the starter's three, so every deploy says "3 of 5 placed"
   (run 1 to run 6 here). The walk (a simple bot) won 2 of its first 9 runs, losing the Undead Legion and the Orc Warband's Hard tier.
4. **Hours without spells.** With the Mage Tower at 3 stars, the first fights have only a dim Decree in the fan (066, 107: an empty fan),
   a lone button that does nothing yet. Hiding the fan until a spell or the Decree can be cast would read better.
5. **The spell's mark once a spell is picked.** The card moves up over the board's middle, where a player would tap a foe (505–507), and
   its ring then frames an empty square at the lower right. The card should drop to the bottom (or step aside) while a spell is aimed, and
   its ring follow the board.
6. **A do-it card's gold Next does nothing** (FIRST-HOUR-2's "Next loud"): on the spell's mark it reads as the way on but is shut until
   the cast. A different word there ("Cast to go on") would say it.
7. **The 412x915 build-list tap** (above): not seen on 393 or 360; to try on a phone.

## Round 2: the diary's fixes

1. **The Sanctum comes first** (`src/sim/firstSummon.ts`, `sanctumFirst`). On a guided save, from the guided run's result until the Sanctum
   stands and the first summon is made, the camp holds back the Pause and Daily cards (`campBattle`, `campDaily` and the camp's page
   tutorials wait), the next army's War Room card (`armyWon` returns before `armiesFocusAfterClear`) and the War Council's nudge. The big
   battle button stays usable but is quieted (`.hmBattle.hmQuiet`); the glowing mark is the coach's "Raise the Sanctum" on the camp's call.
   **The first summon:** the guided run and its first deeds pay 10 stones (walk 2: 0 stones at the result, 10 once the achievements were
   claimed), so it was affordable; but a stone is one shard, and a first stone's shard would not have brought a hero. So the Sanctum's
   building tops a guided save's stones up to one if it has none (`sanctumStones`), and a guided save's first pull is the lucky roll, a
   whole new hero (`firstPullHero`, read by `pullOnce`; the luck stream still takes its draw, so later pulls come out as before). Four
   heroes before run 2.
2. **"The Castle opens" is a camp card** (`tutorialRules.ts`: `at: 'camp'`), never on a deploy.
3. **No spell, no spell button** (`spellFan.ts`, `decreeOnly`): with no spell to cast the book is hidden and the Decree keeps its own
   button where the book stood; the first spell (the Mage Tower) brings the book in with a flourish (`#spellBtn.arrive`, none with motion
   reduced).
4. **The card steps aside while a spell is aimed** (`aimPlace` in `firstStepsRules.ts`): low and centred above the spell button, never in
   the board's middle third; its ring frames the heroes on the board (or the board), not the empty square, and the hand is hidden.
5. **A do-it step's shut Next says what to do** (`goOnWord`: "Cast to go on", "Hire to go on", "Tap the call to go on"…) in a quiet dashed
   style (`.coWait`), gold only once it can be pressed.
6. **A lone summoned card says "Tap the card to turn it"** (`gacha.ts`, `.tarotTap`): walk 2 sat on the first summon's single face-down
   card, which has no "Flip all" under it and nothing saying what to do; the line goes as the card turns.
7. **Spells that come mid-run reach the fight** (`SpellFan.stale`, read by `refreshSpells`): walk 2 raised the Mage Tower between runs
   while the camp was open and began the next run as it was being built; the tower stood during wave 1, the coach's "Your king's magic"
   came, but the fan had been built with no spell, so it showed only the Decree's crown and "Cast to go on" could never be done (205; the
   walk sat there half an hour). The fan is now built again, while shut, whenever the spells on offer are not those it holds, and the book
   comes with its flourish (224).
8. **The aiming card is placed against the spell button itself** (not the picked spell's node), so at 393 it goes to the top rather than
   over the button's ✕ (225 shows it before this; `test/first-hour-2.test.ts` holds the 393 numbers).

## Walk 2: a fresh save at 393x852 to the first spell

`docs/samples/first-hour-3/walk2/` (shots 001–293, `log.json`, `metrics.json`): the first king, The Holy, played by touch, in three legs on
one save (the tool was mended twice: it now turns a summoned card, and the fan above was fixed; the walk then went on from its save). Runs by
their recaps (the tool's own run count slipped by one on its resume):

| Run | Heroes at its start | Result | Stars after | Crowns after |
|---|---|---|---|---|
| 1 (guided) | 3 | won (047) | 3 | 505 (560 with the first deeds, and 10 stones) |
| 2 | 4 | lost (107) | 3 | 811 |
| 3 | 4 | won (153) | 6 | 1163 |
| 4 | 4 | lost (184) | 6 | 1636 |
| 5 | 4 | lost (263) | 6 | 1568 |
| 6 | 4 | lost (293) | 6 | 1730 |

Wins: 2 of 6 (the guided run and the Orc Warband's Hard). The walk is a simple bot; it lost the Undead Legion each time.

**When each building could be built, and when it was:**

| Building (gate, cost) | Buildable from | Stars, crowns then | Raised |
|---|---|---|---|
| Summoning Sanctum (0, free) | the guided run's result | 3, 505 | at once (053–056); first summon 058–061, four heroes |
| Hall of Heroes (1, 50) | as the Sanctum stood | 3, 560 | after run 2 (3, 811) |
| Mage Tower (3, 80) | as the Hall stood | 3, about 811 | after run 4 (6, 1636): see below |
| Reliquary (5, 60) | run 3's win | 6, 1163 | after run 5's start (6, 1558) |
| Eidolon Shrine (8, 400) | not reached | 6 after run 6 | — |

What it says:

- **The first three gates (0, 1, 3) all open at the guided run's 3 stars**, so they do not pace anything; the camp's one call at a time
  does. Stars come in threes (a tier won), so a 1 behaves as a 3 and a 5 as a 6.
- **The Mage Tower stood open for two runs unbuilt**, because after a win the next army's War Room card and the War Council lead straight to
  the next march, and the call waits on the camp page under them; the walk raised it only once a loss left it on the camp. A real player
  could do the same. Proposal: on a win in the first hours, while a gate's call stands open and affordable, hold the next army's card as
  the Sanctum's is held (one time per gate), so the call is the first thing seen.
- **Crowns are never the limit**: 1,730 in hand by run 6, against costs of 50 to 400.
- **The Shrine at 8 is far for this player**: the walk sat at 6 stars for three runs, beaten by the Undead Legion with four heroes. Since
  stars come in threes, 8 means a third tier won (9). Proposal: keep 8 (it is a late reward), or 6 if the Shrine should come with the
  first Hard win; the gates 1 and 5 could read 3 and 6, as they behave.
- **Four heroes, and no fifth.** The first summon gives four before run 2, as asked; but the stones that follow are one shard each, so the
  band stayed at four through run 6 ("4 of 5 placed"). The losses to the Undead Legion look to come from that more than from the gates.

## Round 3: the director's last calls

1. **The gates as they behave: 0 / 3 / 3 / 6 / 9 stars** (Sanctum, Hall of Heroes, Mage Tower, Reliquary, Eidolon Shrine; `GATES` in
   `src/sim/castleGates.ts`). The build list's and the camp's words read the numbers from there; the design note
   (`docs/design/castle-gates.md`), `docs/notes/castle-gates.md` and `test/castle-gates.test.ts` follow.
2. **A building never stands buildable and unbuilt for two runs** (`gateHold`, `holdForGate`, `gateHeld` in `src/sim/firstSummon.ts`). On
   a guided save, when an army is beaten while the camp calls for a gate building (offered, not built, the builders free) and its price is
   in hand, the next army's War Room card and the Council wait, once per gate (`firstSteps.held`), as the Sanctum's do: the camp stays up,
   the call glows the louder (`.hmGateCall.hmLoud`), the battle button is quiet but usable, and the coach's battle and Daily steps and the
   camp's page tutorials wait, until that building is raised or no longer called (`firstSteps.hold`). A loss already leaves the camp up.
3. **The first heroes come whole** (`WHOLE_UNTIL`, 6): on a guided save, until it owns six heroes, every pull is the lucky one, a whole new
   hero (`firstPullHero`); the luck stream takes its draw as ever, so the pulls after are those they would have been. The summon page says
   so in its line under the cards ("Your first heroes come whole: each stone brings a new hero until you have 6. After that, stones bring
   shards.", `wholeLine`). **The stones are there:** the guided run's first deeds pay 10 stones (walk 2: 0 at the result, 10 once the
   achievements were claimed), enough for the second and third pulls before run 2, so the Hall and the Mage Tower pay none.
   `npm run unlock-pace` (which models saves without the guided run) prints the same before and after.

### Walk 3: a fresh save at 393x852 with round 3

`docs/samples/first-hour-3/walk3/` (shots 001–3xx, `log.json`, `metrics.json`; the run log names each run's army, tier and result). The
first king, The Holy, by touch, in legs on one save. The tool was mended on the way:
- it spends stones while the heroes come whole, and only once the Sanctum stands;
- it casts on a foe in view;
- a resumed walk clears the service worker so it plays the new build. Runs 1–4 played the round-3 rules on a build cached before the
  aiming card's last placement. That changes only where the coach card stands while a spell is aimed.

| Run | Heroes at its start | Army, tier | Result |
|---|---|---|---|
| 1 (guided) | 3 | Orc Warband, Normal | won (2 stars) |
| 2 | 6 | Orc Warband, Normal | won (3 stars) |
| 3 | 6 | Orc Warband, Hard | won at the first try (6 stars) |
| 4 | 6 | Orc Warband, Elite | lost at wave 15 of 15, the Orc Warlord: 14 waves cleared, ten lives spent |
| 5 | 6 | Orc Warband, Elite | lost at wave 15 of 15, the same |
| 6 | 6 | Orc Warband, Elite | lost at wave 15 of 15, the same |

- **Wins:** 3 of 6; the Orc Warband fell at the first try at Normal and at Hard, and not in three tries at Elite.
- **Heroes:** 6 before run 2. The first deeds' 10 stones gave three pulls at the camp after the Sanctum, each a whole hero. 7 stones
  were left; they were spent once the Reliquary stood.
- **The gates as they came:**
  - The Sanctum came after run 1 (2 stars, 517 crowns).
  - The Hall of Heroes came after run 2's win (3 stars, 578 crowns). The win held the next army's card, the call glowed (121), and the
    Hall was raised at once.
  - The Mage Tower came after run 3's win (6 stars, 1,071 crowns), again held and raised at once.
  - The Reliquary came next, at 6 stars, raised before run 4.
  - The Eidolon Shrine (9) was not reached in six runs.
  - No building stood buildable and unbuilt across a run.
- **The guided run can pay 2 stars, not 3** (walk 2 had 3). At 2, the Hall waits for the next win. With the hold, that win leads straight
  to it.
- **The first spell** came in run 4, wave 2:
  - the card stood low beside the spell button, the board clear (245);
  - Ember was cast on an orc (246).
- **What beats the bot:** the Orc Warband's Elite boss, the Orc Warlord at wave 15 (the "Orc Warlord wall" of KING-FIRST's starter
  groups). With five placed, the bot clears waves 1–14 and spends its ten lives on him.
  - After the Hard win, the camp's "enemy below" and the war table's next camp were the Orc Warband again (its Elite). The bot follows
    that, where a player might try the Undead Legion's Normal.
  - So the losses are the Warlord's wall met by the path the camp points to; with five heroes the first two tiers fell at the first try.
