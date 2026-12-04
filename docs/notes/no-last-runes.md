# NO-LAST-RUNES: no rune on a run's last fight

The owner: "runes dont need to drop in a final boss fight since they cant be added after that".

## Where runes come from

A run's runes come from three places. Each is a find drawn from its own side stream of the seed (`rollRune`, `mixSeed(seed, RUNE_SALT,
...)`). None is drawn from the fight's `b.rng`.

- **A won wave** (`finish` in `run.ts`): the wave rune, on wave 1, every eighth wave and the last (`waveGivesRune`). On a boss's wave there
  is also the boss's find (`findGear`, `SOURCE.boss`), which in a rune run is a level II rune. It brings a trophy piece with it, and some
  trophies come home at the run's end (`keptTrophies`).
- **A calamity's fights** (`finishTower` in `tower.ts`): the finds of a plain fight, an elite or a mimic's chest; a map's boss's rune and its
  trophy.
- **Events, the market and the road** (merchants, carts, mysteries, an heir's gift, the cursed path's prize). These are bought or chosen
  between fights, never on the last fight. The one exception is the cursed path's prize, which is paid as the next fight is won.

The stone popping out of a fallen foe (RUNE-FLOAT) is only the page showing what the settle put in the bag (`popRunes`, `droppedRunes`). With
nothing added, nothing pops and nothing rises to the bar.

## What changed

`lastRuneLet` (`runGear.ts`) decides a find on a run's last fight. A rune there is drawn as ever, then let go, because no fight is left to
wear it in. A boss's rune still leaves its trophy (`bossTrophy`, split out of `stow`).

- **`finish`**: the last fight is `army && run.stage >= army.waves.length`, where `army` is `waveArmyOf(run)`. That covers:
  - an army's last wave;
  - the daily's tenth;
  - the Weekly Trial's seventh;
  - a quest battle's last;
  - the Warchief's Muster's third.

  A duel fought on a run's wave settles through the same `finish`.
- **`finishTower`**: the last fight is the last map's boss (`kind === 'boss' && t.maps && t.act >= t.maps`).
- **The cursed path's prize**, promised by an event before the fight, is still paid on the last wave. It is a deal the player chose, not a
  drop. In practice it barely arises, as the events come between waves.
- **The Last Stand** is endless and has no army of waves, so no fight there is known to be the last: it is unchanged.

## The draws

Every draw is still made:
- the wave rune's `rollRune`;
- the boss find's `findGear`, which bumps `run.nextGear`;
- the slot it draws from its own `Rng`;
- the rune's id from `runes.next`.

Only the bag is left alone. As the last fight ends the run, nothing after it could move anyway, and every other fight's draws are untouched.

## What else reads a last-wave rune

- **The wave card** lists the finds (`run.found`). The last wave now lists no rune line. The wave's gains (`waveGains.ts`) are the runes new
  to the bag by id, so they list none either.
- **The boss's trophy** still comes, so an army's first clear still brings every trophy home (`keptTrophies`), and `bossFinds` still names
  it.
- **Quests, achievements and the codex**: none counts runes found (checked by grep: the rune counters are `RUNE_TALLY`, which only the
  measuring tool turns on, and the bag itself).
- **The run's end** pays crowns, chests, stones and trophies, never runes. A run's runes do not leave the run.
- **The page**: `popRunes` finds nothing new, so the last wave shows no stone. No shots are needed.

## Tests

- `test/no-last-runes.test.ts` (new) checks:
  - for an army run (three armies), the daily, the Weekly Trial, a quest battle and a muster: runes before the last wave, none on it, the bag
    unchanged by it, and the boss's trophy still coming;
  - for a calamity: the first map's boss drops its rune, and the last map's drops none but its trophy, and clears the calamity;
  - the rule itself;
  - that the draws are the same: the last wave still draws (the next id moves on) and adds nothing.
- `test/runes.test.ts` and `test/armies.test.ts` pinned the old rule: "the last wave: its rune and the boss's" and two rune lines on the last
  boss's card. The owner's change replaces it, so they now check no rune on the last wave and the boss's trophy.
- `npm test -- no-last-runes rune runes run armies daily trial quest calam muster calMap council ailments-identical nemesis-regression
  hero-balance joint-rebalance autoplay fewer` (the rune, run, daily, trial, quest and calamity tests, and the balance and recorded-fight
  tests that pin fights): 410 pass, none failing. `npm run typecheck` is clean.
