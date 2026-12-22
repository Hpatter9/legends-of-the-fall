// The run's layer between fights: the event card (a choice among two or three options), the relics strip under the
// traits, and the pack (relic list, a hero's three gear slots and the gear not worn; tap a hero, then an item).
// The event card and the pack, the Satchel, are standard ornate menus (`ornateMenu.ts`, FIX-UI): the card keeps the page id `events`,
// which the page reads to hold the fight and the notices while it is up.
// Like gacha.ts it only reads and changes the Run through the sim's own functions (`chooseOption`, `equip`, ...).

import { chooseOption, leaveEvent, type EventOption } from './sim/events';
import { gearText, SLOTS, type Gear } from './sim/gear';
import { relicName, RELICS } from './sim/relics';
import { setOf } from './sim/relicSets';
import { openRelicCard } from './relicCard';
import { menuFoot, menuTitle, ornateMenu, type OrnateMenu } from './ornateMenu';
import { equip, unequip, type Run } from './sim/run';
import { saveMeta, type Meta } from './sim/meta';
import { UNITS } from './sim/units';
import { battleSheet } from './render/awakenLook';
import { gearIcon, iconImg, relicIcon } from './render/items';
import { portrait } from './render/sheets';
import { drawRemedies, drawRuneTray } from './runeTray';
import { twistIcon } from './twistView';
import ironDraught from './art/items/blood_vial.png';
import fireTonic from './art/items/ember_ruby.png';
import quicksilver from './art/items/cloud_treads.png';
import coinHoard from './art/items/coin_hoard.png';
import goldBand from './art/items/gold_band.png';
import { ROAD_ART } from './roadArt';

