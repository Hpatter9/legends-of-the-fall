// Duchess's bleats in the rare fight she joins (DUCHESS-FIGHTS, `sim/duchessFight.ts`): she is a goat and says "Mehh.", as in
// `DUCHESS_LINES` (`quipData.ts`). The writer's copy is `duchess_fights` in `docs/lines/new-lines.json` (`test/duchess-fights.test.ts`
// holds the two together). Words only: no DOM.

export const DUCHESS_FIGHT_LINES = {
  /** On her card as she joins. */
  joins: ['Mehh.', 'Mehh!', 'Mehhh.', 'Meh. Mehh!', 'MEHH!'],
  /** Over her as she headbutts. */
  headbutt: ['MEHH!', 'MEEEHH!', 'Mehh!', 'MEHHH!', 'Mehhh!'],
  /** Over her as she eats a foe's shield. */
  nom: ['Meh.', 'Mehh.', 'Meh. Meh.', 'Mehhh.', 'Meh...'],
  /** Over her when the fight is won with her standing. */
  won: ['Mehh!', 'Mehh.', 'MEHH!', 'Mehh! Mehh!', 'Mehhh.'],
} as const;

export type DuchessFightLine = keyof typeof DUCHESS_FIGHT_LINES;
