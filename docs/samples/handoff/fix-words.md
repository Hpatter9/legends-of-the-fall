# Hand-over: FIX-WORDS / FIX-RULES (branch `claude/fix-words`)

For the session that takes this branch over. Read `docs/notes/fix-words.md` and `docs/notes/fix-rules.md` first: they hold every
change with its before and after. This file is what those do not say: where the work stands, what is left and the traps.

## Where it stands

- **Safe head: `3ea70092`** on `origin/claude/fix-words` ("FIX-RULES: the lines file follows the heroes' pronouns"). The director has
  taken it into 0.797.0. Everything up to it is finished, tested and reported. Typecheck clean and the web build made at that head; the
  whole suite ran on `e9f51dfd` (4,098 tests; the two failures, both `test/new-lines.test.ts`, are what `3ea70092` mends), and the
  release run covers `3ea70092` itself.
- The commits after it on the branch are this hand-over (docs only) and, if there is one, a last commit marked "WIP, not to merge".
- Locally the work was done on a branch named `claude/fix-rules` and pushed as `claude/fix-rules:claude/fix-words`; this session may
  push only to `claude/fix-words`. A new session can simply work on `claude/fix-words`.
- Merging: the director's releases are squash merges, so `git merge origin/main` clashes on every file of ours it took. Merge
  `origin/claude/rel-<number>` instead (the same files joined to the branches' history). Where a clash is still left, check
  `git diff <our last merged head> FETCH_HEAD -- <file>`: empty means take ours; otherwise apply that diff on ours.

## Done (all at or before the safe head)

FIX-WORDS (0.792.0): about 310 false or stale descriptions, 91 tests in `test/fix-words-*.test.ts`.
FIX-RULES (0.794.0): the director's decisions on the "code may be wrong" list: talents' `pow` words built from the code, the nine
whole-field passives, the Bestiary, Yokai I's slip, a weakening's end, the Bell Warden's ids, the duos, quest riders over the whole
clear, "No one fell", the Castle's cards, whole lives; and the retune it needed (Gorgon 205 to 226 health, Falconer 174 to 168,
Shambler's ultimate fill 1.04 to 0.97, two fixtures recorded again).
Words faults from the other builders (0.795.0 to 0.797.0): `commas` and `count` (`src/sim/numWords.ts`), `midArmy`
(`src/sim/armies.ts`), the Unlocked card's leader, hero names on cards, the Chapel's two readers on the Mage Tower
(`spellbookOpen`), "band", every hero's pronouns (the table in `test/fix-words-heroes.test.ts`), the codex's "Unlocks at",
`saidLine` (`src/questBoardRules.ts`), "5 of 4", the skill's Level 5 line, the two new save cards read.

## Left, in order, with the director's decisions

1. **The trait tiers, measured again at GAMES=600** for every row over the +20 line (the 200-game table is in
   `fix-words-trait-tiers-200.md` beside this file: all 78 rows with the note's old figure). What the 600-game runs reached before
   the hand-over is under "Measurements not yet written down" below.
2. **The Vampires' cut** (the director: "a real cut, the smallest that does it"): first one thrall for two (`PERK.THRALLS` 2 to 1 in
   `src/sim/traitPerks.ts`) on its own, measured at 600; only if that is not enough add `THIRST` 0.04, then take the Swarm's mend
   away, one at a time, measuring each. The aim is Vampire III at or just under +20, not far under; say where Vampire II lands
   (+21.5 at 200 games). Change the card's words and the badge line in `src/sim/traits.ts` with it, the pins in
   `test/fix-words-traits.test.ts`, `test/trait-perks.test.ts` and `test/traits.test.ts`. **Its own commit**, so it can be taken out
   if the owner dislikes it. The recorded-fight tests run with the perks off and should not move: confirm.
3. **`docs/notes/trait-perks.md`**: the full 78-row table from the corrected tool with the note's old figure beside each (200 games
   for all, 600 for the over-line rows); a paragraph on why **Yokai, Guardian and Trickster are accepted over the line** (a
   second-tier rule about whom the foes strike; the party is only 1 to 5.5 ahead of the pre-perk one) and why **Conflux, Overcast
   and Resurrection stay as they are** (within the measure's 4 points; the tool has no lives, so revives read high); the Vampires'
   cut with before and after.
4. **One plain sentence for the player notes** about the Vampires' change (the game's voice, British spelling, no number the card
   does not show), sent to the director; workers never edit `src/updates.ts`.
