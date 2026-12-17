// EIDOLON-CINE-OFF (docs/notes/eidolon-cine-off.md): the cards that stand in for the Eidolon chains' films: a plain card of the standard
// ornate menu, its words from `eidolonCineRules.ts` and, for a binding, the Eidolon's card art over them. Each waits for its button (or
// Close, or Escape) and then resolves, so the page goes on as it did after the film.

import { menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import { cardUrl } from './eidolonCall';
import type { ChainCard } from './eidolonCineRules';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** Show a chain's card and wait for it to go. */
export function showChainCard(c: ChainCard): Promise<void> {
  return new Promise((done) => {
    const menu = ornateMenu({ id: c.id, eyebrow: c.eyebrow, title: c.title, sub: c.sub, onClose: () => done() });
    if (c.art) {
      const pic = el('img', 'eccArt');
      pic.alt = '';
      pic.draggable = false;
      pic.src = cardUrl(c.art);
      menu.body.append(pic);
    }
    const well = menuWell(menu.body);
    well.classList.add('eccLines');
    for (const line of c.lines) well.append(el('p', '', line));
    if (!c.lines.length) menuNote(menu.body, c.title);
    menuFoot(menu, { back: { word: 'close' }, primary: { label: c.button, onClick: () => menu.close() } });
  });
}
