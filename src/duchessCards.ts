// DUCHESS-EIDOLON: the cards of "What the Goat Carries" (docs/design/duchess-script.md), in the chains' own card shape (`eidolonCineRules.ts` `ChainCard`, drawn by
// `showChainCard`): the light in the stable, the thing found and whose it was, the evening before the Old Road, the top, and the ceremony that
// was not needed. They tell and never speak for her. Pure: no DOM.

import { filmOf } from './eidolonFilmRules';
import type { ChainCard } from './eidolonCineRules';
import type { ChainDef } from './sim/eidolonChainData';
import { AT_THE_TOP, EVENING_BEFORE, OLD_ROAD_WORDS } from './sim/duchessChain';

/** The chain opens: what the hill was. */
export function stableCard(c: ChainDef): ChainCard {
  return {
    id: 'chainPrologue',
    eyebrow: c.giver.title,
    title: c.title,
    sub: 'Given by no one',
    lines: ['Before the keep, there was a hill. They carried their dead up it, and a goat walked beside them.', 'What they could not carry, they gave to her. She took it over the hill.', 'Then came the walls, and they forgot. A child gave her a name.'],
    button: 'Look in the straw',
    film: filmOf(c.id, 'prologue'),
  };
}

/** As many paragraphs as a found card holds without scrolling on the smallest phone; a longer telling goes on to a second card. */
const PAGE = 6;

/** A part opens: what was in the hay, whose it was, and the deed on the last card (`text`, for this save: `partText`). */
export function foundCards(c: ChainDef, index: number, text: string): ChainCard[] {
  const p = c.parts[index];
  if (!p?.found) return [];
  const lines = [...p.found, ...(p.whose ?? [])];
  const pages = lines.length > PAGE ? [lines.slice(0, PAGE), lines.slice(PAGE)] : [lines];
  return pages.map((page, i) => {
    const last = i === pages.length - 1;
    return { id: 'chainFound', eyebrow: `In the hay · ${index + 1} of ${c.parts.length}`, title: p.title, lines: page, ...(last ? { deed: text, ...(p.hint ? { hint: p.hint } : {}) } : {}), button: last ? 'Go out' : 'Go on' };
  });
}

/** The evening before the Old Road. */
export const eveningCard = (c: ChainDef): ChainCard => ({
  id: 'chainBattle', eyebrow: c.title, title: 'The Old Road', lines: [...EVENING_BEFORE], deed: OLD_ROAD_WORDS, button: 'Walk beside her', film: filmOf(c.id, 'trial'),
});

/** The top of the hill, once she has reached it. */
export const topCard = (): ChainCard => ({ id: 'chainTop', eyebrow: 'The Old Road', title: 'Over the top', lines: [...AT_THE_TOP], button: 'Go home' });

/** The ceremony, begun and not needed. */
export function comeInCard(c: ChainDef): ChainCard {
  return {
    id: 'chainBinding',
    eyebrow: 'The Rookery, at night',
    title: 'The seventh place',
    lines: [
      'The Summoner: “The ring, the shoe, the letter, the sword, the crown. There are words for this. I have said them six times.”',
      'The circle did not light. Duchess had walked in, and across it, and there was chalk on her hooves.',
      'The Summoner looked at the chalk in her hand, and put it down. “I do not know what I would ask her for.”',
      'The six came out of the dark along the walls, and all of them bowed. She went by them to the hearth, turned once, and lay down. The fire caught by itself.',
      'Nobody bound her. She had been here all along.',
    ],
    deed: 'Sound the War Horn when it is full, and she will come.',
    art: c.eidolon,
    button: 'The seventh place',
    film: filmOf(c.id, 'binding'),
  };
}
