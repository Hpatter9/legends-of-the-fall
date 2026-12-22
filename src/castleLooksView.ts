// BUILDING-LOOKS (docs/notes/building-looks.md): the drawer of a building's looks, or the keep's: a small picture of each one it has had, the
// one on show marked, the price on the button of each still to buy (it asks once before the crowns go). A standard drawer, low on the
// screen, so the map above it shows the choice at once. The rules are `sim/castleLooks.ts`.

import { menuFoot, menuNote, ornateMenu, type OrnateMenu } from './ornateMenu';
import { medal } from './paintedButton';
import { play } from './render/sound';
import { buyLook, latestLook, lookPrice, ownsLook, shownLook, wearLook, type DressId, type LooksMeta } from './sim/castleLooks';
import { ART_STAND_IN } from './sim/keepMap';
import { siteName, type SiteId } from './sim/castle';
import { count } from './sim/numWords';
import { twoTap } from './twoTap';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** The keep's six stages by name (KEEP-MAP 3). */
const STAGE_NAMES = ['Old tower', 'Turrets', 'Donjon', 'Chapel wing', 'Spires', 'Citadel'];
const looksName = (id: DressId): string => (id === 'keep' ? 'the keep' : `the ${siteName(id)}`);
export const lookName = (id: DressId, look: number): string => (id === 'keep' ? STAGE_NAMES[look] : `Level ${look + 1}`);

/** A look's picture: the map's own. */
export const lookUrl = (id: DressId, look: number): string => `ui/keep-map/${id === 'keep' ? 'keep' : `b-${ART_STAND_IN[id as SiteId] ?? id}`}-${look}.webp`;

/** The line on a building's own card: how many looks it has and which is on show; none while it has had only one. */
export function looksLine(m: LooksMeta, id: DressId): string | null {
  const latest = latestLook(m, id);
  if (latest < 1) return null;
  const shown = shownLook(m, id);
  return shown === latest ? `${latest + 1} so far · its latest is on show` : `${latest + 1} so far · ${lookName(id, shown)} is on show`;
}

export interface LooksHooks {
  /** A look was bought or shown: save it, draw the map and the purse again. */
  onChange: () => void;
  onClose?: () => void;
}

export function openLooks(m: LooksMeta, id: DressId, hooks: LooksHooks): OrnateMenu {
  const menu = ornateMenu({ id: 'castleLooks', kind: 'drawer', asked: true, eyebrow: 'The Keep', title: `Dress ${looksName(id)}`, sub: 'Looks only: nothing it gives changes', onClose: hooks.onClose });
  menu.root.classList.add('kmBuildVeil');
  menu.root.dataset.dress = id;
  const draw = (): void => {
    const latest = latestLook(m, id);
    const shown = shownLook(m, id);
    const line = menuNote(document.createElement('div'), 'A look is bought once and kept for ever.');
    line.setAttribute('aria-live', 'polite');
    const row = el('div', 'clRow');
    for (let i = 0; i <= latest; i++) {
      const name = lookName(id, i);
      const card = el('div', `clLook${i === shown ? ' on' : ''}`);
      const pic = el('img', 'clPic');
      pic.src = lookUrl(id, i);
      pic.alt = '';
      pic.draggable = false;
      const b = el('button', 'clBtn');
      b.type = 'button';
      if (i === shown) {
        b.append('On show');
        b.disabled = true;
      } else if (ownsLook(m, id, i)) {
        b.append('Show');
        b.setAttribute('aria-label', `Show ${name}`);
        b.addEventListener('click', () => {
          if (!wearLook(m, id, i)) return;
          play('ledger');
          hooks.onChange();
          draw();
        });
      } else {
        const price = lookPrice(id, i);
        const words = price.toLocaleString('en-GB');
        b.append(medal('crowns'), words);
        b.setAttribute('aria-label', `Buy ${name} for ${count(price, 'crown')}`);
        if (m.crowns < price) {
          b.disabled = true;
          b.classList.add('short');
        } else {
          // (asked once, by name and price in the line above, before the crowns go)
          b.addEventListener('click', () => (line.textContent = `Buy the ${name} look for ${words} crowns? Tap again.`));
          twoTap(b, 'Buy?', () => {
            if (!buyLook(m, id, i)) return;
            play('coinClaim');
            hooks.onChange();
            draw();
          });
        }
      }
      card.append(pic, el('b', '', name), b);
      row.append(card);
    }
    menu.body.replaceChildren(line, row);
  };
  draw();
  menuFoot(menu, { back: { word: 'close' } });
  return menu;
}
