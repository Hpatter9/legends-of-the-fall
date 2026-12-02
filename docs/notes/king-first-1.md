# King First, phase 1: ten spells for the three starting schools (KING-FIRST)

The first build phase of the owner-approved King First design ([../design/king-first.md](../design/king-first.md), sections 3 and 13; the
director passed on the owner's "go with the recommendations"). It ships on its own: the loadout, the slots, the Spells tab and the auto cast are
as they were. Hand casting, the King page, the king's level and the new start follow in later phases.

## What changed

- **Every spell is in one school** (`SCHOOLS`, `src/sim/schools.ts`). The three starting schools hold ten each, in the order they unlock;
  the other five keep their old spells, each now in one school only, until their kings are earned (phase 5):

  | School (king) | Its ten, in order |
  | --- | --- |
  | Steel (Iron Stag) | **Shield Bash**, Shield, Rally, **Spear Throw**, Battle Cry, **Pike Wall**, Bulwark, Earthquake, **Iron Skin**, **Unbroken** |
  | Fire (Ash Empress) | **Ember**, **Hearthfire**, Meteor, **Cinders**, Wall of Fire, **Flame Leap**, **Phoenix Ash**, **Inferno**, **Heat Haze**, Meteor Shower |
  | Sun (Sun Viper) | **Sunspark**, Heal, Venom Fang, **Viper Strike**, Light Lance, Cleanse, **Radiance**, Smite, Sunbeam, **Dawn** |
  | Ice / Storm / Thorns / Stars / Death | Frost Nova, Shatter, Ice Wall, Deep Freeze / Chain Lightning, Thunderclap, Gale, Haste / Hex, Poison Cloud, Thorn Snare, Charm / Renewal, Mirage, Blink, Foresight / Drain Life, Bone Wall, Call the Wolves, Resurrect, Raise Dead |

  `STARTING_SCHOOLS` names the three. Battle Cry moved from Fire to Steel, Smite and Cleanse to Sun, Haste to Storm, Mirage to Stars; Shield,
  Light Lance, Meteor Shower, Blink and Hex left their second schools.
- **Sixteen new spells** (bold above; `src/sim/spells.ts`, `castSpell`), each with its rank-3 rider (`RIDERS`: the Enhancement of the design):

  | Spell | Mana, cooldown | What it does | Rank 3 |
  | --- | --- | --- | --- |
  | Shield Bash | free, 5 s | the foe nearest the tile: a blow (50) and a 0.5 s stun | 1 s stun |
  | Spear Throw | free, 5 s | the foe in the tapped column nearest the heroes: 70 | a second foe at half |
  | Pike Wall | 4, 12 s | a stone wall three wide for 6 s; foes beside it take 40 | five wide |
  | Iron Skin | 4, 14 s | the most wounded hero takes half damage 4 s (`guardUntil`) | 6 s |
  | Unbroken | 8, 30 s | 4 s in which no hero falls below 1 health (`Unit.undyingUntil`, in `hurt`) | heals every hero 10% |
  | Ember | free, 5 s | the sturdiest foe in the 3x3: 45, and it burns | its neighbours burn too |
  | Hearthfire | 3, 8 s | heroes in the 3x3 regain 30% | lifts every ailment |
  | Cinders | free, 5 s | every foe in the 3x3 burns | and takes 15 |
  | Flame Leap | 3, 12 s | the hero nearest the tile leaps onto it (a free tile); the foes beside it take 40 and burn | hidden 1.5 s |
  | Phoenix Ash | 5, 20 s | a fallen hero in the 3x3 rises with 40% and a 20% shield | 60% |
  | Inferno | 5, 12 s | the 3x3 erupts after 1 s: 80, three times on a burning foe (`Fall.fire`) | it sets them burning |
  | Heat Haze | 4, 14 s | heroes in the 3x3 take half damage 3 s | 5 s |
  | Sunspark | free, 5 s | the foe nearest the tile: 40; the most wounded hero heals by half of it | by all of it |
  | Viper Strike | free, 5 s | the sturdiest foe in the 3x3: 30 and two stacks of poison | four |
  | Radiance | 5, 18 s | every hero mends 6% a second for 6 s | lifts every ailment |
  | Dawn | 8, 40 s | every fallen hero rises with 30%, every hero regains 30% | the fallen rise with half |

  The damage grows with the foes (`kingMight`) and the rank as every king's blow does.
- **Basics**: `Spell.basic`, free on a 5 s cooldown; each cast gives `BASIC_MANA` (1) back; what will not fit spills (to the Decree when one is
  armed). The fight's orbs, the spellbook and the Last Stand show "Free".
- **The Mage Tower has seven levels** (80, 160, 280, 450, then 1,000, 2,500 and 6,000 crowns; 3 h, 8 h and 24 h to build, the existing table).
  Levels 1 to 4 fill the mana 12% faster each as before (`MANA_LEVELS`); levels 5 to 7 start each army fight with one more mana each
  (`towerMana`, `Stage.manaStart`; unset below level 5, so those fights play as before). The castle's ledger and pills say so.
- **Where the spells come from** (`src/sim/spellSources.ts`): a starting school's places 3 to 10 are taught by the tower's levels 1, 1, 2, 3, 4,
  5, 6 and 7 (`TOWER_ROW`); its first two are its king's own (`KINGS_OWN`: known from the start through `fitSchool`, taught to nobody else).
  The other schools keep their old tower levels. Meteor Shower, Earthquake and Bulwark left the milestones for their rows; Resurrect, the
  Wolves and Deep Freeze keep theirs. Scrolls are as before. The king's level joins the gate in phase 3.
- **Looks and sounds borrowed until the art lands** (`SPELL_LOOK`, `lookOf`, `withLooks` in `src/sim/spellSounds.ts`): each new spell wears an
  old spell's strips, sheets, glow, signature, emblem and Blender clips (`spellBfx`, `KING_SHEET`, `spellIcons.ts`), and plays its sound
  (`SPELL_SOUND`). The Fire ones count as fire. The emblem prompts are in [king-first-art-prompts.md](king-first-art-prompts.md) (Steel,
  Fire and Sun sheets); a spell's own art replaces its borrowed look by taking it out of `SPELL_LOOK`.
- **The aim's snap** (`spellAim.ts`) and **the balance tools' chooser** (`autoCast.ts`) know the new spells (Flame Leap is never auto cast),
  so the bot and the tools play them until spells are cast by hand alone.

## What it moves

- A new Iron Stag save's second slot now fills with Shield Bash (Steel's first), not Rally (now Steel's third, tower level 1).
- The balance tools' player casts the Iron Stag's school, so its bot moved: `test/nemesis-regression.test.ts` was re-pinned (the same waves
  are won, no nemesis rule moved). The full re-measure comes with hand casting (design section 12).
- `test/spells-identity.test.ts`'s `spells` scenario plays the 35 spells it was recorded with (`tools/status-fx/logs.ts`): with the new spells
  left out, every old spell's fight plays exactly as recorded.

## Tests

- New: `test/king-first-1.test.ts` (each spell in one school, the starting ten's shape, the sixteen's words, riders, looks and sounds; Basics;
  each new spell's rule; Unbroken's hold; the chooser; the Mage Tower's seven levels and the starting mana).
- Changed to the owner's new requirement: `spell-sources` (the rows and `KINGS_OWN`), `spellbook` and `spell-slots` (Steel's first two are Shield
  Bash and Shield), `king-spells-b4` and `-b5` (their fourteen, and school sizes), `blender-fx` and `spell-sfx` (the 35 with their own art; the
  sixteen wear borrowed looks), `spells` and `spells-more` (Basics cost nothing), `castle` (the Mage Tower may go past five), `chapel` (the
  tower's first level teaches Rally), `nemesis-regression` (re-pinned).
- Ran: `npm run typecheck`; `npm test -- spell king-spells school castle chapel auto-cast decree blender-fx fx-place signatures icons armies
  army-pace daily difficulty nemesis-regression ailments-identical first-steps fight-hud stand rulers king-first-1 audio` (all pass); `npm run web`.

## Screens

`node tools/king-first/shots1.mjs` (after `npm run web`) at 393x852, 360x780 and 412x915: the spellbook of a Fire save (the ten known, Ember
"Free"), a fight with Ember and Cinders cast by hand (the borrowed looks play, no page error), the Mage Tower at 7/7 ("+48% mana recovery, +3
starting mana"). Shots in `docs/samples/king-first-1/`.
