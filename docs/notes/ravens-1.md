# RAVENS 1: the words

Summoning is now a plea for aid: the keep sends carrier ravens to heroes across the land. Stage 1 changes the
words only. The odds, rewards, pity and every sim number are the same, and old saves carry on as they were. The
whole plan, all four stages, is in `docs/design/ravens.md`.

## What the game now says

| Was | Now |
| --- | --- |
| summoning stones | ravens ("40 ravens", "Send 1 raven", "Send 10 ravens") |
| a hero's shards, before it joins | pleas ("+1 plea", "Pleas received 7/10") |
| a hero's shards, once owned | renewed oaths ("+1 renewed oath", still rank a hero up) |
| "<Hero> joins your company" | "<Hero> answers your call" |
| the Recruit tab, the Summoning Sanctum | the Rookery (the tab, the building on the keep map, the castle's gates) |
| a draw's results | "The ravens return", "Replies received" |
| a milestone hero's arrival | "Word of your deeds reached them" |
| the shop's stone packs | A brace / A flight / An unkindness / A conspiracy of ravens, Rookery bundle, Starfall ravens |

The words come from one place, `src/ravenWords.ts` (`ravens`, `pleas`, `oaths`, `pleasReceived`, `answersCall`,
`heroReplies`). It is pure, so the sim's reward lines can use it too.

## What did not change

- Save fields and internal names: `Meta.stones`, `Meta.unlock`, `Meta.shards`, `m.pulls`, the `summoning` feature,
  the `sanctum` site, the `recruit` tab id, and the store's product IDs (`stones_pouch` and so on). Only the
  product *names* changed, so the owner should rename them in the Play Console to match.
- Words that mean something else: relic shards, a fight's summons, the Summoner (its plaque now says "in the
  Rookery"), waystones, stone as a material, and the Dark Council's Recruits.
- The release history in `src/updates.ts`.
- The Heroes field's statues stay until stage 3. Their plinths now read "Pleas n/need" and "Answered!".
- The game has no daily free draw today: the daily pays a chest, whose shards now read as pleas. "The dawn raven"
  is kept ready in `DAWN_RAVEN` for when one is added.

## The letters

`src/ravenLetters.ts` (no sim import) holds every hero's replies: 70 heroes, each with its home land and four
lines in its own voice, for the four stages of a plea (`LETTER_STAGES`: ignored, read, considering, coming).
`letterStage(have, need)` picks the stage: nothing yet is ignored, under half is read, half or more is
considering, all is coming. `lostRavenLine(land)` gives the flavour line "One raven was lost over <land>". It is
only words and never changes the odds. Stages 2 and 3 will show these.

## The shared names

`src/ravenShared.ts` holds what stages 2 to 4 build on at once: where each land's region lies on the war table's map
(`regionAt`, `heroRegion`), each hero's token file (`tokenFile`), the letters a hero's card shows (`lettersOpen`) and the walk-in's key
(`ARRIVALS_KEY`). See "Building in parallel" in the design note.

## Checks

- `test/ravens.test.ts`:
  - No string in `src/` or `index.html` still says summoning stone, Sanctum, Recruit tab, a hero's shards, or
    "joins your company". There is an allow-list for the release history, relic shards and waystones.
  - The word helpers.
  - Every hero has four unique lines and a land, with 70 heroes in all.
  - The stage thresholds.
  - Nothing in `src/sim` imports the letters.
- The tests that read the old words were moved to the new ones (army drops, castle gates, comeback, first hour,
  hero statues, the road, quest complete, secret heroes, the gone modes, summon odds, tutorial).
- `node tools/ravens/shots.mjs` takes the Rookery, the odds, a ten-raven draw's returns, a plea card and an oath
  card at 393x852, 360x780 and 412x915 into `docs/samples/ravens-1/`. It fails if an old word shows.
