# FIX-PAID: chests, the Rookery, the shops and the store's purchases

What a player pays for at the chest shop, Hester's Stall, the caravan, the Rookery, the Relic Altar and (in the Play build) the Shop,
held against what arrives. Every buy and draw below was run through the sim's own function on a real save and the purse read before
and after. Tests: `test/fix-paid-shop.test.ts` (16) and `test/fix-paid-store.test.ts` (10). Round two's work is marked so below.

## 1. Every promise checked

| Thing | Cost | The words | What the code does | Holds? |
| --- | --- | --- | --- | --- |
| Bronze, silver, gold chest (`chestShop.ts`) | 600 / 2,400 / 9,000 crowns, +60% of that for each hero owned past three (`shopPrice`) | "1 raven" / "3 ravens" / "6 ravens", its tome line, "N of M left today" | `buyChest` takes exactly `shopPrice`, adds exactly the ravens, the tomes and book its opening lists, and a bundle of relic shards (15 crowns a shard before the Reliquary stands). The peek is the buy. Stock 3 / 1 / 1 a day; a refusal changes nothing; a reload does not restock | yes |
| A chest's chances | | Odds sheet: extra small tome 30%, medium 40%, large 25%, Rare book 5% / 15% | measured, 333,334 chests each: 30.05%, 39.96%, 25.01%, 5.01%, 15.09% | yes |
| A chest's relic shards | | **nothing said anywhere** (not on the card, not on the odds sheet) | every chest holds 3 / 5 / 8 shards of one relic, its rarity drawn: bronze Common 70 Rare 30; silver Rare 70 Epic 25 Legendary 5; gold Rare 50 Epic 40 Legendary 10. Measured: 70.06 / 29.94; 70.06 / 24.98 / 4.97; 50.12 / 39.91 / 9.97 | **no: fixed (the sheet lists them; round two: the card says its count and the book)** |
| A raven (`pullOnce`) | 1 raven; ten for ten | "One raven in 100 is a lucky one: a whole hero you do not have"; the odds sheet's row for every hero | one reply every time, never nothing. Lucky measured 1.0065%, 0.9955%, 0.9957%, 1.0034%, 1.0278% over five kinds of save, a million ravens each; each of 55 heroes stated 1.800%, measured 1.764% to 1.841%; no outcome the sheet does not list | yes |
| A guided new save's first ravens | | the Rookery: "each raven brings a new hero until you have 6"; the odds sheet: "a lucky raven 1%" | every raven is a whole hero until six are owned | **no: fixed (the sheet says so)** |
| The pity | | "Nearest: X 3/9 · its pleas are sure within N ravens" | after `pityAt` ravens with no plea from *any* hero not owned, the next flies to the nearest. Exact at N at every roster size, kept by a save and a load. But a plea from another hero starts the count again, so the nearest hero's plea did not come within N in 7,847 of 13,978 readings (56%) over 3,000 new saves' first sixty ravens | **no: fixed (the words)** |
| Every hero owned | | "You have every hero you can recruit" | each raven a renewed oath, the lucky one ten; a hero with nothing left to earn pays 40 crowns an oath instead (400 for a lucky one). A million ravens on one save: none gave nothing | yes; **the words added** |
| Lucky raven at the cap | | "Lucky! A great store of renewed oaths" | 400 crowns | **no: fixed (the words)** |
| Relic Altar (`altarPull`) | 1 raven | "2 shards a raven · Common 55%, Rare 30%, Epic 12%, Legendary 3% · every 30th pull a Legendary's", "A Legendary's shards in N pulls at most" | a million pulls: 2 shards each; of the 966,667 ordinary pulls 54.96 / 29.92 / 12.10 / 3.01% (three more seeds: 55.00 / 30.00 / 11.97 / 3.03, 55.02 / 29.98 / 12.00 / 3.00, 55.01 / 29.96 / 12.01 / 3.02); every 30th a Legendary, none misplaced; the count kept by a save and a load | yes |
| Hester's books, tomes, remedies, relic bundles (`buyWare`) | the tag's price | the ware's name and count | 14 days at each of the three standings, 200-odd wares: the tag's price off, exactly one copy / tome / remedy or the bundle's shards on, nothing else moved, the crowns counted to her standing, no more than its copies, a higher standing's ware refused | yes |
| The caravan (`buyFromTrader`) | the tag's price | "Oathgold ×6", a Rare book, an Epic relic ×6 | eight weeks: the same; one of each a visit; nothing on a day he is away | yes |
| Shards of a relic at its last rank | 150 to 3,000 crowns | "Epic relic · 3 shards ... You hold it at V." | the shards all came back as crowns: 75 for 150, 180 for 400, 450 for 1,200, 800 for 3,000, 900 for the caravan's 2,600 | **no: fixed (the buy is refused)** |
| The passing cart (`market.ts`) | run gold | | off (`RUN_EVENTS`); read, not run | not checked |
| Shop: 17 products (`iapRules.ts`) | the store's local price | the card's lines (`contentsOf`), "+N% more", "more for less" | each grant adds exactly its card's ravens, crowns and tomes and nothing else; "+N%" is the pack's real bonus over the smallest; the starter and both bundles are worth more than their price at the single packs' rates; a look gives no ravens or crowns | yes |
| A purchase, once | | | one grant per transaction id; a second callback, Restore and later starts grant nothing; three buys of a consumable are three grants; a product sold once shows as owned | yes |
| A purchase paid, the app closed before the grant | | "A purchase from before has arrived" | granted at the next start, once, **if** the save's record of the store was already on disk. On a save's first visit to the Shop it was not | **no: fixed** |
| The Relic Altar, every relic at its last rank | 1 raven | *(was nothing; round two)* "Every relic is at its last rank: a raven here now pays crowns instead, about 146 a pull." | 60,000 pulls on such a save: crowns alone, 146.1 a pull measured against 146.05 worked out (`altarSpentCrowns`); no relic moved | **no: fixed (words, round two)** |
| A purchase left half done, the start offline | | "A purchase from before has arrived" | *(round two)* looked for as the Shop loads its prices too, once, never while a purchase is being made | **no: fixed (round two)** |
| One purchase under two ids | | | the purchase is granted under the id the store returns; the next start reads the account's record and grants every entry it has not seen | **at risk: guarded; the owner's sandbox check is step 11 of `store-readiness.md`** |

