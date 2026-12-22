# LONG-ROAD 5: checkpoints, the Boon pick, big maps and crowds, waystones as save points

From the owner's list (branch `claude/long-road-5`; the design is `docs/design/long-road.md`):

- (a) "The endless run needs to just keep going, no asking about breaks every 10 levels. Just a checkpoint reached kind of thing."
- (b) "Let's redo the boon screen as well, it feels like a small thing with the lacklustre popup."
- (c) "And I want it on the bigger maps like the army runs so we can have more opponents. I want there to be up to 30 people on some waves."
- (d) "Starting a run on the endless should be the same heroes, same runes, same run essentially."

## (a) A waystone is a checkpoint

Winning a stretch's last boss no longer ends the run or raises a card. The page (`main.ts`, the fight's settle) pays the waystone
(`passWaystone`), owes what it paid to the camp, and, once the stretch's end is settled (its quests, achievements and wave card still read
it as cleared), walks the run straight on to the next stretch (`walkOn`) and keeps it as the waystone's snapshot (d). The wave's card says
"Walk on (stage 31)"; its Next builds the next stretch's first board and raises the checkpoint banner over it (`roadView.ts`
`showCheckpoint`): the lit waystone, "Checkpoint reached · Waystone 3" and what it paid in short, rising in, holding and fading by itself
in 3.6 s, taking no tap, still for reduced motion (`#roadCheckpoint` in `campPlaces.css`). No march is played over the stretch just left:
the next stretch is another land.

What a waystone paid is told on the main menus only (QUIET-NOTICES): a new notice kind, `waystones` (`noticeRules.ts` `oweWaystone`, one
card for every waystone passed since, the latest pay for each, ranked after the road's opening), shown as one ornate card with the
waystone's painting and each waystone's reward (`showWaystones`, `passedLines`). Prizes keep their own reveals (a relic's at the camp, as
before). The player can still leave from the run's own Home at any time; the run is saved walked on. The old waystone card
(`showWaystone`, "Back to camp / Walk on") is gone, and the run's end recap no longer comes at a waystone.

## (d) A waystone is a real save point

`src/sim/roadStones.ts`: as the run walks on past waystone n, a copy of it (stage 1 of the next stretch: the same heroes with their
levels, ranks and runes as worn, the same bag, Boons, gold, lives refilled) is kept under `legends.roadStones`, one a waystone, the latest
kept (`saveStone`, stamped with the Boons' catalogue as a saved run is), read safely (`loadStone`: only a road run walked on past that
very waystone, a fresh copy each time; a broken store is none). Restarting from waystone n (the road page's start, a lit waystone picked
on the map, or the loss card) takes it up exactly, with no party to pick (`setOutOnRoad`); its line reads "Your run as it stood: the
same heroes, runes, Boons and gold" (`CHECKPOINT_LINE`). A waystone with no snapshot (an old save's, passed before this) restarts as it
did, a fresh warband with the stage's gold. "Start from the beginning" is as it was. The key is in `SAVE_KEYS`, so it is exported and
wiped with the rest. A snapshot is small (about 1.4 KB for a bot's warband of nine to eleven, measured over four waystones; a few kilobytes with a played run's recap), so one a waystone is no burden.

## (b) The Boon pick as a full-screen moment

`src/roadBoonsView.ts`, rebuilt: still the standard ornate menu, as a sheet the screen's height (`.rbScreen`). Three tall cards are dealt
in one after another (`DEAL_MS`), each with the Boon's own painting (all 23 of the road's have one), its name and its hoard; framed by
rarity: a hoard's Boon in its Eidolon's colour (`--rb-hue`, the hoard's own), a Storied Boon in gold with a slow shimmer, standing out.
A tap lifts a card and lays its rule, price, story and "The whole story" (its relic card) out under the cards; Take sweeps the card into
the king's seal (`SWEEP_MS`, the others falling away, the seal flaring) and closes; Skip takes none. Reduced motion (the phone's, `.rbCalm`)
deals and takes with no movement. The card frames, the king's seal and the backdrop
are the owner's paintings (wired in by ART-22, `art-22.md`; prompts `docs/notes/long-road-5-art-prompts.md`), cut by
`tools/long-road/pack.py` and laid by their file names (`boon-frame-eidolon`, `boon-frame-storied`, `king-seal`, `boon-backdrop`); a build
without them draws its own in the stylesheet.

