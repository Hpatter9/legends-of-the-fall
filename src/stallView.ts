// Hester's Stall on the page (SHOP-BOOKS-GEAR, docs/notes/shop-books-gear.md): a full-screen view that opens from Hester's corner in
// the tavern's hearth hall (CLIFF-ROAM: it stood on the cliff at the camp before) and the summoning hall's Chest shop. At the top the
// close-up, Hester at her shelf with her line of the day; under it the tabs (Books, Gear, Tomes, Chests, Sell, Repair) and the shelf of the tab chosen. A tap on a ware brings its page up from the bottom, with Buy. The rules are in
// `src/sim/stall.ts`, `books.ts` and `wear.ts`; this only reads and changes the meta through them.

import { bookIcon, shopArt } from './bookArt';
import { classWord, oreIcon } from './oreView';
import { itemIcon } from './equipView';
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
import { GEAR, EQUIP_BASES, RARITY_NAMES, STASH_MAX, describeAbility, hasAbility, itemName, itemStats, sellPrice, spareEquipment, statLines, wearerOf, type Equipment } from './sim/equipment';
import { heroName } from './sim/heroNames';
import { saveMeta, type Meta } from './sim/meta';
import {
  STANDINGS, STANDING_LINES, bookSellPrice, bulkCommons, buyBack, buyWare, copiesLeft, hesterLine, markSeen, sellAllCommons, sellAsks, sellBook, sellPiece, soldToday, stallRepair,
  stallRepairAll, stallReforge, stallEnchant, standingOf, stockOf, toNextStanding, whyNotBuy, type StallTab, type Ware,
} from './sim/stall';
import { TOMES } from './sim/tomes';
import { TRADER_NAMES, buyFromTrader, caravanHere, gloamingHere, oreWareName, stockOfTrader, tradeLeft, traderLine, whyNotBuyFrom, type TradeWare, type Trader } from './sim/traders';
import { durabilityOf, maxDurability, needingRepair, repairAllCost, repairCost, wearState } from './sim/wear';
import { REMEDIES } from './sim/remedies';
import { GLYPH_STONE, REMEDY_ICON } from './gearUiArt';
import { GLYPHS, REFORGE_STANDING, clearGlyphs, enchantOffers, glyphPrice, patchBlock, patchCost, patchItem, reforgeCost } from './sim/enchant';

import { menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import { AmbientLayer } from './render/ambientLayer';
import { heroGearShot } from './gearRules';
import { watchGear, type GearAnchor } from './gearPlates';
import { SCENE_LIFE } from './render/ambientScenes';
import { relicIcon } from './relicLook';
import { rankWord } from './relicLookRules';
import { rankOf } from './sim/keptCollection';
import { KEPT, KEPT_RELICS, keptRule, RARITY_NAME } from './sim/keptRelics';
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
const TAB_NAMES: Record<AnyTab, string> = { books: 'Books', gear: 'Gear', relics: 'Relics', tomes: 'Tomes', chests: 'Chests', sell: 'Sell', repair: 'Repair', enchant: 'Enchant', caravan: TRADER_NAMES.caravan.tab, gloaming: TRADER_NAMES.gloaming.tab };
const TAB_ICON: Record<AnyTab, () => string> = {
  caravan: () => shopArt('caravan-master'),
  gloaming: () => shopArt('gloaming-dealer'),
  books: () => shopArt('book-manual-common'),
  gear: () => 'gear/gear-64.webp',
  // (KEPT-RELICS: the Relic shelf)
  relics: () => 'relics/phoenix.webp',
  tomes: () => TOME_ICON.small,
  chests: () => shopArt('coin-purse'),
  sell: () => shopArt('sell'),
  repair: () => shopArt('repair'),
  // (the gold glyph stone, the owner's painting: `gearUiArt.ts`)
  enchant: () => GLYPH_STONE[3],
};
/** The tabs' painted medallions (PAINTED-BUTTONS, the tavern sheet's stall row). */
const STALL_MEDAL: Partial<Record<AnyTab, PbIcon>> = { books: 'stall-books', gear: 'stall-gear', tomes: 'stall-tomes', chests: 'stall-chests', sell: 'stall-sell', repair: 'stall-repair', enchant: 'stall-enchant', caravan: 'stall-caravan' };
/** Repair all asks first above this many crowns. */
const ASK_OVER = 500;

// (KEPT-RELICS: the Relic shelf beside the gear, while the relics are on)
// (KEPT-RELICS 4: with the gear gone its Gear, Sell, Repair and Enchant tabs go)
const STALL_TAB_LIST = (): readonly StallTab[] => (!GEAR.on ? ['books', 'relics', 'tomes', 'chests'] : KEPT_RELICS.on ? ['books', 'gear', 'relics', 'tomes', 'chests', 'sell', 'repair', 'enchant'] : ['books', 'gear', 'tomes', 'chests', 'sell', 'repair', 'enchant']);
const KIND_PLURAL: Record<BookDef['kind'], string> = { manual: 'Manuals', grimoire: 'Grimoires', hymnal: 'Hymnals', bestiary: 'Bestiaries', universal: 'Universal books' };

type SellFilter = 'all' | 'common' | 'rare' | 'epic' | 'books';

/** Open Hester's Stall over the page, on a tab. `onChange` runs after anything is bought, sold or mended, and when the stall is shut. */
export function openStall(m: Meta, onChange: () => void, first: AnyTab = 'books'): void {
  document.getElementById('stall')?.remove();
  const root = el('div', 'stallView');
  root.id = 'stall';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Hester’s Stall');
  const day0 = todayKey();
  // (a trader who is not here today cannot be the first tab)
  let tab: AnyTab = (first === 'caravan' && !caravanHere(m, day0)) || (first === 'gloaming' && !gloamingHere(m, day0)) || (first !== 'caravan' && first !== 'gloaming' && !STALL_TAB_LIST().includes(first)) ? 'books' : first;
  let filter: SellFilter = 'all';
  let said = tab === 'caravan' || tab === 'gloaming' ? traderLine(m, tab, day0) : hesterLine(m, day0, tab === 'books' ? undefined : tab);
  let sure = '';
  const standingWas = standingOf(m);
  markSeen(m, todayKey());
  saveMeta(m);

  const changed = (): void => {
    saveMeta(m);
    onChange();
  };
  /** After a purchase or repair: a new standing has its beat (Hester's line), then everything is drawn again. */
  const after = (line?: string): void => {
    const now = standingOf(m);
    if (now > standingWas && now >= 2) said = STANDING_LINES[now as 2 | 3];
    else if (line) said = line;
    changed();
    draw();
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
    purse.append(icon(ICONS.crowns, ''), String(m.crowns));
    head.append(back, title, seal, purse);
    // (the close-up: her shelf, the better one from standing 2; Hester leaning in; her line)
    const trader: Trader | null = tab === 'caravan' || tab === 'gloaming' ? tab : null;
    const scene = el('div', `hsScene${standing >= 2 ? ' rare' : ''}${trader ? ` ${trader}` : ''}`);
    const shelf = shopArt(standing >= 2 || trader === 'gloaming' ? 'shelf-rare' : 'shelf');
    scene.style.backgroundImage = `url(${shelf})`;
    // (ALIVE: her lamp's light breathes over the shelf, dust drifts in it)
    scene.append(new AmbientLayer(SCENE_LIFE.stall, shelf, { fit: 'cover', pos: [0.5, 1] }).root);
    scene.append(img(shopArt(trader === 'caravan' ? 'caravan-master' : trader === 'gloaming' ? 'gloaming-dealer' : 'hester'), 'hsHester', trader ? TRADER_NAMES[trader].name : 'Hester Vane'));
    const say = el('p', 'hsSay');
    say.append(el('b', '', trader ? TRADER_NAMES[trader].name : 'Hester'), el('span', '', said));
    scene.append(say);
    // (the tabs)
    const tabs = el('div', 'hsTabs');
    tabs.setAttribute('role', 'tablist');
    const here: AnyTab[] = [...STALL_TAB_LIST(), ...(caravanHere(m, day) ? (['caravan'] as const) : []), ...(gloamingHere(m, day) ? (['gloaming'] as const) : [])];
    tabs.style.gridTemplateColumns = `repeat(${here.length}, 1fr)`;
    tabs.classList.toggle('many', here.length > 6);
    for (const t of here) {
      const b = el('button', `hsTab${t === tab ? ' on' : ''}`);
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(t === tab));
      // (PAINTED-BUTTONS: the stall's painted medallions for its own tabs and the caravan; the Gloaming Dealer keeps his portrait)
      const painted = STALL_MEDAL[t];
      const ico = el('i', `hsTabIco ${t}${painted ? ' pb' : ''}`);
      ico.style.backgroundImage = `url(${painted ? pbUrl(painted) : TAB_ICON[t]()})`;
      b.append(ico, el('span', '', TAB_NAMES[t]));
      if (t === 'repair' && needingRepair(m).some((x) => wearerOf(m, x.id) !== undefined && wearState(x) !== 'good')) b.append(el('i', 'badge'));
      b.addEventListener('click', () => {
        if (tab === t) return;
        tab = t;
        sure = '';
        said = t === 'caravan' || t === 'gloaming' ? traderLine(m, t, day) : hesterLine(m, day, t);
        play('tap');
        draw();
      });
      tabs.append(b);
    }
    const body = el('div', 'hsBody');
    if (tab === 'caravan' || tab === 'gloaming') traderTab(body, tab, day);
    else if (tab === 'books' || tab === 'gear' || tab === 'tomes' || tab === 'relics') shelfTab(body, day);
    else if (tab === 'chests') body.append(...chestShopCards(m, changed, draw));
    else if (tab === 'sell') sellTab(body, day);
    else if (tab === 'enchant') enchantTab(body, day);
    else repairTab(body, day);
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
    if (w.type === 'gear') {
      const i = itemIcon({ id: 0, ...w.item }, EQUIP_BASES[w.item.base].slot, 'big');
      i.style.width = i.style.height = `${px}px`;
      return i;
    }
    const box = el('span', 'hsTome');
    box.append(w.type === 'remedy' ? img(REMEDY_ICON[w.remedy], 'hsPainted') : img(TOME_ICON[w.size]));
    box.style.width = box.style.height = `${px}px`;
    return box;
  };
  const wareName = (w: Ware | TradeWare): string => (w.type === 'relic' ? `${KEPT[w.relic].name} ×${w.n}` : w.type === 'ore' ? oreWareName(w) : w.type === 'book' ? bookById(w.book)!.title : w.type === 'gear' ? itemName(w.item) : w.type === 'remedy' ? REMEDIES[w.remedy].name : TOMES[w.size].name);

  // (OWNER-LIST A: a relic bundle's count is a readable mark on its picture's shoulder, cream on a dark pill; the name under it is the
  // relic's alone (the card's spoken label keeps the count))
  const wareWords = (w: Ware | TradeWare): HTMLElement[] =>
    w.type === 'relic' ? [el('b', 'hsWareName', KEPT[w.relic].name), el('i', 'hsCount countMark pill', `×${w.n}`)] : [el('b', 'hsWareName', wareName(w))];

  const shelfTab = (body: HTMLElement, day: number): void => {
    const st = stockOf(m, day);
    const wares = tab === 'books' ? st.books : tab === 'gear' ? st.gear : tab === 'relics' ? st.relics : st.tomes;
    const grid = el('div', 'hsShelf');
    for (const w of wares) {
      const left = copiesLeft(m, w, day);
      const locked = standingOf(m) < w.standing;
      const card = el('button', `hsWare${left <= 0 ? ' out' : ''}${locked ? ' locked' : ''}`);
      card.setAttribute('aria-label', `${wareName(w)}, ${w.price} crowns${left <= 0 ? ', sold out' : locked ? `, standing ${w.standing}` : `, ${left} left`}`);
      card.append(wareArt(w, 72), ...wareWords(w));
      const tag = el('span', 'hsTag');
      tag.style.backgroundImage = `url(${shopArt('price-tag')})`;
      tag.append(el('span', '', String(w.price)));
      card.append(tag);
      if (left <= 0) card.append(img(shopArt('sold-out'), 'hsSold', 'Sold out'));
      else if (locked) card.append(el('small', 'hsLeft', `Needs standing ${w.standing}`));
      else card.append(el('small', 'hsLeft', `${left} left`));
      card.addEventListener('click', () => warePage(w));
      grid.append(card);
    }
    body.append(grid);
    if (tab === 'books') {
      const held = BOOKS.filter((b) => copiesOf(m, b.id) > 0);
      body.append(el('p', 'hsNote', held.length ? `In your bag: ${held.map((b) => `${b.title}${copiesOf(m, b.id) > 1 ? ` ×${copiesOf(m, b.id)}` : ''}`).join(', ')}. A hero reads one from its page, under its skills.` : 'Books teach a hero a new skill. A hero reads one from its page, under its skills; each fight it fights in is a fight of study. Rare books are found in chests.'));
    } else if (tab === 'gear') body.append(el('p', 'hsNote', 'Fresh stock every morning, at the level your armies have reached. Gear wears a little with every wave it is fought in: mend it on the Repair tab.'));
    else if (tab === 'relics') body.append(el('p', 'hsNote', 'Relic shards: enough unlock a relic, more rank it up. The king carries three, set in the War Council.'));
    else body.append(el('p', 'hsNote', 'A tome is read to a hero from its page, for XP.'));
  };

  /** A visiting trader's shelf: the same planks, a ware a copy (no standing locks on the Dealer's). */
  const traderTab = (body: HTMLElement, trader: Trader, day: number): void => {
    const grid = el('div', 'hsShelf');
    for (const w of stockOfTrader(m, trader, day)) {
      const left = tradeLeft(m, trader, w, day);
      const locked = standingOf(m) < w.standing;
      const card = el('button', `hsWare${left <= 0 ? ' out' : ''}${locked ? ' locked' : ''}`);
      card.setAttribute('aria-label', `${wareName(w)}, ${w.price} crowns${left <= 0 ? ', sold out' : locked ? `, Hester's standing ${w.standing}` : ''}`);
      card.append(wareArt(w, 72), ...wareWords(w));
      const tag = el('span', 'hsTag');
      tag.style.backgroundImage = `url(${shopArt('price-tag')})`;
      tag.append(el('span', '', String(w.price)));
      card.append(tag);
      if (left <= 0) card.append(img(shopArt('sold-out'), 'hsSold', 'Sold out'));
      else if (locked) card.append(el('small', 'hsLeft', `Needs standing ${w.standing}`));
      else card.append(el('small', 'hsLeft', 'one only'));
      card.addEventListener('click', () => warePage(w, trader));
      grid.append(card);
    }
    body.append(grid);
    body.append(el('p', 'hsNote', trader === 'caravan' ? 'The caravan comes one day a week, with one of each and no more. Hester’s regulars may buy the better wares (her standing).' : 'The Dealer stands here for the rest of the day a Calamity guardian falls. What he sells is dear, and what is bought here does not count towards Hester’s standing.'));
  };

  /** A ware's page, up from the bottom: the art large, what it is, and Buy. A standard ornate drawer (INT-386, MENU-POLISH): Hester and
   *  her shelf stay in sight above it. */
  const warePage = (w: Ware | TradeWare, trader?: Trader): void => {
    play('tap');
    let kindLine = '';
    if (w.type === 'book') {
      const b = bookById(w.book)!;
      kindLine = `${RARITY_WORDS[b.rarity]} ${KIND_NAMES[b.kind]}`;
    } else if (w.type === 'gear') kindLine = `${RARITY_NAMES[w.item.rarity]} ${EQUIP_BASES[w.item.base].slot} · Lv ${w.item.level}`;
    else if (w.type === 'relic') kindLine = `${RARITY_NAME[KEPT[w.relic].rarity]} relic · ${w.n} shards`;
    const menu = ornateMenu({ id: 'stallSheet', kind: 'drawer', eyebrow: trader ? 'A trader’s ware' : 'Hester’s Stall', title: wareName(w), sub: kindLine || undefined });
    const close = (): void => menu.close();
    menu.root.addEventListener('click', (e) => e.target === menu.root && close());
    const sheet = menu.body;
    const art = el('div', 'hsSheetArt');
    art.append(wareArt(w, 112));
    sheet.append(art);
    if (w.type === 'ore') sheet.append(el('p', 'hsLine', `${w.n} ${ORES[w.trait]?.name ?? w.trait}, the awakening ore of ${classWord(w.trait)}s, for any hero of that class on its awakening panel.`));
    else if (w.type === 'book') bookDetail(sheet, bookById(w.book)!);
    else if (w.type === 'gear') {
      const it: Equipment = { id: 0, ...w.item };
      const stats = itemStats(it);
      const well = menuWell(sheet);
      for (const l of statLines(stats)) {
        const row = el('div', 'hsStat');
        row.append(el('span', '', l.label), el('b', '', l.text));
        well.append(row);
      }
      const base = EQUIP_BASES[it.base];
      sheet.append(el('p', 'hsLine', hasAbility(it.rarity) ? `${stats.abilities[0]?.name}: ${describeAbility(base.ability, stats.abilities[0]?.s ?? 1)}` : `Epic and up: ${base.ability.name}`));
      sheet.append(el('p', 'hsLine', `Durability ${maxDurability(it)}: it loses a point for each wave it is worn in.`));
    } else if (w.type === 'tome') sheet.append(el('p', 'hsLine', `${TOMES[w.size].xp.toLocaleString('en-GB')} XP for one hero, read from its page.`));
    else if (w.type === 'relic') sheet.append(el('p', 'hsLine', `${keptRule(w.relic, Math.max(1, rankOf(m, w.relic)))} ${rankOf(m, w.relic) ? `You hold it at ${rankWord(w.relic, rankOf(m, w.relic))}.` : 'You have not unlocked it yet.'}`));
    else if (w.type === 'remedy') sheet.append(el('p', 'hsLine', `A remedy: ${REMEDIES[w.remedy].text}, used between waves from the run's pack. You own ${m.satchel?.[w.remedy] ?? 0}; a run takes up to five (one Elixir), chosen in the War Council’s supplies (the Supplies tab on its right edge).`));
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
          after(got.type === 'book' ? 'Mind the spine. It bites.' : got.type === 'gear' ? 'Sharp end goes at the enemy. You’d be amazed.' : got.type === 'remedy' ? 'Tastes awful. Works, though.' : 'Don’t read it all at once.');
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

  // ---- selling ----

  const sellTab = (body: HTMLElement, day: number): void => {
    const pills = el('div', 'hsPills');
    for (const [f, name] of [['all', 'All'], ['common', 'Common'], ['rare', 'Rare'], ['epic', 'Epic+'], ['books', 'Books']] as [SellFilter, string][]) {
      const p = el('button', `hsPill${filter === f ? ' on' : ''}`, name);
      p.addEventListener('click', () => {
        filter = f;
        sure = '';
        draw();
      });
      pills.append(p);
    }
    body.append(pills);
    const spare = spareEquipment(m).sort((a, b) => a.rarity - b.rarity || a.level - b.level || a.id - b.id);
    // (RUN-GEAR: the stash holds STASH_MAX; pieces brought home to a full one wait on the cart, and move in as room is made)
    body.append(el('p', 'hsNote', `Spare gear: ${spare.length} / ${STASH_MAX}. What a hero wears is never offered.`));
    if (m.cart?.length) body.append(el('p', 'hsNote hsFull', `Your stash is full: ${m.cart.length} piece${m.cart.length === 1 ? ' waits' : 's wait'} on the cart.`));
    const list = el('div', 'hsList');
    if (filter !== 'books')
      for (const it of spare.filter((x) => filter === 'all' || (filter === 'common' ? x.rarity === 1 : filter === 'rare' ? x.rarity === 2 : x.rarity >= 3))) {
        const row = el('div', `hsRow r${it.rarity}`);
        const words = el('div', 'hsRowWords');
        const state = wearState(it);
        words.append(el('b', '', itemName(it)), el('small', '', `${RARITY_NAMES[it.rarity]} · Lv ${it.level} · ${state === 'good' ? 'Good' : state === 'worn' ? 'Worn' : 'Broken'} · ${Math.ceil(durabilityOf(it))}/${maxDurability(it)}`));
        const key = `piece:${it.id}`;
        const asks = sellAsks(m, it) && sure !== key;
        const b = el('button', `hsSell${sure === key ? ' sure' : ''}`, asks ? `Sell · ${sellPrice(it)}` : sure === key ? `Sell for ${sellPrice(it)}?` : `Sell · ${sellPrice(it)}`);
        b.addEventListener('click', () => {
          if (asks) {
            sure = key;
            draw();
            return;
          }
          sellPiece(m, it.id, day);
          sure = '';
          play('coin');
          after(hesterLine(m, day + it.id, 'sell'));
        });
        row.append(itemIcon(it, EQUIP_BASES[it.base].slot, 'small'), words, b);
        list.append(row);
      }
    if (filter === 'all' || filter === 'books')
      for (const book of BOOKS.filter((x) => copiesOf(m, x.id) > 0)) {
        const price = bookSellPrice(m, book);
        const row = el('div', 'hsRow');
        const words = el('div', 'hsRowWords');
        words.append(el('b', '', book.title), el('small', '', `${RARITY_WORDS[book.rarity]} ${KIND_NAMES[book.kind]} · ×${copiesOf(m, book.id)} unread`));
        const b = el('button', 'hsSell', price ? `Sell · ${price}` : 'Not for sale');
        b.disabled = !price;
        b.addEventListener('click', () => {
          if (!sellBook(m, book.id)) return;
          play('coin');
          after('Every one of these was somebody’s whole life. I’ll find it a good home.');
        });
        row.append(bookIcon(book, 48), words, b);
        list.append(row);
      }
    if (!list.childElementCount) list.append(el('p', 'hsNote', 'Nothing to sell here.'));
    body.append(list);
    // (the bulk sale: the spare Commons, never the last of a base nor a piece of a worn set)
    const bulk = bulkCommons(m);
    if (bulk.length && filter !== 'books') {
      const total = bulk.reduce((n, x) => n + sellPrice(x), 0);
      const b = el('button', `hsBulk${sure === 'bulk' ? ' sure' : ''}`);
      b.append(img(shopArt('sell'), 'hsBtnIco'), sure === 'bulk' ? `Sell ${bulk.length} Commons for ${total}?` : `Sell all Commons · ${bulk.length} · ${total}`);
      b.addEventListener('click', () => {
        if (sure !== 'bulk') {
          sure = 'bulk';
          draw();
          return;
        }
        sellAllCommons(m, day);
        sure = '';
        play('coin');
        after('Let’s see what the cat dragged in. Ah. Cats.');
      });
      body.append(b);
    }
    // (the Sold today shelf: buy back at the price paid, until midnight)
    const sold = soldToday(m, day);
    if (sold.length) {
      const shelf = el('div', 'hsSoldToday');
      const h = el('h4');
      h.append(img(shopArt('buy-back'), 'hsBtnIco'), 'Sold today: buy back at the price paid');
      shelf.append(h);
      const row = el('div', 'hsBackRow');
      sold.forEach((e, i) => {
        const b = el('button', 'hsBack1');
        b.setAttribute('aria-label', `Buy back ${itemName(e.item)} for ${e.price}`);
        b.append(itemIcon(e.item, EQUIP_BASES[e.item.base].slot, 'small'), el('small', '', String(e.price)));
        b.disabled = m.crowns < e.price;
        b.addEventListener('click', () => {
          if (!buyBack(m, i, day)) return;
          play('coin');
          after('Changed your mind? It happens. Mostly to other people.');
        });
        row.append(b);
      });
      shelf.append(row);
      body.append(shelf);
    }
  };

  // ---- mending ----

  // (GEAR-POPUP: mending, reforging or enchanting a piece a hero wears changes that hero: a plate over its first row says how; a spare piece
  // changes no one and shows none)
  const gearWatch = (who: readonly (string | undefined)[]) => watchGear([...new Set(who.filter((k): k is string => !!k))], (k) => heroGearShot(m, k));
  const gearRowAt = (kind: string): GearAnchor => {
    const r = document.querySelector<HTMLElement>(`.hsRow[data-who="${kind}"]`)?.getBoundingClientRect();
    return r && r.width ? { x: r.left + r.width / 2, y: r.top + 2 } : null;
  };

  const repairTab = (body: HTMLElement, day: number): void => {
    const all = needingRepair(m);
    if (!all.length) {
      body.append(el('p', 'hsEmpty', '“Nothing’s broken. Go and break something.”'));
      return;
    }
    const { items, cost } = repairAllCost(m);
    if (items.length) {
      const b = el('button', `hsBulk${sure === 'repairAll' ? ' sure' : ''}`);
      b.append(img(shopArt('repair-all'), 'hsBtnIco'), sure === 'repairAll' ? `Mend ${items.length} pieces for ${cost}?` : `Repair all worn by heroes · ${cost}`);
      b.disabled = m.crowns < cost;
      b.addEventListener('click', () => {
        if (cost > ASK_OVER && sure !== 'repairAll') {
          sure = 'repairAll';
          draw();
          return;
        }
        sure = '';
        const w = gearWatch(items.map((x) => wearerOf(m, x.id)));
        if (!stallRepairAll(m, day)) return;
        play('coin');
        after('Good as new. Better, actually. Don’t tell the smith.');
        w.show(gearRowAt);
      });
      body.append(b);
    }
    if (m.castle.armoury) body.append(el('p', 'hsNote', `The Armoury takes ${Math.min(7, m.castle.armoury) * 4}% off every repair.`));
    const list = el('div', 'hsList');
    for (const it of all) {
      const who = wearerOf(m, it.id);
      const row = el('div', `hsRow r${it.rarity}`);
      if (who) row.dataset.who = who;
      const face = el('span', 'hsWho');
      if (who) face.append(img(`heroes/${who}-portrait.webp`, '', heroName(who)));
      else face.append(el('small', '', 'spare'));
      const words = el('div', 'hsRowWords');
      const state = wearState(it);
      words.append(el('b', '', itemName(it)), el('small', `hsCond ${state}`, `${who ? `${heroName(who)} · ` : ''}${state === 'broken' ? 'Broken' : state === 'worn' ? 'Worn' : 'Good'} · ${Math.ceil(durabilityOf(it))}/${maxDurability(it)}`));
      const price = repairCost(it, m.castle.armoury);
      const b = el('button', 'hsSell');
      b.append(img(shopArt('repair'), 'hsBtnIco'), `Repair · ${price}`);
      b.disabled = m.crowns < price;
      b.addEventListener('click', () => {
        const w = gearWatch([who]);
        if (!stallRepair(m, it.id, day)) return;
        play('coin');
        after(hesterLine(m, day + it.id, 'repair'));
        w.show(gearRowAt);
      });
      // (SEVEN-SLOT GEAR batch 3: or a patch, cheaper but scarring; and the scars reforged away from standing 2)
      const btns = el('div', 'hsBtns');
      btns.append(b);
      if (!patchBlock(it)) {
        const p = el('button', 'hsSell');
        const pc = patchCost(it, m.castle.armoury);
        p.append(`Patch · ${pc}`);
        p.title = 'Back to 60%, but 2 points of durability lost for good';
        p.disabled = m.crowns < pc;
        p.addEventListener('click', () => {
          const w = gearWatch([who]);
          if (!patchItem(m, it.id)) return;
          play('coin');
          after('A patch. It’ll hold. Mostly.');
          w.show(gearRowAt);
        });
        btns.append(p);
      }
      if (it.scars) words.append(el('small', 'hsCond worn', `Scarred: ${it.scars} durability lost to patches`));
      if (it.scars && standingOf(m) >= REFORGE_STANDING) {
        const r = el('button', 'hsSell');
        const rc = reforgeCost(it, m.castle.armoury);
        r.append(`Reforge · ${rc}`);
        r.disabled = m.crowns < rc;
        r.addEventListener('click', () => {
          const w = gearWatch([who]);
          if (!stallReforge(m, it.id, day)) return;
          play('coin');
          after('Melted, hammered, quenched. Not a stitch left.');
          w.show(gearRowAt);
        });
        btns.append(r);
      }
      row.append(face, itemIcon(it, EQUIP_BASES[it.base].slot, 'small'), words, btns);
      list.append(row);
    }
    body.append(list);
  };

  /** SEVEN-SLOT GEAR batch 3: the Enchant tab. Each piece (the heroes' first, then the spares, the best first) with its glyphs, the three
   *  glyphs offered for its next and their price, and Clear; each glyph wears the piece faster and makes its repairs dearer. */
  const enchantTab = (body: HTMLElement, day: number): void => {
    body.append(el('p', 'hsNote', 'A glyph adds a small line. Up to three a piece; each wears it a fifth faster and makes its repairs a quarter dearer. Clearing is free; the crowns are not returned.'));
    const pieces = (m.equipment ?? [])
      .filter((x) => !EQUIP_BASES[x.base]?.legend)
      .sort((a, b) => Number(wearerOf(m, b.id) !== undefined) - Number(wearerOf(m, a.id) !== undefined) || b.rarity - a.rarity || b.level - a.level || a.id - b.id)
      .slice(0, 40);
    if (!pieces.length) {
      body.append(el('p', 'hsEmpty', '“Bring me something worth the ink.”'));
      return;
    }
    const list = el('div', 'hsList');
    for (const it of pieces) {
      const who = wearerOf(m, it.id);
      const row = el('div', `hsRow hsEnchant r${it.rarity}`);
      if (who) row.dataset.who = who;
      const words = el('div', 'hsRowWords');
      words.append(el('b', '', itemName(it)), el('small', '', `${who ? `${heroName(who)} · ` : 'spare · '}${RARITY_NAMES[it.rarity]} Lv ${it.level}`));
      (it.glyphs ?? []).forEach((g, i) => {
        const line = el('small', 'hsGlyph');
        line.append(img(GLYPH_STONE[i + 1], 'hsGlyphStone'), `${GLYPHS[g].name}: ${GLYPHS[g].text}`);
        words.append(line);
      });
      const btns = el('div', 'hsBtns');
      const price = glyphPrice(it);
      if (price !== null)
        for (const g of enchantOffers(m, it)) {
          const b = el('button', 'hsSell');
          b.append(`${g.name} · ${price}`);
          b.title = g.text;
          b.disabled = m.crowns < price;
          b.addEventListener('click', () => {
            const w = gearWatch([who]);
            if (!stallEnchant(m, it.id, g.id, day)) return;
            play('coin');
            after(hesterLine(m, day + it.id, 'enchant'));
            w.show(gearRowAt);
          });
          btns.append(b);
        }
      if (it.glyphs?.length) {
        const c = el('button', 'hsSell');
        c.append('Clear');
        c.addEventListener('click', () => {
          const w = gearWatch([who]);
          if (!clearGlyphs(m, it.id)) return;
          after('Wiped clean. You paid for the ink, mind.');
          w.show(gearRowAt);
        });
        btns.append(c);
      }
      row.append(itemIcon(it, EQUIP_BASES[it.base].slot, 'small'), words, btns);
      list.append(row);
    }
    body.append(list);
  };

  draw();
  document.body.append(root);
  // (MENU-GLITCH: the stall shows once its shelf, Hester and the wares are decoded, not filling in picture by picture)
  void showWhenPainted(root);
}
