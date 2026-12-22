// FIX-SAVES (docs/notes/fix-saves.md): the game open in two tabs or windows of one browser. Each holds the keep in memory and saves
// the whole of it; the tab left behind, still holding the keep as it was, wrote it back over the newer one the next time it saved (a
// wave's end, or its save as it is put away), and what was earned in the other tab was gone. The browser tells a page when another
// page of the site has changed the storage (the `storage` event, never sent to the page that made the change): once another page has
// written a save, this page's keep is the old one, so it stops saving (`saveGuard.ts` `stopSaves`) and says so, with one way on: load the
// game again, from the newer save. Start over or Load save code in another tab is the same: this tab must not write the old game back.
// Pure rules: no Pixi, no DOM.

/** The saves a page holds in memory and writes whole: another page writing one of these has made this page's copy the old one. */
export const TAKEN_KEYS: readonly string[] = ['legends.meta', 'legends.run', 'legends.questRun', 'legends.muster', 'legends.road', 'legends.roadStones'];

/** Whether a change another page made to the storage takes the game over from this page: one of the saves written or removed, or the
 *  whole storage cleared (`key` null). Settings, sound, tips and the marks of what has been shown do not. */
export const takenOver = (key: string | null): boolean => key === null || TAKEN_KEYS.includes(key);

export const OTHER_TAB_WORDS = {
  title: 'The game is open elsewhere',
  lines: [
    'This keep has been opened and played in another tab or window, so the game here has stopped saving: it would have written this older keep over the newer one.',
    'Carry on there, or load the game again here to pick up the newer keep.',
  ],
  reload: 'Load the game again',
} as const;
