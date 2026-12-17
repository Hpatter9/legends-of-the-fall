# RAVENS 2: the Rookery's flight

Stage 2 of RAVENS (`docs/design/ravens.md`). A draw is no longer a spread of tarot cards. It is the keep's ravens flying out over
the war table's map and coming home with the heroes' replies. The odds, the pay, pity and the save are as they were. The draw is made
and saved before any of this plays; the flight only tells it.

## What a draw shows

1. **The seal.** The king's seal falls and is pressed into wax at the keep, in the middle of the map, and glows.
   - The map is the owner's war-table painting.
   - The keep is the war table's keep at the castle's own stage.
   - The seal is the quest board's whole seal.
2. **The ravens out.** One raven a pull leaves the keep a moment apart. Each flies a curved path to its hero's land
   (`heroRegion`), and each land's name is inked on the map as its raven gets there.
3. **The replies.** The ravens come home one after another, in the order SUMMON-SHOW's cards were told (`drawOrder`): the pleas and
   renewed oaths first, the heroes who answer last. Each landing adds or updates that hero's report under the map. A report shows:
   - the hero's portrait;
   - its name, "×2" for a second raven;
   - what came: "+1 plea · Pleas received 4/14", "+1 renewed oath" or "Answers your call!";
   - its reply in its own words at its stage (`letterOf`, `letterStage`). A renewed oath carries no letter, as the design says.
