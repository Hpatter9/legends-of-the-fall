# LONG-ROAD: an endless road with checkpoints

The owner's ask: "I want to add an endless run now. With checkpoints that give you rewards. And those check points are like save spots.
Once you pass them you can restart from there if you lose. But also have an option to start from the beginning again. We can just make
this an endless winding pathway. That gets harder and harder with more and more opponents and stronger opponents."

Already settled with the owner:

- It is the game's one endless mode, built on its own (`road.ts`), on nothing of the old one (STAND-GONE removed it).
- One endless winding road on its own map. Each stop is a fight, and the road passes through the lands in turn.
- More and stronger foes at every stage, a boss every 5th stage and a checkpoint every 10th.
- A checkpoint pays its reward once, ever, and becomes a save spot.
- A loss offers two ways back:
  - **Restart from checkpoint** starts fresh at that stage with a gold budget sized for it; the player hires and merges a new warband.
  - **Start from the beginning** pays nothing extra; it is there to try new heroes.
- Tries are unlimited and free.
- How far a player gets is gated mainly by what grows over weeks (hero levels, the castle, the collection), not by one lucky run.

**The name.** "The Long Road" is a good, plain name, and I recommend keeping it. Alternatives if the owner wants one: *The Kingsway*,
*The Endless March*, *The Pilgrim's Road*.

## 1. What the player sees

