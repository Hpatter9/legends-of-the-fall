// How the game writes a number a player reads: whole, with a comma at each thousand ("12,850 crowns"), the same on every page and
// notice. Pure: no Pixi, no DOM.

/** A count in words on the page: rounded, with the thousands' comma. */
export const commas = (n: number): string => Math.round(n).toLocaleString('en-GB');
