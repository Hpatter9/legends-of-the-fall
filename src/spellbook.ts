// The king's spell loadout and collection, shared by the painted study and the
// standard overlay. Rules and saves stay in the simulation; this is presentation.
import { spellIconHtml } from './spellIcons';
import { menuChoice, menuFoot, menuNote, menuSection, menuWell, ornateMenu, type OrnateMenu } from './ornateMenu';
import { makePager } from './pager';
import { gridFit, pageItems } from './pagerRules';
import type { Meta } from './sim/meta';
import { spellLock } from './sim/spellSources';
import { SPELLS, SPELL_IDS, RANK_MAX, RIDERS, type SpellId } from './sim/spells';
import { castList, equipBlock, equipSpell, fitSchool, LOADOUT_SLOTS, schoolOf, schoolsOfSpell, SCHOOL_SLOTS, unequipSpell } from './sim/schools';
import { slotLockLine, spellSlots } from './sim/spellSlots';
import { medal } from './paintedButton';
import { DECREES } from './sim/decrees';
import { marksEarned, marksFree, rankBlock, rankIn, rankUp } from './sim/spellRanks';
import { namesHiddenMode } from './sim/hiddenModes';

let meta: Meta | null = null;
let changed: () => void = () => {};
let rulerId: () => string = () => '';

