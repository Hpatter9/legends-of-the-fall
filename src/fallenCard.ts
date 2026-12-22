// LIVES-KEPT (docs/notes/lives-kept.md): the camp's card for a run that ended with its page closed, shown once as a notice (`noticeRules.ts`).
import { FALLEN_WORDS } from './livesKeptRules';
import { menuFoot, menuNote, menuWell, ornateMenu, type OrnateMenu } from './ornateMenu';

export function showFallen(label: string, done: () => void): OrnateMenu {
  const menu = ornateMenu({ id: 'runFallen', eyebrow: FALLEN_WORDS.eyebrow, title: FALLEN_WORDS.title, sub: label.charAt(0).toUpperCase() + label.slice(1), onClose: done });
  menuNote(menuWell(menu.body), FALLEN_WORDS.line);
  menuFoot(menu, { back: { word: 'close' } });
  return menu;
}