### The chances, stated and measured

One process, the game's own functions, the save's own streams. `pullOnce`: a million ravens on each of five fixed saves (the stream
stepped), and a million in a row on one save. `buyChest`: a million chests. `altarPull`: a million pulls, and three more million on other
seeds.

| Draw | Outcome | Stated | Measured | Sample |
| --- | --- | --- | --- | --- |
| Raven, new save | lucky (whole hero) | 1% | 1.0065% | 1,000,000 |
| | each of 55 heroes, one reply | 1.8% | 1.771% to 1.827% | |
| Raven, 30 heroes | lucky | 1% | 0.9955% | 1,000,000 |
| Raven, every hero | lucky (10 oaths) | 1% | 0.9957% | 1,000,000 |
| Raven, pity due | the nearest hero | 99% | 98.9966% | 1,000,000 |
| Raven, old save with the earned heroes | lucky | 1% | 1.0278% | 1,000,000 |
| Raven, one save in a row | lucky | 1% | 1.0152% | 1,000,000 |
| Bronze chest | a second small tome | 30% | 30.0536% | 333,334 |
| | relic Common / Rare | 70 / 30% (now stated) | 70.0583 / 29.9417% | |
| Silver chest | a medium tome | 40% | 39.9575% | 333,334 |
| | a Rare book | 5% | 5.0112% | |
| | relic Rare / Epic / Legendary | 70 / 25 / 5% (now stated) | 70.0583 / 24.9759 / 4.9659% | |
| Gold chest | a large tome | 25% | 25.0085% | 333,334 |
| | a Rare book | 15% | 15.0852% | |
| | relic Rare / Epic / Legendary | 50 / 40 / 10% (now stated) | 50.1209 / 39.9101 / 9.9690% | |
| Relic Altar | Common / Rare / Epic / Legendary | 55 / 30 / 12 / 3% | 54.9595 / 29.9230 / 12.1035 / 3.0140% | 966,667 |
| | every 30th a Legendary | sure | 33,333 of 33,333, none misplaced | |