## (c) The armies' big maps, and crowds of up to 30

- **The maps.** A road stretch is fought on its army's own story map (`scenario.ts`, the 14 by 18 sections the army runs use, with the
  march between them): `chainOf` in `run.ts` takes `scenarioForArmy` of the stretch's army for a road run, behind `ROAD_MAPS` (on). The
  destination's reveal is keyed by the fights' seed (`fightSeedOf`), so each stretch has its own.
- **The crowds.** `roadCrowd` in `road.ts`: a wave's band (after the lap's escorts) grows by `ROAD_CROWD.per` (15%) of its count a stretch,
  a quarter more on its last three waves and a half more on a boss's wave, never past 30. Copies of the wave's own escorts in turn; a
  boss is never copied. The ten waves' counts by stretch:

  | Stretch (stage) | Waves 1 to 10 |
  |---|---|
  | 1 (1 to 10) | 3, 3, 3, 4, 6, 5, 5, 8, 8, 11 |
  | 5 (41 to 50) | 3, 5, 5, 6, 10, 8, 8, 12, 12, 18 |
  | 10 (91 to 100) | 9, 9, 9, 12, 18, 14, 14, 21, 21, **30** |
  | 15 (141 to 150) | 12, 12, 12, 16, 23, 19, 19, 27, 27, **30** |
  | 19 (181 to 190) | 19, 19, 19, 22, **30**, 26, 26, **30**, **30**, **30** |
  | 28 (271 to 280) | 30 on every wave |

- **The strength.** The band is thinned to the curve: its foes fight at `Wave.thin` of their hp and attack (`waveBoost` in `armies.ts`),
  so the band's total is what it was; the boss's own share is divided back out, so a boss is as strong as before.
- **Room.** A crowd too big for the foes' three deploy rows stands in the next free row behind them, short of the board's middle
  (`battle.ts`; a band that fits never reaches it, so every other fight deploys as it did). Every road wave places all its foes.
- **Side effects, measured but left:** a kill pays 1 XP and the War Horn 1, so a crowd pays a little more of both than the band of before
  (the bulk of XP is by damage, which the thinning keeps level).

## Balance (reach)

`node tools/long-road/reach.mjs --levels 30,40,60,80,100 --castles none,half,maxed --saves 16 --tries 4 --stops` and `--levels 100
--talents`. The bot takes the first Boon offered; a lost stretch restarts as the rules say. "Before" is today's main (0.764.0, the curve at
x1.12 past stretch 5), run again from its own code in a worktree: it reproduced ROAD-BOONS' published table cell for cell. Medians of the
furthest stage won (castle none / half / maxed):

| Level | Before (main) | This round at x1.12 | This round at **x1.15** (shipped) |
|---|---|---|---|
| 30 | 64 / 89 / 79 | 59 / 89 / 134 | 59 / 109 / 89 |
| 40 | 59 / 84 / 89 | 89 / 69 / 89 | 59 / 109 / 89 |
| 60 | 79 / 89 / 109 | 109 / 99 / 149 | 89 / 89 / 134 |
| 80 | 109 / 109 / 149 | 89 / 149 / 179 | 119 / 109 / 109 |
| 100 | 149 / 179 / 149 | 149 / 139 / 169 | 134 / 139 / 169 |
| 100, every talent | 159 / 149 / 199 | 211.5 / 169 / 229 | 139 / 139 / 159 |

