# LONG-ROAD 3: endless, tuned

Slice 3 of the Long Road (`docs/design/long-road.md`; slices 1 and 2 are `long-road-1.md` and `long-road-2.md`), with one addition from
the owner: Gravesong as a real kept relic.

## Gravesong, a Unique kept relic (`keptRelics.ts`, `keptFight.ts`, `keptFeats.ts`)

- **What it does.** The named Legendary of the old gear is a kept relic now, the fourth Unique: "A hero who fells a foe heals 8% of its
  health (every other hero standing 4%) and gains +3% attack for the fight, up to +30%." The attack is the killer's own (`KeptState.song`,
  by hero; a summon's kill is its owner's); the heals are `heal` events. Each kill pulses the king's seal on the killer (RELIC-PULSE's
  `{ kind: 'kept', id: 'gravesong' }`, counted like every relic's). It combos with Assassins or two Blades in the War Council's picker
  (`relicComboRules.ts`), as the Blooded Whetstone does.
- **Where it comes from.** One copy, from one place: the Long Road's sixth waystone (stage 60). The waystone's prize is now kind `relic`
  (`roadPrizes.ts`): it records Gravesong's legend (`Meta.legends`, so its codex entry and four verses stay), and the relic follows as the
  other Uniques' do, by its feat (`featsOf`: the legend recorded), once the Reliquary stands. It is in no chest, no shelf, no trader's stock
  and no Altar pull (the Uniques never are; a test pulls and opens hundreds to be sure). Its card says where it is found
  ("Reach the Long Road's sixth waystone (stage 60).").
- **Old saves.** A save that has the legend recorded (found while the gear was kept, or won at waystone 6 on 0.757.0, whose prize was
  `legend:gravesong`) is given the relic once, as the camp opens (`main.ts` `onOpened`: `settleKept`, then its reveal), and never again; the
  road does not give it a second time (it is held).
- **Its art.** Its legend painting (`art-source/gear/legends/gravesong.png`) fits the relic frame: `tools/long-road/gravesong-relic.py` fits
  it as ART-WIRE-6b fits every relic (`src/art/relics/gravesong.webp`, in `PAINTED`) and makes its glow from the painting's own shape in
  the scythe's ghost green (`gravesong-glow.webp`) until a painted glow lands (prompt 8 in `long-road-art-prompts.md`; the same tool uses
  it in its place).
- **The Reliquary.** Its third page held ten relics with a fourth Unique and ran 60 px past a 360 px phone; the four Uniques have a page of
  their own now (`RELIQUARY_PAGES`), and every page fits.

### Its size, measured

`npm run balance -- --no-tables --kept --kept-tiers 3,4 --kept-modes relics --attempts 20 --kept-set "greatEmber:4,weakCodex:5,<third>"`
(new flag: `--kept-set` carries one set at every level): the recruits' party with a maxed castle, the Ember IV and the Codex V, and the
third socket swapped. The mean clear % over the nine armies on Legendary (level 90) and Mythic (level 100):

| Third socket | Legendary | Mythic |
| --- | --- | --- |
| Squire's Signet V (Common) | 47.8 | 19.4 |
| Blooded Whetstone V (Rare) | 47.2 | 19.4 |
| Gravesong, 6% heal, +2% a kill to +20% (the old numbers) | 45.6 | 18.9 |
| Gravesong, 8% heal, +4% a kill to +40% | 48.9 | 20.0 |
| Gravesong, 10% heal, +5% a kill to +50% | 48.3 | 22.2 |
| Gravesong, 6% heal and 3% to the others, +2% to +20% | 47.2 | 18.9 |
| Gravesong, 10% heal and 6% to the others, +3% to +30% | 47.2 | 21.1 |
| Phoenix Feather V (Legendary) | 57.8 | 27.2 |
| The Lich King's Phylactery (Unique) | 56.1 | 27.2 |

What a kill gives barely moves a clear in this measure, however large: the fights are lost to a hero falling, and the two relics that
stand out are the two that stop a fall. So Gravesong in the power the owner asked for (its old line, kills heal and build attack) sits
with the plain relics at their top rank, a prize, never a must-have, and no amount of its own numbers makes it a Phoenix. Its numbers are
the middle of those tried (8% heal, 4% for the others, +3% a kill to +30%). The lever if the owner wants it stronger is a new kind of
power (a fall spared once a fight, say), which would make it another relic; that is the owner's call.

## The road's achievements and medal (`achievements.ts`, `achievementMedalRules.ts`)

