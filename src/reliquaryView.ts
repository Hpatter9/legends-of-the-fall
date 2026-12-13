// KEPT-RELICS (docs/notes/kept-relics-2.md): the Reliquary, the king's relic collection as a page of the standard ornate menu (a sheet, it
// pages and never scrolls): the twenty in a grid by rarity, a locked one a dim silhouette with its shards so far, a held one its rank's pips
// and the socket it is set in. A tap opens its card (its lore, its rule at its rank and the next, its shards, where it is found, and Set in a
// socket). A relic just won plays its reveal first: the silhouette cracks to colour (an unlock), or HERO-RISE's plate shows what its rank-up
// raised. The Relic Altar is a tap away (`relicAltar.ts`).

import { menuFoot, menuNote, menuSection, menuWell, ornateMenu } from './ornateMenu';
import { relicIcon } from './relicLook';
import { drawSockets, type CouncilCtx } from './relicCouncil';
import { relicMoment } from './relicFx';
import { featShut, rankDiff, rankWord, RARITY_COLOUR, whereFound } from './relicLookRules';
import { play } from './render/sound';
import { markSeen, rankOf, reliquaryOf, setRelic, shardsNeed, socketsOf, unseen } from './sim/keptCollection';
import { KEPT, KEPT_IDS, keptRule, RARITY_NAME, ranksOf, type KeptId } from './sim/keptRelics';
import type { Meta } from './sim/meta';
import { reducedMotion } from './reviveView';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** The Reliquary's pages, four across so none is more than three rows: the Commons, the Rares, then the Epics, Legendaries and Uniques. */
export const RELIQUARY_PAGES: readonly (readonly KeptId[])[] = [
  KEPT_IDS.filter((id) => KEPT[id].rarity === 'common'),
  KEPT_IDS.filter((id) => KEPT[id].rarity === 'rare'),
  KEPT_IDS.filter((id) => KEPT[id].rarity === 'epic' || KEPT[id].rarity === 'legendary'),
  // (LONG-ROAD 3: the Uniques a page of their own, with Gravesong the fourth: the third page held ten and ran past a 360 px phone)
  KEPT_IDS.filter((id) => KEPT[id].rarity === 'unique'),
];

export interface ReliquaryOpts {
  /** After anything is set (the War Council redraws its strip). */
  onChange?: () => void;
  /** Open the Relic Altar (from the page's foot). */
  openAltar?: () => void;
  page?: number;
}

/** Open the Reliquary. A relic won since it was last opened plays its reveal first. */
export function openReliquary(m: Meta, o: ReliquaryOpts = {}): void {
  const due = unseen(m);
  if (due.length) {
    void revealRelics(m).then(() => (o.onChange?.(), openReliquary(m, o)));
    return;
  }
  play('tap');
  const r = reliquaryOf(m);
  const pages = RELIQUARY_PAGES.length;
  const p = Math.max(0, Math.min(pages - 1, o.page ?? 0));
  const held = KEPT_IDS.filter((id) => (r.ranks[id] ?? 0) > 0).length;
  const menu = ornateMenu({ id: 'krReliquary', kind: 'sheet', eyebrow: 'The Last Keep', title: 'The Reliquary', asked: true });
  menu.root.classList.add('krPage');
  menu.body.append(el('p', 'krTally', `${held} of ${KEPT_IDS.length} relics held · the king carries three: tap a socket to set one`));
  // (CASTLE-GATES: the Reliquary is the relics' home: the three the king carries at its head, a tap on one opening the picker)
  const head = el('div', 'krHeadSockets');
  head.id = 'krSockets';
  const ctx: CouncilCtx = {
    meta: m,
    kinds: () => m.party,
    army: () => undefined,
    save: () => o.onChange?.(),
    redraw: (slot) => drawSockets(head, ctx, slot),
  };
  drawSockets(head, ctx);
  menu.body.append(head);
  let rarity = '';
  let grid: HTMLElement | null = null;
  for (const id of RELIQUARY_PAGES[p]) {
    if (KEPT[id].rarity !== rarity) {
      rarity = KEPT[id].rarity;
      const h = el('div', 'krRarity', RARITY_NAME[KEPT[id].rarity]);
      h.style.color = RARITY_COLOUR[KEPT[id].rarity];
      menu.body.append(h);
      grid = el('div', 'krGrid');
      menu.body.append(grid);
    }
    grid!.append(cellOf(m, id, () => relicCard(m, id, () => openReliquary(m, { ...o, page: p }), o.onChange)));
  }
  const pager = el('div', 'krPager');
  const prev = el('button', '', '‹');
  const next = el('button', '', '›');
  prev.setAttribute('aria-label', 'Previous page');
  next.setAttribute('aria-label', 'Next page');
  prev.disabled = p === 0;
  next.disabled = p === pages - 1;
  prev.addEventListener('click', () => openReliquary(m, { ...o, page: p - 1 }));
  next.addEventListener('click', () => openReliquary(m, { ...o, page: p + 1 }));
  const dots = el('span');
  for (let i = 0; i < pages; i++) dots.append(el('i', i === p ? 'on' : ''));
  pager.append(prev, dots, next);
  menu.body.append(pager);
  menuFoot(menu, { back: { word: 'back' }, ...(o.openAltar ? { primary: { label: 'Relic Altar', onClick: () => (menu.close(), o.openAltar!()) } } : {}) });
}

