// RAVENS (docs/design/ravens.md, stage 1 in docs/notes/ravens-1.md): summoning is a plea for aid. The keep sends carrier ravens to heroes
// across the land; a hero's replies are pleas received until it answers your call; an owned hero's further replies renew its oath. The
// game's words for it, in one place, so every screen says the same. Words only: the sim keeps its own names (`Meta.stones`, `Meta.unlock`,
// `Meta.shards`, `summon`), and the odds, rewards and pity are as they were. Pure: no Pixi, no DOM.

/** The currency (once summoning stones), by name. */
export const RAVENS = 'Ravens';
/** The building and tab (once the Summoning Sanctum and the Recruit tab). */
export const ROOKERY = 'the Rookery';
export const ROOKERY_NAME = 'The Rookery';
/** The daily free draw. */
export const DAWN_RAVEN = 'the dawn raven';

const plural = (n: number, one: string, many: string): string => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;

/** The currency's bare word beside a number shown on its own (a tile's label under its count): "raven", "ravens". */
export const ravenWord = (n: number): string => (n === 1 ? 'raven' : 'ravens');
/** A sum of the currency: "1 raven", "10 ravens". */
export const ravens = (n: number): string => plural(n, 'raven', 'ravens');
/** A not-yet-joined hero's progress (once its shards): "1 plea", "7 pleas". */
export const pleas = (n: number): string => plural(n, 'plea', 'pleas');
/** An owned hero's further replies (once its rank shards; they still rank it up): "1 renewed oath", "3 renewed oaths". */
export const oaths = (n: number): string => plural(n, 'renewed oath', 'renewed oaths');
/** A hero's bar towards joining: "Pleas received 7/10". */
export const pleasReceived = (have: number, need: number): string => `Pleas received ${have}/${need}`;
/** A hero who has joined: "<Hero> answers your call". */
export const answersCall = (name: string): string => `${name} answers your call`;
/** A hero's replies as a reward: pleas from a hero not yet with you, renewed oaths from one who is, or (not known here) replies. */
export const heroReplies = (n: number, name: string, owned?: boolean): string =>
  `${owned === true ? oaths(n) : owned === false ? pleas(n) : plural(n, 'reply', 'replies')} from ${name}`;
