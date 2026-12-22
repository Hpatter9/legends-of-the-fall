// HALL-OF-HEROES's page (docs/notes/hall-of-heroes.md): the Hall of Heroes, opened from the Heroes tab's roster. A standard ornate page
// ("‹ Back"): what the Hall lends now and each stat's cap, every hero with what it lends (owned or not), and every trait set with its
// progress, its title and its reward, claimed here once. The rows are `hallRules.ts`'s.

import { heroRows, setRows, statRows, titlesOf } from './hallRules';
import { menuFoot, menuSection, menuWell, ornateMenu } from './ornateMenu';
import { hasSheet, needSheets, portrait } from './render/sheets';
import { claimSet, hallBonus, hallLine, HALL_RANK_MAX } from './sim/hall';
import { heroName } from './sim/heroNames';
import type { Meta } from './sim/meta';
import { UNITS } from './sim/units';
import { iconEl } from './sweepIcons';
import { play } from './render/sound';

/** HALL-LIGHT (docs/notes/hall-light.md): each hero's portrait as a picture made once from its sheet's canvas and kept, by sheet: a cell
 *  shows an <img> of it, never a canvas of its own (seventy canvases, each its own layer, made the Hall the heaviest screen to scroll). */
const PICS = new Map<string, string>();
/** FIX-SPEED (docs/notes/fix-speed.md): the portraits still to be made, by sheet, with the cells waiting on each. Seventy portraits were
 *  once cut from their sheets (each sheet decoded for it) and encoded in the tap that first opened the Hall: most of a second on a
 *  mid-range phone. They are now made a few to a turn once the page is up, and each encoded off the page's own thread (`toBlob`), so
 *  the Hall opens at once and its portraits arrive over the next moments. */
const WAITING = new Map<string, HTMLImageElement[]>();
let making = false;
const makeSome = (): void => {
  let n = 0;
  for (const [sheet, cells] of WAITING) {
    WAITING.delete(sheet);
    portrait(sheet, 40).toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      PICS.set(sheet, url);
      for (const c of cells) c.src = url;
      // (a cell that asked while this one was being encoded)
      for (const c of WAITING.get(sheet) ?? []) c.src = url;
      WAITING.delete(sheet);
    });
    if (++n >= 4) break;
  }
  if (WAITING.size) setTimeout(makeSome, 16);
  else making = false;
};
const picInto = (img: HTMLImageElement, sheet: string): void => {
  const had = PICS.get(sheet);
  if (had) return void (img.src = had);
  const cells = WAITING.get(sheet);
  if (cells) cells.push(img);
  else WAITING.set(sheet, [img]);
  if (making) return;
  making = true;
  setTimeout(makeSome, 0);
};

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** Open the Hall. `save` keeps the save after a set is claimed. */
export function openHall(m: Meta, save: () => void, onClose?: () => void): void {
  const menu = ornateMenu({ id: 'hallOfHeroes', eyebrow: 'The Last Keep', title: 'Hall of Heroes', sub: hallLine(hallBonus(m)), kind: 'sheet', asked: true, onClose });
  // (a section's heading over a well that spans it: the grid it makes for choice rows is not wanted here, as the trait card's)
  const section = (title: string, line?: string): HTMLElement => {
    const grid = menuSection(menu.body, title, line, 2);
    const sec = grid.parentElement!;
    grid.remove();
    return menuWell(sec);
  };
  const draw = (): void => {
    menu.body.replaceChildren();
    const titles = titlesOf(m);
    // (the four stats: what each holds now, its cap, and who lends it)
    const stats = section('What your Hall lends');
    stats.classList.add('hallStats');
    stats.append(el('p', 'hallIntro', 'Every hero you own lends all your heroes a little of its class’s strength for each rank it has. Rank them all: the Hall counts in every fight but a duel.'));
    if (titles.length) stats.append(el('p', 'hallTitles', `Your titles: ${titles.join(' · ')}`));
    for (const r of statRows(m)) {
      const row = el('div', `hallStat${r.full ? ' full' : ''}`);
      row.append(el('b', '', r.name), el('strong', '', r.now), el('small', '', `of ${r.cap}${r.full ? ' · full' : ''}`), el('em', '', r.classes));
      stats.append(row);
    }
    // (the trait sets, the nearest to done first)
    const sets = section('Trait sets', 'own every hero of a trait for its title and reward, once');
    sets.classList.add('hallSets');
    for (const s of setRows(m, heroName)) {
      const row = el('div', `hallSet${s.done ? ' done' : ''}${s.paid ? ' paid' : ''}`);
      row.dataset.trait = s.trait;
      const bar = el('i', 'hallBar');
      bar.style.setProperty('--p', String(s.have / Math.max(1, s.of)));
      const head = el('div', 'hallSetHead');
      head.append(el('b', '', s.progress), bar);
      row.append(head, el('small', '', s.paid ? `${s.title} · claimed` : s.done ? `${s.title} · ${s.reward}` : `Missing: ${s.missing}`));
      if (s.done && !s.paid) {
        const claim = el('button', 'hallClaim', 'Claim');
        claim.type = 'button';
        claim.addEventListener('click', () => {
          if (claimSet(m, s.trait)) {
            play('coinClaim');
            save();
          }
          draw();
        });
        row.append(claim);
      }
      sets.append(row);
    }
    // (every hero, owned first, by what it lends; HALL-LIGHT: each portrait a cached picture, not a canvas of its own)
    const grid = section('Every hero');
    grid.classList.add('hallHeroes');
    for (const r of heroRows(m, heroName)) {
      const cell = el('div', `hallHero${r.owned ? '' : ' shut'}`);
      cell.dataset.kind = r.kind;
      const pic = el('span', 'hallPic');
      // (FIX-SPEED 2: a sheet not in yet is fetched, and its cell filled when it lands: the cell keeps its size meanwhile)
      {
        const img = el('img');
        img.alt = '';
        const sheet = UNITS[r.kind].sheet;
        if (hasSheet(sheet)) picInto(img, sheet);
        else void needSheets([sheet]).then(() => picInto(img, sheet), () => undefined);
        pic.append(img);
      }
      const pips = iconEl('i', 'hallPips', r.owned ? '●'.repeat(Math.min(HALL_RANK_MAX, r.rank)) + '○'.repeat(Math.max(0, HALL_RANK_MAX - r.rank)) : '');
      cell.append(pic, el('b', '', r.name), el('small', '', `${r.cls}${r.owned ? ` · rank ${r.rank}` : ''}`), pips, el('em', '', r.lends));
      grid.append(cell);
    }
    const sub = menu.card.querySelector('.omSub');
    if (sub) sub.textContent = hallLine(hallBonus(m));
  };
  draw();
  menuFoot(menu, { back: { word: 'back' } });
}
