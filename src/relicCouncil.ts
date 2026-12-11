// KEPT-RELICS (docs/notes/kept-relics-2.md): the king's three relics. A tap on a socket opens the picker, a drawer of the standard ornate menu
// that pages and never scrolls, with every relic held, its rank, its rule, and the gold combo mark when it plays off the party now set or the
// army ahead. A relic set drops into its socket with a flash.
// CASTLE-GATES (docs/notes/castle-gates.md): the relics' home is the Reliquary building; its page holds the three sockets at its head
// (`drawSockets`). The War Council keeps its strip beside the Bonds (`drawRelicRow`), its "Relics" opening the Reliquary. Every change is
// saved at once (`save`).

import { menuFoot, menuNote, ornateMenu } from './ornateMenu';
import { relicIcon } from './relicLook';
import { relicMoment } from './relicFx';
import { rankWord, RARITY_COLOUR } from './relicLookRules';
import { comboWith } from './relicComboRules';
import { play } from './render/sound';
import { rankOf, setRelic, socketsOf, unseen } from './sim/keptCollection';
import { KEPT, KEPT_IDS, KEPT_RELICS, keptRule, RARITIES, type KeptId } from './sim/keptRelics';
import type { Meta } from './sim/meta';
import { featureOpen } from './sim/castleGates';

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
  /** Open the Reliquary page (none on the Reliquary's own head). */
  openReliquary?: () => void;
  /** Keep a change (a relic set or cleared) in the save at once. */
  save: () => void;
  /** Redraw what shows the sockets, after a change. */
  redraw: (dropped?: number) => void;
}

/** Whether the relics have news the player has not seen (a relic won or ranked up whose reveal has not played): the War Council's
 *  "Relics" carries a dot. */
export const relicNews = (m: Meta): boolean => KEPT_RELICS.on && unseen(m).length > 0;

/** The three sockets as buttons, each opening the picker. */
function socketButtons(c: CouncilCtx, px: number, dropped?: number): HTMLButtonElement[] {
  const set = socketsOf(c.meta).filter((x): x is KeptId => !!x);
  return socketsOf(c.meta).map((id, i) => {
    const b = el('button', `krSocket${id ? ' full' : ''}${dropped === i ? ' krDrop' : ''}`);
    b.type = 'button';
    b.dataset.socket = String(i);
    b.setAttribute('aria-label', id ? `Socket ${i + 1}: ${KEPT[id].name}, ${rankWord(id, rankOf(c.meta, id))}` : `Socket ${i + 1}: empty`);
    if (id) b.append(relicIcon(id, rankOf(c.meta, id), { px, pips: px >= 40, combo: comboWith(id, { kinds: c.kinds(), army: c.army(), set }) }));
    b.addEventListener('click', () => openPicker(c, i));
    return b;
  });
}

/** CASTLE-GATES: the Reliquary page's head: the three sockets the king carries, each with its name under it, a tap opening the picker. */
export function drawSockets(box: HTMLElement, c: CouncilCtx, dropped?: number): void {
  box.replaceChildren();
  if (!KEPT_RELICS.on) return;
  const sockets = socketButtons(c, 34, dropped);
  sockets.forEach((b, i) => {
    const id = socketsOf(c.meta)[i];
    b.append(el('small', '', id ? KEPT[id].name : 'Empty'));
  });
  box.append(...sockets);
  const id = dropped !== undefined ? socketsOf(c.meta)[dropped] : null;
  if (id) requestAnimationFrame(() => void relicMoment('set', sockets[dropped!], { rarity: KEPT[id].rarity }));
}

/** The War Council's strip, beside the Bonds: "Relics" (it opens the Reliquary) and the three sockets. */
export function drawRelicRow(c: CouncilCtx, dropped?: number): void {
  const bonds = document.getElementById('ptBonds');
  if (!bonds) return;
  let row = document.getElementById('ptRelics');
  // (CASTLE-GATES: no sockets before the Reliquary stands)
  if (!KEPT_RELICS.on || !featureOpen(c.meta, 'relics')) {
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
  const name = el('button', `krRowName${relicNews(c.meta) ? ' krNews' : ''}`, 'Relics');
  name.type = 'button';
  name.setAttribute('aria-label', 'The Reliquary: every relic');
  name.addEventListener('click', () => c.openReliquary?.());
  row.replaceChildren(name, ...socketButtons(c, 30, dropped));
  const id = dropped !== undefined ? socketsOf(c.meta)[dropped] : null;
  if (id) requestAnimationFrame(() => void relicMoment('set', row!.querySelectorAll<HTMLElement>('.krSocket')[dropped!], { rarity: KEPT[id].rarity }));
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
      c.save();
      menu.close();
      play('coin');
      c.redraw(slot);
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
      ? { label: 'Clear socket', onClick: () => (setRelic(m, slot, null), c.save(), menu.close(), c.redraw()) }
      : c.openReliquary
        ? { label: 'Reliquary', onClick: () => (menu.close(), c.openReliquary!()) }
        : undefined,
  });
}