5. **Not to build yet** (with the owner): the Watchtower (A: the march-orders button back; B: retire it like the Smithy, crowns paid
   back; B recommended) and Last Rites (A: fire only when the lives are gone; B: one free rising an army run; B recommended).
6. **Waiting on the owner**: Rhys (wanderer) is painted as a woman and Zofia (warlock) as a man; the words say he and she by their
   names. Change nothing until told. When told, change the table (SHE / IT in `test/fix-words-heroes.test.ts`); the test then lists
   every line to turn, and `docs/lines/new-lines.json` must follow.
7. Open and undecided: Focused Cry is the weakest of its three passives (no number of its own); Fissure is unmeasured (the bot never
   casts Earthquake); the Werewolf's Frenzy says "its blows" (the passive is shared with the alpha wolf foe: left by the director);
   skill books show the source hero's pronoun to any reader; a quest paper has no sign that a clear has been spoilt.

## How to run things

- `npm run typecheck`, `npm run web`, `npm test -- <part of a file name>`. The whole suite takes 10 to 25 minutes and its two
  `hero-balance` tests about six each. `npm test` wipes `out/test`, so two runs at once break each other: for a second run bundle
  into your own folder:
  `npx esbuild test/A.test.ts --bundle --platform=node --format=cjs --target=es2023 --loader:.png=empty --loader:.webp=empty --log-level=warning --outdir=out/test-mine --out-extension:.js=.cjs && node --test out/test-mine/*.cjs`
