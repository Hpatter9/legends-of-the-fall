// QUIET-NOTICES (docs/notes/quiet-notices.md): the one card for spells newly unlocked, in place of a toast a spell. A Mage Tower level
// opens a tier of every school's spells at once; the card names the tier (or tiers, when several were owed together) and shows the new
// spells as a row of their emblems with their names, with one way to the Spells page and Close. The standard ornate menu
// (`ornateMenu.ts`, docs/notes/ui-standard.md); the words are `noticeRules.ts`.

import { menuFoot, ornateMenu } from './ornateMenu';
import { play } from './render/sound';
import { spellIcon } from './spellIcons';
import { SPELLS } from './sim/spells';
import { spellsWords, tierLabel, type Notice } from './noticeRules';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** QUIET-NOTICES 2: a name breaks only at its spaces (the stylesheet); a name whose longest word is still wider than its cell takes the type
 *  a step smaller, then another (`fit1`, `fit2`), so no word is ever split or spills into its neighbour. */
export function fitNames(card: HTMLElement): void {
  for (const n of card.querySelectorAll<HTMLElement>('.stName')) {
    n.classList.remove('fit1', 'fit2');
    if (n.scrollWidth <= n.clientWidth + 0.5) continue;
    n.classList.add('fit1');
    if (n.scrollWidth <= n.clientWidth + 0.5) continue;
    n.classList.replace('fit1', 'fit2');
  }
}

/** Put the card up. `go` opens the Spells page; `then` runs once the card has gone, however it went. */
export function showSpellTier(n: Extract<Notice, { kind: 'spells' }>, go: () => void, then: () => void = () => {}): void {
  const w = spellsWords(n);
  const menu = ornateMenu({ id: 'spellTier', eyebrow: 'The Mage Tower', title: w.title, sub: w.sub, onClose: then });
  menu.root.dataset.count = String(w.count);
  // (many spells at once, a tier of every school: the emblems shrink so the card never scrolls)
  menu.card.classList.add('stCard');
  menu.card.dataset.size = w.count > 12 ? 'small' : w.count > 6 ? 'mid' : 'large';
  for (const t of n.tiers) {
    const sec = el('section', 'stTier');
    sec.append(el('h3', 'omSectionHead', tierLabel(t)));
    const row = el('div', 'stRow');
    for (const id of t.spells) {
      const cell = el('div', 'stSpell');
      const ic = el('span', 'stIcon');
      ic.append(spellIcon(id));
      cell.append(ic, el('span', 'stName', SPELLS[id]?.name ?? id));
      row.append(cell);
    }
    sec.append(row);
    menu.body.append(sec);
  }
  menuFoot(menu, { back: { word: 'close' }, primary: { label: 'To the spells', onClick: () => (menu.close(), go()) } });
  fitNames(menu.card);
  // (and again once the game's type has loaded, should it not have yet: the widths are the font's)
  void document.fonts?.ready.then(() => fitNames(menu.card));
  play('levelUp');
}