4. **A lost raven.** In a draw of ten, about one in three, an outrider flies out with the others and fades before it reaches its land.
   "One raven was lost over the Mire" is told among the replies.
   - It is a raven *more* than the draw: every pull still comes home and pays as before, so it is flavour only (the owner's call).
   - Whether one is lost, and where, is a hash of the draw and the save's pull count (`lostOf`), never `Math.random`.
5. **An answer.** A hero who answers comes home last, its raven glowing gold and carrying its token. The token is the hero's class
   sigil in a gold round, a stand-in until stage 4 paints `tokenFile(kind)`. Then comes its arrival (`earnedArrival` with `raven`):
   - the token drops in at the top with its "coming" letter ("A raven returns", or "A lucky raven returns");
   - "<Hero> rides for the keep…";
   - the hero walks in along the rampart by the campfire (the overlook at dusk), as a hero earned by a deed does;
   - its painting rises and the plate reads "Your plea is answered" (or "A lucky raven") and "Answers your call".

   Each hero of the draw arrives in turn; all but the last go on by themselves (`HERO_ONWARD_MS`). The summoner's chamber
   (`firstReveal`, SUMMON-SHOW's Blender rift) no longer plays for a draw.
6. **The end.** The screen comes back: the heading "The ravens return", the ravens held, the summary line, the send buttons, and
   the map and the reports, kept to read.

"Skip" (where "Flip all" was) brings every raven home at once. With reduced motion there is no flight: the seal is not pressed, every
reply is in at once, and nothing beats.

## Where it lives

- `src/rookeryRules.ts` (pure):
  - `flightPlan`: each raven's land and times, the replies' order, the lost outrider;
  - `ravenAt`: a raven's place, heading and facing at a time;
  - `landedBy`;
  - `lostOf`;
  - `mapFit`: the map laid so every land is inside the box, with the keep in the middle;
  - `reportsOf`: a report a hero with its reply.
- `src/rookeryView.ts`, `RookeryFlight`: draws the plan.
  - It runs one loop of its own, held to the page's frame rate (`FrameGate`, `loopFps(saverOn())`).
  - Each frame moves at most eleven small pieces by their transforms. A piece's words and marks are set only when they change.
  - `ravenFigure()` is the raven's stand-in: a small drawn black bird whose wings beat. Stage 4's sheet replaces it in that one function.
- `src/gacha.ts`: `reveal` makes the flight and `playJoins` plays the arrivals after it; "Skip" calls `flight.skip()`.
- `src/earnedArrival.ts` takes `raven` (the token and its reply in place of the deed) and `onward`. It now stands in the reveals' own
  holder (`#revealHost`, `body.revealUp`), as the summoning's reveal did.
- `src/summonTarot.ts`: `heroToken(kind, px)`, and `queueReveal` sends a pulled hero to the raven arrival.
- `src/summonFlip.css`: the flight's styles, beside the stage rules they share (`flipStage`).
- `src/ravenShared.ts`: each land's region is now where the owner's map painting shows it (`REGION_ON_MAP`, in the painting's own
  pixels: the pines top left, the shrine's gate top right, the war camp above the keep, the volcano and the autumn wood to its left, the
  temple and the ruined arches to its right, the caves and the graveyard below, the snows, the forge and the crystals at the foot). It was
  a ring of bearings (`REGION_SPOTS`) that did not match the painting.

## SUMMON-SMOOTH's rules, kept

- Every picture is decoded before it is drawn:
  - the map, the keep, its plinth and the seal are fetched and decoded as the Rookery's results screen opens or a draw is sent
    (`warmRookery`);
  - a report's portrait waits for its sheet (`sheetDecoded`);
  - the answering heroes' paintings and sheets are warmed while the ravens fly (`warmReveal`).
- The arrival stands in its own holder.
- The collection is still drawn only with its panel open.
- The summoning show's sheets are no longer loaded at all, by the hall or the results screen: nothing in a draw uses them now. The
  Blender show, the card flourishes and the tarot code stay in the tree for now; the old rules keep their own tests.

`node tools/summon-smooth/measure.mjs` measures a ten-raven draw and a lucky single on a phone throttled 4x. It now knows both builds:
for the flight it watches the whole flight as a player would, rather than pressing Skip, and the arrivals after it; and it puts away any
card a later save brings up first. The numbers before (0.771.0's tarot) and after are below.

Numbers from `node tools/summon-smooth/measure.mjs --runs 2` at 393x852 with the CPU throttled 4x. The "draw" window for the tarot is the
cards being turned by "Flip all"; for the flight it is the whole flight, about 6.7 s for ten and 3.8 s for one, watched without Skip. The
"arrivals" window runs from the draw's end to the screen coming back.

| | Before (0.771.0, tarot) | After (the flight) |
|---|---|---|
| Ten, the draw: frames at the 95th percentile | 117 to 200 ms | 17 ms |
| Ten, the draw: worst frame | 283 to 350 ms (its first) | 250 ms (its first, the stage laid) |
| Ten, the draw: frames over 33 ms | 6 to 7 of 50 to 65 | 6 to 7 of about 400 |
| Ten, the arrivals: frames over 33 ms; worst | 5 to 25; 167 ms | 5 to 7; 134 ms |
| One, the draw: 95th percentile; worst | 50 to 67 ms; 83 to 100 ms | 17 ms; 67 to 83 ms |

The flight's one slow frame is its first, as the stage is laid. Warming the map as the Rookery tab opens, not as a raven is sent,
brought it from 300 to 383 ms down to 250 ms. The tarot's first frame was as slow.

## Checks

- `test/rookery.test.ts` covers:
  - the lost raven: only in a draw of ten, about one in three, steady, over a pulled hero's land, nothing in the rules able to reach
    the draw;
  - the flight's order and times;
  - that a lost raven is one more than the draw;
  - a raven's path;
  - reduced motion;
  - the map holding every land at each phone;
  - the reports.
- `test/summon-flip.test.ts` and `test/summon-smooth.test.ts`: SUMMON-FLIP's stage rules told again for the flight. The stage is held
  alone until the arrivals have played, the arrivals come only after the flight, "Skip" and reduced motion are covered, and the arrival
  stands in the reveal holder. The cards' own pure rules keep their tests.
- `node tools/ravens/rookery.mjs` takes these shots into `docs/samples/ravens-2/` at 393x852, 360x780 and 412x915:
  - the seal;
  - the ravens out;
  - the reports with a lost raven;
  - a token raven home;
  - the arrival and the arrival in full;
  - the draw ended.

  It fails on an old word, a missing reply or lost line, or a page error.

## Left for later

- Stage 4's art: the raven's sheet, the king's own seal, the tokens. Each drops in at one place: `ravenFigure`, `SEAL_URL`, and
  `heroToken` with `tokenFile`.
- The tarot and the summoning show's code (`summonFx.ts`, the cards' rules) is no longer reached by a draw. It can go once the director
  says so.
- The flight plays by itself, with "Skip". SUMMON-FLIP's cards waited for a tap (the owner's ask then). If the owner wants the ravens
  to land only on a tap, that is a small change to the view's clock.
