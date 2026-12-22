// EIDOLON-FILM-WIRE (docs/notes/eidolon-film-wire.md): which of the Eidolon chains' films plays where, before the card that EIDOLON-CINE-OFF
// put in the old films' place. Each chain has up to four films, rendered in Blender (`tools/eidolon-film/`) and dropped into `src/films/`
// as `<chain>-prologue.mp4`, `<chain>-part.mp4`, `<chain>-trial.mp4` and `<chain>-binding.mp4`; `build.mjs` copies whatever is there, lists
// it for offline play and tells the page which exist (`__FILMS__`), so a chain's films are added by adding its files. Each plays before
// its card:
// - the prologue before the prologue's card;
// - the part film before the chain's battle part (each chain has one: Askel's The Kennel Fires, Vaelkhar's The Guest Wing);
// - the trial film before the chain's trial battle, for a chain that has one;
// - the binding before the binding's card (and its replay from the Pact Gallery).
// A chain without a film, or a film that fails to load or play, shows the card alone, as before. With reduced motion the card shows at once
// with a "Watch" button. None of it reads the Cinematics setting, as the cards did not. Pure: no DOM.

import { CHAINS, chainById, type ChainDef } from './sim/eidolonChainData';
import { chainOfBattle } from './sim/eidolonChains';
import { trialOfBattle, trialOfChainId } from './sim/eidolonTrials';

/** A chain's three films, in the order they come. */
export const FILM_PARTS = ['prologue', 'part', 'trial', 'binding'] as const;
export type FilmPart = (typeof FILM_PARTS)[number];

/** A film: its name (its file's, without `.mp4`), where the page fetches it, and for an Eidolon chain's, its chain and which of its films
 *  it is. FILM-WIRE-2: any film in `src/films/` plays by its name (`storyFilmRules.ts`); a film may name another to play in its place
 *  when it cannot be fetched (`fallback`: a ruler's cut of the ending, fetched when due, falls back to the Iron Stag's, kept offline). */
export interface Film {
  name: string;
  url: string;
  chain?: string;
  part?: FilmPart;
  fallback?: Film;
}

/** A film by its file's name, whatever it is, if its file is among `have`. */
export function filmNamed(name: string, have: readonly string[] = FILMS_HAD): Film | undefined {
  return have.includes(name) ? { name, url: `films/${name}.mp4` } : undefined;
}

/** The films the build found in `src/films/` (their names without `.mp4`): none outside a build (the tests). */
export const FILMS_HAD: readonly string[] = typeof __FILMS__ !== 'undefined' ? __FILMS__ : [];

/** A film's file name, without its folder or `.mp4`. */
export const filmName = (chain: string, part: FilmPart): string => `${chain}-${part}`;

/** A chain's film, if its file is among `have`. */
export function filmOf(chain: string, part: FilmPart, have: readonly string[] = FILMS_HAD): Film | undefined {
  const name = filmName(chain, part);
  return have.includes(name) ? { name, chain, part, url: `films/${name}.mp4` } : undefined;
}

/** The battle a chain's battle film plays before: the part film before its battle part (its first, should it ever have more), the trial
 *  film before its trial (none for a chain without one). */
export function filmBattle(c: ChainDef, part: 'part' | 'trial'): string | undefined {
  if (part === 'trial') return c.trial ? trialOfChainId(c.id)?.id : undefined;
  for (const p of c.parts) if (p.goal.kind === 'battle' && p.goal.battle) return p.goal.battle;
  return undefined;
}

/** The film before a battle's card: the chain's part film before its battle part, its trial film before its trial; undefined for any other
 *  battle (a quest-board battle) or a chain whose film is not in. */
export function filmOfBattle(battle: string, have: readonly string[] = FILMS_HAD): Film | undefined {
  const t = trialOfBattle(battle);
  const c = t ? chainById(t.chain) : chainOfBattle(battle);
  if (!c) return undefined;
  const part = filmBattle(c, 'trial') === battle ? 'trial' : filmBattle(c, 'part') === battle ? 'part' : undefined;
  return part ? filmOf(c.id, part, have) : undefined;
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

/** FILM-WIRE-2: how long a film with a fallback (a ruler's cut, fetched when due and not kept offline) is waited for before its fallback
 *  (kept offline) is fetched in its place. */
export const FILM_CUT_WAIT_MS = 8000;

/** When a playing film is given up on: its length known, `FILM_SLACK_MS` past it; before that, `FILM_START_MS` from the start with
 *  nothing shown (and `FILM_CUT_WAIT_MS` more for a film with a fallback, which may be fetched first). Times in ms from the start of its
 *  playing, or from `atS` seconds into it (the game put away and back: only what is left of the film is waited for). */
export function filmDeadline(started: boolean, lengthS: number, hasFallback = false, atS = 0): number {
  if (started && Number.isFinite(lengthS) && lengthS > 0) return Math.max(0, lengthS - atS) * 1000 + FILM_SLACK_MS;
  return FILM_START_MS + (hasFallback ? FILM_CUT_WAIT_MS : 0);
}

/** INTRO-SHADOW: how long the intro's last picture takes to clear off the page it hands over to (the king's pick, raised under it). */
export const FILM_CLEAR_MS = 320;

/** Every film a chain written so far could have, by name: what `src/films/` may hold. */
export const FILM_NAMES: readonly string[] = CHAINS.flatMap((c) => FILM_PARTS.map((p) => filmName(c.id, p)));
