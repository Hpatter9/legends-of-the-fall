// KING-FIRST 8, the king's presence: the camp's king badge (the ruler's face, the king's level, the skill points to spend), in the camp's top
// row beside the crowns and stones; a tap opens the King page. Pure: the words the badge shows and says (`kingBadge.ts` draws it).

export interface KingBadge {
  /** The level shown on the badge's pip. */
  level: number;
  /** The points to spend; the badge glows while there are any. */
  points: number;
  /** Its spoken label and title. */
  label: string;
}

/** The badge's words for a king of this name, level and points. */
export function kingBadge(name: string, level: number, points: number): KingBadge {
  const pts = points > 0 ? `, ${points} skill point${points === 1 ? '' : 's'} to spend` : '';
  return { level, points: Math.max(0, points), label: `${name}, king level ${level}${pts}. Open the King page` };
}
