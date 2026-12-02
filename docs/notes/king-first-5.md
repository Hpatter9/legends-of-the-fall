# King First, phase 5: the other five schools hold ten (KING-FIRST)

The fifth build phase of the owner-approved King First design ([../design/king-first.md](../design/king-first.md), section 3). Every school now
has its ten: the Ice, Storm, Thorns, Stars and Death schools gain 29 new spells, and each has its six passives and two Key Passives. This
branch also carries main 0.647.0, merged in (two conflicts: `build.mjs`'s stylesheet list and `castle.ts`'s imports, both kept from both sides).

## The schools (`SCHOOLS`, in unlock order; new in bold)

| School (king) | Its ten |
| --- | --- |
| Ice (Frost Witch) | **Ice Shard**, **Frost Armour**, Frost Nova, **Hail**, Shatter, Ice Wall, **Mending Frost**, Deep Freeze, **Glacier**, **Absolute Zero** |
| Storm (Storm Corsair) | **Spark**, **Squall**, Chain Lightning, **Static**, Thunderclap, Gale, **Sea Spray**, **Ball Lightning**, Haste, **Eye of the Storm** |
| Thorns (Rose Duchess) | **Thorn Dart**, **Rosewater**, Hex, **Briar Lash**, Poison Cloud, Thorn Snare, **Thorn Mantle**, **Wilt**, Charm, **The Garden's Due** |
| Stars (Moon Oracle) | **Moonbeam**, Renewal, Mirage, **Falling Star**, **Gravity Well**, Blink, Foresight, **Comet**, **Time Slip**, **Eclipse** |
| Death (Gilded Necromancer) | **Grave Bolt**, Drain Life, Bone Wall, **Bone Spear**, Call the Wolves, **Death Mark**, Resurrect, **Corpse Burst**, Raise Dead, **Army of the Dead** |

Each school: a free Basic first and fourth (a mana back), a Ward second, the Grand spell last (7 or 8 mana).

## The spells (`src/sim/spells.ts`)

- **The simple strikes are data** (`STRIKES`: where, how hard, which ailment): Ice Shard (the sturdiest in a 3x3, 40, chill), Hail (every foe in
  a 3x3, 15, chill), Spark (the nearest, 35, shock), Static (shock), Ball Lightning (a column, 60, shock), Thorn Dart (the sturdiest, 35,
  poison), Briar Lash (a row, 15, chill), Wilt (a 3x3, 40, and their shields gone), Moonbeam (the sturdiest, 40), Comet (a row, 70, heavy),
  Grave Bolt (the sturdiest, 45, curse), Bone Spear (a column, 40), Death Mark (the sturdiest, 90, heavy, curse).
- **The rest by hand**: Frost Armour and Thorn Mantle (shields of 35% and 30%), Mending Frost and Rosewater (heals of 30% and 35%), Glacier (a row
  chilled), Absolute Zero (every foe frozen 3 s), Squall (8% a second for 5 s), Sea Spray (a 20% shield and 3 s of haste for every hero), Eye of
  the Storm (the six sturdiest foes struck and shocked), the Garden's Due (every poisoned or hexed foe takes 120), Falling Star (a small star
  after 0.9 s), Gravity Well (the foes within two tiles thrown towards its middle: a shove aimed in, against their saves), Time Slip (meters +30,
  the king's other cooldowns 3 s sooner), Eclipse (every foe 30% weaker and slowed 5 s), Corpse Burst (each fallen foe in the 3x3 bursts on the
  foes beside it), the Army of the Dead (three wraiths on free tiles in the 3x3).
- Each has its rider (`RIDERS`, the Enhancement), a borrowed look and sound (`SPELL_LOOK`, `SPELL_SOUND`) until its art lands (emblem prompts
  in [king-first-art-prompts.md](king-first-art-prompts.md)), the aim's snap (`spellAim.ts`: rows, columns, heals) and the drawn tiles on the
  board (`fxPlace.ts`: the new rows and columns, Pike Wall's wall, Gravity Well's reach of two), and the balance tools' chooser knows them
  (`autoCast.ts`).
- **The tower and the king**: every school's places 3 to 10 are taught by `TOWER_ROW`, its first two are its king's own (`KINGS_OWN`);
  **no spell waits for a milestone any more** (Resurrect, the Wolves and Deep Freeze are in their rows).
- **Passives and Key Passives** for all eight schools (`kingTree.ts`).

## Not in this phase

- **A short quest in front of each won king** (the design's section 8) is left for a phase of its own: kings are still won at the army's
  clear itself (phase 4).
- The hand-cast fight HUD waits for `claude/thumb-hud`.

## Checks

- New: `test/king-first-5.test.ts` (the five schools' ten and their shape; passives and keys for all eight; the strikes' rows, columns and
  sturdiest; Absolute Zero, the Garden's Due, Wilt; Gravity Well, Time Slip, Sea Spray; Corpse Burst, the Army of the Dead; the chooser).
  Changed to the new rule: `king-first-1` (every school ten), `king-spells-b4` (school sizes; Drain Life is the Death king's own),
  `spells-more` (the count), `spell-sources` (the rows of all eight; no milestone spells), `spellbook` (Storm's first two), `fx-place` (the new
  rows and columns drawn; the spells that reach past their area).
- Ran: `npm run typecheck`; `npm test -- spell king-spells king-first school castle chapel auto-cast blender-fx fx-place signatures audio
  spells-identity nemesis-regression starter settings rulers ui-standard first-steps meta` (340 pass, 0 fail); `npm run web`;
  `node tools/king-first/shots5.mjs` at 393x852, 360x780 and 412x915 (each of the five kings' pages fits with ten spells, six passives and two
  keys; a Death fight with Bone Spear and the Army of the Dead cast by hand), all ok. Shots in `docs/samples/king-first-5/`.
