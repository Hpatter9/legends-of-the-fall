# FIX-PAID: the kept relics and the runes

What a player collects here, held to what its card says, by measuring it in real fights. The tests are
`test/fix-paid-relics.test.ts` (21 tests). They build a run of each mode with the game's own functions (`armyRun`, `dailyRun`,
`startRoad`, `startQuestBattle`, hired by `autoRound`), give the save a relic at a rank by paying its shards in (`addShards`,
`setRelic`, `loadoutOf`), make the wave's fight with `startStage` and `autoDeploy`, and read the number out of the card's own words
(`keptRule`, `runeText`) to compare it with what the fight does. They loop over the catalogue (`KEPT_IDS`, every rank; `RUNE_KINDS`,
every level; the sellers' lists), so a relic, rank or rune kind added later is held too: a new relic with no measure fails by name.

FIX-WORDS read these cards against the code once. This is the measured effect at every rank and level, and the life of a shard and
of a rune.

## Every promise checked

"Reaches" is where it was measured: A an army run (Beast Packs, wave 1), D the daily, R the Long Road (stretch 1), Q a quest battle
(`kilnRoad`).

### The kept relics (21, every rank: 89 relic ranks in each of four modes)

| Relic | Costs | The card says (rank I to V) | What the fight does | Reaches | Holds? |
| --- | --- | --- | --- | --- | --- |
| Squire's Signet (Common) | 3 to unlock, then 3, 5, 8, 12 shards | every hero +6, 8, 10, 12, 14% attack | every party hero's attack (`atkOf`) up by exactly that; a real `swing` rises with it | A D R Q | yes |
| Barracks Quilt | as above | +8 to +16% health | each hero's health, to the point | A D R Q | yes |
| Royal Scribe's Inkwell | as above | +1, 1.5, 2, 2.5, 3 mana at the start | the king's first mana up by that (4 to 5 ... 7) | A D R Q | yes |
| Scout's Ledger | as above | weak-class heroes deal +8, 11, 14, 17, 20% more | a weak hero's blow up by that; other heroes as they were | A R | yes; **nothing in D and Q** (open 1) |
| Mourning Bell | as above | a raised hero rises at 60 to 80% (not 50%) | a hero the timer raises, and a party raised at once, stand at that share | A D R Q | yes |
| Rune-Setter's Loupe (Rare) | 6, then 5, 8, 12, 18 | every worn rune +10 to +30% | every number of every rune kind at levels I, III, V up by that, **stopping at the stat's cap** | A D R Q | yes, after the words were fixed (fix 2) |
| Astrologer's Lens | as above | spells deal and heal +10, 13.75, 17.5, 21.25, 25% | Heal's healing and Smite's power up by that | A D R Q | yes, after fix 1 (it read 14, 18, 21) |
| Gravecaller's Bell | as above | what heroes call up: +15 to +35% health and attack | every summon kind in `UNITS`, health and attack | A D R Q | yes |
| Herald's Horn | as above | the Decree fills 20, 26.25, 32.5, 38.75, 45% faster | the meter's fill for the same feed | A D R Q | yes, after fix 1 (26, 33, 39) |
| Last Light Lantern | as above | at 3 lives or fewer: +12 to +25% attack, blows 8 to 15% lighter | lit at 3 lives, dark at 4; both shares exact | A D R Q | yes, after fix 1 (the middle ranks) |
| Blooded Whetstone | as above | +2, 2.5, 3, 3.5, 4% a foe felled, up to +12 to +24% | each kill adds exactly that, and it stops at the cap | A D R Q | yes, after fix 1 (**it read +3% at rank II, +4% at IV**) |
| Kinship Cord (Epic) | 10, then 8, 12, 18, 26 | strongest trait (two from rank IV) counts one hero more; its heroes +4 to +8% attack | that trait's count +1 in the fight's own count, no other; only its heroes gain the attack | A D R Q | yes |
| Spellwoven Crown | as above | each spell cast: +4 to +8% attack for 6 s, 3 stacks | one, two, three stacks, no fourth; gone at 6 s | A D R Q | yes |
| Codex of Weakness | as above | weakness hits x1.4 to x1.5 (not x1.3); from rank III resistances ignored | x1.3 without it, the card's number with it; a resisted blow is the plain blow from rank III | A R | yes; **nothing in D and Q** (open 1) |
| Marrow Chalice | as above | 11, 12, 12, 13, 13 lives; rises after 4, 3.7, 3.3, 2.9, 2.5 s (not 5 s) | the run's and the fight's lives; the rise at that tick | A D R Q | yes (FIX-RULES's +1 +2 +2 +3 +3 still holds), after fix 1 (the seconds) and fix 3 |
| Ember of the Great Hall (Legendary) | 16, then 12, 18, 26, 36 | +20, 22.5, 25, 27.5, 30% attack; heroes start at 90% | both, exactly | A D R Q | yes, after fix 1 (23, 28) |
| Phoenix Feather | as above | once a wave, the first to fall rises at 50, 62.5, 75, 87.5, 100%, no life spent | so; the second falls; ready again next wave | A D R Q | yes, after fix 1 (63, 88) |
| Karnok's Hourglass (Unique) | a feat | once a fight, the last hero's fall turns the battle back 6 s | every hero stands again at its health of 5.5 to 6 s before; the second time they fall | A D R Q | yes |
| The Lich King's Phylactery | a feat | a shade for 8 s, cannot be hurt, strikes at 60% | 8.0 s, unhurt, blows at 0.6; then a life raises it as any fallen hero | A D R Q | yes |
| Crown of the First King | a feat | the Decree twice, the first full at the start | full at the start, two casts, no third | A D R Q | yes |
| Gravesong | a feat | killer heals 8%, others 4%; +3% attack a kill, up to +30%, its own | all four numbers; another hero gains no attack | A D R Q | yes |

### Shards and ranks

| Thing | Costs | The words | What the code does | Holds? |
| --- | --- | --- | --- | --- |
| A rank | `UNLOCK_SHARDS`, `RANK_SHARDS` by rarity | the card's "Shards: n of need to Rank ..." | a shard at a time: the rank rises on exactly the shard that fills it, and the held count is the shards given | yes |
| The next-rank line | (none) | "Rank III: Attack +10% → +12%" | it had its own sum and rounding | **no**, fixed (fix 1) |
| A shard past rank V | (the shard) | "At its highest rank: a shard more is crowns." | 25, 60, 150, 400 crowns (Common to Legendary), paid at once; none held | paid, but **nothing said how many, or that it had happened**; fixed (fix 4) |
| A Unique | a feat | one rank | takes no shards; no seller, chest, army or altar can draw one (400 seeds and 600 pulls) | yes |
| The Relic Altar | 1 raven a pull | "2 shards a raven ... every 30th pull a Legendary's" | 1 raven, 2 shards, pulls 30 and 60 a Legendary's | yes |
| Hester's Relic shelf | 150, 400, 1200, 3000 crowns | 3, 3, 3, 2 shards | the price charged, the shards all counted | yes; a relic at rank V is no longer sold (settled by the shop's half, `fix-paid-shop.md`: "Already at its last rank") |
| The caravan | 2600 crowns | 6 Epic shards | (as the shelf; its sum checked) | yes; the same loss |
| The bosses' trophies | (a run) | "n relic shards · name" | 2 shards a trophy of the army's own relic | yes; the crowns named now (fix 4) |

### The runes (6 kinds, 5 levels)

| Thing | The card says | What the fight does | Reaches | Holds? |
| --- | --- | --- | --- | --- |
| Ember I to V | +14, 28, 49, 77, 112% attack | the wearer's attack up by exactly that; a real `swing` rises with it; nobody else changes | A all levels; D R Q at I, III, V | yes |
| Bulwark | +3 to +24 defence, +12 to +96% hp, +8, 16, 28, 44, 60% resist | defence and health exact; a real blow taken lands lighter by the defence; a burn or poison bites less by the resist | as above | yes (resist V is told at its cap, 60 not 64) |
| Arcana | +15 to +120% skill power | the hero's `pow` is that number, and its skill hits harder | as above | the number is given, but **it is not a share of the skill** (open 4) |
| Gale | +10 to +80% attack speed and move speed | a step takes that much less; a blow's own time (`atkMs`) is that much shorter | as above | on the unit, yes; **in the fight's tenths of a second, not always** (open 3) |
| Hawk | +12, 24, 42, 60, 60% crit chance | the wearer's crit chance up by that | as above | yes; IV and V the same number, the cap (open 2) |
| Wellspring | mends 0.8, 1.6, 2.8, 3, 3% hp a second | 10 s of a real fight: exactly that a second, of itself | as above | yes; IV and V the same number, the cap (open 2) |
| A signature | "grows with its level" | strength 0.5, 0.65, 0.8, 0.9, 1; level V adds the flourish | sim | yes |
| Taken off | (the card of the hero no longer lists it) | the hero is the plain hero again in every number; the rune is in the bag at its kind and level; set again, the same | A | yes |
| Merged | "two of level II make III" | the merged rune fights exactly as one found at that level; another kind or level is refused and nothing is lost; two level V runes never merge (a drag, a tap, Merge all, a full bag) and both stay | A | yes |
| A wearer who falls | (nothing) | nothing while down; every number again when a life raises it (Wellspring II mends 1.6% a second again); the runes are its kind's at the wave's end, win with it down, and it wears them next wave | A | yes |
| The bag of six | "the bag was full" line | a seventh with a twin in the bag merges; else the lowest (the new one, if it is the least) is broken for 5 gold, paid and said; a rune taken off into a full bag is kept (the bag holds a seventh) | sim | yes |
| A wave's runes | RUNE-FLOOR: one a wave, two a boss | every won wave of an army, the daily and a quest battle: at least that; the last wave none | A D Q | yes |
| The Long Road's tenth wave | (the same) | **none**, though the warband walks on with its runes | R | **no**, fixed (fix 5) |
| Warding, Keystone (old runs) | (none) | read as Bulwark and Ember at their level, worn ones still worn; they fight and merge as those | A | yes |

"A wave rune every eighth wave" is true of the wave's own rune (`waveGivesRune`), but RUNE-FLOOR's one a wave sits under it, so a
player sees a rune every won wave and two at a boss (measured: Orc Warband 1 a wave, 2 at wave 8, 0 at wave 15).

## What was fixed

1. **A relic's card tells the fight's number** (words). `src/sim/keptRelics.ts` (`shareWord`, `waitWord`), `src/relicLookRules.ts`
   (`rankDiff`).
   - Before: the ranks between I and V step by halves and quarters of a point, and the card rounded them to whole points. The
     Blooded Whetstone read "+3% attack for each foe" at rank II and "+4%" at IV; the fight gives 2.5% and 3.5% (measured: a blow of
     1000 is 1025 after one kill at rank II). Seven relics were off by up to half a point at ranks II to IV (Lens, Horn, Lantern,
     Whetstone, Ember, Feather; the Chalice's rise read 3.6 s where the fight raises at 3.7 s, a fight stepping in tenths).
   - Before: the next-rank line on the Reliquary's card had its own sum. It read "Lives +1 → +1.5" for the Chalice (FIX-RULES made
     the lives whole in `rankValue`, but this line never read it) and "A foe +3% → +3%" for the Whetstone.
   - After: both read `rankValue` and say it exactly ("+2.5%", "+15.25%", "3.7 s"); a line shows only when the words differ.
2. **The Loupe's card says where it stops** (words). `keptRule('runeLoupe')`: "Every worn rune gives +30% more." became "Every worn
   rune's numbers are +30% greater, up to each number's cap." Measured: at rank V it adds nothing to Hawk IV or V's crit, Wellspring
   IV or V's mending, Gale V's two speeds or Bulwark V's resist, each already at its cap; and it never moved a signature.
3. **No Chalice lives in a battle with no lives** (code). `src/sim/run.ts` `livesMax`. A quest battle whose paper says "No lives"
   (`rules.noHearts`: the Mythic trials) spends its ten as it begins; the Chalice's lives came on top, so
   the battle had 1, 2, 2, 3, 3 lives. Now none. The Phoenix Feather still raises its one there, as it spends no life.
4. **Shards past a relic's last rank say the crowns they came as** (words). `src/sim/keptCollection.ts` (`shardsPeek`, `overWords`,
   `overWarning`), `src/sim/armyStars.ts` (`relicLoot`), `src/sim/runGear.ts` (`FoundHome.relics.crowns`), `src/foundRow.ts`,
   `src/stallView.ts`, `src/relicAltar.ts`.
   - Before: the crowns were paid and nothing said so. A chest's line read "8 relic shards · Blooded Whetstone", the run's Found row
     the same, the altar's card "×2", and Hester's sheet "You hold it at Rank V." with a Buy button under it.
   - After: "... (past its highest rank: 480 crowns instead)" on the chest's line (its peek and its open the same) and the Found
     row; "+50 crowns" on the altar's card; "It is at its highest rank: these shards would come to 75 crowns instead." on the
     stall's and the caravan's sheet. No amount changed.
