# KING-FIRST 11: the spell passives, phase 3 (Stars and Death)

The last of three phases of the spell passives (`docs/design/spell-passives.md`; the rules and the first phase, `docs/notes/king-first-9.md`;
the second, `docs/notes/king-first-10.md`): the 60 passives of the Moon Oracle's Stars (shared with the Starlit Empress) and the Gilded
Necromancer's Death, with the same unlocks (the king's level and the spell's casts), the same choice and the same machinery. Every school's
spells now have their three (`PASSIVE_SCHOOLS` is all eight).

## In the fight (`src/sim/spellPassiveFx.ts`)

Each school's ten in `passiveCast`, their work to come in `tickPassives`, what they leave on a fighter (`Unit.pv`) read by the blow's hooks.
New to this phase:

- **Marks on a hero:** Premonition (the next blow within 8 s misses), Clear Sight (every blow a critical one for 3 s: `critOf` reads it),
  Blood Moon (heals a tenth of what it deals).
- **Marks on a foe:** Pale Light (its blows miss for 2 s), Shadow (strikes half as hard, slowed), Leech Link (a third of its harm heals the
  linked hero), Grave Echo (falling within 3 s it rises as the king's wraith for 4 s), Passing Mark (falling, the curse and the mark go to
  the next sturdiest), Marked for Death (twice the harm from the heroes), Doom (the blow 6 s on).
- **Summons, each on its own timer (`expires`, the summons' own fade):** Mirror Image (half the nearest hero's health, a quarter of its
  blow), Bursting Decoys and Haunting wraiths (falling, they hold or curse the foes beside them), the Alpha (stays), Pack Hunt's wolves
  (sent at the weakest foe each second), Ossuary's two skeletons, Legion's six wraiths, the Death Knight, March of the Dead (on the far edge).
- **Zones:** Total Eclipse's darkness round the sturdiest foe (no foe in it strikes from range), Grasping Bones (each crossing held 1 s),
  Stardust Tail's icy row.
- **Time:** Fast Forward ends every other cooldown; Borrowed Time adds 3 s to them; Rewind gives back, 3 s on, all each hero lost meanwhile.
- **Rising and falling:** Undying (25%, cannot fall 3 s), Last Rites (whole for 8 s, then falls again: a life may raise it as any fall),
  Soul Trade (the sturdiest hero in the 3x3 gives half its health), Champion (the strongest fallen foe stands up as the king's own summon in its shape, at three-quarters of its strength, for 6 s).
- Mana a passive gives back (Moon Tithe, Marrow, Blood Price's refund) spills over a full bar as a Basic's does.
- So that a passive's own shape can be cast where the spell's own could not: Blink's Swap and Blink Strike need no free tile, Misdirection's
  decoys and Ghost Wolves no room in the 3x3, March of the Dead no room but the far edge's (`passiveCan`).

Wording settled while building (the design doc follows): Pale Light's blind is "its blows miss"; Phases are two seconds apart; Mirror Image
has half its hero's health and lasts 8 s; Event Horizon pulls a tile a second; Blink Strike strikes twice as hard; Fade is the most wounded
hero's; Premonition and Clear Sight hide no one; Rewind and Fast Forward fill no meter; Borrowed Time's wait is on the other spells now;
Total Eclipse darkens round the sturdiest foe (Eclipse is cast on the whole field); Shadow is the sturdiest foe's; Rattle Bones holds their
feet 1 s; Ghost Wolves run down four columns; Champion is a summon in the foe's shape; Corpse Feast counts the fallen foes in the 3x3.

## The card's chevrons (the director)

The spell card's "current → next" (KING-FIRST 10) now marks each change by whether it helps, not by which way the number goes: a shorter
cooldown, like more blow or a longer hold, is the green ▲ "better"; a change that hurts would be the red ▼ (`StatLine.better`; less is
better for a cooldown, a cost and the share of harm a hero takes).

## The balance check

`node tools/king-first/passive-rate.mjs undead 21 20 <spells>`: each spell's three against the spell without one and against each other,
the good bot (casting as it can) and the casual one (slower, fewer casts), the share of 20 runs cleared at level 21 on the Undead; a passive
more than a try ahead of a sibling (tries = runs / clears) is flagged. The first measure flagged four spells for the good bot and two for
the casual; each was evened and measured again at 40 seeds (both bots) until none was more than a try behind a sibling:

| Spell | What changed | First (20 seeds) | After (40 seeds, good / casual) |
| --- | --- | --- | --- |
| Moonbeam | Crescent each at 85% (was two-thirds); Pale Light 1.5 s (was 2 s); Tidal Beam holds its foe 2 s (no pull) | 35 / 60 / 35% | 30 / 40 / 40%; 40 / 35 / 38% |
| Gravity Well | Repulse strikes each foe it pushes (45) | 25 / 50 / 55% | 33 / 35 / 40%; 33 / 28 / 30% |
| Bone Spear | Splinter Spear runs the column as ever, then shatters | 30 / 40 / 50% | 40 / 35 / 33%; 38 / 35 / 33% |
| Raise Dead | Champion a summon in the foe's shape (three-quarters of its strength, 6 s; it had been the foe charmed, which a save could cut short and the heroes struck at); Bone Pillars stand 4 s and strike and hold the foes beside them | 35 / 50 / 30% | 48 / 33 / 35%; 45 / 38 / 43% |
| Mirage (casual) | Misdirection turns the foes within two tiles, for 5 s | 50 / 60 / 35% | 50 / 48 / 48%; 38 / 50 / 38% |
| Comet (casual) | Comet Fall stuns 1 s each foe it throws | 55 / 35 / 30% | 50 / 35 / 35%; 33 / 28 / 38% |

The other 14 spells stood within a try of their siblings at the first measure, both bots. Caveat: a 40-seed measure is a coarse sieve
(one run is 2.5%); and a passive's worth lies partly in how it plays, which no bot weighs.

## Checks

- `test/king-first-11.test.ts`: the 60, one line each, every school built; each cast in an arena (a fallen hero, three fallen foes, a
  chilled and frozen foe, a poisoned one), played out without fault, the same every time, unlike the spell without it and unlike its
  siblings; Premonition, Clear Sight, Pale Light, Fast Forward, Borrowed Time, Marked for Death, Doom, Passing Mark, Last Rites, Soul Trade,
  Champion (its shape, health and timer) and Grasping Bones by hand. `test/king-first-10.test.ts` holds the card's better-or-worse marks.
