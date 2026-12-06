// KEPT-RELICS 4 (docs/notes/kept-relics-4.md): the card that tells a save, once, what its gear was paid back with: a card of the standard
// ornate menu, the crowns and the relic shards a line each (`gearGoneLines`), and a way to the Reliquary.

import { menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import { relicIcon } from './relicLook';
import { gearGoneLines, type GearGone } from './sim/gearGone';
import { rankOf } from './sim/keptCollection';
import type { Meta } from './sim/meta';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** Show the pay-back's card. `onReliquary` opens the Reliquary; `onClose` runs once it is gone. */
export function showGearGone(m: Meta, g: GearGone, onReliquary: () => void, onClose: () => void): void {
  const menu = ornateMenu({ id: 'gearGoneCard', eyebrow: 'The Last Keep', title: 'The gear is gone', sub: 'Relics take its place', onClose });
  menuNote(menu.body, 'The king now carries three relics for the whole party, set in the War Council. Your gear has been paid back:');
  const well = menuWell(menu.body);
  well.classList.add('ggLines');
  const [total, ...rest] = gearGoneLines(g);
  well.append(el('b', 'ggTotal', total));
  for (const line of rest.filter((l) => !/ shards$/.test(l))) well.append(el('div', '', line));
  if (g.shards.length) {
    const row = el('div', 'ggShards');
    for (const s of g.shards) {
      const cell = el('span', 'ggShard');
      cell.append(relicIcon(s.id, Math.max(1, rankOf(m, s.id)), { px: 36, room: true }), el('small', '', `×${s.n}`));
      row.append(cell);
    }
    menu.body.append(row);
  }
  menuFoot(menu, { back: { word: 'close' }, primary: { label: 'The Reliquary', onClick: () => (menu.close(), onReliquary()) } });
}