5. **A Long Road stretch's last boss drops its runes** (code). `src/sim/run.ts` `finish`. NO-LAST-RUNES lets a run's last wave's
   runes go "for none could be worn after it". A stretch's tenth wave counted as a last wave, but the warband walks on past the
   waystone with its runes (`walkOn`), so each stretch lost its last boss's two. Now they drop; an army's last wave, the daily's
   tenth and a quest battle's last still drop none. This is two more level I runes a stretch (about 10 becomes 12). The road's own
   measure (`tools/long-road/reach.mjs`) cannot see it: its bot wears no runes (`autoRound(run, meta, false)`), and its table is the
   same before and after. A scratch copy that does wear them, 4 saves a cell, moved both ways inside its own spread (level 30, no
   castle: 114 to 121.5; level 40, half castle: 164 to 139), so no shift could be told from the noise. If the director would rather
   not move the road at all, the one line goes back and the test's last block with it.

No recorded fight moves: fixes 1, 2 and 4 are words, 3 touches only no-lives quest battles with the Chalice set, 5 only what a won
road wave puts in the bag.

## For the owner, as found in round one (1 to 5 are settled: see "Round two" below)

1. **The Scout's Ledger and the Codex of Weakness do nothing in the daily and in a quest battle.** Only an army run and the Long
   Road have an army's weakness (`Battle.foeArmy`); measured, every blow there is the same with either relic set.
   - A: leave it, and have the War Council dim the two relics (or say "no weakness here") when the fight ahead has none.
   - B: give the daily its army of the day's weakness (`dailyArmy`), which is balance.
   - Recommend A: a note costs nothing and stops a wasted socket.
