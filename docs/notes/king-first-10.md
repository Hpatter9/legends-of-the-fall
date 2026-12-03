# KING-FIRST 10: the spell passives, phase 2 (Ice, Storm, Thorns), and the node as a card

The second of three phases of the spell passives (`docs/design/spell-passives.md`; the rules and the first phase, `docs/notes/king-first-9.md`):
the 90 passives of the Frost Witch's Ice, the Storm Corsair's Storm and the Rose Duchess's Thorns, with the same unlocks (the king's level
and the spell's casts), the same choice and the same machinery. Stars and Death are the last phase.

## In the fight (`src/sim/spellPassiveFx.ts`)

Each school's ten in `passiveCast`, their work to come in `tickPassives`, and what they leave on a fighter (`Unit.pv`) read by the blow's
hooks as before. New to this phase:

- **Marks on a foe:** Cold Snap (its next blow never lands), Brittle (the next blow it takes lands three times as heavy), Folly (every third
  blow of a hexed foe strikes its nearest fellow), Lingering Hex (its hex passes on when it falls), Drench (shocked in the rain, it is stunned
  a moment each second).
- **Marks on a hero:** its blows chill (Cold Comfort), shock (Static Charge, three blows), poison (Thorned Rose) or throw a tile back (Wind
  at Their Backs); the foes that strike it are chilled (Biting Frost), shocked (Static Ward) or poisoned (Venom Mantle); Rime Burst's shield
  freezes the foes beside it as it breaks.
- **Zones:** frozen ground (a foe stepping in is frozen), a static field (shocked), a hidden snare (springs once), an icy row or melted wall
  (slowed each second), each with its look pulsed while it lasts (ice, light).