Five, as the design asks: **On the Road** (stage 20, 15 crowns), **Milestones** (30, 20), **Far from Home** (50, 30), **The Long Haul**
(100, 50 crowns and 3 stones, as the big milestones pay), **Road Without End** (200, 60 crowns and 5 stones, as level 100 pays)
(`ROAD_MARKS`). Each is earned from the save's best stage, or the road fight just won (its stretch's stages before it and its wave),
with a meter. They wear the road's own medal, a milestone by a winding road in ART-WIRE-7c's frame (prompt 7), dropped in by file name
(`tools/long-road/pack.py` cuts `achievement-medal.png`; `roadMedalUrl`); the wave's medal stands in until then. The achievements' count
test now allows up to 30 (the road's five took it past 25), and the big milestones' list has The Long Haul.

## The waystones' medals and titles, granted and shown (`road.ts` `roadMarks`)

Each waystone's mark is now a medal or a title (`markKind`): Wayfarer (waystone 5) and Far-strider (15) are medals; Roadwarden (10),
Walker of the Long Road (20) and every tenth waystone past it ("Long Road: waystone 30") are titles. They are won as the waystone is paid,
once (read from the waystones paid, so nothing new is saved). Shown:

- on the road page's line under its title ("Best: stage 104 · waystones claimed: 10 · Title: Roadwarden · Medal: Wayfarer"), and as
  their paintings over the map once the four medals land (prompt 5, `medals.png`, cut by `pack.py`; `markPictures`);
- the titles with the Hall of Heroes' ("Your titles: ...", `titlesOf`), where the trait sets' titles show;
- on a waystone's reward line and card ("... · the medal Wayfarer").

## The road's quest papers (`questData/longRoad.ts`)

Four papers join the pool, each needing the road open (a new need, `{ kind: 'mode', mode: 'road' }`), and wait for the daily restock like
any other:

| Paper | Giver | Asks | Pays |
| --- | --- | --- | --- |
| The Next Milestone | Gwen | reach a waystone (a stretch cleared) | 260 crowns |
| Know the Road, Know the Foe | the messenger | a stretch cleared with 3 heroes of a class its army is weak to | 420 crowns, a silver chest |
| Clean Boots | the notice board | a stretch on its first try (the whole party never down) | 480 crowns, a medium tome |
| Bosses of the Long Road | the hunter | fell 4 of the road's bosses | 380 crowns, a bronze chest |

New in the quest rules: the fight mode `road`, the goal `roadStretch` (a stretch's last boss down), the rider `weak` (at least so many
heroes fielded of a class the army ahead is weak to, read from `Battle.foeArmy`), a road goal's "Take me there" to the road's page
(`questGoto`, `home.ts`), and the stars' weights for both. No stones: the year's pace is untouched by them.

## The laps, and each army against the curve (`ROAD_EVEN`)

`tools/long-road/reach.mjs --stops` (new) adds, over every save of every cell, each stretch's saves reached, mean tries and saves stopped
there. Over 20 saves a cell (levels 60 to 100, castles half and maxed, then with every talent):

- **The laps are no wall.** The first stretch of lap 2 (stretch 10) took 1.00 tries and stopped none; lap 3's (19) the same with every
  talent. The laps' escorts and speed (`LAP_ESCORTS`, `LAP_SPEED`) stay as designed.
- **Two armies were.** The Yokai Night Parade's stretches stopped saves where the stretches round them stopped none (stretch 8: 15 of 119,
  its neighbours 0; stretch 17: 16 of 17 at 3.9 tries), and the Labyrinth's second-lap stretch (14) stopped 39 of 66. An army's own troops
  are not all as strong for their numbers, and the curve is the same for all, so those two stand a little below it on the road: ×0.85 and
  ×0.88 (`ROAD_EVEN`, applied to the stretch's start in `roadArmy`; the curve itself, `roadStrength`, still rises every stretch, and a test
  keeps each factor a nudge). Measured again, neither stands out from its neighbours.

## The reach, 16 saves a cell, the evening in

`node tools/long-road/reach.mjs --levels 30,40,60,80,100 --castles none,half,maxed --saves 16 --tries 4 --stops`, and `--levels 100
--talents`:

| Level | Castle none (rank 0) | Half (rank 21) | Maxed (rank 36) |
| --- | --- | --- | --- |
| 30 | 59 (49 to 59) | 69 (59 to 89) | 59 (59 to 109) |
| 40 | 59 (49 to 59) | 69 (59 to 79) | 89 (79 to 89) |
| 60 | 79 (59 to 89) | 119 (89 to 119) | 119 (59 to 139) |
| 80 | 109 (79 to 109) | 109 (109 to 119) | 149 (119 to 149) |
| 100 | 109 (109 to 119) | 139 (129 to 149) | 174 (144 to 179) |
| 100, every talent | 149 (149 to 159) | 159 (159 to 179) | 199 (199 to 199) |

