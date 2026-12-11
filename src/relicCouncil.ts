// KEPT-RELICS (docs/notes/kept-relics-2.md): the king's three relics. A tap on a socket opens the picker, a drawer of the standard ornate menu
// that pages and never scrolls, with every relic held, its rank, its rule, and the gold combo mark when it plays off the party now set or the
// army ahead. A relic set drops into its socket with a flash.
// RELICS-HOME (docs/notes/relics-home.md): the relics' home is the King's page (`drawKingRelics`: the three sockets under the Battle slots,
// the Reliquary and the Relic Altar beside them, a dot while a relic's news is unseen). The War Council keeps a read-only row (`drawRelicRow`:
// what marches with the party), whose tap shows the three and the way to the King's page. Every change is saved at once (`save`).

import { menuFoot, menuNote, menuSection, ornateMenu } from './ornateMenu';
import { relicIcon } from './relicLook';
import { relicMoment } from './relicFx';
import { rankWord, RARITY_COLOUR } from './relicLookRules';
import { comboWith } from './relicComboRules';
import { play } from './render/sound';
import { rankOf, setRelic, socketsOf, unseen } from './sim/keptCollection';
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
  /** Keep a change (a relic set or cleared) in the save at once. */
  save: () => void;
  /** Redraw what shows the sockets, after a change. */
  redraw: (dropped?: number) => void;
}

/** RELICS-HOME: whether the relics have news the player has not seen (a relic won or ranked up whose reveal has not played): the King's
 *  tab and the row's Reliquary carry a dot. */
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

/** RELICS-HOME: the King's page's Relics row, drawn (or redrawn) into `box`: the three sockets, their names and ranks under them, and
 *  the Reliquary (with a dot for unseen news) and the Relic Altar beside them. */
export function drawKingRelics(box: HTMLElement, c: CouncilCtx, openAltar: () => void, dropped?: number): void {
  box.replaceChildren();
  if (!KEPT_RELICS.on) return;
  const grid = menuSection(box, 'Relics', 'the king carries three into every battle', 4);
  grid.parentElement!.classList.add('kgRelics');
  grid.id = 'kgRelics';
  const sockets = socketButtons(c, 40, dropped);
  sockets.forEach((b, i) => {
    const id = socketsOf(c.meta)[i];
    b.append(el('small', '', id ? KEPT[id].name : 'Empty'));
  });
  const ways = el('div', 'kgRelicWays');
  const rel = el('button', `kgRelicWay${relicNews(c.meta) ? ' krNews' : ''}`, 'Reliquary');
  rel.type = 'button';
  rel.id = 'kgReliquary';
  rel.setAttribute('aria-label', relicNews(c.meta) ? 'The Reliquary: a relic is new' : 'The Reliquary: every relic');
  rel.addEventListener('click', () => c.openReliquary());
  const altar = el('button', 'kgRelicWay', 'Relic Altar');
  altar.type = 'button';
  altar.id = 'kgAltar';
  altar.addEventListener('click', openAltar);
  ways.append(rel, altar);
  grid.append(...sockets, ways);
  const id = dropped !== undefined ? socketsOf(c.meta)[dropped] : null;
  if (id) requestAnimationFrame(() => void relicMoment('set', sockets[dropped!], { rarity: KEPT[id].rarity }));
}

/** The War Council's strip, beside the Bonds (RELICS-HOME: read-only; the relics are set on the King's page): "Relics" and the three it
 *  carries. A tap anywhere on it shows the three, and the way to the King's page (`toKing`). */
export function drawRelicRow(c: Pick<CouncilCtx, 'meta' | 'kinds' | 'army'>, toKing: () => void): void {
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
    row = el('button');
    row.id = 'ptRelics';
    (row as HTMLButtonElement).type = 'button';
    line.append(row);
  }
  row.onclick = () => openCarried(c.meta, toKing);
  const ids = socketsOf(c.meta);
  row.setAttribute('aria-label', `The king's relics: ${ids.filter((x): x is KeptId => !!x).map((x) => KEPT[x].name).join(', ') || 'none set'}. Set them on the King's page`);
  const set = ids.filter((x): x is KeptId => !!x);
  const marks = ids.map((id) => {
    const s = el('span', `krSocket${id ? ' full' : ''}`);
    if (id) s.append(relicIcon(id, rankOf(c.meta, id), { px: 30, combo: comboWith(id, { kinds: c.kinds(), army: c.army(), set }) }));
    return s;
  });
  row.replaceChildren(el('span', 'krRowName', 'Relics'), ...marks);
}

/** The War Council's card of the three the king carries (read-only), and the way to the King's page where they are set. */
export function openCarried(m: Meta, toKing: () => void): void {
  play('tap');
  const menu = ornateMenu({ id: 'krCarried', eyebrow: 'The king carries', title: 'The king’s relics', sub: 'Three relics for the whole party, in every battle' });
  menu.root.addEventListener('click', (e) => e.target === menu.root && menu.close());
  const list = el('div', 'krSealList');
  for (const id of socketsOf(m)) {
    const row = el('div', 'krSealRow');
    if (!id) {
      row.append(el('span', 'krSocket'), el('div', 'krSealWords', 'An empty socket'));
      list.append(row);
      continue;
    }
    const d = KEPT[id];
    const rank = rankOf(m, id);
    row.style.setProperty('--krCol', RARITY_COLOUR[d.rarity]);
    const words = el('div', 'krSealWords');
    words.append(el('b', '', `${d.name}${d.rarity === 'unique' ? '' : ` · ${rankWord(id, rank)}`}`), el('span', '', keptRule(id, rank)));
    row.dataset.relic = id;
    row.append(relicIcon(id, rank, { px: 44 }), words);
    list.append(row);
  }
  menu.body.append(list);
  menuNote(menu.body, 'They are set on the King’s page, with the Reliquary and the Relic Altar.');
  menuFoot(menu, { back: { word: 'close' }, primary: { label: 'King’s page', onClick: () => (menu.close(), toKing()) } });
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
      : { label: 'Reliquary', onClick: () => (menu.close(), c.openReliquary()) },
  });
}