2. **Three runes stand still at the top, at a stat's cap.** Hawk IV and V both give +60% crit (uncapped: 66 and 96), Wellspring IV
   and V both mend 3% a second (4.4 and 6.4), Bulwark V's resist is 60 (64). The cards tell the capped number, so they are honest,
   and level V still adds its flourish and a stronger signature. But two Hawk IVs on two heroes are worth more crit than the one
   Hawk V they merge into, and a second Hawk or Wellspring on the same hero adds nothing past the cap.
   - A: leave the caps, and have the rune's card say "at its cap" beside such a number.
   - B: raise the caps a rune can reach (crit 0.6, regen 0.03), or lower the level curve for those two kinds so V lands on the cap.
   - Recommend A now, B when the runes are next balanced.
3. **Attack speed is rounded away by the fight's tenths of a second** (the whole game's rule, seen here through the Gale rune). A
   fighter acts on the first 100 ms step at or after its blow is due, and the remainder is dropped. Measured over 120 s of a real
   fight, time between blows:

   | | no rune | Gale I (+10%) | II (+20%) | III (+35%) | IV (+55%) | V (+80%) |
   | --- | --- | --- | --- | --- | --- | --- |
   | Knight | 1100 ms | 1000 | **1000** | 900 | 800 | 700 |
   | Samurai | 1000 | 900 | **900** | 800 | 700 | 600 |
   | Archer | 1300 | 1200 | 1100 | 1000 | 800 | 700 |

   A knight's Gale II swings exactly as often as its Gale I (104 and 105 blows); Gale III is +22% in the fight for the knight, not
   +35%; Gale V +57%, not +80%. The move speed half of the rune is exact. The same rounding takes a bite out of every other attack
   speed bonus (haste, talents, traits).
   - A: carry the remainder (a blow due at 917 ms after one at 0 lands at 1000, and the next is due at 1834, not 2000). Every
     fighter on both sides gets a little faster and every recorded fight changes, so it needs its own branch and a balance pass.
   - B: leave it and stop promising a share: the card could read "faster blows" with the measured time.
   - Recommend A, as its own piece of work: it is the honest fix, and it is not small.
