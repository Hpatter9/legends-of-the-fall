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

## Old saves

Nothing is migrated: the save's fields and keys keep their names, so a save carries on with its ravens (its stones), pleas (its unlock
shards) and oaths (its shards) exactly. The store's product ids are unchanged, so purchases and restores carry on; only the names shown
change (Play Console's product names are to be updated by the owner, `docs/notes/iap.md`).
