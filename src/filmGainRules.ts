// FIX-SOUND (docs/notes/fix-sound.md): how far each film is turned down as it plays, on top of the player's own volume, so that every film is about as loud
// as the game's music: they were made from -16 to -28 LUFS, one twice as loud as another. Each one's loudness is measured
// (`filmLoudness.json`, written by tools/fix-sound/films.mjs); the films are not encoded again. A video can only be turned down: a film
// quieter than the music plays as it is. Pure: no DOM.

import loudness from './filmLoudness.json';

/** Each film's measured loudness (integrated LUFS), by its name. */
export const FILM_LUFS: Readonly<Record<string, number>> = loudness;
/** The loudness a film is brought down to (LUFS): the game's music's own at the speakers, with the slider at full. */
export const FILM_TARGET_LUFS = -24;
/** What a film with no measure is taken for: about what most of them are. */
const USUAL_LUFS = -20;

/** The gain (0 to 1) for a film by its name. */
export const filmGain = (name: string): number => Math.min(1, 10 ** ((FILM_TARGET_LUFS - (FILM_LUFS[name] ?? USUAL_LUFS)) / 20));

/** ONE-SCORE: the films whose file holds their sounds alone: the page's own music plays on under them (`filmOverMusic`), so the opening has one piece from
 *  end to end. Every other film carries its own, and the page's is held. */
export const FILMS_OVER_MUSIC: readonly string[] = ['intro'];