4. **Arcana's "+15% skill power" is not 15% of anything a player can see.** The rune's `pow` is added to the skill's tune, as a
   talent's is (FIX-RULES 1 rewrote the talents' words for this). So Arcana I makes a hero's named skill hit from 5.5% harder
   (Geomancer) to 357% harder (Samurai Commander); the middle hero gains 32%, the knight 87%, the archer 19.5%; only 5 heroes of
   70 gain the 15% on the card (`powShare(kind, 0.15)`).
   - A: say it per hero on the hero's own rune line ("Arcana rune I (this run): its skill 87% stronger"), as the talents do, and
     keep the rune's own card to "+0.15 skill power".
   - B: make the rune a true share (multiply the tune), which evens it and is balance.
   - Recommend A.
5. **SETTLED (the shop's half of FIX-PAID refuses the sale, "Already at its last rank"; the warning below stays for the sheet).** A relic at its highest rank was still sold, at a loss. Hester's 3 Common shards cost 150 crowns and come to 75; the Legendary
   pair costs 3000 and comes to 800; the caravan's Epic six cost 2600 and come to 900. The sheet now says so (fix 4).
   - A: leave it with the warning.
   - B: when the day's relic is at rank V, draw another of its rarity that is not (the shelf's stream allows it).
   - Recommend B: a shelf slot that can only lose crowns is a trap.