- **Speed:** Overdrive's haste is twice as fast (`speedOf`), Quick March's quicker feet are movement only (the move's sum in `battle.ts`);
  both read only `Unit.pv`, so nothing else moves differently.
- **Mirror Ice** stands as a wall of wind (the walls' own rule: a shot that strikes it turns back, `shotWall`), its look the wind wall's.
- A foe's save holds against a pull as against any (Thorn Pull's drag can be saved: the toolkit's rule).

Wording settled while building (the design doc follows): Frost Pulse is three freezes over 4 s; Sliding Wall rises two rows nearer the
foes; Mirror Ice is "a wall of mirrored air"; Drench stuns a shocked foe in it for a moment each second; Bouncing Ball rebounds up the busier
column beside it; Silencing Dart silences (foes have no skill meter to drain); Lingering Hex passes to the foe nearest the fallen one;
Rooted Mantle's heroes can take no ailment (a push or pull has no ward to read); Reckoning strikes once for each poisoned or hexed foe.

## The node as a card (the owner's rule: no scrolling)

Tapping a spell no longer grows the page's well (which scrolled the Spells page past the tree): its node opens as the standard ornate card
over the tree (`drawNode` in `src/kingView.ts`, `#kgNodeCard`): the school over its name and rank, its cost and cooldown, its emblem beside
its words and Enhancement, its buttons, and its three passives side by side; "Close" or a tap outside it closes it and sets the pick aside.
It is filled afresh after each change while open.

**Its numbers (the owner's ask).** Under its words the card shows the spell's stats as numbers, each what applies to it: the blow (raw,
before the foe's armour and the king's might), the heal or shield as a share of health (a share a second for a heal over time), how long it
lasts, its stun, hold, freeze or slow, how many it strikes or raises, its mana and its cooldown; and what a Rank up makes of them, "Blow 62 →
68 ▲ · Cooldown 4.4s → 4.1s ▲", each change marked by whether it helps (the director: better or worse, not up or down; the green ▲ for more blow, a longer hold, a shorter cooldown, less mana, the red ▼ for a change that hurts) (a rank grows the strength and cools the spell sooner; times and counts stay,
the Enhancement's rider is its own line). At rank 5 it says "Max rank" and shows no next; a spell not yet learnt shows its first rank's
numbers. Every number is read from the sim: `src/sim/spellStats.ts` (`spellCard`, `statDefs`, `coolAt`) takes the spells' own constants
(the literals the spells' code used, Frost Armour's 35%, the Squall's 5 s, Thunderclap's stun and the like, were named in `spells.ts` for it,
the fight unchanged) and grows them by `treeGrade`, the very sum the fight's `spellGrade` uses (the rank and the passives' shares). The
test casts each spell at ranks 1, 3 and 5 with the passives' shares and holds its blow, heal, shield, times and cooldown to the card's. The well keeps the school passives and Key Passives. At 393 x 852, 360 x 780 and
412 x 915 the card stands whole with nothing scrolling and the page under it unmoved (`tools/king-first/shots9.mjs` checks it). Pictures in
`docs/samples/king-first-10/`.

## The balance check

`node tools/king-first/passive-rate.mjs undead 21 20 <spells>`: each spell's three against the spell without one and against each other,
the good bot (casting as it can) and the casual one (slower, fewer casts), the share of 20 runs cleared at level 21 on the Undead. A passive
more than a try ahead of a sibling (tries = runs / clears) is flagged. The first measure flagged six for the good bot and one for the
casual (Deep Freeze), each a weak passive behind its siblings; they were raised (and Deep Chill, ahead of the rest, eased):

| Spell | Passive | Before | After |
| --- | --- | --- | --- |
| Ice Shard | Splinter: a light blow (20) on every foe in the 3x3, and its chill | a nick on one, 25% | 33% (Cold Snap 43%) |
| Frost Nova | Long Cold: the slow 10 s, and 20% more harm taken | 8 s slow, 35% | 53% (Frost Pulse 40%) |
| Deep Freeze | Ice Tomb: 4 s, then the ice cracks (a heavy 240, half on the foes beside it) | 6 s, 20% | 33% (casual 43%) |
| Deep Freeze | Deep Chill: 8 s | 10 s, 60% | 48% (casual 40%) |
| Gale | Breaker: strikes each foe (40), the slam's stun 2 s | 30% | 30% (Tailwind 43%: one try) |
| Haste | Overdrive: 4 s, slowed 1.5 s after | 40% | 43% |
| Haste | Quick March: the haste as ever, and the quicker feet | 30% | 55% (Wind 50%) |
| Thorn Snare | Hidden Trap: springing, it holds every foe on it | 35% | 35% (Constrict 48%) |

The "after" column is 40 seeds (the good bot unless said), the flagged spells only; none is now more than a try behind a sibling for either bot. The other 24 spells of the three schools stood within a try of their
siblings at the first measure, both bots. Caveat: a 40-seed measure is still a coarse sieve (one run is 2.5%); a passive's worth also lies
in how it plays, which no bot can weigh.

## Checks

- `test/king-first-10.test.ts`: the 90 named once in the game, one line each; each cast in an arena (a chilled and frozen foe, a shocked and
  shielded one, a living one poisoned, a burning hero), played out without fault, the same every time, unlike the spell without it and
  unlike its siblings (the state just after the cast and after the play-out, the cast's own events too); Cold Snap, Brittle, Static Charge,
  Folly, Hidden Trap (every foe on it held) and Overdrive by hand. The card: every spell has its numbers, a cost and a cooldown, each
  number a Rank up changes marked, "Max rank" and nothing next at rank 5; and its blow (25 spells), heal, shield, how long they last, its
  stun, hold or freeze and its cooldown, cast at a rank with the passives' shares, are the card's. `test/king-first-9.test.ts` keeps the
  rules and the first phase.
- `tools/king-first/shots9.mjs` (`OUT=docs/samples/king-first-10`): at the three sizes the card's numbers ("Blow 62 → 68", its chevrons,
  "Rank up · rank 3 → 4"), Rally at rank 5 with "Max rank", and nothing scrolling.
