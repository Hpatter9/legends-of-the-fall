# RAVENS: summoning as a plea for aid

The owner: summoning becomes a plea for aid. The keep sends carrier ravens to heroes across the land; the heroes write back; when enough
pleas have reached a hero, it answers your call and rides to the keep. The owner's decisions:

1. Summoning stones become **Ravens**, by name.
2. Lost birds are **flavour only** and never change the odds.
3. The Heroes screen's **statues go**.

The odds, rewards, pity and the sim's numbers are unchanged: this is presentation and words. Old saves carry on as they are.

## The mapping

| Before | After |
|---|---|
| Summoning stones (the currency) | **Ravens** ("3 ravens", `ravenWords.ts` `ravens`) |
| A hero's shards, before it joins | **Pleas received** ("Pleas received 7/10"; a sum is "pleas") |
| Unlock (the hero joins) | **"<Hero> answers your call"**: the hero arriving at the keep |
| Shards of a hero you have (rank shards) | **Renewed oaths** (they still rank the hero up and pay its awakening) |
| The Recruit tab, the Summoning Sanctum | **The Rookery** (a raven tower) |
| The daily free draw | **The dawn raven** (there is none today: the word is kept for when one comes) |
| The milestone heroes (earned in play) | **Word of your deeds reached them** |
| A lucky summon | **A lucky raven** |
| Use 1 stone / Use 10 stones | **Send 1 raven / Send 10 ravens** |
| The draw's results ("Shards gained") | **The ravens return** ("Replies received") |

Kept as they are: relic shards (the Relic Altar and the kept relics), the Summoner (the Eidolons' binder, whose plaque is in the
Rookery now), every summon in a fight (skeletons, wolves, Eidolons), waystones and every stone that is stone, and the release history
(`UPDATES`). Inside, the sim keeps its names and every save field: `Meta.stones`, `Meta.unlock`, `Meta.shards`, `m.pulls`, the
`summoning` feature, the `sanctum` site, the `recruit` tab id and the product ids (`stones_pouch`...), so no save is touched.

## Stage 1: the words (this branch, `docs/notes/ravens-1.md`)

Every player-facing string: the currency and its icon's label, the tab, the building, the draw and its results, the odds, the shop and
the in-app products, quests and their givers' lines, achievements, notices, the codex, tips and tutorials, the hero pages (rank,
awakening, talents), the store listing and the privacy policy. A test holds the line (`test/ravens.test.ts`: no string literal says
summoning stone, hero shard, rank shard, the Sanctum or the Recruit tab, with an allow-list for internal names and the senses that are not
summoning).

The heroes' letters (`src/ravenLetters.ts`, read by nothing in the sim): for each of the 70 heroes, four replies in its own voice, one
for each stage as its pleas come in (`letterStage`):

- **ignored** (no plea received yet): the raven comes back with nothing, or as good as nothing;
- **read** (under half): the letter has been read;
- **considering** (half or more): the hero is weighing it;
- **coming** (all of them): it answers your call.

Each hero has a home land, where its raven flies (stage 2's map), and now and then "One raven was lost over <land>": flavour only.

## Stage 2: the Rookery screen

The Rookery replaces SUMMON-SHOW's look, keeping SUMMON-SMOOTH's rules (each sheet decoded before it is drawn, the reveal in its own
holder, "Reveal all" staggered and the flourishes capped and queued).

- **The map:** the war table's parchment (`src/art/war-table/`), the keep at its centre, each hero's land a region round it (the land in
  `ravenLetters.ts`).
- **The send:** the king's seal pressed into wax (the Boon pick's seal, LONG-ROAD 5, is the same seal), then the ravens fly out from the
  keep, one a raven sent, each to its hero's region.
- **The replies:** ravens come back one after another; each lands a report with the hero's line at its stage (pleas received, or a renewed
  oath for a hero you have), in the order SUMMON-SHOW's cards turn now (`drawOrder`). Now and then a raven is lost over a land, a line
  and no more (the draw is as it was: the lost raven is the words for a pull that still pays as before, never a pull that pays nothing).