6. Small, noted only. A no-lives quest battle still lets the Phoenix Feather raise one hero (it spends no life). The Phylactery
   makes no shade of the last hero standing (its card does not say). A new rune that is the twin of a rune a hero wears is not merged
   with it when the bag is full (only a twin in the bag is); the lowest in the bag is broken instead.

## What ran, and what did not

Ran, in this worktree:
- `npm test -- fix-paid-relics`: 21 tests pass (about 5 s).
- `npm test -- kept relic rune road quest lives stall chest stars fix-words fix-rules trader altar found reliquary castle-gates daily`:
  every test in the files those words match passes (the count is in the hand-over report).
- `npm run typecheck`: clean. `npm run web`: built.
- Eight mutations of the game's code, each caught by the new tests and put back: the card's rounding restored; the Signet at nine
  tenths; one rune level at 95%; the road's fix removed; the no-lives fix removed; the over-rank crowns unpaid; the Bell ignored on a
  rise; the Loupe ignored in a quest battle. (A ninth, a lower mending cap, is not caught and should not be: it moves the card and the
  fight together.)
- `node tools/long-road/reach.mjs --levels 10,20,30,40 --castles none,half --saves 4 --tries 3` before and after fix 5 (the same
  table), and a scratch copy of it with runes worn at levels 20, 30, 40 (see fix 5).
