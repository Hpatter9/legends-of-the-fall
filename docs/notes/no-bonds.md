# NO-BONDS: the hero bonds and rivalries off

The owner: "remove the relations thing. it's kind of pointless for now."

These are DEPTH-BUILD's hero bonds and rivalries (`src/sim/bonds.ts`, `bondScenes.ts`, `docs/notes/depth-design.md` section 4). They are now
off behind one switch, `BONDS = { on: false }` in `bonds.ts`. The code, the numbers and the tests of the system all stay, so turning it on
brings it back as it was.

## What the switch turns off

**In the sim** (each rule asks `BONDS.on`):

- **Fights:** `startBonds` lays no pair, so there are no Comrades guard, no Shieldmates attack or quicker skills, no rivals' slower skills and
  no rival's fury. A run saved with a snapshot from before plays with none.
- **Points:** `noteBonds` gives none for a won wave. `startSparring` sets no pair, and `settleSparring` pays nothing: a pair left sparring in
  an old save is left as it is. Vengeance adds no bond points.
- **The run's snapshot:** `bondSnapshot` is empty, so the page takes none (`Run.bonds` stays unset).
- **Levels:** `levelOf` reads every pair as strangers, which means:
  - no Avenger (the Nemesis War's partner at Sworn), so no Vengeance and no Avenger taunts;
  - no bonded mentor's double perk (`legacy.ts`);
  - no bond scene due (`bondScenesDue` is also empty).
- **The Sparring Yard:** `roomShown` keeps it out of the Barracks' rooms (`roomsOf`, `roomsOpenedAt`), and `roomOpen` says no. The Barracks
  gives only its numbers.

**On the page:**

- **The deploy row's Bonds chip:** gone (`placedPairs` is empty).
- **The end-of-wave toasts:** no bond or rival lines (`bondLines` is empty).
- **The hero page:** no Bonds rows (`partnersOf` is empty, so the section is not drawn), and no "(double, for a bonded partner)" on a
  mentor's line.
- **The camp and the castle:** no bond scene plays as they open.
- **The Barracks' card:**
  - no Sparring Yard section;
  - no Rooms strip, since the yard was its only room;
  - no toast at its level 3.
- **The Scenes list:** an unseen bond or Vengeance scene is not listed, as none can come. One already seen stays, to watch again.
- **The War Room's power advice:** it no longer names bonds ("Formation, spells and castle bonuses can change the outcome").
- **Nothing to change:**
  - The tutorials, first steps and codex never named the bonds.
  - The Nemesis War's own "rivalries" (members feuding in the Council) are another thing, and stay.
  - "Bonds of battle" on the War Council is the trait links, and stays.

## Saves

`Meta.bonds`, `bondSettled`, `bondScenes` and `sparring` are read and written back as they were, and the save version is unchanged. An old
save loads and shows no bonds, and keeps its points for the bonds' return. A test round-trips them.

## What moved in the fights

- **The recorded and balance fights:** nothing. They never had a bond snapshot, because only the page took one as a run started, so no tool or
  test fight changes.
- **The player's own army runs:** they lose the small bond effects:
  - blows 3% lighter between Comrades within two tiles;
  - +3% attack and 2% quicker skills for kindred Shieldmates;
  - rivals' 10% slower skills, and the 10% fury.
- **The Nemesis War:** it loses its Avengers (+15% attack on the slayer, skills 10% quicker) and Vengeance (double pay, never cheated), as
  those were a Sworn partner's.

## Tests

- `test/no-bonds.test.ts` (new) pins the game as it is:
  - the switch is off;
  - nothing is earned, and the fields are left as they were;
  - nothing shows: no snapshot, no chip, no rows, no toast lines, no scene due, no unseen bond scene listed (a seen one stays);
  - the Sparring Yard is gone, and the other rooms are as they were;
  - a fight with a bonds snapshot plays exactly as one without;
  - there is no Avenger and no bonded mentor's double;
  - a save keeps its bond fields.
- The system's own rules are kept, run with the switch on:
  - `test/bonds.test.ts`, the whole file, turns it on before and off after;
  - `test/legacy.test.ts`: the bonded mentor's double, which also checks it is off in the game;
  - `test/revenge.test.ts`: the Avenger, Vengeance and the snapshot's Avengers.
- `test/rooms.test.ts`: a room opens at its level, the Sparring Yard only while the bonds are on.
- `npm test -- no-bonds bonds rooms legacy revenge depth nemesis council duel scene hero-sheet home deploy armies hero-balance joint-rebalance
  ailments-identical autoplay run daily trial quest`: 520 pass, none failing. `npm run typecheck` and `npm run web` are clean.

## Shots

`node tools/no-bonds/shots.mjs` (new) photographs a save with bonds at 393x852. On the `before-` build it shows them; on the `after-` build
it checks each is gone: the deploy row's Bonds chip, the knight's Bonds rows and the Barracks' Sparring Yard. The shots are in
`docs/samples/no-bonds/`: `before-` and `after-` `deploy`, `hero` and `barracks`.
