// Hester's Stall on the page (SHOP-BOOKS-GEAR, docs/notes/shop-books-gear.md): a full-screen view that opens from Hester's corner in
// the tavern's hearth hall (CLIFF-ROAM: it stood on the cliff at the camp before) and the summoning hall's Chest shop. At the top the
// close-up, Hester at her shelf with her line of the day; under it the tabs (Books, Relics, Tomes, Chests, and a visiting trader's) and
// the shelf of the tab chosen. A tap on a ware brings its page up from the bottom, with Buy. The rules are in `src/sim/stall.ts`,
// `traders.ts` and `books.ts`; this only reads and changes the meta through them. (KEPT-RELICS 5: the Gear, Sell, Repair and Enchant tabs
// went with the gear.)

import { bookIcon, shopArt } from './bookArt';
import { classWord, oreIcon } from './oreView';
import { ICONS, icon } from './menuArt';
import { glyphWord, pbUrl, type PbIcon } from './paintedButton';
import { todayKey } from './modes';
import { chestShopCards } from './shopView';
import { TOME_ICON } from './tomeArt';
import { play } from './render/sound';
import { ORES } from './sim/awakenMats';
import { showWhenPainted } from './paintReady';
import { BOOKS, KIND_NAMES, RARITY_WORDS, bookById, type BookDef } from './sim/bookData';
import { bookSource, canRead, copiesOf, knowsBook, studyLength, suitedTo } from './sim/books';
import { heroName } from './sim/heroNames';
import { saveMeta, type Meta } from './sim/meta';
import { STALL_TABS, STANDINGS, STANDING_LINES, buyWare, copiesLeft, hesterLine, markSeen, standingOf, stockOf, toNextStanding, whyNotBuy, type StallTab, type Ware } from './sim/stall';
import { TOMES } from './sim/tomes';
import { TRADER_NAMES, buyFromTrader, caravanHere, oreWareName, stockOfTrader, tradeLeft, traderLine, whyNotBuyFrom, type TradeWare, type Trader } from './sim/traders';
import { ELIXIR_MAX, REMEDIES, SATCHEL_MAX } from './sim/remedies';
import { REMEDY_ICON } from './gearUiArt';

import { menuFoot, menuNote, ornateMenu } from './ornateMenu';
import { AmbientLayer } from './render/ambientLayer';
import { SCENE_LIFE } from './render/ambientScenes';
import { chipNumber } from './topbarRules';
import { relicIcon } from './relicLook';
import { revealRelics } from './reliquaryView';
import { featureOpen } from './sim/castleGates';
import { rankWord } from './relicLookRules';
import { overWarning, rankOf, relicFull } from './sim/keptCollection';
import { KEPT, keptRule, RARITY_NAME } from './sim/keptRelics';
import { count } from './sim/numWords';
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const img = (src: string, cls = '', alt = ''): HTMLImageElement => {
  const i = el('img', cls);
  i.src = src;
  i.alt = alt;
  i.draggable = false;
  return i;
};

type AnyTab = StallTab | Trader;
const TAB_NAMES: Record<AnyTab, string> = { books: 'Books', relics: 'Relics', tomes: 'Tomes', chests: 'Chests', caravan: TRADER_NAMES.caravan.tab };
const TAB_ICON: Record<AnyTab, () => string> = {
  caravan: () => shopArt('caravan-master'),
  books: () => shopArt('book-manual-common'),
  // (KEPT-RELICS: the Relic shelf)
  relics: () => 'relics/phoenix.webp',
  tomes: () => TOME_ICON.small,
  chests: () => shopArt('coin-purse'),
};
/** The tabs' painted medallions (PAINTED-BUTTONS, the tavern sheet's stall row). */
const STALL_MEDAL: Partial<Record<AnyTab, PbIcon>> = { books: 'stall-books', tomes: 'stall-tomes', chests: 'stall-chests', caravan: 'stall-caravan' };

const KIND_PLURAL: Record<BookDef['kind'], string> = { manual: 'Manuals', grimoire: 'Grimoires', hymnal: 'Hymnals', bestiary: 'Bestiaries', universal: 'Universal books' };

