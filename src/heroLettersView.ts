// RAVENS stage 3 (docs/notes/ravens-3.md): a hero's Letters, as its cards show them: the replies its ravens have brought back, one a plea
// milestone (the raven come back with nothing, the letter read, the hero weighing it, the hero answering), in order, each under its own
// small heading, the newest lit. The words are the hero's own (`ravenLetters.ts`); which are open is `lettersOf` (`heroHorizonRules.ts`).
// A secret hero has none.

import { LETTER_HEADS, type Letter } from './heroHorizonRules';

/** The Letters block: a heading, then each letter as a folded note (its stage's heading and the hero's words). */
export function lettersBlock(letters: readonly Letter[]): HTMLElement {
  const box = document.createElement('section');
  box.className = 'heroLetters';
  const head = document.createElement('h3');
  head.className = 'heroLettersHead';
  head.textContent = 'Letters';
  box.append(head);
  letters.forEach((l, i) => {
    const note = document.createElement('figure');
    note.className = `heroLetter${i === letters.length - 1 ? ' newest' : ''}`;
    note.dataset.stage = l.stage;
    const cap = document.createElement('figcaption');
    cap.textContent = LETTER_HEADS[l.stage];
    const words = document.createElement('blockquote');
    words.textContent = l.text;
    note.append(cap, words);
    box.append(note);
  });
  return box;
}
