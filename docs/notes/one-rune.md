# One rune a hero, given by two taps (ONE-RUNE)

The owner: "Let's go back to our original one with the runes floating around the hero. Let's make it so the heroes can only have one rune
though. And change how they're equipped."

## The rule

- **A hero carries one rune** (it was three). The limit is the run's own (`RuneState.slots`, 1 in every new run; `slotsOf`), so a run begun
  before keeps its three to its end and no rune is lost. `ONE_RUNE.on` in `src/sim/runes.ts` is the switch: off, new runs have three again.
- **A hero is never refused a rune.** Given to a hero that has one, the old one comes back over the bar; taken from another hero, the two
  trade; given to the hero that carries its match (one colour, one level), the two merge there.
- **A merge never leaves a hero with none.** Auto merge leaves two worn runes alone (it still merges one from the bag into a worn one), and
  Auto runes merge only what is to spare, the lowest first, so every hero has a rune while there are enough.
- Kinds, levels, signatures, drops and the bag of six are as they were.

## Tap a rune, then tap a hero

- A tap on a rune over the bar chooses it: it is ringed, and what it gives is told at the panel's top edge, where it covers no hero. Each hero on the field is
  marked with the rune it would give up, the level a match would make, or "Give" when it has none (`giveMark`, `layMarks`: over the head,
  or at the feet or the side where that covers a neighbour).
- A tap on a hero (its body, its tile, its mark, its stone or its card) gives it. Of heroes side by side the nearest body takes the tap (`heroTapped`).
- A tap on the rune's match merges them. The same rune again, or the empty board, puts it back down.
- A finger resting on a rune opens its card, as a tap did before. Dragging still works.
- A hero's own card lists its rune with Take off; its "Sockets" button is gone.

Three ways were pictured (`docs/samples/rune-and-pick-designs/equip-1` to `equip-3`): this one; tapping the hero and picking from a ring of runes, which
fights with the tap that opens a hero's stats; and choosing who gets a rune on a card as it is won, one more card between two waves.

## Strength

`node tools/one-rune/measure.mjs` plays the same runs with three runes a hero and with one, at each tier. With the party of five and the numbers
unchanged, one rune costs little, as a run finds few runes: the runes worn are worth about 85% of before (8 runs an army, nine armies):

| Tier | Waves won, three | Waves won, one |
| --- | --- | --- |
| Normal | 8.69 | 8.51 |
| Hard | 9.07 | 9.18 |
| Elite | 8.33 | 8.38 |
| Legendary | 6.21 | 6.03 |
| Mythic | 3.13 | 3.21 |

The differences are within the noise of 72 runs a cell, so the numbers stand as they are. 
Measured again with the party of four (`--party knight,archer,wizard,cleric --runs 8`), its strength as released in 0.826.0:

| Tier | Waves won, three | Waves won, one |
| --- | --- | --- |
| Normal | 9.36 | 9.01 |
| Hard | 9.83 | 9.92 |
| Elite | 9.06 | 8.97 |
| Legendary | 6.94 | 6.60 |
| Mythic | 3.33 | 3.39 |

One rune costs an eighth of a wave on average, again within the noise, so the runes' numbers stay as they are.

## Checks

`test/one-rune.test.ts`; `node tools/one-rune/shots.mjs` gives runes by touch in the built page at 393x852, 360x780 and 412x915 and fails on
any step that did not do as it should.