**Opening it.** The Long Road opens at **15 army stars** (the owner's call; every star over every army and tier counts, as for the
castle and the old endless mode's 12). That is about five armies' Normal, or a few armies with some Hard stars: a player with heroes about
level 30 to 40, in their first week or two. It is reached from the Battle Overlook: a signpost and the start of a road painted down the cliff, with a plate under it reading "The Long Road · Best: stage 47". The
first time it opens, a short coach card explains: "An endless road through every land. Every tenth stage is a waystone: it pays once,
and you can always start again from it."

**The road map.** A long parchment scroll in the war table's style, panned and pinched like the war table. One ink road winds up it:

- a small pin for each stage;
- a red-sealed pin for each boss (every 5th);
- a carved **waystone** at every 10th stage.

Each stretch of ten passes through one army's land, so the road runs from the war camps through the graveyard, the plains and the
forest, and on through all nine armies' lands before it starts round again. Waystones already reached glow and show their reward as
claimed. The next one shows what it will pay. The player's furthest stage carries a banner. The bottom of the screen offers:

- **Continue** (if a run is under way);
- **Start from stage N** (the furthest waystone reached);
- **Start from the beginning**.

**A stage.** It is an army-run fight, as today. Deploy on the road's section of the long map, fight, win gold, then hire and merge on
the bench between stages. The army ahead is named with its Weak to and Resists. A boss stage gets the usual boss entrance, and the
land's traps and terrain are part of it.

**A waystone.** (LONG-ROAD 5, the owner: "The endless run needs to just keep going, no asking about breaks every 10 levels. Just a
checkpoint reached kind of thing.") Winning stage 10, 20, 30... pays the waystone (stones, crowns, sometimes a hero's shards, a tome or a
prize) and the run walks straight on: the wave's card says "Walk on (stage 31)", and a grand banner, "Checkpoint reached · Waystone 3",
rises over the next stretch's first board and fades by itself. The run's lives refill to ten. No card asks anything; what the waystone
paid is told at the camp in one card (QUIET-NOTICES: never mid-run). The player can still leave from the run's own Home.

**A loss.** When the stretch's ten lives are gone, the loss card offers "Restart from stage 31", "Start from the beginning" or "Back to
camp". Since LONG-ROAD 5 a waystone is a real save point: the restart takes the run up exactly as it stood when it passed the waystone
(the same heroes with their levels, ranks and runes as worn, the same bag, Boons, gold and lives), with no party to pick. A waystone an
old save passed before this has no snapshot, and its restart is a fresh warband with the stage's budget ("3,600 gold to hire with"), as
before. Both kinds of restart can also be chosen later from the road map.

**The next day.** Nothing expires. The road is where the player left it. The camp's plate shows the best stage. A player who levelled
their heroes or built a castle level overnight usually gets one stretch further. That is the loop: weeks of growth, a little further
each time.

## 2. The rules

**The engine: run.ts, not tower.ts.** The road is built on the army-run engine in `run.ts`:

- gold, Hire (`summon`), merging, the bench of ten, the squad of five;
- TEN-LIVES (`livesLeft`, `settleLives`);
- the runes;
- `chainOf`, which lays an army's waves as one winding long map (`chain.ts`).

It also already has an endless mode of its own: `stageBoost`, `bandFor` and `areaFor` scale any stage number with no end.

The old map engine (`tower.ts`, gone since CALAMITY-GONE) was the wrong base. Its heroes level only within the run (`run.local`: the lasting levels, gear and
talents do not count), and the party's health carries over with no lives. Both break the owner's two rules: progress gated by lasting
levels, and the hire-and-merge choice.

A new mode, `{ kind: 'road'; leg: number }`, gets its own save slot (`legends.road`, beside the muster's and the quest's in
`SLOT_KEYS`).

**One stretch is one run.** Each ten stages between two waystones is a *stretch*. Within a stretch, gold, the warband, the runes and the
lives carry from stage to stage, exactly as in an army run. Passing a waystone does three things:

- it refills the lives to ten;
- it saves the run, and (LONG-ROAD 5) keeps it as the waystone's snapshot to start again from (`roadStones.ts`, the latest for each);
- the run walks straight on with the same warband and gold (LONG-ROAD 5: no card asks).

So a strong run can go several stretches without stopping, but a loss only ever costs the current stretch. That is what makes the
waystones feel like save spots.

**What each stretch fights.** Stretch *L* belongs to army ((L − 1) mod 9) + 1 in the war table's order:

- it uses that army's troops, its land (one of its two, by `landOf`), its weaknesses and resistances (ARMY-WEAKNESS, `foeArmy`), and its
  bosses;
- stage 5 of a stretch is the army's mid-boss;
- stage 10 is its final boss;
- the field stages take the army's field waves in order (waves 1, 3, 4, 6 before the mid-boss, then 9, 11, 12, 14), so the troop mix
  shifts as it does in the army;
- the party can be chosen for the army at every restart, which makes the weaknesses a real choice.

**How strong.** The road has one strength curve of its own, rather than reusing each army's tuned numbers. Those numbers fall back at
every army change and again after the ninth army, so the road would get easier as it went on. The curve: foes' hp and attack are
`ROAD_START × LEG_GROWTH^(L − 1) × (1 + 0.05 × (j − 1))` at stage *j* of stretch *L*.

- `ROAD_START` is about 0.5 (the Orc Warband's Normal start).
- `LEG_GROWTH` is about 1.2 a stretch. The armies' own starts rise about that much from one army to the next (0.5 to 2.2 over nine).
- The 0.05 within a stretch is the armies' own `growth`.

This keeps the road always rising, with a small rest after each waystone. The first nine stretches land close to each army's Normal
strength. The bosses keep their armies' boss stats (`mid` and `last`), scaled by the same ratio.

**More opponents.** The field waves already grow from three foes to six through an army. On top of that, each time the road goes round
the nine lands it adds the tiers' escorts and speed:

| Lap | Stages | Extra foes in each wave | Foe speed |
| --- | --- | --- | --- |
| 1 | 1 to 90 | none | ×1 |
| 2 | 91 to 180 | +1 | ×1.05 |
| 3 | 181 to 270 | +2 | ×1.1 |
| 4 and on | 271 onwards | +3 | ×1.15 |

**Crowds (LONG-ROAD 5, the owner: "I want it on the bigger maps like the army runs so we can have more opponents. I want there to be up to
30 people on some waves").** A stretch is fought on its army's own big map (`scenario.ts`, 14 by 18 sections with the march between them,
as the army runs are: `ROAD_MAPS`), and each wave's band grows with the road: 15% of its own count a stretch, a quarter more on the last
three waves and a half more on a boss's wave, never past 30 (`ROAD_CROWD`, `roadCrowd`). A boss's wave first reaches 30 at stretch 10
(stage 100); by stretch 19 most waves do. The band's strength stays where the curve puts it: the foes added are thinner (`Wave.thin`), the
boss keeps its own. A crowd too big for the foes' three rows stands in the next free rows behind them.

**Traps and terrain.** LIVING-FIELDS' `hazardLevel` is used with the stretch's stage and the lap as the tier, so traps thicken each lap.
LAND-TERRAIN's floods apply by land, as everywhere.

**The castle counts in full.** As in an army run, the foes do not answer the castle: its Barracks and Reliquary (up to +42% hp and +35%
attack), its mana, its Stable and its Chapel all help directly. That is the owner's "gated by the castle". The heroes fight at their
lasting levels, ranks, talents and skills, with the Hall of Heroes' bonuses.

**Gold and the waystone budget.** A road win pays `20 + 6 × min(stage, 30)`, plus 30 on a boss stage. That is the army run's `reward`,
held flat from stage 30. Restarting from waystone *c* gives what a good run would have earned to it:

`budget(c) = 65 + the road's pay for stages 1 to 10c`

It is capped at the price of a full warband: five heroes at grade 4, forty hires, about 5,100 gold at today's Hire prices.

| Restart from | 10 | 20 | 30 | 40 and on |
| --- | --- | --- | --- | --- |
| Gold to hire with | 655 | 1,845 | 3,635 | 5,100 (a full warband's worth) |

From stage 40 a restart can field a full warband. From there, how far a player gets depends only on lasting power and how well they
merge, which is the owner's aim.

**The rest of the kit:**

- **Runes:** found as in an army run (a wave rune now and then, a floor of drops, the bag of six). A restart begins with an empty bag;
  runes come from the road.
- **The king's spells:** cast by hand in every fight, with the slots the save has open.
- **The War Horn:** fills as anywhere (a boss won adds 100, a foe slain 1), and an Eidolon may be called. It is lasting progress, so it
  belongs.
- **The king's kept relics:** come along.
- **Boons:** the run events stay off everywhere (`RUN_EVENTS`); instead (ROAD-BOONS, `docs/notes/road-boons.md`) each stretch's
  mid-boss offers a pick of three Boons for the rest of the run, from the Eidolons' hoards and the Storied Boons the Calamity left
  without a home, or Skip. A restart from a waystone begins without them.

**XP.** Every fight pays XP as in an army run of that army, so time on the road levels the heroes like any other fight.

**The same road for everyone.** The road's boards and foe bands are drawn from one fixed salt by stage, not from the save's seed, so
stage 47 is the same stage for every player and "furthest stage" can be compared. The hire draws stay on the run's own seed. A road that
changed every week would fight the permanent waystones, so I recommend the fixed road.

**Why a checkpoint every 10th stage.**

- Ten stages is one army, a natural chapter.
- At about a minute a fight it is a 12 to 15 minute sitting.
- Nine stretches make one lap of the nine lands.
- Waystones every 5th stage would double the rewards and make a loss cost almost nothing.
- Every 20th would make a loss cost half an hour.

The boss every 5th stage (`BOSS_EVERY`) matches the army's mid-boss and final boss.

## 3. Difficulty against the castle

In lap 1 a player reaches about as far as the armies they can clear on Normal. Each stretch ends with that army's final boss at about
its Normal strength. Each army names the hero level its Normal is meant for (`Army.level`: 1, 8, 15, 22, 35, 45, 58, 65, 74), and
the day a favourite hero reaches each level is today's `npm run level-pace`.

These are estimates to be measured, not results:

| Hero level (about when) | Castle rank under 15 | Rank 15 to 30 | Rank 30 and up (top 47) |
| --- | --- | --- | --- |
| 10 or 20 (day 1) | — (the road is shut: 15 stars are not won at these levels) | — | — |
| 30 (day 4, about when 15 stars are won) | 40 to 48 | 45 to 50 | 50 |
| 40 (day 26) | 50 to 55 | 55 to 60 | 60 |
| 60 (day 69) | 70 to 75 | 75 to 80 | 80 |
| 80 (day 130) | — | 90 to 100 (lap 1 done) | 100 to 120 |
| 100 with every talent (day 191) | — | 130 to 170 | 180 to 250 |

**How far the content scales.** With the curve above, stage 90 is about the Golem Forge's Normal. Stage 140 is about five more stretches
of ×1.2, near a late army's Elite. Stage 200 to 250 is about where a Mythic late army sits (its foes about 15 to 18 times the Golems'
Normal). That is roughly where a level-100 party with a top castle stops today.

**The first rows, against a 15-star player.** The road opens at 15 army stars, so nobody walks it at level 10 or 20. A player who has just
won 15 stars has cleared four or five armies on Normal (the Labyrinth's, the fifth, is meant for level 35), so their first visit reaches
the end of about the fourth or fifth stretch (stage 40 to 50), passes three or four waystones, and stops at an army they have not beaten
yet. The first waystones pay at once, and the wall is in sight.

The numbers themselves never break: strength is one multiplier, and the foe count stops at +3 extra. The board's space is the only limit
on foe count, so from lap 4 only strength grows.

**What makes it endless.** The curve never stops, but levels stop at 100, the castle at its top and the collection at every hero. So
every player meets a wall. The wall moves out with each new hero, talent row, skill or castle level, and with any future content (a new
army joins the lap, new heroes join the collection). A player who has everything still has a furthest stage to push by a few with better
merges and luck.

**How to measure it:** a tool, `node tools/long-road/reach.mjs` (or `npm run balance -- --road`), in the style of the balance tool. The
bot plays the road at chosen levels (`--levels 10,20,30,40,60,80,100`) and castles (`--castle none|half|maxed`), with talents on or off.
It restarts from each waystone with its budget, allows a set number of tries a stretch, and prints:

- the median furthest stage;
- the tries each stretch took;
- the gold the budget formula gives against what the bot actually held.

`ROAD_START` and `LEG_GROWTH` are the two knobs, and the table above is filled from it before the road ships. `npm run unlock-pace --
--road` adds the waystones' stones to the year at the reach the tool finds.

## 4. Rewards

A waystone pays once, ever. Starting again pays nothing more. Heroes still earn XP and the run still pays gold as it goes.

**The budget.** The old endless mode's chests paid a daily player about 158 summoning stones a year (`movedStones.ts`, `GONE_SHARE`).
Without the road those stones are paid into the daily, Legendary and Warband chests instead. The road takes over that share. Its first ten waystones pay 150 stones, about what a daily player reaches in the first year, so the year's pace of collecting
heroes stays where `unlock-pace` has it: 10 heroes on day 12, 20 on day 70. Crowns are sized like an army's first clear for the matching
army; the economy earns about 5.7 million crowns a year, so they are small beside it. The army drops give about 55 hero shards and 23
tomes a year; the road adds about 15 shards and 6 tomes over its first twenty waystones.

| Waystone | Stage | Stones | Crowns | Hero shards | Tomes | Mark |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 10 | 10 | 250 | — | — | |
| 2 | 20 | 10 | 340 | 1 | — | |
| 3 | 30 | 12 | 455 | — | 1 | |
| 4 | 40 | 12 | 615 | 1 | — | prize: the book *The Hymn of the Long Dawn* (LONG-ROAD 2) |
| 5 | 50 | 15 | 830 | — | — | medal: *Wayfarer* |
| 6 | 60 | 15 | 1,120 | 1 | — | prize: *Gravesong*, a Unique kept relic (LONG-ROAD 2, a relic since 3) |
| 7 | 70 | 15 | 1,510 | — | 1 | |
| 8 | 80 | 18 | 2,040 | 1 | — | prize: the legend *Helm of Seven Winters* (LONG-ROAD 4) |
| 9 | 90 | 18 | 2,750 | — | — | lap 1 done: the road turns; prize: the book *Words of Unmaking* (LONG-ROAD 4) |
| 10 | 100 | 25 | 3,700 | 2 | — | title: *Roadwarden*; prize: *Karnok's Hourglass*, a Unique kept relic (LONG-ROAD 4) |
| 11 | 110 | 20 | 4,600 | — | 1 | |
| 12 | 120 | 20 | 5,800 | 2 | — | prize: the legend *Seven-League Boots* (LONG-ROAD 4) |
| 13 | 130 | 22 | 7,200 | — | 1 | |
| 14 | 140 | 22 | 9,000 | 2 | — | prize: the legend *The Ferryman's Coat* (LONG-ROAD 4) |
| 15 | 150 | 30 | 11,300 | — | — | medal: *Far-strider* |
| 16 | 160 | 25 | 14,100 | 2 | — | prize: the legend *Ashwalker Sabatons* (LONG-ROAD 4) |
| 17 | 170 | 25 | 17,600 | — | 1 | |
| 18 | 180 | 28 | 22,000 | 2 | — | lap 2 done; prize: the legend *Wyrmhide of Vaelkhar* (LONG-ROAD 4) |
| 19 | 190 | 28 | 27,500 | — | 1 | |
| 20 | 200 | 40 | 34,400 | 3 | — | title: *Walker of the Long Road*; prize: the Eidolon *Vaelkhar*, bound (LONG-ROAD 4) |
| **1 to 10** | | **150** | | **6** | **2** | |
| **1 to 20** | | **410** | | **18** | **6** | |

**Prizes (LONG-ROAD 2, the owner's call).** Two pieces lost their only source as modes left the game, and are waystone prizes now, given
once each beside the waystone's other rewards (`src/sim/roadPrizes.ts`, `ROAD_PRIZES`): the Hymn of the Long Dawn, the Legendary book a
removed quest chain ended in, at waystone 4 (stage 40, reached about day 26 by the reach table); and Gravesong, the named Legendary of the
Last Stand's wave 40, at waystone 6 (stage 60, about day 69). A save that holds one already (a copy, a hero reading or having learned the
Hymn; Gravesong found while the gear was kept) gets the waystone's other rewards only. Their stones and crowns are the table's, so the
year's pace is unchanged. More orphaned pieces can be added as rows of that table.

**The Calamity's orphans (LONG-ROAD 4, the owner's standing instruction: give them another way to be earned).** The old Calamity took
with it the only source of nine pieces; each is a waystone prize now, once each, by the same rules: six named legends as records with
their verses (the Helm of Seven Winters at 8, the Seven-League Boots at 12, the Ferryman's Coat at 14, the Ashwalker Sabatons at 16, the
Wyrmhide of Vaelkhar at 18, the Unwritten Book at 22, waystone 22 being past the table's twenty), the lost book Words of Unmaking at 9,
Karnok's Hourglass at 10 (a save CALAMITY-GONE owes it keeps that grant, and the road never gives it twice), and Vaelkhar himself at 20,
bound as the Summoner's binding binds an Eidolon (a save with him bound gets the other rewards only). They add no stones or crowns. The
run's Boons that went with the Calamity (the Eidolon sets and the Storied Boons) are found at the mid-bosses instead (ROAD-BOONS,
`docs/notes/road-boons.md`).

From waystone 21 on, each pays 40 stones and its crowns keep rising by a quarter, with a title every tenth waystone. The shards are for
a locked hero the player has begun, else a random locked one. The tomes are a random skill book the save can read.

**Ties.**

- **Achievements:** new ones for reaching stage 20, 30, 50, 100 and 200 on the Long Road.
- **Quests:** a few papers for the quest board's pool: reach the next waystone; clear a stretch with three heroes the army is weak to; a
  stretch on its first try.
- **The Daily:** stays its own thing.
- **The record:** the best stage shows on the camp's plate and the war table, and the road map carries the furthest stage's banner.

## 5. Screens and art

**What can be reused:**

- the war table's parchment, ink roads, pan and pinch, and finger-sized taps (`warTableRules.ts`: `clampCam`, `homeCam`, `roadOf`,
  `tapAt`, all pure);
- the armies' camp pieces from the war table, as the marker for each stretch's army;
- the land paintings already used behind the War Council and in the story films, one behind each stretch on the road map;
- the standard ornate menu (`ornateMenu.ts`) for the waystone card, the loss card and the restart choice, which never scroll;
- the long map, the march between stages and every fight screen, as they are.

**New art needed** (prompts to be written when building starts, one per heading, rows in `docs/art-needed.md`):

- The Long Road's scroll: a tall parchment strip that repeats, with room for a winding road
- A waystone, unlit and lit (two states)
- Stage pins: plain, boss, current (one small sheet)
- The road's start on the Battle Overlook: a signpost and the road down the cliff, where the watchtower was
- Medals and titles: *Wayfarer*, *Roadwarden*, *Far-strider*, *Walker of the Long Road*
- The waystone reached card's illustration

## 6. Saves

- **`Meta.road`** (optional; an old save has none and starts at the beginning):
  - `best`: the furthest stage reached;
  - `stones`: the waystones already paid, as the highest waystone number paid (one number, since they are paid in order).
- **The run** sits in its own slot, `legends.road`, as an ordinary `Run` with `mode: { kind: 'road', leg }` and the stage it started
  from. It is added to `SAVE_KEYS`, so it is exported and wiped with the rest.
- **What a waystone stores:** its stage number, reached or not, and (LONG-ROAD 5) the run as it walked on past it, under
  `legends.roadStones` (one snapshot a waystone, the latest kept; in `SAVE_KEYS`). A restart takes the snapshot up; a waystone with none
  (an old save's) restarts fresh with the formula's budget.
- The old endless mode's slot is settled on its own (`standGone.ts`); the road does not read it.

## 7. Building it, in slices

1. **The road, playable.** This is the smallest fun version.
   - The mode, its slot, the stretches by army, the strength curve, waystones as save spots.
   - "Restart from stage N" and "Start from the beginning", with the budget.
   - The waystone rewards table.
   - A plain road page built with the ornate menu: a list of stretches and waystones. It is opened from the overlook's freed place, with
     the best stage on its plate.
   - Tests for the curve, the budget, paying once and the save; `tools/long-road/reach.mjs`; a first calibration.
2. **The road map.** The parchment scroll with pan and pinch, the winding road, pins, waystones lit, land paintings, the furthest-stage
   banner, the overlook's signpost. New art arrives through the prompts; stand-ins until then.
3. **Endless, tuned.** Laps 2 and on (escorts, speed, traps by lap), the reach table measured and the knobs set. Achievements, quests,
   titles and medals. `unlock-pace` moved over to the road's stones.
4. **Polish, if wanted.** Per-stage crowns for a first reach beyond the record, a Boon at each mid-boss (decision 7), and the "same five"
   restart.
5. **LONG-ROAD 5 (the owner's list).** Waystones as checkpoints the run walks straight past, with a banner and the camp's card; a
   waystone's snapshot as the restart; the Boon pick as a full-screen moment; the armies' big maps and crowds of up to 30
   (`docs/notes/long-road-5.md`).

## 8. Decided (the owner's answers)

1. **The name:** The Long Road.
2. **Where it opens:** the Battle Overlook, as a piece of its own, with the best
   stage on its plate.
3. **When it opens:** at **15 army stars** (not 3). It goes through the game's unlock notices, which follow QUIET-NOTICES (never during a
   run).
4. **Walking on past a waystone** keeps the warband and gold; the lives refill. Since LONG-ROAD 5 nothing asks: the run walks straight
   on, and a restart from a waystone is the run as it stood there.
5. **XP on the road:** yes, at the army's own rate (`armyXpShare` for the stretch's army), so it is no faster than fighting the armies.
6. **The same road for everyone:** one fixed seed, its own side streams.
7. **Boons:** none in slice 1; since ROAD-BOONS a pick of three after each mid-boss (`src/sim/roadBoons.ts`, `docs/notes/road-boons.md`).
8. **The stones:** the old endless mode's share is moved back from the daily, Legendary and Warband chests to the road, so the year's
   total is unchanged (`npm run unlock-pace -- --road` checks it).
