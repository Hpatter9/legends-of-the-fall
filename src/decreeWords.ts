// DECREE-EXPLAIN (docs/notes/decree-explain.md): what the Decree is, in words, for every place that tells it. The owner: "What is the decree?
// There's nothing that says what it is and why you'd use it." Its card in the fight (the first time it fills, and on a hold of its crown),
// the King page's plate, the ruler's row in Settings, the king's choice and the guided run's step all read from here, so they say the same.
// Pure: no DOM.

import { DECREES, type DecreeId } from './sim/decrees';
import { schoolOf } from './sim/schools';

/** The tutorial's id, kept in `Meta.tutorials` once the first-time card has been shown (`tutorialRules.ts`). */
export const DECREE_TUTORIAL = 'decree';

/** Where the Decree is cast from: the crown in the spell fan (a fight), or the mana box (the Last Stand). */
export type DecreePlace = 'fan' | 'box';

/** A ruler's Decree (its school's). */
export const decreeOfRuler = (ruler: string | undefined): DecreeId => schoolOf(ruler).decree as DecreeId;

/** Its name and what it does, as one sentence. */
export function decreeLine(id: DecreeId): string {
  const d = DECREES[id];
  const text = d.text.trim();
  return `${d.name}: ${text}${/[.!]$/.test(text) ? '' : '.'}`;
}

/** Why to use it, in a line. */
export const DECREE_WHY = 'Once a fight: best saved for a boss, or for a wave about to break you.';

/** The card's lines: what it does, what it is, how it fills, how to cast it, and why. */
export function decreeLines(id: DecreeId, where: DecreePlace = 'fan'): string[] {
  const d = DECREES[id];
  return [
    decreeLine(id),
    `It is your king's own great call, once a fight: no aim, it reaches every ${d.aim === 'foes' ? 'foe' : 'hero'} at once.`,
    'It fills from the mana that will not fit in the bar, from the mana your spells spend, and slowly by itself.',
    where === 'fan' ? 'When the crown in the spell fan glows gold, tap it to cast it.' : 'When the mana box glows gold and reads DECREE, tap it to cast it.',
    DECREE_WHY,
  ];
}

/** The guided run's step (`firstStepsRules.ts`): the crown in the spell fan, in a line or two. */
export const DECREE_STEP_LINE = 'The crown in the spell fan is your king\'s Decree, once a fight. Tap it when it glows: best for a boss or a wave about to break you.';