- **An answer:** a hero whose pleas are all received answers: its raven returns carrying the hero's token, then the full arrival reveal
  at the gate or the campfire (`firstReveal`, `earnedArrival`'s walk-in), "<Hero> answers your call".
- **The odds and the shop** as now, under the map.

## Stage 3: the Heroes screen

The statues go (the owner's call). On the Hero Field's horizon:

- each hero still to answer is a **distant silhouette by a far campfire**, with a raven perched by it and "Pleas 7/10";
- a **secret hero** is a raven circling with "???";
- on answering, the hero **walks in along the road holding the letter**, in place of the statue's crack (`revealsDue`, `revealAt` keep
  their once-only rule; `legends.heroStatues` is read for the old saves' reveals).

Each hero card gets **Letters**: the hero's replies, one unlocked a plea milestone (ignored, read, considering, coming), read in order.

## Stage 4: art

- **The Rookery** as a Blender building in the gothic kit (KEEP-MAP's pipeline, `tools/keep-map/blender/build.py`), in place of the
  Sanctum's render, at each of its levels and by dusk.
- **ChatGPT prompts**, added to `docs/art-needed.md`: the ravens (flying, perched, carrying a letter, lost), wax seals (the king's, a
  hero's), the letters (sealed, open, one per stage), each hero's token, and the horizon scene (far campfires and the road in).
- The currency's icon (the painted purple gem today, `ui/sweep/`) becomes a raven.

## Building in parallel (stages 2, 3 and 4 at once)

Stage 1 is on `main` before any of these start, so each branches from a `main` that already has the words, the letters and the shared
module. The three stages share names, never files: each owns the files listed under it, and a file not listed is touched by none of them
(ask the director first).

### The shared names (stage 1, read-only for stages 2 to 4)

| Name | Where | What |
|---|---|---|
| `ravens(n)`, `pleas(n)`, `oaths(n)`, `pleasReceived(have, need)`, `answersCall(name)`, `heroReplies(n, name, owned)` | `src/ravenWords.ts` | Every word for a sum or a moment; no stage writes "raven" or "plea" by hand where one of these fits. |
| `ROOKERY` ("the Rookery"), `ROOKERY_NAME` ("The Rookery"), `RAVENS`, `DAWN_RAVEN` | `src/ravenWords.ts` | The names. |
| `HERO_LETTERS[kind]` = `{ land, lines: [ignored, read, considering, coming] }` | `src/ravenLetters.ts` | Every hero's home land and its four replies (all 70, by `ALL_HEROES`' kind). |
| `LETTER_STAGES`, `letterStage(have, need)`, `letterOf(kind, stage)` | `src/ravenLetters.ts` | The reply at a hero's pleas: none ignored, under half read, half or more considering, all coming. |
| `LOST_OVER[land]`, `lostRavenLine(land)` | `src/ravenLetters.ts` | "One raven was lost over the Mire": flavour only. |
| `REGION_ON_MAP[land]`, `regionAt(land)`, `heroRegion(kind)` | `src/ravenShared.ts` | Each of the seventeen lands' region on the war table's map (world px in `warTableRules.ts`' `TABLE`/`MAP`, the keep at `KEEP_AT`): where a hero's raven flies. |
| `tokenFile(kind)` | `src/ravenShared.ts` | A hero's token: `src/art/ravens/tokens/<kind>.webp`, served as `ravens/tokens/<kind>.webp`. Until painted, the class emblem (the reveal card's) stands in. |
| `lettersOpen(have, need, owned)` | `src/ravenShared.ts` | The letters a hero's card shows: every stage reached; all four once owned. Nothing saved. |
| `ARRIVALS_KEY` (`'legends.heroStatues'`) | `src/ravenShared.ts` | The heroes already walked in on the Heroes screen (the statues' own key, so an old save's reveals do not play again). |

The pleas a hero has and needs come from the sim as now: `haveOf(m, kind)` and `needOf(m)` (`src/sim/unlock.ts`); a hero is owned when
`m.unlocked` holds it. A change to a shared name is stage 1's (this branch's) to make: a stage that needs one asks the director, and
adds no second copy.

### Stage 2 owns (the Rookery screen)

- `src/gacha.ts` (the page and its draw), `src/summonTarot.ts`, `src/summonFx.ts`, `src/render/summonRules.ts`, `src/render/summonArt.ts`,
  `src/render/summonFxData.ts`, `src/render/revealSprite.ts`, `src/revealCard.ts`, `src/summonFlip.css`, `src/reveal.css`.
- New: `src/rookeryRules.ts` (pure: the flight plan of a draw, each raven's path from `KEEP_AT` to `heroRegion(kind)` and back, its times,
  the replies' order from `drawOrder`, which pulls are told as lost; tested in `test/rookery.test.ts`), `src/rookeryView.ts` (the map,
  the seal, the ravens; its styles in `src/summonFlip.css`, so `build.mjs` is not touched), `tools/ravens/rookery.mjs` (shots), and the
  throttled-phone measure `tools/summon-smooth/measure.mjs`. Built: `docs/notes/ravens-2.md`.
- The war table's art is read from `src/art/war-table/` as it is; stage 2 never edits `warTableRules.ts` or the War Room.
- A lost raven is chosen for words only, by a hash of the draw (no `Math.random`), from pulls that pay as they always did; the test holds
  that the draw's pay is the same with the lost lines on or off.
- Stand-ins until stage 4's art: a raven drawn small (one sheet or a code shape), the seal as the Boon pick's seal, a token as the class emblem.

### Stage 3 owns (the Heroes screen)

- `src/heroField.ts`, `src/heroFieldRules.ts`, `src/heroField.css`, `src/heroStatueRules.ts` (replaced by `src/heroHorizonRules.ts`:
  the far campfires' places, `revealsDue` and the walk-in's timing moved across with `ARRIVALS_KEY`), `src/heroStatueArtData.ts` and the
  statue art (deleted once nothing reads it), the hero card's Letters (a section on the hero page: `src/menuHeroes.ts` and the hero card it
  opens), `test/hero-statues.test.ts` and `test/secret-heroes.test.ts` (moved to the horizon, their rules kept: nearest to answering
  first, a secret hero "???", the walk-in once), `tools/hero-row/` (to `tools/ravens/horizon.mjs`).
- Stand-ins until stage 4's art: a silhouette from the hero's own idle sheet darkened, a campfire from `src/render/fireRing.ts`' Blender
  fire, a raven as stage 2's stand-in.

### Stage 4 owns (the art)

- `tools/keep-map/blender/build.py`'s `g_sanctum` (the Rookery tower in the gothic kit, its levels and dusk), the packed keep-map art it
  writes (`src/art/keep-map/`, `src/keepMapArtData.ts`: the `sanctum` keys keep their names), `src/art/ravens/` (new: tokens, ravens,
  seals, letters, the horizon), `art-source/ravens/`, `docs/notes/ravens-art-prompts.md`, the RAVENS rows of `docs/art-needed.md`, and
  the currency's icon (`src/art/ui/sweep/`, the stones' gem to a raven, same file name).
