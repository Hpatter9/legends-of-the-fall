# traits4: stopped at hand-over (state as of the stop)

## 1. Measurements so far

All nine GAMES=600 jobs ran to the end (none cut short; no measuring process is left running: `pgrep` shows none).

How it was run (4 cores, one process per trait, 4 at a time): a scratch copy of the tool with a `PERK_SET` env override, so no src file
was edited:

    S=/tmp/claude-0/s/256838823602/scratchpad/tr
    sed "s#'\.\./\.\./src/#'/home/user/legends-of-the-fall/src/#g; s#'\.\./#'/home/user/legends-of-the-fall/tools/#g" tools/trait-perks/measure.ts > $S/m2.ts
    # + one line after the TRAIT_PERKS import: for each k=v in $PERK_SET, (PERK as Record<string, number>)[k] = Number(v)
    npx esbuild $S/m2.ts --bundle --platform=node --format=cjs --target=es2023 --loader:.png=empty --loader:.webp=empty --outfile=$S/m2.cjs
    cat $S/q5.txt | xargs -P4 -L1 sh -c 'PERK_SET=$1 GAMES=600 node $S/m2.cjs $0'
    # q5.txt: "vampire THRALLS=1", then "<trait> BLEED=0.3333333333333333" (a no-op override = the game as it is) for
    # vampire, guardian, trickster, yokai, holy, mystic, caster, arcanist

Raw output kept at /tmp/claude-0/s/256838823602/scratchpad/tr/r5.txt. Columns: stage, old %, none %, on %, lift, vs old.

GAMES=600, the game as it is:

| Trait | Tier | Stage | Old % | None % | On % | Lift | Vs old |
|---|---|---|---|---|---|---|---|
| Vampire | I Thirst | 7 | 59.0 | 53.7 | 56.7 | +3.0 | -2.3 |
| Vampire | II Swarm | 7 | 69.0 | 64.7 | 86.5 | +21.8 | +17.5 |
| Vampire | III Blood Thralls | 8 | 57.0 | 38.5 | 74.2 | +35.7 | +17.2 |
| Guardian | I Challenge | 8 | 52.8 | 40.7 | 49.2 | +8.5 | -3.7 |
| Guardian | II Aegis | 8 | 67.8 | 44.2 | 66.7 | +22.5 | -1.2 |
| Guardian | III Bastion | 8 | 74.2 | 47.7 | 78.0 | +30.3 | +3.8 |
| Trickster | I Sleight | 8 | 43.8 | 36.0 | 47.8 | +11.8 | +4.0 |
| Trickster | II Decoy Log | 8 | 59.5 | 31.5 | 58.2 | +26.7 | -1.3 |
| Trickster | III Hall of Mirrors | 7 | 75.5 | 48.2 | 80.2 | +32.0 | +4.7 |
| Yokai | I Will-o'-Wisps | 7 | 61.7 | 53.3 | 59.0 | +5.7 | -2.7 |
| Yokai | II Foxfire Twin | 7 | 69.5 | 48.7 | 70.5 | +21.8 | +1.0 |
| Yokai | III Night Parade | 7 | 64.3 | 45.0 | 71.5 | +26.5 | +7.2 |
| Mystic | I Ley Lines | 7 | 62.8 | 51.0 | 59.2 | +8.2 | -3.7 |
| Mystic | II Echo | 8 | 44.0 | 31.8 | 46.8 | +15.0 | +2.8 |
| Mystic | III Conflux | 7 | 67.3 | 47.3 | 68.7 | +21.3 | +1.3 |
| Caster | I Surge | 7 | 62.7 | 48.0 | 49.8 | +1.8 | -12.8 |
| Caster | II Lingering Magic | 7 | 59.2 | 44.8 | 57.0 | +12.2 | -2.2 |
| Caster | III Overcast | 8 | 46.2 | 31.8 | 47.5 | +15.7 | +1.3 |
| Holy | I Blessing | 7 | 79.8 | 65.0 | 70.5 | +5.5 | -9.3 |
| Holy | II Consecrated Ground | 8 | 62.3 | 45.3 | 58.5 | +13.2 | -3.8 |
| Holy | III Resurrection | 8 | 61.0 | 44.8 | 66.2 | +21.3 | +5.2 |
| Arcanist | I Runic Study | 7 | 69.7 | 54.3 | 57.5 | +3.2 | -12.2 |
| Arcanist | II Spell Sling | 8 | 47.2 | 41.7 | 54.8 | +13.2 | +7.7 |
| Arcanist | III Chronal Anchor | 8 | 39.3 | 34.2 | 57.2 | +23.0 | +17.8 |

At 600 fights Caster III Overcast is under the line (+15.7; it read +21.0 at 200).

GAMES=600, Vampire with `THRALLS` 2 -> 1 (the first step of the cut), same stages and seeds:

| Tier | none % | on % | lift | (as it is) |
|---|---|---|---|---|
| I Thirst | 53.7 | 56.7 | +3.0 | +3.0 |
| II Swarm | 64.7 | 86.5 | +21.8 | +21.8 |
| III Blood Thralls | 38.5 | 72.0 | +33.5 | +35.7 |

One thrall for two is not enough: -2.2 points. THIRST 0.04 and the Swarm mend's removal were NOT measured at 600.

GAMES=200 (complete; from the proposal pass, files in the same scratch dir):
- The full 78-row table: `tr/full1.txt` to `full4.txt`, merged with the note's old figures in `tr/table.md` and in fw/traits3.md.
  Run as four processes: `GAMES=200 node tools/trait-perks/run.mjs <list>` with the lists
  undead,samurai,mystic,yokai,knightly,holy,wild / arcane,frontier,machine,royal,pirate,vampire /
  guardian,blade,marksman,caster,warden,trickster,beast / gunner,assassin,support,vanguard,arcanist,bulwark.
