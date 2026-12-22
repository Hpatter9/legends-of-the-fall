// LIVES-KEPT (docs/notes/lives-kept.md): the words for a run's lives where it is carried on, and for a run that ended as its page closed.
// Pure: no Pixi, no DOM.

/** The lives a run to carry on has left: "7 lives left". */
export const livesLine = (left: number): string => (left > 0 ? `${left} ${left === 1 ? 'life' : 'lives'} left` : 'No lives left');

/** The card for a run whose last fight was lost as the page closed. */
export const FALLEN_WORDS = { eyebrow: 'Defeat', title: 'Your run is over', line: 'Your whole party had fallen, with no lives left to raise them, when the game was closed.' };

/** A button that carries a saved run on, with its lives: "Continue · 7 lives left" (the word alone for a run without lives). */
export const resumeWord = (word: string, left?: number | null): string => (left === undefined || left === null ? word : `${word} · ${livesLine(left)}`);