export function bindSpellbook(m: Meta, onChange: () => void, ruler: () => string = () => ''): void {
  meta = m;
  changed = onChange;
  rulerId = ruler;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

type Filter = 'known' | 'school' | 'locked';

/** NO-SCROLL (docs/notes/no-scroll.md): a spell's tile in the grid, and the gap between tiles (px); the page holds as many as fit. */
export const SPELL_TILE = { w: 76, h: 96, gap: 6 } as const;

export function spellbookView(onDraw: () => void = () => {}): { root: HTMLElement; redraw(): void; known(): string } {
  // NO-SCROLL: the book never scrolls. The loadout, a line for the school and the marks, the three tabs, then the spells as a grid of
  // tiles a page at a time (arrows, dots, a swipe); a tile opens the spell's card, where everything the old long card had now lives.
  const body = el('div', 'sbBody');
  const loadoutHost = el('div', 'sbLoadoutHost');
  const info = el('div', 'sbInfo');
  const filters = el('div', 'sbFilters');
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', 'Browse spells');
  const grid = el('div', 'sbGrid');
  const pager = makePager(grid, 'Spells', () => drawGrid());
  body.append(loadoutHost, info, filters, grid, pager.bar);
  let filter: Filter = 'known';
  let note = '';
  let order: SpellId[] = [];
  let per = 12;
  let card: { id: SpellId; menu: OrnateMenu } | null = null;
  const act = (fn: () => boolean, refusal: string, success: string): void => {
    const ok = fn();
    note = ok ? success : refusal;
    if (ok) changed();
    redraw();
  };
  const fit = (): void => {
    const w = grid.clientWidth;
    const h = grid.clientHeight;
    if (!w || !h) return;
    const f = gridFit(w, h, SPELL_TILE.w, SPELL_TILE.h, SPELL_TILE.gap);
    grid.style.setProperty('--cols', String(f.cols));
    grid.style.setProperty('--rows', String(f.rows));
    if (f.per === per) return;
    per = f.per;
    pager.sized(order.length, per);
  };
  new ResizeObserver(fit).observe(grid);

  function drawGrid(): void {
    if (!meta) return;
    const m = meta;
    const l = m.spellbook;
    const on = castList(l);
    grid.replaceChildren();
    grid.setAttribute('aria-label', `${filter === 'school' ? schoolOf(rulerId()).name : filter === 'known' ? 'Known' : 'Locked'} spells`);
    if (!order.length) grid.append(el('p', 'sbHint sbComplete', 'Every spell has been learnt. Your collection is complete.'));
    for (const id of pageItems(order, pager.page(), per)) {
      const sp = SPELLS[id];
      const owned = l.owned.includes(id);
      const isOn = on.includes(id);
      const rk = rankIn(l, id);
      const t = el('button', 'sbTile');
      t.type = 'button';
      t.dataset.spell = id;
      t.classList.toggle('on', isOn);
      t.classList.toggle('locked', !owned);
      const art = el('span', 'sbTileArt');
      art.innerHTML = spellIconHtml(id);
      if (!owned) art.append(medal('lock', 'sbTileLock'));
      const pips = el('i', 'sbPips', `${'◆'.repeat(rk)}${'◇'.repeat(RANK_MAX - rk)}`);
      pips.setAttribute('aria-hidden', 'true');
      t.append(art, el('b', '', sp.name), pips);
      if (isOn) t.append(el('small', 'sbTileOn', 'Equipped'));
      t.setAttribute('aria-label', `${sp.name}, rank ${rk} of ${RANK_MAX}${isOn ? ', equipped' : owned ? '' : ', locked'}. Open its card`);
      t.addEventListener('click', () => openCard(id));
      grid.append(t);
    }
  }

  /** The spell's card (the standard ornate card): what the old long card showed, its details, Rank up and Equip or Unequip. */
  function openCard(id: SpellId): void {
    if (!meta) return;
    const m = meta;
    const l = m.spellbook;
    const sc = schoolOf(rulerId());
    const openN = spellSlots(m);
    const sp = SPELLS[id];
    const owned = l.owned.includes(id);
    const isOn = castList(l).includes(id);
    const rk = rankIn(l, id);
    const reopen = () => { if (card?.id === id) openCard(id); };
    const menu = ornateMenu({ id: 'spellCard', eyebrow: isOn ? 'Equipped' : owned ? 'The royal library' : 'Not yet learnt', title: sp.name, sub: `${sp.cost} mana · ${sp.cooldownMs / 1000}s cooldown`, asked: true, onClose: () => { if (card?.menu === menu) card = null; } });
    card = { id, menu };
    menu.root.classList.add('sbCardMenu');
    const top = menuWell(menu.body);
    top.classList.add('sbCardTop');
    top.classList.toggle('on', isOn);
    top.classList.toggle('locked', !owned);
    top.dataset.spell = id;
    const icon = el('div', 'sbArt');
    icon.innerHTML = spellIconHtml(id);
    icon.setAttribute('aria-hidden', 'true');
    const copy = el('div', 'sbCopy');
    copy.append(el('p', 'text', sp.text));
    const rank = el('div', 'rank');
    rank.append(el('span', '', `Rank ${rk} / ${RANK_MAX}`));
    const pips = el('i', '', `${'◆'.repeat(rk)}${'◇'.repeat(RANK_MAX - rk)}`);
    pips.setAttribute('aria-hidden', 'true');
    rank.append(pips);
    copy.append(rank);
    top.append(icon, copy);
    const details = menuWell(menu.body);
    details.classList.add('sbDetails');
    details.append(el('h3', '', 'School & rank details'));
    const schools = schoolsOfSpell(id).map(x => x.name);
    details.append(el('p', 'tags', schools.length ? `School of ${schools.join(', ')}${sc.spells.includes(id) ? ' · Your school' : ''}` : 'Any school · Open slot only'));
    if (rk > 1) details.append(el('p', '', `${rk === 2 ? '20' : '40'}% stronger · ${rk === 2 ? '15' : '30'}% quicker to cool`));
    details.append(el('p', `rider${rk >= RANK_MAX ? ' on' : ''}`, `Rank ${RANK_MAX}: ${RIDERS[id]}`));
    // (FIRST-HOUR: a spell whose milestone is in a hidden mode shows its other way in, the chest scroll, while the mode is hidden)
    if (!owned) {
      const milestone = spellLock(m, id);
      const lock = milestone && namesHiddenMode(milestone.line) ? undefined : milestone;
      const how = menuWell(menu.body);
      how.classList.add('sbHow');
      how.append(el('p', '', lock ? `${lock.line}${lock.need > 1 ? ` · ${lock.now}/${lock.need}` : ''}` : 'Find a spell scroll in a gold or Mythic chest.'));
      if (lock && lock.need > 1) {
        const progress = el('progress');
        progress.max = lock.need;
        progress.value = lock.now;
        progress.setAttribute('aria-label', `${sp.name} unlock progress`);
        how.append(progress);
      }
      menuFoot(menu, { back: { word: 'close' } });
      return;
    }
    if (rk < RANK_MAX) {
      const why = rankBlock(m, id);
      const grid2 = menuSection(menu.body, undefined, undefined, 2);
      grid2.classList.add('sbRankRow');
      const up = menuChoice(grid2, { title: 'Rank up · 1 mark', lines: [why ? [why, 'lock'] : `To rank ${rk + 1} · ${marksFree(m)} ${marksFree(m) === 1 ? 'mark' : 'marks'} free`], disabled: !!why, onPick: () => { act(() => rankUp(m, id), why ?? '', `${sp.name} raised to rank ${rk + 1}.`); reopen(); } });
      up.classList.add('rankUp');
      up.setAttribute('aria-label', `Rank up ${sp.name} for 1 mark${why ? `. ${why}` : ''}`);
    }
    const block = isOn ? null : equipBlock(l, id, sc.id, openN);
    // (the warning only when it applies: why this spell cannot go in a slot now)
    if (block) menuNote(menu.body, block).classList.add('sbBlocked');
    const status = menuNote(menu.body, note);
    status.classList.add('sbNote');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const word = isOn ? 'Unequip' : sc.spells.includes(id) && l.equipped.length < SCHOOL_SLOTS ? 'Equip' : 'Equip · Open slot';
    const { primary } = menuFoot(menu, {
      back: { word: 'close' },
      primary: { label: word, disabled: !!block, onClick: () => {
        if (isOn) act(() => unequipSpell(l, id), '', `${sp.name} unequipped.`);
        else act(() => equipSpell(l, id, sc.id, openN), block ?? '', `${sp.name} equipped.`);
        reopen();
      } },
    });
    primary?.classList.add('sbEquip');
    primary?.setAttribute('aria-label', `${word}: ${sp.name}${block ? `. ${block}` : ''}`);
  }

  /** The school's card: the old "School of …" fold, as a card. */
  function openSchool(): void {
    if (!meta) return;
    const sc = schoolOf(rulerId());
    const dc = DECREES[sc.decree];
    const openN = spellSlots(meta);
    const menu = ornateMenu({ id: 'spellSchool', eyebrow: 'Your ruler\'s school', title: `School of ${sc.name}`, sub: dc.name, asked: true });
    const w = menuWell(menu.body);
    w.append(el('p', '', `Your ruler grants three ${sc.name} slots and one open slot for any known spell${openN < LOADOUT_SLOTS ? `; ${openN} of the four ${openN === 1 ? 'is' : 'are'} open so far, and the rest open as you win army stars` : ''}. Change ruler in Settings to change school.`));
    w.append(el('p', '', `Decree: ${dc.text}. Once a fight, tap the mana when the Decree meter is full.`));
    menuFoot(menu, { back: { word: 'close' } });
  }

  /** The marks' card: the old "school marks available" fold, as a card. */
  function openMarks(): void {
    if (!meta) return;
    const free = marksFree(meta);
    const menu = ornateMenu({ id: 'spellMarks', eyebrow: 'The royal library', title: 'School marks', sub: `${free} ${free === 1 ? 'mark' : 'marks'} available`, asked: true });
    menuWell(menu.body).append(el('p', '', `${marksEarned(meta)} earned. Raise the Mage Tower or clear an army to earn marks. Each mark raises a spell one rank, up to rank ${RANK_MAX}: open a spell and tap Rank up.`));
    menuFoot(menu, { back: { word: 'close' } });
  }

  function redraw(): void {
    if (!meta) return;
    const m = meta;
    const l = m.spellbook;
    const sc = schoolOf(rulerId());
    fitSchool(l, sc.id, spellSlots(m));
    const dc = DECREES[sc.decree];
    loadoutHost.replaceChildren();

    const loadout = menuWell(loadoutHost);
    loadout.classList.add('sbLoadout');
    // (SPELL-SLOTS: four slots, as many open as the save's stars have opened; the spells in the order the fight casts them, then the empty
    // open slots, then the shut ones with the painted lock and the stars they open at)
    const openN = spellSlots(m);
    const slots = menuSection(loadout, 'Battle loadout', openN < LOADOUT_SLOTS ? `${openN} of ${LOADOUT_SLOTS} slots open` : '3 school slots + 1 open', 4);
    slots.classList.add('sbSlots');
    const slot = (id: SpellId | undefined, label: string, open: boolean, index: number) => {
      const b = menuChoice(slots, { title: id ? SPELLS[id].name : 'Empty', on: !!id });
      b.classList.add('sbSlot');
      b.classList.toggle('open', open);
      b.dataset.sbFocus = `slot-${index}`;
      b.innerHTML = `<small>${label}</small>${id ? spellIconHtml(id) : '<span class="sbEmpty" aria-hidden="true">+</span>'}<b>${id ? SPELLS[id].name : 'Empty slot'}</b><em>${id ? `${SPELLS[id].cost} mana` : open ? 'Any school' : sc.name}</em>`;
      b.setAttribute('aria-label', id ? `${label}: ${SPELLS[id].name}. Tap to unequip` : `${label}: empty. Choose a spell below`);
      b.addEventListener('click', () => {
        if (id) act(() => unequipSpell(l, id), '', `${SPELLS[id].name} unequipped.`);
        else {
          filter = open ? 'known' : 'school';
          pager.go(0);
          redraw();
          body.querySelector<HTMLButtonElement>('.sbFilters button[aria-pressed="true"]')?.focus({ preventScroll: true });
        }
      });
    };
    const locked = (index: number) => {
      const b = menuChoice(slots, { title: 'Locked' });
      b.classList.add('sbSlot', 'sbShut');
      b.dataset.sbFocus = `slot-${index}`;
      b.replaceChildren(el('small', '', `Slot ${index + 1}`), medal('lock', 'sbLock'), el('b', '', 'Locked'), el('em', '', slotLockLine(m, index)));
      b.setAttribute('aria-label', `Slot ${index + 1}: locked. ${slotLockLine(m, index).replace('★', 'stars')}`);
      b.setAttribute('aria-disabled', 'true');
      b.addEventListener('click', () => { note = `Slot ${index + 1} ${slotLockLine(m, index).replace('Opens', 'opens')}. Win stars on the armies to open it.`; redraw(); });
    };
    if (openN >= LOADOUT_SLOTS) {
      for (let i = 0; i < SCHOOL_SLOTS; i++) slot(l.equipped[i], `School ${i + 1}`, false, i);
      slot(l.open, 'Open', true, SCHOOL_SLOTS);
    } else {
      let i = 0;
      for (const id of l.equipped) slot(id, 'School', false, i++);
      if (l.open) slot(l.open, 'Open', true, i++);
      // (an empty open slot takes a school spell, or any spell while the loadout's open slot is free)
      while (i < openN) slot(undefined, 'Empty', !l.open, i++);
      while (i < LOADOUT_SLOTS) locked(i++);
    }
    // (the hint under the slots carries the last thing done, so a tap on a slot is answered where it was made)
    const hint = el('p', note ? 'sbHint sbNote' : 'sbHint', note || 'Tap an equipped spell to free its slot.');
    hint.setAttribute('role', 'status');
    hint.setAttribute('aria-live', 'polite');
    loadout.append(hint);

    // (the school and the marks, each a line that opens its card)
    info.replaceChildren();
    const schoolBtn = el('button', 'sbInfoBtn sbSchool');
    schoolBtn.type = 'button';
    schoolBtn.append(el('span', '', `School of ${sc.name} · ${dc.name}`), el('i', '', '›'));
    schoolBtn.addEventListener('click', openSchool);
    const free = marksFree(m);
    const marks = el('button', `sbInfoBtn sbMarks${free ? ' has' : ''}`);
    marks.type = 'button';
    marks.append(el('span', '', `✦ ${free} school ${free === 1 ? 'mark' : 'marks'} available`), el('i', '', '›'));
    marks.addEventListener('click', openMarks);
    info.append(schoolBtn, marks);

    filters.replaceChildren();
    const counts = {
      known: l.owned.length,
      school: sc.spells.length,
      locked: SPELL_IDS.filter(id => !l.owned.includes(id)).length,
    };
    for (const [key, label] of [['known', 'Known'], ['school', 'Your school'], ['locked', 'Locked']] as const) {
      const b = el('button', `sbFilter${filter === key ? ' on' : ''}`, `${label} · ${counts[key]}`);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(filter === key));
      b.dataset.sbFocus = `filter-${key}`;
      b.addEventListener('click', () => { if (filter !== key) { filter = key; note = ''; pager.go(0); } redraw(); body.querySelector<HTMLElement>(`[data-sb-focus="filter-${key}"]`)?.focus({ preventScroll: true }); });
      filters.append(b);
    }

    const on = castList(l);
    const priority = (id: SpellId) => on.includes(id) ? 0 : l.owned.includes(id) ? (sc.spells.includes(id) ? 1 : 2) : 3;
    order = [...SPELL_IDS].filter(id => filter === 'known' ? l.owned.includes(id) : filter === 'school' ? sc.spells.includes(id) : !l.owned.includes(id))
      .sort((a, b) => priority(a) - priority(b) || (spellLock(m, a)?.rank ?? 0) - (spellLock(m, b)?.rank ?? 0));
    pager.sized(order.length, per);
    fit();
    onDraw();
  }
  redraw();
  return { root: body, redraw, known };
}

const known = (): string => `${meta?.spellbook.owned.length ?? 0} / ${SPELL_IDS.length} spells known`;
