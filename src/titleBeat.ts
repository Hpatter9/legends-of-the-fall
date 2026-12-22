// FIRST-HOUR-2 (docs/notes/first-hour-2.md): the title beat. The new-player review opened cold on "Choose your king", with no word of what
// the game is. A new save now meets one standard ornate card first: the game's name and one line of its story, and a single "Begin". It is
// shown once, before the king pick, and only to a save that has no king yet (a test page with a seed skips it, as it skips the pick).

import { menuFoot, menuNote, ornateMenu } from './ornateMenu';
// (ART-WIRE-7: the opening backdrop painted for the title, the king pick and the starter pick, art-source/first-hour-2/opening-backdrop.png)
import backdropUrl from './art/first-hour/opening-backdrop.webp';

/** The card's words (the tests read them). */
export const TITLE_BEAT = {
  eyebrow: 'A tale of the fall',
  title: 'Legends of the Last Keep',
  line: 'Nine armies have broken the kingdom. One keep still stands, and its ruler calls the last heroes to the walls. Choose the crown that leads them.',
  go: 'Begin',
} as const;

/** The painting behind the card, darkened to its foot (the intro film shows it until its first frame). */
export const TITLE_PICTURE = `linear-gradient(#0b151300, #0b151366 60%, #0b1513aa), url(${backdropUrl})`;

/** The title card; settles when Begin is tapped. */
export function titleBeat(): Promise<void> {
  const menu = ornateMenu({ id: 'titleBeat', kind: 'sheet', eyebrow: TITLE_BEAT.eyebrow, title: TITLE_BEAT.title, label: TITLE_BEAT.title });
  menu.root.style.backgroundImage = TITLE_PICTURE;
  menu.root.style.backgroundSize = 'cover';
  menuNote(menu.body, TITLE_BEAT.line).classList.add('tbLine');
  const holdEscape = (e: KeyboardEvent) => {
    if (e.key === 'Escape') e.stopPropagation();
  };
  window.addEventListener('keydown', holdEscape, true);
  return new Promise((done) => {
    menuFoot(menu, {
      primary: {
        label: TITLE_BEAT.go,
        onClick: () => {
          window.removeEventListener('keydown', holdEscape, true);
          menu.close();
          done();
        },
      },
    });
  });
}