/** An option's picture on the road's cards and the passing cart (MID-EVENTS): what it gives, from the item and twist icons. */
function optionIcon(o: EventOption): string {
  const fx = o.effect;
  if (fx.t === 'relic') return relicIcon(fx.id);
  if (fx.t === 'gear' || fx.t === 'curse') return gearIcon(fx.gear.slot, fx.gear.tier);
  if (fx.t === 'buff') return fx.hp ? ironDraught : fx.atk ? fireTonic : fx.speed ? quicksilver : '';
  if (fx.t === 'reroll') return goldBand;
  if (fx.t !== 'road') return '';
  const a = fx.act;
  if (a.relic) return relicIcon(a.relic);
  if (a.gear) return gearIcon(a.gear.slot, a.gear.tier);
  if (a.buff?.twist) return twistIcon(a.buff.twist);
  if (a.gold) return coinHoard;
  return '';
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export class Events {
  /** The event card while it is up: a standard ornate menu (its veil has the page id `events`). */
  private card?: OrnateMenu;
  /** Set while the card is taken away without an answer (a new one is on its way, or it was shut from outside): its end does nothing. */
  private quiet = false;
  private run!: Run;
  private after: () => void = () => {};
  /** The note after a choice (what it gave). */
  private note = '';
  private hero = 0;
  /** Whether gear may be changed now (before a fight), and what runs after it is. */
  private canEquip = true;
  /** The heroes the pack lists (those on the field); all of the roster when unset. */
  private only?: readonly number[];
  private onChange: () => void = () => {};

  /** The save, for the satchel's remedies (the page sets it). */
  metaOf: () => Meta | undefined = () => undefined;
  /** The Satchel's card while it is open (a standard ornate menu), and the column its contents are drawn in. */
  private pack?: { menu: OrnateMenu; box: HTMLElement };
  /** Told as the event card or the Satchel opens and closes (the page quietens the sound under them). */
  onShow: (open: boolean) => void = () => {};

  constructor(private equipmentStep: (kind: string) => number = () => 0) {}

  get isOpen(): boolean {
    return !!this.card || !!this.pack;
  }

  /* ------------------------------------------------------------ the event card */

  /** Show the run's pending event; `done` runs when it is closed. */
  openEvent(run: Run, done: () => void): void {
    this.run = run;
    this.drop();
    this.after = done;
    this.note = '';
    this.drawEvent();
  }

  /** Take the card off the page without an answer: nothing runs after it. */
  private drop(): void {
    const was = this.card;
    if (!was) return;
    this.quiet = true;
    was.close();
    this.quiet = false;
  }

  /** The card on the page: built once as it opens, then drawn again in place after each choice. */
  private raise(): OrnateMenu {
    if (this.card) return this.card;
    const menu = ornateMenu({
      id: 'events', title: '',
      onClose: () => {
        if (this.card === menu) this.card = undefined;
        if (this.quiet) return;
        // (a card still waiting for its answer cannot be sent away by Escape or the phone's Back: it comes straight back)
        if (this.run.event) return this.drawEvent();
        this.onShow(false);
        this.after();
      },
    });
    this.card = menu;
    // (the old card's class stays on the new one: the guest's badge is styled by it, and the tools find the card by it)
    menu.card.classList.add('evcard');
    // (shut from outside, by hiding it, as the tools do: it goes without an answer)
    new MutationObserver(() => {
      if (!menu.root.hidden || this.card !== menu) return;
      this.drop();
      this.onShow(false);
    }).observe(menu.root, { attributes: true, attributeFilter: ['hidden'] });
    this.onShow(true);
    return menu;
  }

  /** The card: the event's title, its painting if it has one, its words, the gold, the note of the last choice and the options. With
   *  the event answered it is "On you go" and Continue. */
  private drawEvent(): void {
    const run = this.run;
    const ev = run.event;
    const menu = this.raise();
    menuTitle(menu, ev ? ev.title : 'On you go');
    menu.card.setAttribute('aria-label', ev ? ev.title : 'On you go');
    menu.card.classList.remove('evIllustrated');
    menu.body.replaceChildren();
    menu.foot.replaceChildren();
    const card = menu.body;
    if (!ev) {
      card.append(el('p', 'note', this.note || 'You move on.'));
      menuFoot(menu, { primary: { label: 'Continue', onClick: () => menu.close() } });
      return;
    }
    const painting = ROAD_ART[ev.kind];
    if (painting) {
      menu.card.classList.add('evIllustrated');
      const img = el('img', 'evRoadArt');
      img.src = painting;
      img.alt = '';
      img.draggable = false;
      card.append(img);
    }
    card.append(el('p', '', ev.text), el('div', 'gold', ev.buys !== undefined ? `${run.gold} gold · ${ev.buys ? `${ev.buys} ${ev.buys === 1 ? 'buy' : 'buys'} left` : 'the pedlar is packing up'}` : `${run.gold} gold`));
    if (this.note) card.append(el('p', 'note', this.note));
    ev.options.forEach((o, i) => card.append(this.optionButton(o, i)));
  }

  private optionButton(o: EventOption, i: number): HTMLButtonElement {
    const b = el('button', `opt ${o.effect.t}`);
    const fx = o.effect;
    const hire = fx.t === 'hire' || fx.t === 'guest' ? fx.kind : fx.t === 'road' ? fx.act.hire : undefined;
    const icon = optionIcon(o);
    if (hire && UNITS[hire]) b.append(portrait(battleSheet(hire, this.equipmentStep(hire), 1), 32, 1));
    else if (icon) b.append(iconImg(icon, o.label));
    const words = el('span');
    words.append(el('b', '', o.done ? `${o.label} · ${fx.t === 'reroll' ? 'done' : fx.t === 'guest' ? 'joined' : 'sold'}` : o.label), el('small', '', o.text));
    b.append(words);
    // (GUEST-HERO: the cart's guest wears its badge here too)
    if (fx.t === 'guest') b.append(el('i', 'guestMark', 'Guest'));
    if (o.cost) b.append(el('em', '', `${o.cost}`));
    // (a market's buys run out: its wares close, the rummage and the way on stay)
    const shut = this.run.event?.buys !== undefined && this.run.event.buys <= 0 && fx.t !== 'leave' && fx.t !== 'reroll';
    b.disabled = !!o.done || this.run.gold < o.cost || shut;
    b.addEventListener('click', () => {
      const line = fx.t === 'leave' ? (leaveEvent(this.run), 'You move on.') : chooseOption(this.run, i);
      if (line === null) return;
      this.note = line;
      this.drawEvent();
    });
    return b;
  }

  /* ------------------------------------------------------------ the relics strip */

  /** The relics held as small icons into `#relics` (shown on the wave-prep screen only, by the stylesheet); tap one for its card
   *  (`relicCard.ts`: its story, its rule and price, how it has grown, and its chapter). A run whose relics were just converted shows one
   *  line here, once: it is gone when the fight begins. */
  drawStrip(run: Run): void {
    const box = $('relics');
    const ids = run.relics ?? [];
    if (run.relicNote && document.body.dataset.phase && document.body.dataset.phase !== 'deploy') run.relicNote = undefined;
    const key = ids.join() + (run.relicNote ? '!' : '');
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.replaceChildren();
    box.hidden = !ids.length;
    for (const id of ids) {
      const b = el('button', 'relic');
      b.append(iconImg(relicIcon(id), RELICS[id]?.name ?? id));
      b.addEventListener('click', () => {
        b.classList.add('picked');
        openRelicCard(run, id, document.body, () => b.classList.remove('picked'));
      });
      box.append(b);
    }
    if (run.relicNote) box.append(el('span', 'relicNote', run.relicNote));
  }

  /* ------------------------------------------------------------ the pack */

  /** The pack: relics, a hero's gear and the loose items. `canEquip` is false in a fight; `change` runs after gear moves. */
  openPack(run: Run, canEquip: boolean, change: () => void, only?: readonly number[]): void {
    this.run = run;
    this.canEquip = canEquip;
    this.onChange = change;
    this.only = only;
    if (!this.listed().some((h) => h.id === this.hero)) this.hero = this.listed()[0]?.id ?? 0;
    this.after = () => {};
    const menu = ornateMenu({
      id: 'satchel', title: 'Satchel', sub: run.runes ? 'Boons, runes and remedies' : 'Boons and gear', label: run.runes ? 'Satchel · Boons, runes and remedies' : 'Satchel · Boons and gear', asked: true,
      onClose: () => {
        this.pack = undefined;
        this.onShow(false);
      },
    });
    const box = el('div', 'satchelBody');
    menu.body.append(box);
    menuFoot(menu, { back: { word: 'close' } });
    this.pack = { menu, box };
    this.onShow(true);
    this.drawPack();
  }

  /** The heroes the pack lists: those on the field when told which, else everyone owned. */
  private listed() {
    return this.run.roster.filter((h) => !this.only || this.only.includes(h.id));
  }

  private drawPack(): void {
    const run = this.run;
    const card = this.pack?.box;
    if (!card) return;
    card.replaceChildren();
    // relics
    const relics = el('div', 'list');
    // (by chapter, in the keep's order; tap a row for the relic's card)
    const order = (id: string) => setOf(id)?.chapter ?? 9;
    for (const id of [...(run.relics ?? [])].sort((x, y) => order(x) - order(y))) {
      const row = el('div', 'row');
      const words = el('span');
      words.append(el('b', '', relicName(id, { marks: run.relicMarks, gold: run.gold })), el('small', '', RELICS[id].text));
      if (RELICS[id].price) words.append(el('small', 'rlPrice', RELICS[id].price!));
      row.append(iconImg(relicIcon(id), RELICS[id].name), words);
      row.addEventListener('click', () => openRelicCard(run, id));
      relics.append(row);
    }
    if (!relics.children.length) relics.append(el('p', 'note', 'No Boons yet: the Long Road’s mid-bosses offer them.'));
    card.append(relics);
    // the heroes, then the chosen one's slots
    const heroes = el('div', 'heroes');
    for (const h of this.listed()) {
      const b = el('button', h.id === this.hero ? 'pick on' : 'pick');
      b.dataset.kind = h.kind;
      b.append(portrait(battleSheet(h.kind, this.equipmentStep(h.kind), h.grade), 48, h.grade));
      b.addEventListener('click', () => {
        this.hero = h.id;
        this.drawPack();
      });
      heroes.append(b);
    }
    // (SEVEN-SLOT GEAR batch 5: a rune run's pack is the rune tray, a row for each fielded hero: `runeTray.ts`)
    if (run.runes) {
      // (the fielded heroes; before any is placed, the whole company)
      const placed = this.listed().filter((h) => !h.guest);
      const fielded = placed.length ? placed : run.roster.filter((h) => !h.guest);
      const kinds = [...new Set(fielded.map((h) => h.kind))];
      drawRuneTray(card, run.runes, kinds.map((kind) => ({ kind, face: () => portrait(battleSheet(kind, this.equipmentStep(kind), 1), 40, 1) })), this.canEquip, () => this.onChange());
      // (SEVEN-SLOT GEAR batch 6: and the satchel's remedies, used between waves)
      drawRemedies(card, run, this.metaOf(), fielded, this.canEquip, () => {
        const meta = this.metaOf();
        if (meta) saveMeta(meta);
        this.onChange();
      });
      return;
    }
    card.append(heroes);
    const hero = this.listed().find((h) => h.id === this.hero);
    // (a run from before the runes: its simple gear, a hero's three slots and the loose pieces)
    if (hero) {
      card.append(el('p', 'note', `${UNITS[hero.kind].name}${hero.bump ? ` (trained: ${hero.bump.atk ? `+${Math.round(hero.bump.atk * 100)}% attack ` : ''}${hero.bump.hp ? `+${Math.round(hero.bump.hp * 100)}% hp` : ''})` : ''}`));
      const slots = el('div', 'slots');
      for (const s of SLOTS) {
        const g = hero.gear?.[s];
        const b = el('button', g ? 'slot full' : 'slot');
        b.append(g ? iconImg(gearIcon(s, g.tier), g.name) : el('i', '', s === 'weapon' ? 'W' : s === 'armour' ? 'A' : 'C'), el('small', '', g ? `${g.name} ${gearText(g)}` : `no ${s}`));
        b.disabled = !g || !this.canEquip;
        b.addEventListener('click', () => {
          if (unequip(run, hero.id, s)) this.changed();
        });
        slots.append(b);
      }
      card.append(slots);
    }
    // the loose items
    card.append(el('p', 'note', this.canEquip ? 'In the pack (tap one to give it to the hero above; tap a worn piece to take it off):' : 'In the pack (gear changes before a fight):'));
    const items = el('div', 'list');
    for (const g of run.items ?? []) items.append(this.itemRow(g));
    if (!items.children.length) items.append(el('p', 'note', 'Nothing in the pack. Bosses always drop gear.'));
    card.append(items);
  }

  private itemRow(g: Gear): HTMLButtonElement {
    const b = el('button', 'row item');
    const words = el('span');
    words.append(el('b', '', g.name), el('small', '', `${g.slot}: ${gearText(g)}`));
    b.append(iconImg(gearIcon(g.slot, g.tier), g.name), words);
    b.disabled = !this.canEquip || !this.hero;
    b.addEventListener('click', () => {
      if (equip(this.run, this.hero, g.id)) this.changed();
    });
    return b;
  }

  private changed(): void {
    this.onChange();
    this.drawPack();
  }
}
