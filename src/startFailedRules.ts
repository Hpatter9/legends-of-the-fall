// FIX-SAVES 2 (docs/notes/fix-saves.md): the words of the card shown when the game cannot start. Pure: no Pixi, no DOM.

export const START_FAILED_WORDS = {
  title: 'The game could not start',
  lines: [
    'Something went wrong as the game started. Your saved game is still on this phone.',
    'Try again first. If it keeps happening, copy your save code: it is your whole keep, and it can be loaded here or on another phone once this is mended.',
  ],
  /** The line that names the fault, for a report. */
  fault: (err: string): string => `What went wrong: ${err}`,
  again: { title: 'Try again', line: 'Load the game again' },
  copy: { title: 'Copy save code', line: 'Your whole keep as a code, to keep it safe' },
  report: { title: 'Report a problem', line: 'What went wrong, to send to the maker' },
  over: { title: 'Start over', line: 'Wipes all progress: heroes, crowns, castle, armies and relics. Settings stay.' },
  sure: { title: 'Sure? Tap again', line: 'This cannot be undone. Copy your save code first if you want the keep back.' },
} as const;

/** How long the second tap of Start over is waited for (ms), as in Settings. */
export const SURE_MS = 4000;

/** A fault's text for the card: one line, not too long (a stack or a long message is cut). */
export function faultText(err: unknown): string {
  const raw = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  const line = raw.split('\n')[0].trim() || 'unknown';
  return line.length > 160 ? `${line.slice(0, 157)}...` : line;
}
