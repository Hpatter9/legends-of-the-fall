// NO-SCROLL (docs/notes/no-scroll.md): the rules of a list shown as pages in place of a scroll, kept free of the DOM so a test can read
// them; the page's side is `pager.ts`. The owner: "I don't like the menus still. They are too long. There shouldn't be any scrolling,
// like on the main menus."
//
// - A page holds as many tiles as the room it is given fits whole: so many across, so many down, never fewer than one of each.
// - The pages are turned by the arrows, a dot, or a swipe; never off either end.
// - A thing's page is found from its place in the list (an equipped spell, the hero last viewed), and a list that shrinks (a search, a
//   filter) keeps the page it was on only while that page still exists.

/** How many tiles fit across and down a room: whole tiles only, with `gap` between them, and at least one each way. */
export function gridFit(roomW: number, roomH: number, tileW: number, tileH: number, gap = 0): { cols: number; rows: number; per: number } {
  const fit = (room: number, tile: number) => Math.max(1, Math.floor((room + gap) / Math.max(1, tile + gap)));
  const cols = fit(roomW, tileW);
  const rows = fit(roomH, tileH);
  return { cols, rows, per: cols * rows };
}

/** How many rows of a fixed height fit a room (a list of rows, as the secret heroes): at least one. */
export function rowsFit(roomH: number, rowH: number, gap = 0): number {
  return gridFit(1, roomH, 1, rowH, gap).rows;
}

/** How many pages a list of `count` makes at `per` a page: at least one, so an empty list still shows its page. */
export function pageCount(count: number, per: number): number {
  return Math.max(1, Math.ceil(count / Math.max(1, per)));
}

/** The page the `index`th thing of the list is on (the first page for a thing not in it). */
export function pageOf(index: number, per: number): number {
  return index < 0 ? 0 : Math.floor(index / Math.max(1, per));
}

/** A page kept on the list: never before the first or past the last. */
export function clampPage(page: number, count: number, per: number): number {
  return Math.max(0, Math.min(pageCount(count, per) - 1, Math.floor(page)));
}

/** The things on a page. */
export function pageItems<T>(list: readonly T[], page: number, per: number): T[] {
  const p = clampPage(page, list.length, per);
  return list.slice(p * per, p * per + per);
}

/** How far a finger must go across, and more across than down, for a swipe to turn the page. */
export const SWIPE_FAR = 40;

/** The way a swipe turns the page: +1 to the next (a finger going left), -1 to the one before, 0 for a tap or a drag downwards. */
export function swipeTurn(dx: number, dy: number): -1 | 0 | 1 {
  if (Math.abs(dx) < SWIPE_FAR || Math.abs(dx) <= Math.abs(dy) * 1.2) return 0;
  return dx < 0 ? 1 : -1;
}

/** The page after a turn of `by` (an arrow or a swipe), kept on the list. */
export function turnPage(page: number, by: number, count: number, per: number): number {
  return clampPage(page + by, count, per);
}