At the old curve this round made the road about 19 stages (two stretches) easier on average, more for the strong parties (the big maps,
the crowds and a run carried whole through its waystones together; which counts most was not measured). 8-save sweeps put
x1.14 at about +6 and x1.16 at about -5 on average; **x1.15** (16 saves) lands at about -3 stages over the 18 cells. Half the cells move by a
stretch or less; the rest lean: the low levels a stretch or two easier, level 100 one to four harder (with every talent and a maxed
castle, 199 to 159, under the design's 180 to 250).

`--stops` says why the top fell: every stretch took the bot exactly one try (mean tries 1.00 everywhere). A restart from a waystone is now
the run as it stood, and the bot plays the same fight the same way, so its first loss is its last; before, each loss bought up to four
fresh warbands with the stage's full budget (from stage 40, five grade-4 heroes). A player retrying a snapshot places and casts
differently, so the bot's top cells are the low end of what a player reaches. The walls the strong parties stop at are stretches 14 and 16
(lap 2's Labyrinth and Ogres).

## Performance (30 foes on a throttled phone)

`node tools/wave-delay/delays.mjs --road 12 --real --cpu 4 --waves 4 --configs auto1` (new `--road <stretch>`: the stretch's last three
waves, 21 to 30 foes on its army's big map, at 393x852 on a CPU throttled four times, both Auto switches on), beside the same run on the
armies' waves (no `--road`):

| | Road stretch 12 (21 to 30 foes) | Army waves (3 to 6 foes) |
|---|---|---|
| Fight on the page's clock (4 waves) | 80 s | 39 s |
| Stops of 250 ms or more (the battle's clock still) | 0 | 0 |
| Frames over 100 ms | 470 (5.9 a second of fight) | 226 (5.8 a second) |
| Their middle, worst | 144 ms, 861 ms | 126 ms, 852 ms |
| Of those, carrying a large picture to the graphics card | 36 | 14 |
| Page errors | 0 | 0 |

The throttled phone is as slow a frame at a time with 30 foes as with five, a little heavier (the middle slow frame 18 ms longer); the
fights last about twice as long, as there are more foes to fell. Nothing stops the fight. The worst frames are the boards' first
pictures handed to the graphics card, as on the armies.

## Checks

- `test/long-road-5.test.ts` (new): walking on past a waystone; the snapshot round trip (the latest for each waystone, a fresh copy each
  time, nothing else kept, a broken or full store); the ways onto the road with and without a snapshot; no card at a waystone (the
  banner's words, the camp's notice owed, kept and read back, the page's wiring); the Boon pick's rules (rarity frames, the deal, reduced
  motion, every Boon's painting, its art asked for); the crowds (never past 30, rising with the road, a boss never copied, every foe placed,
  the army's big map); the curve under the crowds (each band at its old strength, the boss as before, the curve raised).
- `test/long-road.test.ts`: a lap still brings at least its escorts (the band then grows to its crowd: the owner's new rule).
- `node tools/long-road/five.mjs` (new), at 393x852, 360x780 and 412x915 into `docs/samples/long-road-5/`: stretch 1's last boss won
  through the real flow (the wave's card "Walk on (stage 11)", no waystone card, the snapshot kept), the checkpoint banner, a 30-foe wave
  on the big map (deploy and fight), the camp's waystones card, the road page's start from the snapshot, and the run taken up (no party
  asked, the same heroes, gold and Boon).
- `node tools/long-road/boons.mjs`: the new pick dealt, a card picked, and mid-sweep into the seal (`docs/samples/road-boons/`).
- `shots.mjs` (step 5 is now the banner; its card-closing waits for the tips, which come up after the cards before them), `prizes.mjs`
  (the waystone cards are the camp's now), `map.mjs`, `overlook.mjs`, `art.mjs` and `relic.mjs` pass.
- `node tools/wave-delay/delays.mjs --road 12` (new option), above.