/** A relic's cell on the page: its icon (a silhouette while locked), its name and its rank or shards so far. */
function cellOf(m: Meta, id: KeptId, open: () => void): HTMLButtonElement {
  const r = reliquaryOf(m);
  const rank = r.ranks[id] ?? 0;
  const at = socketsOf(m).indexOf(id);
  const cell = el('button', `krCell${rank ? '' : ' locked'}`);
  cell.type = 'button';
  cell.dataset.relic = id;
  cell.append(relicIcon(id, rank, { px: 44, pips: rank > 0 }), el('b', '', rank ? KEPT[id].name : KEPT[id].rarity === 'unique' ? KEPT[id].name : '???'));
  const need = shardsNeed(id, rank);
  if (KEPT[id].rarity === 'unique' && !rank) cell.append(el('small', '', featShut(id) ? 'Not yet' : 'A feat'));
  else if (need !== undefined) {
    const have = r.shards[id] ?? 0;
    const bar = el('span', 'krBar');
    const fill = el('i');
    fill.style.width = `${Math.min(100, (have / need) * 100)}%`;
    bar.append(fill);
    cell.append(bar, el('small', '', `${have} / ${need}`));
  } else cell.append(el('small', '', rankWord(id, rank)));
  if (at >= 0) cell.append(el('span', 'krSetMark', `${at + 1}`));
  cell.setAttribute('aria-label', `${KEPT[id].name}: ${rank ? rankWord(id, rank) : 'locked'}`);
  cell.addEventListener('click', open);
  return cell;
}

