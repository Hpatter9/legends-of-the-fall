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
deals and takes with no movement. The card frames, the seal and the backdrop are drawn in the stylesheet until their paintings land: four
ChatGPT prompts in `docs/notes/long-road-5-art-prompts.md` and a row in `docs/art-needed.md`; `tools/long-road/pack.py` cuts them and the
screen lays each by its file name (`boon-frame-eidolon`, `boon-frame-storied`, `king-seal`, `boon-backdrop`).

## (c) The armies' big maps, and crowds of up to 30

- **The maps.** A road stretch is fought on its army's own story map (`scenario.ts`, the 14 by 18 sections the army runs use, with the
  march between them): `chainOf` in `run.ts` takes `scenarioForArmy` of the stretch's army for a road run, behind `ROAD_MAPS` (on). The
  destination's reveal is keyed by the fights' seed (`fightSeedOf`), so each stretch has its own.
- **The crowds.** `roadCrowd` in `road.ts`: a wave's band (after the lap's escorts) grows by `ROAD_CROWD.per` (15%) of its count a stretch,
  a quarter more on its last three waves and a half more on a boss's wave, never past 30. Copies of the wave's own escorts in turn; a
  boss is never copied. By stretch: <!-- CROWDS -->
- **The strength.** The band is thinned to the curve: its foes fight at `Wave.thin` of their hp and attack (`waveBoost` in `armies.ts`),
  so the band's total is what it was; the boss's own share is divided back out, so a boss is as strong as before.
- **Room.** A crowd too big for the foes' three deploy rows stands in the next free row behind them, short of the board's middle
  (`battle.ts`; a band that fits never reaches it, so every other fight deploys as it did). Every road wave places all its foes.
- **Side effects, measured but left:** a kill pays 1 XP and the War Horn 1, so a crowd pays a little more of both than the band of before
  (the bulk of XP is by damage, which the thinning keeps level).

## Balance (reach)

<!-- REACH -->

## Performance (30 foes on a throttled phone)

<!-- PERF -->

## Checks

<!-- CHECKS -->
