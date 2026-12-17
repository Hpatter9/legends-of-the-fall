// EIDOLON-FILM-WIRE (docs/notes/eidolon-film-wire.md): which of the Eidolon chains' films plays where, before the card that EIDOLON-CINE-OFF
// put in the old films' place. Each chain has up to three films, rendered in Blender (`tools/eidolon-film/`) and dropped into `src/films/`
// as `<chain>-prologue.mp4`, `<chain>-trial.mp4` and `<chain>-binding.mp4`; `build.mjs` copies whatever is there, lists it for offline play
// and tells the page which exist (`__FILMS__`), so a chain's films are added by adding its files. Each plays before its card:
// - the prologue before the prologue's card;
// - the "trial" film before the chain's trial battle, or, for a chain without a trial (Askel's), before its battle part (The Kennel Fires);
// - the binding before the binding's card (and its replay from the Pact Gallery).
// A chain without a film, or a film that fails to load or play, shows the card alone, as before. With reduced motion the card shows at once
// with a "Watch" button. None of it reads the Cinematics setting, as the cards did not. Pure: no DOM.

import { CHAINS, chainById, type ChainDef } from './sim/eidolonChainData';
import { chainOfBattle } from './sim/eidolonChains';
import { trialOfBattle, trialOfChainId } from './sim/eidolonTrials';

/** A chain's three films, in the order they come. */
export const FILM_PARTS = ['prologue', 'trial', 'binding'] as const;
export type FilmPart = (typeof FILM_PARTS)[number];

/** A film: its chain, which of the three, and where the page fetches it. */
export interface Film {
  chain: string;
  part: FilmPart;
  url: string;
}

/** The films the build found in `src/films/` (their names without `.mp4`): none outside a build (the tests). */
export const FILMS_HAD: readonly string[] = typeof __FILMS__ !== 'undefined' ? __FILMS__ : [];

/** A film's file name, without its folder or `.mp4`. */
export const filmName = (chain: string, part: FilmPart): string => `${chain}-${part}`;

/** A chain's film, if its file is among `have`. */
export function filmOf(chain: string, part: FilmPart, have: readonly string[] = FILMS_HAD): Film | undefined {
  const name = filmName(chain, part);
  return have.includes(name) ? { chain, part, url: `films/${name}.mp4` } : undefined;
}

/** The battle a chain's "trial" film plays before: its trial if it has one written, else its first battle part. */
export function filmBattle(c: ChainDef): string | undefined {
  const t = c.trial ? trialOfChainId(c.id) : undefined;
  if (t) return t.id;
  for (const p of c.parts) if (p.goal.kind === 'battle' && p.goal.battle) return p.goal.battle;
  return undefined;
}

/** The film before a battle's card: the chain's "trial" film when this is that battle; undefined for any other battle (another part, a
 *  quest-board battle, or a chain whose film is not in). */
export function filmOfBattle(battle: string, have: readonly string[] = FILMS_HAD): Film | undefined {
  const c = trialOfBattle(battle) ? chainById(trialOfBattle(battle)!.chain) : chainOfBattle(battle);
  if (!c || filmBattle(c) !== battle) return undefined;
  return filmOf(c.id, 'trial', have);
}

/** What the page does with a card that may have a film: play the film then show the card, show the card with a "Watch" button (reduced
 *  motion), or the card alone (no film). */
export type FilmPlan = 'play' | 'offer' | 'card';
export function filmPlan(film: Film | undefined, reducedMotion: boolean): FilmPlan {
  if (!film) return 'card';
  return reducedMotion ? 'offer' : 'play';
}

/** How a film's playing ended: it ran to its end, the player skipped it, or it could not load or play (the card shows all the same). */
export type FilmEnd = 'ended' | 'skipped' | 'failed';

/** How long the page waits for a film to start before it gives up on it and shows the card (a file that will not load or decode). */
export const FILM_START_MS = 6000;

/** The longest a film is let run past its own length before the page ends it (a video that stalls part way). */
export const FILM_SLACK_MS = 4000;

/** When a playing film is given up on: its length known, `FILM_SLACK_MS` past it; before that, `FILM_START_MS` from the start with
 *  nothing shown. Times in ms from the start of its playing. */
export function filmDeadline(started: boolean, lengthS: number): number {
  return started && Number.isFinite(lengthS) && lengthS > 0 ? lengthS * 1000 + FILM_SLACK_MS : FILM_START_MS;
}

/** Every film a chain written so far could have, by name: what `src/films/` may hold. */
export const FILM_NAMES: readonly string[] = CHAINS.flatMap((c) => FILM_PARTS.map((p) => filmName(c.id, p)));
