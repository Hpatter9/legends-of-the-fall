# OWNER-LIST B: the Nemesis War and the run's events, off for now

The owner:
- "Get rid of nemesis and don't bring it back for now."
- "The in run events need a revamp, remove for now."

Both are now off, each behind one switch, as NO-BONDS turned the bonds off ([no-bonds.md](no-bonds.md)):
- `NEMESIS = { on: false }` in `src/sim/nemesis.ts`;
- `RUN_EVENTS = { on: false }` in `src/sim/events.ts`.

The code, the numbers and the systems' own tests stay, and a save's data is read and written back untouched, so turning a switch on brings
its system back as it was.

## The Nemesis War

**In the sim** (each rule asks `NEMESIS.on`):

- **No named foes.** `planRun` plans no nemeses for a run, and a wave's band ignores a run's snapshot (`run.ts`), so the foes fight as plain
  foes. That includes a run saved part-way before the switch: it meets plain foes, and its `Run.nemesis` is kept as it was.
- **Nothing noted.** A settled fight writes nothing to the War (`noteWar`, `endHunt` and `endInformant` are not called), and the War does
  not open: neither on the Undead Legion's first clear (`settleRun`) nor as an old save past it loads (`loadMeta`). `Meta.war` is kept
  exactly as it was.
- **Nothing offered.** The Council takes no turns (`councilTurn`), no Muster opens (`musterOpen`), and no duel, hunt or Informant line is
  offered (`duelOffer`, `huntAhead`, `informantAhead`). An auto-replay slays no kneeling nemesis.

**On the page:**

- **The camp:** no Dark Council plate over the Daily and the Weekly Trial; no "The Council stirs" plot card or kneeling card; the board
  cannot be opened (`openCouncil`). The Muster is reached only from that board, so it is gone with it.
- **Settings, Gameplay:** no "Nemesis cut-ins" row (the setting itself is kept).
- **The tutorials:** the War's five (The Nemesis War, Duels, The Dark Council, Hunts, Spare or slay; `Tutorial.war`) are neither told nor
  listed on Settings, Tutorials (`tutorialShown`).
- **The War's scenes:** an Avenger's Vengeance and the War's end do not play at the camp; they stay due in the save. The War's end, unseen,
  is not listed in the codex's Scenes; Vengeance was already hidden with the bonds.
- **The fight:** no taunt cut-ins, no name plates, no challenge or quarry line on the wave card, since none stands in a wave.
- **Nothing else names it.** No quest, mythic quest or achievement needs the War, so none is left out of reach. The codex's "Hunter's marks"
  are the bosses' weaknesses, not the War's hunts, and stay.

**What is kept, not lost:**
- the Council and its members;
- the War Trophies and the Spoils;
- a marked hunt;
- a serving Informant;
- one kneeling;
- a Muster saved part-way (`legends.muster`);
- the trophy gear already brought home, which stays in the armoury and can be worn.

Nothing owned is lost, so nothing is paid back. The War Trophies cannot be spent while the War is off (they only ever bought hunts), but
they wait in the save.

## The events between waves

`run.ts` draws no card after a won wave while `RUN_EVENTS` is off, so a run goes straight on to the next wave's deploy. That covers:
- the shrine, merchant, chest, cursed path and training;
- in an army run or the daily, the road's cards and the passing cart's market.

The draw's own side stream is not touched, so nothing else moves.

- A card already drawn into a saved run (`Run.event`) plays as it was, once.
- **The Calamity's mystery floors stay.** They are nodes of its map, chosen on the map, not cards between waves. Turning them off as well
  is one line in `tower.ts` (where it draws for a mystery node), if the owner wants them gone too.
- No tutorial or first-steps mark is about an event card, so nothing waits for one.

## The recorded fights

**The rules did not change.** Every recorded fight replays identically with the switches on. The tests that hold recordings of whole
runs, made with the events between waves, are run with `RUN_EVENTS` on:
- `ailments-identical`;
- `spells-identity`;
- `nemesis-regression`, which also runs with `NEMESIS` on.

**The game plays differently, by design:**
- **The events:** without their cards, a run no longer has a shrine's or a training's buff, a cursed path's tougher foes, the merchant's
  relics or the road's hazards. Its fights from that wave on differ from what a run with cards would have met. (Their side stream is
  untouched; what differs is only what the cards would have done.)
- **The War:** a run meets no nemesis, so a wave where one would have stood is fought by the plain foe in its place.

## Tests

- **The new `test/owner-list-b.test.ts`:**
  - both switches off in the game;
  - no plan, and plain foes even for a run saved with its snapshot, which is kept;
  - no duel, hunt, Informant, Council turn or Muster;
  - a fight noted nowhere, and no War opened on load, with a save's War and a run's snapshot round-tripped untouched;
  - the tutorials and the Scenes list;
  - no card after any won wave (and, on, the same waves bring theirs);
  - the page's gates.
- **The systems' own tests run with their switch on** (`before`/`after`), not skipped or loosened:
  - with `NEMESIS` on: `council`, `duel`, `nemesis`, `nemesis-depth`, `nemesis-regression`, `revenge` and `callout-once`;
  - with `RUN_EVENTS` on: `events`, `autoplay` (its event picks), `modes` (its event rules), `ailments-identical`, `spells-identity` and
    `nemesis-regression`.
- **The full `npm test`:** 3952 of 3952 pass. `npm run typecheck` and `npm run web` pass.

## Shots

`node tools/owner-list-b/shots.mjs` (`ROOT=<a build of main> TAG=before` for the old screens) uses a save that has played the War: a
Council of three and two War Trophies. Each shot is at 393 × 852, 360 × 780 and 412 × 915, in `docs/samples/owner-list-b/`
(`before-` and `after-` each, `.webp`):

- `camp-<w>`: the Battle tab's camp, the Council plate gone;
- `gameplay-<w>`: Settings, Gameplay, the cut-ins row gone;
- `tutorials-<w>`: Settings, Tutorials, the War's five gone.

After, the tool fails if any of the three still shows the War. There are no page errors.

There is no shot of the end of a wave: a run going straight on is the screen it always went on to, the next deploy, without the card
before it.