The worst miss in all of it is the altar's Epic on that one seed (3.1 standard deviations); the three other seeds are 11.97, 12.00 and
12.01%, so it is chance, not a lean.

### Where the odds are shown (Google Play's rule)

Ravens are sold for money; crowns are sold for money. So these draws can be bought:

| Draw | Bought with | Odds shown? |
| --- | --- | --- |
| A raven sent from the Rookery | ravens | Yes: the **Odds** button in the Rookery, every hero and outcome, worked out from the draw's own functions; the Shop's foot points to it |
| A chest of the chest shop | crowns | Yes, on the same sheet. Its relic shards and their rarities were **missing** and are there now |
| A pull at the Relic Altar | ravens | Yes, on the altar's own card (the rarities and the thirtieth pull). It is not on the Rookery's sheet, and the card does not say that the relics of a rarity are equally likely (they are) |
| Everything in the Shop itself | money | fixed contents, and the Shop says so |

Hester's shelves and the caravan are not draws: the ware is seen before it is bought.

## 2. What was fixed

| File | Before | After |
| --- | --- | --- |
| `src/summonOdds.ts` `pityLine` (moved from `gacha.ts`, which still exports it) | "Nearest: X 3/9 · its pleas are sure within N ravens" | "Nearest: X 3/9 · a new plea is sure within N ravens, from this hero if no other sends one first". With every hero owned: "... · each raven now brings a renewed oath, or 40 crowns from a hero with nothing left to earn" |
| `src/summonOdds.ts` `chestOdds`, `CHEST_RELIC_WORDS`; `src/oddsView.ts` | the chest tables had no relic shards | each chest: "N relic shards of one relic 100%", "that relic Rare 70%" and so on, from `CHEST_BUNDLES`; a note under them (equal within a rarity, the Reliquary's extra shards, 15 crowns a shard before it stands, crowns past the last rank) |
| `src/summonOdds.ts` `stoneOdds`, `luckyWords` | a guided new save's sheet said "a lucky raven 1%" | "A whole new hero 100%", and why, until it owns six |
| `src/summonOdds.ts` `CAP_WORDS`; `src/oddsView.ts` | nothing said of the cap | "A hero whose ranks and awakenings are all earned sends 40 crowns in tribute in place of each renewed oath (a lucky raven's 10 renewed oaths: 400 crowns)." |
| `src/gacha.ts` the single draw's summary | "Lucky! A great store of renewed oaths" when it was crowns | "Lucky! A great tribute for your kingdom" |
| `src/sim/keptCollection.ts` `relicFull`; `stall.ts` `whyNotBuy`; `traders.ts` `whyNotBuyFrom` | a bundle of a relic at its last rank could be bought | refused: "Already at its last rank" (a relic one rank short is still sold) |
| `src/iapRules.ts` `meetStore`; `src/iapView.ts` | the save's record of the store (`purchases.since`) began in memory and was first saved with a grant | saved the moment it begins: at the start, as the Shop opens, and before a purchase |
| `src/iapRules.ts` `grantBought`; `src/iapView.ts` `buy` | a purchase granted by the id the store returned | granted by the account's record when that holds it (the same id, or the same product within two minutes under another id), the returned id marked beside it; else by the returned id, as before |
| *Round two (3.3 B).* `src/summonOdds.ts` `chestCardLine`; `src/shopView.ts` | a chest's card: its ravens, its tomes, "N of M left today" | a fourth line, this save's own: "3 relic shards", "5 relic shards, perhaps a Rare skill book", "8 relic shards, perhaps a Rare skill book" (more by the Reliquary's level: 5, 7 and 10 at level 5); before the Reliquary stands, the crowns they are paid as: "45 crowns", "75 crowns, perhaps a Rare skill book", "120 crowns, perhaps a Rare skill book". From `CHEST_BUNDLES`, `reliquaryShards`, `RELIC_SWAP_CROWNS` and `CHEST_BOOK_ODDS`; the test opens 300 chests of each kind at each Reliquary level and holds every one to its card |
| *Round two (3.4 A).* `src/sim/keptCollection.ts` `altarSpent`, `altarSpentCrowns`, `altarSpentLine`; `src/relicAltar.ts` | with every relic at its last rank the altar took a raven and paid crowns without a word beforehand | the altar's card says, above its odds and before the Pull button: "Every relic is at its last rank: a raven here now pays crowns instead, about 146 a pull." The 146 is worked out from `ALTAR_ODDS`, `OVER_CROWNS`, `ALTAR_SHARDS` and `ALTAR_PITY` (146.05); measured 146.1 over 60,000 pulls. One relic a rank short: no line |
| *Round two (3.6 A).* `src/iapRules.ts` `lookForMissed`; `src/iapView.ts` `load`, `lookBack`, `buy` | a purchase left half done was looked for at the start and on Restore only | also as the Shop loads its prices (one more call to the store, after the prices are shown). An answer that a new purchase overtook is thrown away (`buys`, `busy`): that purchase's own grant reads a fresher record |

No recorded fight is touched: nothing here is read in a battle.

**Round two, why the overtaken look is dropped.** If the store names a purchase by two ids (3.1), a look that came back just after a new
purchase would grant it under the record's id, and the purchase's own answer would then grant it again under the order's id. So the look
counts the purchases begun when it was sent, and grants nothing if one has begun since. The test plays exactly that, with a store of one
id and a store of two, and the purchase is granted once in both.

**The lost purchase, step by step.** A new save opens the Shop for the first time while it was offline at the start (or before any save
had been written since the start). `purchases.since` is set in memory. The player pays; the app is killed before the answer. Next start:
the save has no record, so `since` becomes *now*, later than the payment, and `recoverMissed` passes the purchase over as an older
save's. It was never granted. The test builds exactly this and shows the old order losing it and the new one granting it.

## 3. Options for the owner

**3.1 Does the store name one purchase by two ids? (the Play build; I could not check it)** *Round two: the owner's check is written as
step 11 of `docs/notes/store-readiness.md` (and section 7, item 10 there): what to buy, what to do, what a pass and a fail look like.*
The page granted a purchase under the id on the purchase it was handed; each later start grants every entry of the account's record
whose id it has not seen. If the two ids differ for one purchase (the order's id on the purchase, the store's own in the record, which
is how I understand this plugin's Android side to work, but I have not seen it run and did not call it), every consumable would be
granted again at the next start. `grantBought` now closes that when the record returned with the purchase holds it. What stays open:
two ids **and** a record that comes back without the new purchase; then the next start cannot tell it from one left half done and
grants it again (the test states this case as it is).
- A: one sandbox purchase in the closed test, then start the app again: if the ravens arrive twice, the ids differ. Ten minutes, certain.
- B: change nothing more and trust the guard.
- Recommend A before the Shop is switched on. If they differ and the record can lag, the sure cure is to grant only from the record.

**3.2 The pity is almost never reached.** *Round two: measured for the owner, below; nothing changed.*
Over 400 saves played to a full roster (1,475,622 ravens) the pity's own raven flew once. Any plea from any hero not owned starts the
count again, and until the last few heroes almost every raven is such a plea; with one hero left the wait is 309 ravens against a chance
of 1.8% a raven. A full roster took a median of 3,672 ravens (2,145 to 5,104).
- A: leave it; the line now says what is true.
- B: count the wait per hero begun, or shorten `PITY_GROW` (6 a hero). This moves the pace of collecting.
- Recommend A now, and B as its own measured change if the late game feels slow.

**3.3 (built in round two: B.)** The chest shop's card still said "Chests hold ravens and XP tomes".**
True, but it leaves out the relic shards every chest holds and the book a silver or gold one may. The player is given more than told.
- A: leave the card, as FIX-WORDS did; the odds sheet now has it all.
- B: a fourth line on each card ("3 relic shards", "5 relic shards, perhaps a Rare book").
- Recommend B when the cards are next laid out; it needs the three phone sizes looked at.

**3.4 (built in round two: A.) The Relic Altar with every relic at its last rank** still takes a raven and pays crowns (146 a pull over the million measured, the
thirtieth pulls included). Nothing is lost, but the altar does not say so beforehand.
- A: a line on the altar once every relic is full. B: leave it.
- Recommend A (words only).

**3.5 The store's clock against the phone's.** `since` is the phone's clock; a purchase's time is the store's. A phone whose clock
runs ahead, a first purchase within that many minutes of the save's first meeting with the store, and a kill before the grant: passed
over. Allowing a margin would let "buy, Start over, start again" be paid twice within the margin.
- A: leave it. B: a margin of a few minutes.
- Recommend A.

**3.6 (built in round two: A.)** A purchase left half done arrived at the next start, or on Restore; not when the Shop is merely opened.** A player who was
offline at the start waits for a restart.
- A: also look as the Shop loads its prices (one more call to the store). B: leave it.
- Recommend A, small.

## The pity, measured for the owner

Nothing in the game was changed for this. The same 400 saves as round one (new saves, seeds 900 to 1299, each sending ravens until every
one of the 55 heroes is owned), the game's own `pullOnce`; only the save's count of dry ravens was set before each raven, so that the
pity's raven flew exactly when the rule under test said it was due. Run through that hook, today's rule gives round one's numbers to the
raven (1,475,622 ravens, the pity once), which is the check that the hook changes nothing else.

- **Today's rule**: the count is of ravens with no plea from *any* hero not owned, and any such plea starts it again.
- **Nearest alone**: the count is of ravens with no plea from the hero nearest to answering (the one the Rookery's line names; one of
  those tied for nearest counts), and no other hero's plea starts it again.
- The wait is `3 + PITY_GROW x (heroes owned - 3)` ravens: at `PITY_GROW` 6 it is 309 with one hero left; at 3 it is 156.

| | Today's rule, 6 (the game) | Nearest alone, 6 | Today's rule, 3 | Nearest alone, 3 |
| --- | --- | --- | --- | --- |
| The pity's raven flew (of about 1.47 million) | 1 | 379 | 15 | 5,493 |
| Ravens to a full roster, median | 3,672 | 3,681 | 3,672 | 3,649 |
| Ravens to a full roster, shortest to longest | 2,145 to 5,104 | 2,145 to 4,989 | 2,145 to 5,104 | 2,145 to 4,809 |
| Longest run with no plea from the nearest hero: a typical save | 143 | 139 | 143 | 122 |
| The same, the worst of the 400 saves | 334 | 284 | 334 | 155 |
| Longest run with no new plea from any hero, the worst save | 237 | 237 | 155 | 155 |
| THREE left: ravens until the next hero joins, median / longest | 76 / 752 | 70 / 752 | 76 / 752 | 67 / 677 |
| THREE left: longest run with no plea from the nearest | 286 | 274 | 286 | 150 |
| TWO left: ravens until the next hero joins, median / longest | 71 / 691 | 76 / 691 | 71 / 691 | 75 / 601 |
| TWO left: longest run with no plea from the nearest | 280 | 280 | 280 | 152 |
| ONE left: ravens until the last hero joins, median / longest | 73 / 711 | 71 / 518 | 73 / 711 | 71 / 691 |
| ONE left: longest run with no plea from the last hero | 237 | 237 | 155 | 155 |

What it says:

1. **Neither change moves the pace of collecting.** The median to a full roster stays within 1% (3,672, 3,681, 3,649); the longest
   save shortens by 2% (nearest alone, 6) or 6% (nearest alone, 3). The differences in the "until the next hero joins" rows are the
   chance of 400 saves, not the rule (518 beside 691 for the last hero is two different unlucky saves).
2. **Why: late heroes come by the lucky raven, not by pleas.** A hero needs 2 pleas at five owned, 17 at twenty, 59 at forty and 100
   for the last, and a raven reaches a given hero once in 55. The lucky raven (1 in 100) brings a whole hero. Over the 400 saves,
   14,610 heroes joined by a lucky raven and 6,190 by pleas; from forty heroes owned on, 5,946 by luck and 54 by pleas. One sure plea
   every 156 or 309 ravens is one hundredth of the last hero, so the pity cannot shorten the last heroes' wait whatever its count.
   That wait is about 70 ravens at the median and 500 to 750 at the worst, under every rule here, and it is the lucky raven's.
3. **What "nearest alone" does change** is the promise: the Rookery's line could say "its plea is sure within N ravens" and be true.
   At 6 the longest run a player would watch the named hero send nothing falls from 334 to 284 ravens, at 3 to 155.
4. **Why 3 as the shorter value.** A raven reaches one given hero once in 55 on average. At 6 the wait passes 55 ravens from twelve
   heroes owned and is 309 at the end, five and a half times the usual gap, so it would still fire for one late gap in 250. At 3 it is
   156 at the end, under three times the usual gap, which fires for about one late gap in 17: often enough to be met, rare enough
   that the even draw still does nearly all the work. Lower than that (1 or 2) and most late pleas would be the pity's.

So: if the owner wants the line's promise kept for the named hero, "nearest alone" does that at either value and costs the pace
nothing measurable. If the owner wants the last heroes to come sooner, the pity is not the lever at any setting; the lucky raven's 1 in
100 or the 100 pleas the last hero needs are.

## 4. What ran, and what did not

Ran:
- Two throwaway scripts (one process each, about 47 s and 17 s): the million-draw tables above, the old line's 56%, the pity over 400 full rosters.
- `npm test -- books castle-shop chest-extras hero-shards iap kept-relics loose-ends ravens stall summon-odds traders store-kit store-ready fix-paid-shop fix-paid-store first-hour-2 first-hour-3 castle-gates ui-standard`: 218 tests, 218 pass.
- `npm run typecheck`: clean. `npm run web`: built.
- The odds sheet and the Rookery's line looked at on 393x852, 360x780 and 412x915 (a throwaway script on the web build): the sheet no wider than its body, the line two lines at each size, no page error.

Round two ran:
- `npm test -- fix-paid-shop fix-paid-store` (16 and 10 pass), then the wider set named in the report; `npm run typecheck`; `npm run web`.
- The pity's table: one throwaway script, one process, 70 s (five rule and value pairs over the 400 saves), and a second of 15 s for
  how the heroes joined. Neither is in the repo.
- The chest cards and the Relic Altar looked at on 393x852, 360x780 and 412x915 (a throwaway script on the web build, a save with the
  Reliquary at level 5 and one with none): the new line is one line at every size on all three cards, no card or page wider than the
  screen; each card is 17 px taller, and the Chests tab scrolled already. The altar's line is two lines at each size, the card does
  not scroll. No page error.
- Round two did not run: any purchase, store or network call (the Shop's part is the test's own stores); the Shop's page itself (its
  new look-back was read and unit-tested, not seen running: only the Play build with a key has a Shop).

Did not run (round one):
- No purchase, no store, no network: the Shop's part is by reading and by tests with stores written in the test file.
- `node build.mjs --store play` was read, not built.
- The full test suite, and any balance sweep.
- Not looked at on a phone: the stall's "Already at its last rank" (it uses the place "Sold out" does), a guided new save's odds sheet, the lucky summary's new words.
- The passing cart is off and was only read.