- Scratch probes under the session's scratchpad (not in the repo): each relic rank and rune level printed in each mode; the Gale
  table above; `powShare` over the 70 heroes.
- The altar's card with "+800 crowns" on it, in a static page built from the game's own CSS at body widths for 360, 393 and 412: one
  line, inside its card.

Did not run or check:
- The full `npm test`, and any balance sweep beyond the two small reach runs.
- The changed words on the live page in a browser (no browser driver in this container): the chest's longer line, the Found row,
  Hester's sheet and the altar's card were not seen at the three phone sizes on the real screens.
- The page's hand-over of the relics to a run (`startRun` in `main.ts`, which calls `loadoutOf`): the tests call `loadoutOf` and put
  its answer on the run themselves.
- The Warchief's Muster (it takes the relics as the other modes do, by the same `startStage`) and a duel's ring (it keeps the run's
  relics, with no lives, so the Lantern never lights there): neither was measured.
- The relics in waves past the first, or with more than one set at a time (the old tests cover a few pairs).
- Each signature's and flourish's own effect in a fight (only that its strength rises with the level and that it is on the hero).
- Runes sold or tempered at road events (`RUN_EVENTS` is off).

## Round two: the director's decisions, built

| Item | What was done | Measured |
| --- | --- | --- |
| Attack speed lost to the tenth of a second (open 3) | `BLOW_EVEN` in `battle.ts`: for a hero with a rune or a Boon that changes its blows (the Loupe's share with the rune), the blow is what it takes on the tick without them, less their share, and the wait left over is owed to its next blow. Any other fighter is untouched | table below |
| Hawk and Wellspring IV and V the same (open 2) | `runeGives`: a number that met its cap early climbs in even steps, V at the cap. Hawk 12, 24, 36, 48, 60% (it was 12, 24, 42, 60, 60). Wellspring 0.6, 1.2, 1.8, 2.4, 3% a second (it was 0.8, 1.6, 2.8, 3, 3) | every number of every kind rises at every level |
| Arcana (open 4) | `ARCANA_SHARE`: multiplied, so +15% is 15% of the skill, its tune and the talents in it | exactly the card's share for all 70 heroes, every skill, every level |
| The Scout's Ledger and the Codex of Weakness (open 1) | their cards begin "In army runs and on the Long Road" | every rank |

A knight's blows over two minutes, faster by (the card; as it was; counted evenly):

| Gale | I | II | III | IV | V |
| --- | --- | --- | --- | --- | --- |
| Card | 10% | 20% | 35% | 55% | 80% |
| As it was | 10.0% | 10.0% | 22.2% | 37.5% | 57% |
| Evenly | 10.0% | 19.9% | 34.9% | 54.8% | within 1.2 points, by the test |

Boons on the knight, as it was to evenly: Hourglass 10.0 to 11.0 (card 11), Swift Boots 10.0 to 13.0 (13), Storm Ring 10.0 to 18.0 (18),
Thunder Horn 0.0 to 6.0 (6), Iron Shield -8.3 to -4.1 (-4), Granite Heart -8.3 to -3.0 (-3). No kept relic quickens blows of its own.

- **Middle Wellsprings and Hawks are weaker than they were** (Wellspring I 0.8 to 0.6%, III 2.8 to 1.8%; Hawk III 42 to 36%, IV 60 to 48%):
  even steps below a cap that does not move can only come from there.
- **Recorded fights**: Arcana's change moves the recorded `daily`, whose player wears one. The three recorded-fight tests switch
  `ARCANA_SHARE` and `BLOW_EVEN` off beside their other switches; nothing was recorded again.
- A test in this area hurt its hero to 1% of a made-up health, so a burn ended the measure early; it starts at half health now.
- Held by `test/fix-paid-relics-2.test.ts`. The talents' own `pow` was measured only: `fix-paid-pow-table.md`.