- The names stage 4 delivers, so stages 2 and 3 can wire them in by file name before they exist (each loads with a stand-in on a miss):
  `src/art/ravens/raven-fly.webp`, `raven-perch.webp`, `raven-letter.webp` (sheets), `seal-king.webp`, `letter-sealed.webp`,
  `letter-open.webp`, `tokens/<kind>.webp` (70), `horizon.webp`, `campfire-far.webp`. Every one goes in the service worker's `FILES`
  (`build.mjs`) with the stage that first loads it.

### The interfaces between the stages

- **The Rookery's answer → the Heroes screen's arrival.** When a draw makes a hero answer, the Rookery plays its whole moment at once
  (the raven home with `tokenFile(kind)`, then the arrival reveal, `answersCall(name)`). It does not write `ARRIVALS_KEY`. The next time
  the Heroes screen opens, it walks in, once, every owned hero not yet in `ARRIVALS_KEY` (the statues' `revealsDue` rule), holding its
  letter, and adds it to the key. A milestone hero (`earnedArrival.ts`) is the same: its card, then the walk-in on the Heroes screen.
- **The letters.** The Rookery's reply after each pull is `letterOf(kind, letterStage(have, need))` with the pleas after that pull, or
  the coming line once the hero answers; a renewed oath shows `heroReplies` and no letter. The hero card's Letters are
  `lettersOpen(haveOf(m, kind), needOf(m), owned)`, each `letterOf(kind, stage)`. Neither stage writes a letter of its own.
- **The map.** The Rookery's ravens fly to `heroRegion(kind)`. A lost raven's land is `HERO_LETTERS[kind].land`.
- **Art.** Stages 2 and 3 load stage 4's files by the names above and fall back to their stand-ins, so the art drops in with no code change.

## Old saves

Nothing is migrated: the save's fields and keys keep their names, so a save carries on with its ravens (its stones), pleas (its unlock
shards) and oaths (its shards) exactly. The store's product ids are unchanged, so purchases and restores carry on; only the names shown
change (Play Console's product names are to be updated by the owner, `docs/notes/iap.md`).