- Vampire III experiments at 200 (`TIERS=3`): THRALLS 0: +24.0; THRALLS 1: +34.5; 1 thrall at HP 0.15, ATK 0.25: +32.0;
  THRALLS 0 and THIRST 0: +19.0; THRALLS 1, THIRST 0.04: +27.0; THRALLS 1, THIRST 0.04, thrall HP 0.1 ATK 0.2: +25.0;
  Swarm mend 8%: +33.5; Swarm mend 0: +26.5; Swarm mend 8% and THRALLS 1: +24.5; THRALLS 1, THIRST 0.04, Swarm mend 0: +19.0.
  (All in fw/traits3.md with the other traits' probes; r1.txt to r4.txt are the raw lines.)

## 2. State of the files

**Nothing has been touched in this pass.** `git status --short src test docs tools` is empty.
- `src/sim/traitPerks.ts` `PERK`: every constant is at its committed value (`THRALLS` 2, `THRALL_HP` 0.25, `THRALL_ATK` 0.4,
  `THIRST` 0.08). No temporary measuring value is in any src file: all overrides were in the scratch bundle.
- `src/sim/battle.ts`: untouched this pass (the Swarm mend is `mendUnit(to, Math.round(to.maxHp * 0.15), out, to)` near line 1385).
- `src/sim/traits.ts` words, `test/fix-words-traits.test.ts`, `test/trait-perks.test.ts`, `docs/notes/trait-perks.md`: not edited
  for the Vampire cut or the new table. Nothing of item 3, 4 is built.

## 3. What I would do next, in order

1. Measure at GAMES=600 (vampire, all tiers, `PERK_SET` as above): `THRALLS=1,THIRST=0.04`. If III is still over +20, bundle with
   the Swarm mend removed (a one-line edit of battle.ts for the bundle, as `m_swarm0.cjs` was made, or build it for real) and measure
   `THRALLS=1,THIRST=0.04` with it. The 200-fight probes say the first lands near +27 and only all three reach about +19, so expect
   to need all three; also try the mend at 8% with the other two, in case it lands just under.
2. Note Vampire II: THRALLS does not touch it (+21.8). THIRST 0.04 and the Swarm mend do; read II from the same runs. If II is still
   over, the smallest further step is the Swarm's mend (15% -> lower), the only number tier II has.
3. Build the cut that measured: `PERK.THRALLS`, `PERK.THIRST` in traitPerks.ts; the Swarm mend in battle.ts if needed (give it a
   `PERK` name so the words can be held to it). Words in traits.ts: Vampire I badge and rule ("drink 8%"), II rule ("mends 15%"),
   III name line "The first two foes slain rise as your thralls" and rule "The first two foes slain each wave rise as blood thralls"
   -> one foe, singular.
4. Tests: test/fix-words-traits.test.ts pins `PERK.THRALLS === 2` ('Blood Thralls: the first two') and builds the Thirst text from
   `PERK.THIRST`; test/trait-perks.test.ts has a Vampire test that expects two thralls; grep test/ for `THRALLS`, `thrall`, `THIRST`.
   Run every test touching traitPerks/traits in out/test-traits4; confirm the recorded-fight tests (perks off) do not move.
5. docs/notes/trait-perks.md (separate, docs only): the 78-row table at 200 with the note's figures (ready in tr/table.md), the 600
   figures above for the over-line rows, the paragraph on Yokai, Guardian and Trickster accepted and Conflux, Overcast and
   Resurrection standing (Overcast is under at 600), the Vampires' before and after; and the ladder table's Vampire rows.

## 4. Draft sentence for the player notes

Depends on the final cut. For one thrall alone: "The Vampires' Blood Thralls now raise the first foe slain each wave, not the first
two." If Thirst and the Swarm are cut too: "The Vampires are reined in: Blood Thralls raise one foe a wave, Thirst drinks less, and
the Swarm no longer mends."

## 5. Traps with the tool

- `tools/trait-perks/run.mjs` takes ONE argument, a comma list (`yokai,holy`); space-separated traits after the first are ignored.
- It bundles the source at start, so editing src while it runs does not affect that run, but a second run started mid-edit bundles
  the edit. Use the scratch copy with `PERK_SET` instead of editing `PERK`.
- `PERK_SET=` empty with `xargs -L1` shifts arguments; I pass a no-op (`BLEED=0.3333333333333333`) for "as it is".
- Only `TIERS=3` narrows tiers (top tier only); to read tier II you must run all three (three times the fights).
- Time: about 10 minutes a trait at GAMES=600 with four running at once (25 minutes for the nine jobs); a foreground command is
  moved to the background after 10 minutes, so wait on the output file, not on the command.
- Each cell's noise: about 4 points at 200 fights (repeat settings moved up to 5), about 2.5 at 600. The stage and "none %" are
  found by a 40-fight binary search first, so the stage can differ between a 200 run and the note's (compare lifts, not win rates).
- The lift of a tier is the whole ladder's (lower tiers are kept), and the old hooks in battle.ts (Aegis, decoy log, bat swarm) are
  not in `PERK`, so `PERK_SET` cannot reach them.
- Since FIX-RULES `TRAIT_PERKS.only` also gates `traitEffects`; rows in the note's old table for Yokai, Guardian, Trickster, Vampire
  and Marksman predate that and are not comparable.
