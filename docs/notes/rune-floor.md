# RUNE-FLOOR: a rune a wave at least, two a boss's

The owner: "i want at least 1 rune to drop a wave. and 2 per boss".

## The rule

`RUNE_FLOOR = { on: true, wave: 1, boss: 2 }` in `src/sim/runGear.ts`.

- **What counts:** a won fight's own drops count towards its floor. Those are the wave rune (wave 1 and every eighth, `waveGivesRune`), a
  boss's own find (a level II rune in a rune run), and a calamity's kept finds (a plain fight's or an elite's one time in three, a mimic's
  chest).
- **Topping up:** `floorRunes` adds level I runes until the fight has its floor. So:
  - an ordinary wave drops one;
  - wave 1 and every eighth already have their wave rune, so add none;
  - a boss wave has its own rune and adds one. The eighth-wave boss (wave 8 of most armies) already has two: its wave rune and its own.
- **The chance of more:** as it was. A calamity's finds are still drawn and kept as before, and only a fight left short is topped up.
- **The last fight:** NO-LAST-RUNES is kept. The floor's runes are drawn there too and let go with the rest.
- **A cursed path's promised prize** is not a drop, so it does not count towards the floor.

## Where it applies

It applies wherever runes already drop, which is every run that has a rune bag:

- **Army runs, the daily, the Weekly Trial, quest battles and the Warchief's Muster:** all settle through `finish` in `run.ts`. A duel won on
  a wave is that wave won.
- **The Calamity:** its fights (plain, elite, detours and each map's boss) settle through `finishTower`. A plain fight that found nothing, or
  whose find was not kept, now drops one; a map's boss two. The last map's boss drops none.
- **The Last Stand:** has no runes at all (a `StandRun` has no bag), so it is unchanged.

## The draws

The floor's runes come from their own source on the rune side stream: `FLOOR_SOURCE` 21, `mixSeed(run.seed, RUNE_SALT, stage, 21, n)`.

- In a calamity, whose fights share a floor, `n` is offset by the map and the spot.
- `finish` never reads a fight. A fight's own stream, `b.rng`, is never touched, so every first fight plays exactly as before.
- **Worn runes do change later fights.** A run wears more runes now, so a whole run played by the greedy bot moves after its first waves.
  The recorded whole-run proof (`test/ailments-identical.test.ts`: its `army`, `daily`, `tower` and `calamity` scenarios) therefore plays
  with the floor's switch off, as it does for every rule that came after it. Its single fights (`field1`, `field30`, `bosses`...) never
  moved.

## A full bag

The bag holds six (`BAG_MAX`). A new rune into a full bag:

- merges at once with a twin (the same kind and level);
- or replaces the lowest rune, if that one is no higher, which is broken for 5 gold;
- or else is itself broken for its 5 gold.

The floor makes the last case common later in a run: a bag of level II and III runes, and a level I floor rune.

**The guarantee still shows.** Each rune a fight drops is now recorded with where it went (`Run.dropped`, `noteDrop`), and the page shows
every one falling from the foe (`dropsShown` in `runeFloatRules.ts`):

- **One the bag took:** pops, hangs and rises to its slot, as before.
- **One merged into a twin:** rises to the rune it made, which keeps the twin's id.
- **One the bag could not take:** pops and hangs like any drop, then breaks into a gold "+5" where it hangs (`BREAK_AT_MS` 1.6 s, then
  `BREAK_FADE_MS` 0.7 s; still for reduced motion).

The wave card now lists such a rune once ("… broken for 5 gold (the bag was full)"), not as found and then broken.

## What it does to a run (measured)

`node tools/fewer-runes/count.mjs --runs 10`, with `--no-floor` for before. The greedy bot, Auto runes before every wave:

| | runes a run, before → now | cleared, before → now | worn power a fight, before → now |
|---|---|---|---|
| Orcs (Lv 12) | 3.1 → 15.1 | 100% → 100% | 9.8 → 31.4 |
| Undead (Lv 18) | 2.8 → 15.1 | 40% → 70% | 9.6 → 31.4 |
| Wildwood (Lv 28) | 3.3 → 15.6 | 50% → 80% | 12.9 → 34.9 |
| Daily | 2.6 → 8.8 | 50% → 60% | 8.2 → 20.2 |
| Quest battles | 0.7 → 1.5 | 40% → 40% | 2.7 → 4.3 |
| Calamity | 2.6 → 8.2 | 0% → 0% (maps 1.1 → 1.2) | (not measured there) |

About five times the runes in an army run, so the heroes fight with about three times the rune power. The middle armies get markedly easier
for the bot (only ten runs a row, so the clears are rough). FEWER-RUNES had cut the drops for that reason, so the director may want a
retune: weaker level I runes, the floor only from wave 2, or foes answering.

## Tests

- **`test/rune-floor.test.ts` (new):**
  - the floor's numbers;
  - for four armies, the daily, the Weekly Trial, a quest battle and a muster, every wave plays: one rune at least on an ordinary wave, two on
    a boss's, none on the last;
  - a calamity's fights one, a map's boss two, the last map's boss none;
  - the floor's runes: level I, from their own source, the same for a seed, none past the floor, none without a bag, and `floorRunes` reads
    no fight stream;
  - a full bag: the drop is shown and breaks, its gold paid;
  - `dropsShown` for each fate, and a run settled before.
- **`test/runes.test.ts`:** the FEWER-RUNES wave test now counts the floor. Wave 2 and wave 4 give one, the eighth wave its wave rune, and a
  boss wave two.
- **`test/calamity.test.ts`:** "a climb finds gear in its plain fights" checks the finds' own share with the floor off (as it was), and that
  every fight drops one with it on.
- **`test/ailments-identical.test.ts`:** the floor's switch is off, as above.
- **`test/spells-identity.test.ts`:** the same: its whole-run `army` and `calamity` moved with the floor on, so its proof plays with the floor off.
- **`test/events.test.ts`, `test/recap-reveal.test.ts`:** a boss wave now drops and lists two runes, the boss's level II and the floor's level I
  (each checked by its level).
- **The full suite:** on a merge of origin/main (0.713), `ef4cfbb5` (combat-zoom) and this branch, `npm test` passes 3802 of 3802.

- `npm test -- rune-floor runes rune-float runes-page no-last-runes run armies daily trial stand calam muster quest autoplay hero-balance
  joint-rebalance ailments-identical nemesis-regression`: 463 pass, none failing. `npm run typecheck` and `npm run web` are clean.

## Shots

`node tools/rune-floor/shots.mjs` (new) plays a real wave on the page at 393x852, its foes then felled at a stroke:

- `boss-drop-393.jpg`: the Wildwood's mid-boss wave 5 won. Two runes, the boss's own and the floor's, pop where the boss fell. They then ride
  with its tile as the march carries the board on (RUNE-FLOAT 2).
- `boss-rise-393.jpg`: at the next deploy they rise into the row.
- `full-break-393.jpg`: a full bag of six level III runes. Wave 2's level I rune falls, then breaks into "+5".

It checks each, and that there are no page errors. The shots are in `docs/samples/rune-floor/`.
