// KEPT-RELICS (docs/notes/kept-relics-2.md): the king's three relics in the War Council. A strip beside the Bonds: "Relics" (it opens the
// Reliquary) and three sockets; a tap on a socket opens the picker, a drawer of the standard ornate menu that pages and never scrolls, with
// every relic held, its rank, its rule, and the gold combo mark when it plays off the party now set or the army ahead. A relic set drops into
// its socket with a flash.

import { menuFoot, menuNote, ornateMenu } from './ornateMenu';
import { relicIcon } from './relicLook';
import { relicMoment } from './relicFx';
import { rankWord, RARITY_COLOUR } from './relicLookRules';
import { comboWith } from './relicComboRules';
import { play } from './render/sound';
import { rankOf, setRelic, socketsOf } from './sim/keptCollection';
import { KEPT, KEPT_IDS, KEPT_RELICS, keptRule, RARITIES, type KeptId } from './sim/keptRelics';
import type { Meta } from './sim/meta';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** The picker's page: eight relics (four by two), so the drawer never scrolls. */
export const PICK_PER_PAGE = 8;

/** The relics a save holds, in the rarities' order (the best first), then the collection's order. */
export function heldRelics(m: Meta): KeptId[] {
  return [...KEPT_IDS].filter((id) => rankOf(m, id) > 0).sort((a, b) => RARITIES.indexOf(KEPT[b].rarity) - RARITIES.indexOf(KEPT[a].rarity) || KEPT_IDS.indexOf(a) - KEPT_IDS.indexOf(b));
}

export interface CouncilCtx {
  meta: Meta;
  /** The heroes set now, and the army ahead (for the combo marks). */
  kinds: () => readonly string[];
  army: () => string | undefined;
  /** Open the Reliquary page. */
  openReliquary: () => void;
}

/** The strip: drawn (or redrawn) beside the Bonds. `dropped`: the socket a relic was just set in, to play its drop. */
export function drawRelicRow(c: CouncilCtx, dropped?: number): void {
  const bonds = document.getElementById('ptBonds');
  if (!bonds) return;
  let row = document.getElementById('ptRelics');
  if (!KEPT_RELICS.on) {
    row?.remove();
    return;
  }
  if (!row) {
    // (the Bonds and the Relics share one line, so the page is no taller)
    const line = el('div', 'plBondRow');
    bonds.replaceWith(line);
    line.append(bonds);
    row = el('div');
    row.id = 'ptRelics';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'The king’s relics');
    line.append(row);
  }
  const name = el('button', 'krRowName', 'Relics');
  name.type = 'button';
  name.setAttribute('aria-label', 'The Reliquary: every relic');
  name.addEventListener('click', () => c.openReliquary());
  const sockets = socketsOf(c.meta).map((id, i) => {
    const b = el('button', `krSocket${id ? ' full' : ''}${dropped === i ? ' krDrop' : ''}`);
    b.type = 'button';
    b.dataset.socket = String(i);
    b.setAttribute('aria-label', id ? `Socket ${i + 1}: ${KEPT[id].name}, ${rankWord(id, rankOf(c.meta, id))}` : `Socket ${i + 1}: empty`);
    if (id) b.append(relicIcon(id, rankOf(c.meta, id), { px: 30, combo: comboWith(id, { kinds: c.kinds(), army: c.army(), set: socketsOf(c.meta).filter((x): x is KeptId => !!x) }) }));
    b.addEventListener('click', () => openPicker(c, i));
    return b;
  });
  row.replaceChildren(name, ...sockets);
  // (RELIC-FX: a relic just set flashes its socket)
  const id = dropped !== undefined ? socketsOf(c.meta)[dropped] : null;
  if (id) requestAnimationFrame(() => void relicMoment('set', sockets[dropped!], { rarity: KEPT[id].rarity }));
}

/** The picker for one socket: the relics held, a page at a time. */
export function openPicker(c: CouncilCtx, slot: number, page = 0): void {
  play('tap');
  const m = c.meta;
  const now = socketsOf(m)[slot];
  const held = heldRelics(m);
  const pages = Math.max(1, Math.ceil(held.length / PICK_PER_PAGE));
  const p = Math.max(0, Math.min(pages - 1, page));
  const menu = ornateMenu({ id: 'krPicker', kind: 'drawer', eyebrow: 'The king’s relics', title: `Socket ${slot + 1}`, sub: now ? `${KEPT[now].name} is set: tap another to swap it` : 'Tap a relic to set it', asked: true });
  menu.root.classList.add('krPicker');
  menu.root.addEventListener('click', (e) => e.target === menu.root && menu.close());
  const set = socketsOf(m).filter((x): x is KeptId => !!x);
  const grid = el('div', 'krGrid');
  for (const id of held.slice(p * PICK_PER_PAGE, (p + 1) * PICK_PER_PAGE)) {
    const rank = rankOf(m, id);
    const at = socketsOf(m).indexOf(id);
    const cell = el('button', `krCell${id === now ? ' on' : ''}`);
    cell.type = 'button';
    cell.style.setProperty('--krCol', RARITY_COLOUR[KEPT[id].rarity]);
    cell.append(relicIcon(id, rank, { px: 48, pips: true, combo: comboWith(id, { kinds: c.kinds(), army: c.army(), set }) }), el('b', '', KEPT[id].name), el('small', '', rankWord(id, rank)));
    if (at >= 0) cell.append(el('span', 'krSetMark', `${at + 1}`));
    cell.setAttribute('aria-label', `${KEPT[id].name}, ${rankWord(id, rank)}: ${keptRule(id, rank)}`);
    cell.title = keptRule(id, rank);
    cell.addEventListener('click', () => {
      setRelic(m, slot, id);
      menu.close();
      play('coin');
      drawRelicRow(c, slot);
    });
    grid.append(cell);
  }
  menu.body.append(grid);
  if (pages > 1) {
    const pager = el('div', 'krPager');
    const prev = el('button', '', '‹');
    const next = el('button', '', '›');
    prev.disabled = p === 0;
    next.disabled = p === pages - 1;
    prev.addEventListener('click', () => openPicker(c, slot, p - 1));
    next.addEventListener('click', () => openPicker(c, slot, p + 1));
    const dots = el('span');
    for (let i = 0; i < pages; i++) dots.append(el('i', i === p ? 'on' : ''));
    pager.append(prev, dots, next);
    menu.body.append(pager);
  }
  menuNote(menu.body, `${held.length} of ${KEPT_IDS.length} held · a gold star: a combo with this party`);
  menuFoot(menu, {
    back: { word: 'close' },
    primary: now
      ? { label: 'Clear socket', onClick: () => (setRelic(m, slot, null), menu.close(), drawRelicRow(c)) }
      : { label: 'Reliquary', onClick: () => (menu.close(), c.openReliquary()) },
  });
}