/** A relic's card: its lore, its rule at its rank (and the next rank's), its shards, where it is found, and Set in a socket. */
export function relicCard(m: Meta, id: KeptId, back: () => void, onChange?: () => void): void {
  play('tap');
  const rank = rankOf(m, id);
  const d = KEPT[id];
  const menu = ornateMenu({ id: 'krCard', kind: 'sheet', eyebrow: `${RARITY_NAME[d.rarity]} relic`, title: d.name, sub: rank ? rankWord(id, rank) : 'Not yet held', asked: true, onClose: undefined });
  menu.root.addEventListener('click', (e) => e.target === menu.root && menu.close());
  const card = el('div', 'krCard');
  const text = el('div', 'krCardText');
  text.append(el('p', 'krLore', `“${d.lore}”`), el('p', 'krRule', keptRule(id, Math.max(1, rank))));
  if (rank > 0 && rank < ranksOf(id)) text.append(el('p', 'krNext', `${rankWord(id, rank + 1)}: ${rankDiff(id, rank, rank + 1).join(', ')}`));
  // (its frame stands out beyond the icon: room round it, so the words beside it are never under it)
  card.append(relicIcon(id, rank, { px: 72, pips: rank > 0, room: true }), text);
  menu.body.append(card);
  const need = shardsNeed(id, rank);
  const well = menuWell(menu.body);
  if (need !== undefined) well.append(el('div', '', `Shards: ${reliquaryOf(m).shards[id] ?? 0} of ${need} ${rank ? `to ${rankWord(id, rank + 1)}` : 'to unlock it'}`));
  else if (rank >= ranksOf(id) && d.rarity !== 'unique') well.append(el('div', '', 'At its highest rank: a shard more is crowns.'));
  well.append(el('div', '', whereFound(id)));
  if (rank > 0) {
    const sec = menuSection(menu.body, 'Set it in a socket', undefined, 3);
    sec.classList.add('krSockets');
    socketsOf(m).forEach((x, i) => {
      const b = el('button', x === id ? 'on' : '', x === id ? `Socket ${i + 1} ✓` : x ? `Socket ${i + 1}: swap` : `Socket ${i + 1}`);
      b.type = 'button';
      b.addEventListener('click', () => {
        setRelic(m, i, id);
        play('coin');
        onChange?.();
        menu.close();
        back();
      });
      sec.append(b);
    });
  } else menuNote(menu.body, d.rarity === 'unique' ? (featShut(id) ? 'Won whole by its feat, once the Calamity opens.' : 'Won whole by its feat.') : 'Gather its shards to unlock it.');
  menuFoot(menu, { back: { word: 'back', onClick: () => (menu.close(), back()) } });
}

/** Play the reveal of every relic won or ranked up since last shown, one after another: an unlock cracks the silhouette to colour; a
 *  rank-up shows HERO-RISE's plate. Resolves when the last is closed. */
export async function revealRelics(m: Meta): Promise<void> {
  for (const due of unseen(m)) {
    await revealOne(due.id, due.from, due.rank);
    markSeen(m, due.id);
  }
}

function revealOne(id: KeptId, from: number, rank: number): Promise<void> {
  return new Promise((done) => {
    play(from ? 'levelUp' : 'summon');
    const d = KEPT[id];
    const menu = ornateMenu({ id: 'krRevealCard', eyebrow: from ? 'A relic grows' : d.rarity === 'unique' ? 'A Unique relic' : 'A relic is yours', title: d.name, sub: d.rarity === 'unique' ? RARITY_NAME.unique : `${RARITY_NAME[d.rarity]} · ${rankWord(id, rank)}`, onClose: done });
    const box = el('div', 'krReveal');
    box.style.setProperty('--krCol', RARITY_COLOUR[d.rarity]);
    const stage = el('div', `krStage${from ? '' : ' krUnlock'}`);
    // (an unlock starts as its silhouette: RELIC-FX's crack floods it with light, and at the flood it is the relic in its colours)
    let icon = relicIcon(id, from ? rank : 0, { px: 104, pips: !!from, room: true });
    stage.append(icon);
    box.append(stage, el('div', 'krWord', from ? `${rankWord(id, from)} → ${rankWord(id, rank)}` : d.rarity === 'unique' ? 'Unique!' : 'Unlocked!'));
    if (from) {
      // (HERO-RISE's plate: what the rank-up raised)
      const plate = el('div', 'rsPlate krRise');
      plate.append(el('span', 'rsName', d.name));
      for (const line of rankDiff(id, from, rank)) plate.append(el('span', 'rsStats', line));
      box.append(plate);
    } else box.append(el('p', 'krRule', keptRule(id, rank)));
    if (reducedMotion()) box.classList.add('still');
    menu.body.append(box);
    requestAnimationFrame(() => {
      if (from) void relicMoment('rankUp', icon, { rarity: d.rarity, rank });
      else
        void relicMoment('unlock', icon, {
          rarity: d.rarity,
          onReveal: () => {
            const lit = relicIcon(id, rank, { px: 104, pips: true, room: true });
            icon.replaceWith(lit);
            icon = lit;
            stage.classList.add('lit');
          },
        });
    });
    menuFoot(menu, { primary: { label: 'Splendid', onClick: () => menu.close() } });
  });
}
