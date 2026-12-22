# Handoff: FIX-PAID (branch `claude/fix-paid`)

**Last safe head: `883d7dbc`** (on rel-796). Everything after it is marked WIP and must not be merged: the relics round-two merge commit
(one test fails) and this handoff. The director has `ac347135` going into 0.798.0; `883d7dbc` adds the shop and Eidolon decisions on top.

## Done, at the safe head

- First pass, all eight areas. Notes: `docs/notes/fix-paid-{castle,king,heroes,hall,relics,eidolons,shop}.md`; tests `test/fix-paid*.test.ts`.
- The director's decisions for the king, the heroes, the Lodge and castle, and `docs/notes/fix-paid-moves.md` (`MOVE_EVEN`, built, OFF).
- New since `ac347135`: Vaelkhar's full hoard lengthens his chains (750 to 1,125 ms on a mid-boss); the chest cards say their relic shards
  and book; the Relic Altar warns before a raven once every relic is full; a half-done purchase is looked for as the Shop loads its prices;
  the owner's sandbox-purchase check is a numbered step in `docs/notes/store-readiness.md`; the pity is measured
  (`fix-paid-shop.md`, "The pity, measured for the owner"). The draw itself is unchanged. The owner decides the pity.
  Ran at this head: typecheck, `npm run web`, 236 tests (shop, store, iap, eidolon, new-lines, two of the recorded-fight files).
  **The director has not been sent these results in detail, only the heads.** Report the pity table to them.

## Half done: relics and runes round two (the WIP commit)

The worker was stopped mid-task. Files: `src/sim/{battle,abilities,equipment,runGear,runes,keptRelics,talents}.ts`, `test/{runes,fix-paid-relics}.test.ts`.

1. **Attack speed** (`BLOW_EVEN` in `battle.ts`, built, OFF; `paidQuick`, `Unit.blowOwed`, `EquipStats.runeQuick`). With it on the numbers
   below are right. Left: tests, the note, the sweep, then on. It has no test yet. No kept relic quickens blows by itself: the Loupe does so through
   the runes. Mistake to avoid: `relicSpeed` and the Boons' `team.speed` also quicken steps; that part is `MOVE_EVEN`'s.
2. **Hawk and Wellspring** (`runeGives` in `runes.ts`): even steps to the cap, V at the cap; the card and the fight read the same function.
   **One test fails**: `fix-paid-relics` "runes: and in the daily, on the Long Road and in a quest battle": "quest wellspring 1 mending a second:
   the fight gives 0.003, the card says 0.006". Not looked into: find out whether the quest battle halves mending by its own rule or the
   fight misses the new number. Also left: a test that no level of any kind equals the one below, and the Loupe's "up to each number's cap" again.
3. **Arcana** (`ARCANA_SHARE` in `abilities.ts`, built, OFF; `tal.runePow`). By the worker's comment, turning it on moves the recorded `daily`
   fight, whose player wears an Arcana rune; I have not confirmed that. The director wants a real 15%, so the way through is to pin the switch off in the
   recorded-fight tests beside the others and turn it on, telling the director. Left: that, a test for all 70 heroes, and two comments in
   `powered` that say the same thing twice.
4. **Talents' `pow` table**: not started. All 70 heroes, what each "+N% skill power" line really gives, worst ten first, into
   `docs/notes/fix-paid-pow-table.md`. Change nothing there.
5. The Scout's Ledger's and the Codex of Weakness's cards say "In army runs and on the Long Road": done, untested.

## Left, in order

1. Merge `origin/claude/rel-797` (then later rel branches; not `main`). It mends the Treasury tip in `docs/lines/new-lines.json`, as this
   branch did, and changes the keep card's note, so expect a small clash.
2. Finish the relics work above.
3. **The joint sweep** of `MOVE_EVEN` and `BLOW_EVEN`: `npm run balance` with both off, each alone, both on, same seeds; every army at Normal, Hard and Elite
   at the levels in `docs/notes/difficulty.md`; plus `hero-balance*`. Both on, in a commit of its own, only if no army and tier moves more than 3
   points beyond the noise and no hero leaves its band. Otherwise leave both off and send the table. Do not tune to fit. `tools/balance.ts` has no flag for
   the switches yet (`reach.mjs` has `--move-even`).
