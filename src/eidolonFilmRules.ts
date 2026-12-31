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
import { stepOfBattle, stepOfChainId } from './sim/eidolonTrials';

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
  /** ARMY-FILMS: played from here (seconds) to its end: the short version of a film is its own last part, so it costs no file of its own. */
  from?: number;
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
  if (part === 'trial') return c.trial ? stepOfChainId(c.id)?.id : undefined;
  for (const p of c.parts) if (p.goal.kind === 'battle' && p.goal.battle) return p.goal.battle;
  return undefined;
}

/** The film before a battle's card: the chain's part film before its battle part, its trial film before its trial; undefined for any other
 *  battle (a quest-board battle) or a chain whose film is not in. */
export function filmOfBattle(battle: string, have: readonly string[] = FILMS_HAD): Film | undefined {
  const t = stepOfBattle(battle);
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

/** How long the page waits for a film's first frame before it gives up on it and goes on (a file that will not load or decode, a
 *  connection too slow to bring it). */
export const FILM_START_MS = 4000;

/** How long a film that has begun may stand still before it is given up on (a video that stalls part way). */
export const FILM_STALL_MS = 4000;

/** FILM-WIRE-2: how long a film with a fallback (a ruler's cut, fetched when due and not kept offline) is waited for before its fallback
 *  (kept offline) is fetched in its place. */
export const FILM_CUT_WAIT_MS = 8000;

/** How long a film is given from now, in ms: before its first frame `FILM_START_MS` (and `FILM_CUT_WAIT_MS` more for a film with a
 *  fallback, which may be fetched first); once it plays, `FILM_STALL_MS` from the last time it moved on. */
export function filmDeadline(started: boolean, hasFallback = false): number {
  if (started) return FILM_STALL_MS;
  return FILM_START_MS + (hasFallback ? FILM_CUT_WAIT_MS : 0);
}

/** INTRO-SHADOW: how long a skipped film's sound takes to fade (its picture goes at once). */
export const FILM_HUSH_MS = 200;

/** INTRO-SHADOW: how long the intro's last picture takes to clear off the page it hands over to (the king's pick, raised under it). */
export const FILM_CLEAR_MS = 320;

/** Every film a chain written so far could have, by name: what `src/films/` may hold. */
export const FILM_NAMES: readonly string[] = CHAINS.flatMap((c) => FILM_PARTS.map((p) => filmName(c.id, p)));

/** NO-PLAY-MARK (the owner: "each video has a fraction of a second clip of a grey screen with a black play button"): Android's web view draws a picture of its
 *  own, a play mark on grey, on any video with no `poster`, until its first frame. Every video the game makes is given this clear one, so what shows is what
 *  is behind it. */
export const CLEAR_POSTER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
