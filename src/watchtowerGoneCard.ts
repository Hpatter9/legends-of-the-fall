// WATCHTOWER-GONE (docs/notes/watchtower-gone.md): the card that tells a save, once, that its Watchtower is gone and what came back: a card of
// the standard ornate menu, a line each (`watchtowerGoneLines`), and a way to the Castle.

import { menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import { watchtowerGoneLines, type WatchtowerGone } from './sim/watchtowerGone';

/** Show the pay-back's card. `more`: the castle has a building left to raise. `onCastle` opens the Castle; `onClose` runs once it is gone. */
export function showWatchtowerGone(g: WatchtowerGone, more: boolean, onCastle: () => void, onClose: () => void): void {
  const menu = ornateMenu({ id: 'towerGoneCard', eyebrow: 'The Last Keep', title: 'The Watchtower is gone', sub: 'And paid back in full', onClose });
  menuNote(menu.body, 'It no longer earned its place in the castle, so the builders have taken it down.');
  const well = menuWell(menu.body);
  well.classList.add('ggLines');
  const [total, ...rest] = watchtowerGoneLines(g, more);
  well.append(Object.assign(document.createElement('b'), { className: 'ggTotal', textContent: total }));
  for (const line of rest) well.append(Object.assign(document.createElement('div'), { textContent: line }));
  menuFoot(menu, { back: { word: 'close' }, primary: { label: 'The Castle', onClick: () => (menu.close(), onCastle()) } });
}