4. The win rate with and without a Gale III on two heroes: the lift, told to the director (first look below).
5. **Phone looks** at 393x852 and 360x780: the keep card and a building's card above all, the Daily's card (one row more), the hero sheet's Level 5 lines,
   the king's "Respec" and "Point back", Hester's "Already at its last rank", the relic cards, the Found row, the live XP note. The chest cards and the
   Altar have been looked at. `tools/keep-map/shots.mjs` shows how to seed a save and open the Castle.
6. `docs/notes/fix-paid.md`: one table of every promise, what was fixed, the owner's options. The mentor table with its "upper bound" caveat is
   in the reports; check it is in `fix-paid-hall.md`.
7. CLAUDE.md's Layout has no entry for `src/sim/fightPay.ts`, `MOVE_EVEN` or `tools/fix-paid/`.

## The director's decisions that still bind

- The mentor's perk stays on the Long Road, the road's curve alone. The wolves stay in Gilded Bones. The Knight's and Shambler's small lifts are fine.
  The road's last boss of a stretch keeps its two runes.
- Attack speed is evened only for a hero with a rune, kept relic or Boon that changes it; everyone else plays as before, so recorded fights stay still.
- The keep card keeps only the rank's sentence; its section heading says "every run but the Daily".
- Leave alone: small-blow rounding, the ward passives' reach, levels 16 and 20, the Watchtower with Far Sight, Last Rites, the Phoenix Feather in a "No lives"
  battle, a full bag with a worn twin, Vaelkhar's "fifth harder", Gorm's one in six, the riders' times, Horn-deaf, the store's clock.
- Never a purchase or a store call. Run `new-lines` with every batch: a change of words must reach `docs/lines/new-lines.json`.

## Measurements not written down elsewhere

`BLOW_EVEN`, faster blows for a knight in a long fight (card, off, on):

| Gale | I | II | III | IV |
| --- | --- | --- | --- | --- |
| Card | 10% | 20% | 35% | 55% |
| Off | 10.0% | 10.0% | 22.2% | 37.5% |
| On | 10.0% | 19.9% | 34.9% | 54.8% |

The samurai, kunoichi, archer and wizard are within 0.2 points of the card with it on (levels I to IV; read level V from the tool). Off, some gain too much:
the kunoichi's I gives 20%, the archer's IV 62.5%. Boons, knight, off to on: Hourglass 10.0 to 11.0 (card 11), Swift Boots 10.0 to 13.0 (13), Storm Ring 10.0 to
18.0 (18), Thunder Horn 0.0 to 6.0 (6), Iron Shield -8.3 to -4.1 (-4), Granite Heart -8.3 to -3.0 (-3).

Gale III on the knight and archer, 60 fights a cell, foes x6: no rune 24 won, Gale with the switch off 22, on 24 (mean fight 27.7, 27.2, 26.5 s). At x3
all are won. Far too few fights to call a lift either way.

## Tools

- `node tools/fix-paid/moves.mjs [--even]`: the steps each move-speed source gains, over 70 heroes.
- `node tools/long-road/reach.mjs --levels 40,60 --castles half --saves 14 [--mentor atk|hp|shield] [--move-even]`.
- The scratch measures, saved beside this file: `node docs/samples/handoff/fix-paid/run.mjs relics2/gale` (also `relics2/boons`, `relics2/win <fights>
  <foe strengths> <heroes> <rune level>`, `castle/stable`, `king/bones`, `king/third`, `shop/measure`, `shop2/pity`). The first three and
  `castle/stable` were run from here; the rest only bundle.

## Traps

- Fighters act on a 100 ms tick, so any few-per-cent change of a time is lost or doubled. Measure over a long fight, never one step or blow.
- `STABLE_EVEN` is on, so `castle/stable`'s "no faster" counts (first step only) look bad; `test/fix-paid-castle.test.ts` walks 150 steps and is the true measure.
- Two builders fixed the same thing twice (selling a full relic: one warned, one refused; the refusal stands). Look for that in merges.
- `git merge` of an agent's branch does not mean its work was reviewed: read the diff, as `settleRun` after a raven was found that way.
- The commit that carries the shop note says the pity was "not yet measured". That is wrong: the table is complete.
