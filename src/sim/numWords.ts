// How the game writes a number a player reads: whole, with a comma at each thousand ("12,850 crowns"), the same on every page and
// notice. Pure: no Pixi, no DOM.

/** A count in words on the page: rounded, with the thousands' comma. */
export const commas = (n: number): string => Math.round(n).toLocaleString('en-GB');

/** A count with its noun, the noun agreeing with it: "1 fight", "2 fights", "12,850 crowns" (`many` for a plural that is not the noun and an s:
 *  "hero", "heroes"). */
export const count = (n: number, one: string, many = `${one}s`): string => `${commas(n)} ${Math.round(n) === 1 ? one : many}`;
