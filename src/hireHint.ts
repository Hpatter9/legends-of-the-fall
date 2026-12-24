// The line in place over the Hire button when a run starts with no hero (`#hireHint`). Pure: no DOM.

const COUNT_WORDS = ['', 'one hero is', 'two are', 'three are', 'four are', 'five are'];
/** The hint over the Hire button when a run starts with no hero: it counts the party picked for the run (a new save's is three). */
export const hireHintWords = (pool: number): string =>
  `Hire to start: your ${COUNT_WORDS[pool] || 'heroes are'} the pool you hire from. Tap Hire below for ${pool === 1 ? 'one, then drag them' : 'two, then drag each'} onto a blue tile.`;