Level 100 with every talent stays in the design's 130 to 170 (half built) and 180 to 250 (maxed). The early cells read a stretch higher
than slice 2's (the Yokai at stretch 8 no longer stops a low-level save there); medians still move by a stretch between runs, which is
why the ranges are given (a stretch's ninth stage is where a stopped save is counted, so a median jumps by ten).

## The year (`npm run unlock-pace`)

The road's reach points re-taken from the half column (`ROAD_REACH`: day 26 stage 59, day 69 and 130 stage 109, day 191 stage 159, day
365 stage 170; level 60's 119 read as the noise it is, its range 89 to 119, so the points never fall):

| | Stones a year | Road waystones | Achievements and codex | Heroes 10 / 15 / 20 / 30 / 40 / 45 (median day) |
| --- | --- | --- | --- | --- |
| Without the road (`--no-road`) | 3,121 | none | 59 | 12 / 36 / 70 / 149 / 255 / 316 |
| With the road | 3,139 | 222 (7%) | 59 | 12 / 27 / 55 / 141 / 238 / 295 |

The road's five achievements add 3 stones to the year's 56 from achievements and the codex (the model pays them as a share of their
crowns); the waystones pay what slice 2's did, sooner.

## The Overlook, crowded (`home.ts` `fitBar`)

With the signpost, the campfire ring, the Trial and the Daily, the enemy's plate, and under the painting the next army's line, the call
to raise a building, a tracked quest and Choose your battle all at once, slice 1's shot had Choose your battle pushed under the tabs: the
bar's heights were set by hand for what it held, and the call to raise a building was in none of them. The bar is now as tall as what it
holds (measured as it is drawn, and again as any of it changes size), and the painting above gives way to it (`--hmBar`, which `.cpWrap`
stands on); the stylesheet's heights stay as the first guess. `node tools/long-road/overlook.mjs` shoots it at the three phones and fails
on anything under the tabs or one piece over another.

## Checks

- `npm run typecheck`, `npm run web`, and `npm test` (the full suite; its first runs found the road's five achievements wanting their
  asides, in `quipData.ts` `AWARD_JOKES` and the writer's `docs/lines/new-lines.json`, now written).
- New and changed tests: `kept-relics` (Gravesong's power, the count of relics), `kept-relics-collection` (Gravesong's feat: the road's
  waystone, an old save's legend, once; never from a chest or the Altar), `long-road` (the prize as a relic; the marks won and shown; the
  medal; the quest papers' counting; `ROAD_EVEN`), `long-road-map` (the marks' medals by file name), `achievements` (the road's five, the
  count to 30, The Long Haul a big milestone), `quest-goto` (the road's goal kind).
- Shots at 393x852, 360x780 and 412x915 in `docs/samples/long-road-3/`: `node tools/long-road/overlook.mjs` (the Overlook, crowded),
  `node tools/long-road/relic.mjs` (Gravesong revealed as the camp opens, the Reliquary's third and fourth pages, Gravesong's card), and
  slice 2's `node tools/long-road/map.mjs` again (`docs/samples/long-road-2/`).
- `tools/kept-relics/shots.mjs` stopped at its War Council picker step on this branch and on origin/main (0.757.0) alike. It was the tool:
  it opens the War Council by hiding the camp, which a player never does, so the page still counted itself on the main menus and put the
  save's owed CASTLE-GATES notice ("Each feature has its building") up over the Council, under the tap on a socket. The tool now lets the
  camp's owed cards show and closes them first, and starts from a save whose relics are seen (its Phylactery is owed it, and the Reliquary
  reveals an unseen relic before it opens). Its page counts follow the Reliquary's four pages. One real fault it then found, in the page: with
  more than a page of relics held, the socket picker's drawer (two thirds of the screen at most) ran past its height at 360 x 780; it may
  stand at 76% now, its pager tighter (`keptRelics.css`). Every check of it passes at the three phones.

## Nothing opens over another card

The director's look at `reveal-360` found a word of advice ("Pause the fight") opened over Gravesong's reveal. Now:

- the reveal of a relic given as the camp opens is a notice (QUIET-NOTICES' `relics`, after a gate's card and the road's opening, before
  the spells and the buildings: `oweRelics`), shown in its turn, never over a card or in a run;
- a page's advice (`offerPageTutorials`) waits while a hero's reveal is up or due, while a notice is owed or up (`Notices.due`), and while
  any card is on the screen (the page's `cardUp`, the same test the notices hold on);
- `node tools/long-road/relic.mjs` watches the camp's opening every 150 ms and fails on two cards up at once; it saw them one at a time at
  the three phones: the gate's card, Gravesong's reveal, then the word of advice.
- A Unique's reveal says "Unique" once under its name (it said "Unique · Unique").

## Merged with CALAMITY-GONE (0.758.0)

Main's 0.758.0 merged in (the Calamity and the old climb gone; `hiddenModes.ts` gone, its moved stones in `movedStones.ts`), and
CALAMITY-GONE 2's last commit (f8a8573b2: the Void's Eye, two story lines, the six Calamity legends' "No longer found") taken by cherry-pick,
as its other commits are main's 0.758.0 already, squashed. Settled: the quest rules keep only the road's mode, need and goal beside
main's (`FightMode` 'army' | 'daily' | 'road'; a `mode` need is the road's); Karnok's Hourglass leaves the feats (CALAMITY-GONE owes it to
the saves that won it), Gravesong's feat stays; the notices' hold reads the page's one `cardUp`. The road's share of the moved stones is
as before (`hiddenStoneShare`: none of the old endless mode's share is moved while the road is on; the waystones pay it), and Gravesong
has its source while the road is on (`legends.ts` `sourcelessLegends`). After it: the full suite 3,685 of 3,685; `overlook.mjs`,
`relic.mjs` (one card at a time), `map.mjs` and `tools/kept-relics/shots.mjs` all pass. `map.mjs` now closes the camp's cards in their turn
before it taps the signpost: the word of advice waits behind the notices now, so it comes up later than the tool's first sweep.