/** Open Hester's Stall over the page, on a tab. `onChange` runs after anything is bought, sold or mended, and when the stall is shut. */
export function openStall(m: Meta, onChange: () => void, first: AnyTab = 'books'): void {
  document.getElementById('stall')?.remove();
  const root = el('div', 'stallView');
  root.id = 'stall';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Hester’s Stall');
  const day0 = todayKey();
  // (a trader who is not here today cannot be the first tab)
  let tab: AnyTab = (first === 'caravan' && !caravanHere(m, day0)) || (first !== 'caravan' && !STALL_TABS.includes(first)) ? 'books' : first;
  if (tab === 'relics' && !featureOpen(m, 'relics')) tab = 'books';
  let said = tab === 'caravan' ? traderLine(m, tab, day0) : hesterLine(m, day0, tab === 'books' ? undefined : tab);
  const standingWas = standingOf(m);
  markSeen(m, todayKey());
  saveMeta(m);

  const changed = (): void => {
    saveMeta(m);
    onChange();
  };
  /** After a purchase: a new standing has its beat (Hester's line), then everything is drawn again. */
  const after = (line?: string): void => {
    const now = standingOf(m);
    if (now > standingWas && now >= 2) said = STANDING_LINES[now as 2 | 3];
    else if (line) said = line;
    changed();
    draw();
    // (CASTLE-GATES: relic shards bought play their reveal there and then, a relic unlocked or ranked up)
    void revealRelics(m).then(() => changed());
  };

  const draw = (): void => {
    const day = todayKey();
    const standing = standingOf(m);
    // (the head: back, the name, the standing's seal, the purse)
    const head = el('div', 'hsHead');
    const back = el('button', 'hsBack', '‹ Back');
    glyphWord(back);
    back.setAttribute('aria-label', 'Back');
    back.addEventListener('click', () => {
      root.remove();
      onChange();
    });
    const title = el('div', 'hsTitle');
    title.append(el('h2', '', 'Hester’s Stall'));
    const next = toNextStanding(m);
    // (FIRST-HOUR 2: the line says what standing is and how it rises: crowns spent at the stall; the rank's name is on the seal)
    title.append(el('small', '', next !== undefined ? `Standing ${standing} · spend ${next} for ${standing + 1}` : `Standing ${standing} · ${STANDINGS[standing - 1].name}`));
    const seal = img(shopArt(`standing-${standing}`), 'hsSeal', `Standing ${standing}: ${STANDINGS[standing - 1].name}`);
    const purse = el('span', 'hsPurse');
    // (FIX-LATE-GAME: short from 100,000 up, as the camp's top bar: a rich purse ran into her name)
    purse.append(icon(ICONS.crowns, ''), chipNumber(m.crowns));
    purse.title = `${m.crowns.toLocaleString('en-GB')} crowns`;
    head.append(back, title, seal, purse);
    // (the close-up: her shelf, the better one from standing 2; Hester leaning in; her line)
    const trader: Trader | null = tab === 'caravan' ? tab : null;
    const scene = el('div', `hsScene${standing >= 2 ? ' rare' : ''}${trader ? ` ${trader}` : ''}`);
    const shelf = shopArt(standing >= 2 ? 'shelf-rare' : 'shelf');
    scene.style.backgroundImage = `url(${shelf})`;
    // (ALIVE: her lamp's light breathes over the shelf, dust drifts in it)
    scene.append(new AmbientLayer(SCENE_LIFE.stall, shelf, { fit: 'cover', pos: [0.5, 1] }).root);
    scene.append(img(shopArt(trader === 'caravan' ? 'caravan-master' : 'hester'), 'hsHester', trader ? TRADER_NAMES[trader].name : 'Hester Vane'));
    const say = el('p', 'hsSay');
    say.append(el('b', '', trader ? TRADER_NAMES[trader].name : 'Hester'), el('span', '', said));
    scene.append(say);
    // (the tabs)
    const tabs = el('div', 'hsTabs');
    tabs.setAttribute('role', 'tablist');
    // (CASTLE-GATES: the Relics shelf only once the Reliquary stands)
    const here: AnyTab[] = [...STALL_TABS.filter((t) => t !== 'relics' || featureOpen(m, 'relics')), ...(caravanHere(m, day) ? (['caravan'] as const) : [])];
    tabs.style.gridTemplateColumns = `repeat(${here.length}, 1fr)`;
    tabs.classList.toggle('many', here.length > 6);
    for (const t of here) {
      const b = el('button', `hsTab${t === tab ? ' on' : ''}`);
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(t === tab));
      // (PAINTED-BUTTONS: the stall's painted medallions for its own tabs and the caravan)
      const painted = STALL_MEDAL[t];
      const ico = el('i', `hsTabIco ${t}${painted ? ' pb' : ''}`);
      ico.style.backgroundImage = `url(${painted ? pbUrl(painted) : TAB_ICON[t]()})`;
      b.append(ico, el('span', '', TAB_NAMES[t]));
      b.addEventListener('click', () => {
        if (tab === t) return;
        tab = t;
        said = t === 'caravan' ? traderLine(m, t, day) : hesterLine(m, day, t);
        play('tap');
        draw();
      });
      tabs.append(b);
    }
    const body = el('div', 'hsBody');
    if (tab === 'caravan') traderTab(body, tab, day);
    else if (tab === 'chests') body.append(...chestShopCards(m, changed, draw));
    else shelfTab(body, day);
    root.replaceChildren(head, scene, tabs, body);
  };

  // ---- the shelves ----

  const wareArt = (w: Ware | TradeWare, px: number): HTMLElement => {
    if (w.type === 'ore') {
      const box = el('span', 'hsTome');
      box.append(oreIcon(w.trait, 'hsOre'));
      box.style.width = box.style.height = `${px}px`;
      return box;
    }
    if (w.type === 'book') return bookIcon(bookById(w.book)!, px);
    if (w.type === 'relic') return relicIcon(w.relic, rankOf(m, w.relic), { px: Math.round(px * 0.72), room: true });
    const box = el('span', 'hsTome');
    box.append(w.type === 'remedy' ? img(REMEDY_ICON[w.remedy], 'hsPainted') : img(TOME_ICON[w.size]));
    box.style.width = box.style.height = `${px}px`;
    return box;
  };
  const wareName = (w: Ware | TradeWare): string => (w.type === 'relic' ? `${KEPT[w.relic].name} ×${w.n}` : w.type === 'ore' ? oreWareName(w) : w.type === 'book' ? bookById(w.book)!.title : w.type === 'remedy' ? REMEDIES[w.remedy].name : TOMES[w.size].name);

  // (OWNER-LIST A: a relic bundle's count is a readable mark on its picture's shoulder, cream on a dark pill; the name under it is the
  // relic's alone (the card's spoken label keeps the count))
  const wareWords = (w: Ware | TradeWare): HTMLElement[] =>
    w.type === 'relic' ? [el('b', 'hsWareName', KEPT[w.relic].name), el('i', 'hsCount countMark pill', `×${w.n}`)] : [el('b', 'hsWareName', wareName(w))];

  const shelfTab = (body: HTMLElement, day: number): void => {
    const st = stockOf(m, day);
    const wares = tab === 'books' ? st.books : tab === 'relics' ? st.relics : st.tomes;
    const grid = el('div', 'hsShelf');
    for (const w of wares) {
      const left = copiesLeft(m, w, day);
      const locked = standingOf(m) < w.standing;
      const card = el('button', `hsWare${left <= 0 ? ' out' : ''}${locked ? ' locked' : ''}`);
      card.setAttribute('aria-label', `${wareName(w)}, ${count(w.price, 'crown')}${left <= 0 ? ', sold out' : locked ? `, standing ${w.standing}` : `, ${left} left`}`);
      card.append(wareArt(w, 72), ...wareWords(w));
      const tag = el('span', 'hsTag');
      tag.style.backgroundImage = `url(${shopArt('price-tag')})`;
      tag.append(el('span', '', String(w.price)));
      card.append(tag);
      if (left <= 0) card.append(img(shopArt('sold-out'), 'hsSold', 'Sold out'));
      else if (locked) card.append(el('small', 'hsLeft', `Needs standing ${w.standing}`));
      // (FIX-PAID: a relic at its last rank is not sold: said on the shelf too, not only once it is tapped)
      else if (w.type === 'relic' && relicFull(m, w.relic)) card.append(el('small', 'hsLeft', 'At its last rank'));
      else card.append(el('small', 'hsLeft', `${left} left`));
      card.addEventListener('click', () => warePage(w));
      grid.append(card);
    }
    body.append(grid);
    if (tab === 'books') {
      const held = BOOKS.filter((b) => copiesOf(m, b.id) > 0);
      body.append(el('p', 'hsNote', held.length ? `In your bag: ${held.map((b) => `${b.title}${copiesOf(m, b.id) > 1 ? ` ×${copiesOf(m, b.id)}` : ''}`).join(', ')}. A hero reads one from its page, under its skills.` : 'Books teach a hero a new skill. A hero reads one from its page, under its skills; each fight it fights in is a fight of study. Rare books are found in chests.'));
    } else if (tab === 'relics') body.append(el('p', 'hsNote', 'Relic shards: enough unlock a relic, more rank it up. The king carries three, set in the Reliquary.'));
    else body.append(el('p', 'hsNote', 'A tome is read to a hero from its page, for XP.'));
  };

  /** The visiting trader's shelf: the same planks, a ware a copy. */
  const traderTab = (body: HTMLElement, trader: Trader, day: number): void => {
    const grid = el('div', 'hsShelf');
    for (const w of stockOfTrader(m, trader, day)) {
      const left = tradeLeft(m, trader, w, day);
      const locked = standingOf(m) < w.standing;
      const card = el('button', `hsWare${left <= 0 ? ' out' : ''}${locked ? ' locked' : ''}`);
      card.setAttribute('aria-label', `${wareName(w)}, ${count(w.price, 'crown')}${left <= 0 ? ', sold out' : locked ? `, Hester's standing ${w.standing}` : ''}`);
      card.append(wareArt(w, 72), ...wareWords(w));
      const tag = el('span', 'hsTag');
      tag.style.backgroundImage = `url(${shopArt('price-tag')})`;
      tag.append(el('span', '', String(w.price)));
      card.append(tag);
      if (left <= 0) card.append(img(shopArt('sold-out'), 'hsSold', 'Sold out'));
      else if (locked) card.append(el('small', 'hsLeft', `Needs standing ${w.standing}`));
      else if (w.type === 'relic' && relicFull(m, w.relic)) card.append(el('small', 'hsLeft', 'At its last rank'));
      else card.append(el('small', 'hsLeft', 'one only'));
      card.addEventListener('click', () => warePage(w, trader));
      grid.append(card);
    }
    body.append(grid);
    body.append(el('p', 'hsNote', 'The caravan comes one day a week, with one of each and no more. Hester’s regulars may buy the better wares (her standing).'));
  };

  /** A ware's page, up from the bottom: the art large, what it is, and Buy. A standard ornate drawer (INT-386, MENU-POLISH): Hester and
   *  her shelf stay in sight above it. */
  const warePage = (w: Ware | TradeWare, trader?: Trader): void => {
    play('tap');
    let kindLine = '';
    if (w.type === 'book') {
      const b = bookById(w.book)!;
      kindLine = `${RARITY_WORDS[b.rarity]} ${KIND_NAMES[b.kind]}`;
    } else if (w.type === 'relic') kindLine = `${RARITY_NAME[KEPT[w.relic].rarity]} relic · ${count(w.n, 'shard')}`;
    const menu = ornateMenu({ id: 'stallSheet', kind: 'drawer', eyebrow: trader ? 'A trader’s ware' : 'Hester’s Stall', title: wareName(w), sub: kindLine || undefined });
    const close = (): void => menu.close();
    menu.root.addEventListener('click', (e) => e.target === menu.root && close());
    const sheet = menu.body;
    const art = el('div', 'hsSheetArt');
    art.append(wareArt(w, 112));
    sheet.append(art);
    if (w.type === 'ore') sheet.append(el('p', 'hsLine', `${w.n} ${ORES[w.trait]?.name ?? w.trait}, the awakening ore of ${classWord(w.trait)}s, for any hero of that class on its awakening panel.`));
    else if (w.type === 'book') bookDetail(sheet, bookById(w.book)!);
    else if (w.type === 'tome') sheet.append(el('p', 'hsLine', `${TOMES[w.size].xp.toLocaleString('en-GB')} XP for one hero, read from its page.`));
    else if (w.type === 'relic') sheet.append(el('p', 'hsLine', `${keptRule(w.relic, Math.max(1, rankOf(m, w.relic)))} ${rankOf(m, w.relic) ? `You hold it at ${rankWord(w.relic, rankOf(m, w.relic))}.` : 'You have not unlocked it yet.'}${overWarning(m, w.relic, w.n) ? ` ${overWarning(m, w.relic, w.n)}` : ''}`));
    else if (w.type === 'remedy') sheet.append(el('p', 'hsLine', `A remedy: ${REMEDIES[w.remedy].text}, used between waves from the run's pack. You own ${m.satchel?.[w.remedy] ?? 0}; a run carries the best you own, up to ${SATCHEL_MAX} (${ELIXIR_MAX === 1 ? 'one Elixir' : `${ELIXIR_MAX} Elixirs`}).`));
    const why = trader ? whyNotBuyFrom(m, trader, w as TradeWare, todayKey()) : whyNotBuy(m, w as Ware, todayKey());
    if (why) menuNote(sheet, why).classList.add('hsWhy');
    const { primary: buy } = menuFoot(menu, {
      back: { word: 'close' },
      primary: {
        label: '',
        disabled: !!why,
        onClick: () => {
          if (trader) {
            if (!buyFromTrader(m, trader, w.key, todayKey())) return;
            play('coin');
            close();
            after(traderLine(m, trader, todayKey(), true));
            return;
          }
          const got = buyWare(m, w.key, todayKey());
          if (!got) return;
          play('coin');
          close();
          after(got.type === 'book' ? 'A good book. Read it by daylight.' : got.type === 'remedy' ? 'Keep it by you. It has saved lives.' : 'Read it slowly.');
        },
      },
    });
    buy!.classList.add('hsBuy');
    buy!.append(icon(ICONS.crowns, ''), `Buy · ${w.price}`);
  };

  /** A book's page: its history, the skill it teaches, the study, and the owned heroes who could read it. */
  const bookDetail = (sheet: HTMLElement, b: BookDef): void => {
    sheet.append(el('p', 'hsHistory', b.history));
    const slot = bookSource(b);
    if (slot) sheet.append(el('p', 'hsLine', `Teaches ${slot.skill.name}: ${slot.skill.text}`));
    const len = studyLength(b, m.castle.library);
    sheet.append(el('p', 'hsLine', `Study: ${len} fight${len === 1 ? '' : 's'}${m.castle.library ? ' (with the library)' : ''}. A hero studies one fight for each wave it fights in.`));
    const suited = m.unlocked.filter((k) => suitedTo(k, b));
    if (!suited.length) {
      sheet.append(el('p', 'hsLine', `No hero of yours can read ${KIND_PLURAL[b.kind]} yet.`));
      return;
    }
    const strip = el('div', 'hsReaders');
    for (const k of suited) {
      const face = el('span', `hsFace${canRead(m, k, b) ? '' : ' knows'}`);
      face.append(img(`heroes/${k}-portrait.webp`, '', heroName(k)));
      if (knowsBook(m, k, b)) face.append(el('small', '', 'knows it'));
      strip.append(face);
    }
    sheet.append(el('small', 'hsSmall', b.kind === 'universal' ? 'Any hero can read it:' : `${KIND_PLURAL[b.kind]} are read by:`), strip);
  };

  draw();
  document.body.append(root);
  // (MENU-GLITCH: the stall shows once its shelf, Hester and the wares are decoded, not filling in picture by picture)
  void showWhenPainted(root);
}