- **With any change of words run `test/new-lines.test.ts`** (`docs/lines/new-lines.json` is held to the codex stories, scenes and
  Duchess's tips) and the `fix-words-*` tests.
- `node docs/samples/handoff/fix-words-strings.mjs > prose.tsv` (run from the repo's root): every prose string in `src` as
  `file:line<TAB>text`, the list the scans for gone words, spelling and "stones" were made from.
- `GAMES=200 node tools/trait-perks/run.mjs`: every trait's three tiers (level 1). `node tools/king-first/passive-rate.mjs`: a spell
  passive against its siblings. `tools/heroSweep` `heroLifts(12000, 5)` and `heroLifts(12000, 92, 0, 30)` are the two balance tables
  (what `test/hero-balance*.test.ts` run).
- Recording the two fixtures again after a hero's number moves: copy `test/ailments-identical.test.ts` and
  `test/spells-identity.test.ts` to temporary test files in which the `assert.deepEqual(<hashes>, recorded)` line writes the hashes
  to `test/fixtures/ailment-logs.json` / `spells-identity.json` instead, run them once, delete the copies, and note it in the tests'
  heads. Only do it after showing every scenario passed before the number moved.

## Traps met

- `git commit -am` and `git add -A` sweep in whatever a helper is half way through. Add files by name while helpers work.
- A helper told to "measure, then restore" edits `src/sim/traitPerks.ts` and `battle.ts` for minutes at a time: do not run the
  suite, a build or a commit across it. Use a `git worktree` of the head for a clean run.
- The hero-balance band (6 points) is tight: three heroes sat at 5.6 to 5.9 before FIX-RULES, so almost any rule fix that the
  perks touch can push one over. Run both balance tests after any change to a fight with the perks on.
- The recorded fights are played with the perks, the army weaknesses and the field hazards OFF, so they do not see perk fixes, and
  DO see any hero's stat or tune.
- `tools/trait-perks/run.mjs`'s "no perk" switch (`TRAIT_PERKS.only`) did not gate `traitEffects` until FIX-RULES; every figure
  in `trait-perks.md` from before that is too low for a trait whose old milestone did something.
- The Nemesis War is off (`NEMESIS.on = false`): its words reach no player, and were checked against the hooks but not line by line.
- `src/sim/spellSlots.ts` is a leftover (three battle slots are open from the start, `KING_SLOTS`); its tests still model the old
  slots by stars.
- A background command is stopped at its time limit (10 minutes unless a longer one is given), which cut the suite off twice.

## Measurements not yet written down

All nine GAMES=600 jobs ran to the end (600 fights a cell, good to about 2.5 points; 200 fights is good to about 4). Nothing was
built: every `PERK` constant is at its committed value and no source file holds a measuring value. The helper's full hand-over is
`fix-words-trait-tiers-600.md` beside this file; the raw output `fix-words-trait-r5.txt`, the jobs `fix-words-trait-q5.txt`.

GAMES=600, the game as it is (lift over the party without the trait's perks):

| Trait | I | II | III |
| --- | --- | --- | --- |
| Vampire | +3.0 | +21.8 | +35.7 |
| Guardian | +8.5 | +22.5 | +30.3 |
| Trickster | +11.8 | +26.7 | +32.0 |
| Yokai | +5.7 | +21.8 | +26.5 |
| Mystic | +8.2 | +15.0 | +21.3 |
| Caster | +1.8 | +12.2 | +15.7 |
| Holy | +5.5 | +13.2 | +21.3 |
| Arcanist | +3.2 | +13.2 | +23.0 |

- Caster III is UNDER the line at 600 fights (+15.7; it read +21.0 at 200).
- Vampire with `THRALLS` 2 to 1, GAMES=600: III +33.5 (from +35.7), II unchanged at +21.8. **One thrall alone is not enough.**
- Not yet measured at 600: `THIRST` 0.04, and the Swarm's mend taken away (or cut to 8%).
- GAMES=200 probes for Vampire III: one thrall with `THIRST` 0.04 reads +27.0; one thrall, `THIRST` 0.04 and no Swarm mend reads +19.0.
- The Swarm's mend (15%) is in `battle.ts`, not `PERK`: give it a `PERK` name if it changes. `THRALLS` does not touch Vampire II;
  its only own number is that mend.

The measuring tool the 600-game runs used is `fix-words-trait-measure.ts` (a copy of `tools/trait-perks/run.mjs`'s script with a
`PERK_SET` override, so no source file is edited while it runs). Bundle it with esbuild from the repo's root (fix its imports to
`./src/...` or put it under `tools/trait-perks/`), then one process a trait, four at a time:
`cat q5.txt | xargs -P4 -L1 sh -c 'PERK_SET=$1 GAMES=600 node m2.cjs $0'` (each line of q5.txt is a trait and an override; an empty
override shifts xargs' arguments, so pass a no-op such as `BLEED=0.3333333333333333`). About 10 minutes a trait at 600 with four
running. `run.mjs` itself takes one comma-separated list of traits and bundles the source at its start; only `TIERS=3` narrows a run.

Next, in order: (1) Vampire at 600 with `THRALLS=1,THIRST=0.04`; (2) if III is still over +20, again with the Swarm's mend taken
away, and at 8% in case that lands just under; (3) read Vampire II from the same runs; (4) build what measured, with the words,
the tests and the note; (5) the docs as a separate set of files.

Draft sentences for the player notes (it depends on the cut): one thrall only, "The Vampires' Blood Thralls now raise the first
foe slain each wave, not the first two."; all three steps, "The Vampires are reined in: Blood Thralls raise one foe a wave, Thirst
drinks less, and the Swarm no longer mends."
