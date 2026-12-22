// SAVE-FORMAT: the words of the card for a newer version's save (`newerSave.ts`). Pure: no Pixi, no DOM.
export const NEWER_SAVE_WORDS = {
  title: 'This save is from a newer version',
  start: [
    'Your keep was last played on a newer version of the game than this one. Opening it here could lose what is new in it, so it has been left exactly as it is.',
    'Update the game to carry on. Nothing is lost.',
  ],
  code: [
    'That code is from a newer version of the game than this one. Loading it here could lose what is new in it, so nothing has been changed.',
    'Update the game, then load the code again. Or carry on with the keep you have here.',
  ],
  store: 'Update it from the store you got it from.',
  update: 'Update the game',
  stay: 'Keep this keep',
  copy: { title: 'Copy save code', line: 'Your whole keep as a code, to keep it safe' },
} as const;
