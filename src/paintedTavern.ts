// A painted room with five interchangeable guests. Character illustrations stay
// separate from the background so every save shows its own strongest company.
import { saveMeta, type Meta } from './sim/meta';
import { openHall } from './hallView';
import { hallBonus, hallLine } from './sim/hall';
import type { TavernQuests, TavernShop, TavernUpgrades } from './tavern';
import { tavernCompany, tavernGuestArt, TAVERN_SEATS, TAVERN_ACTIVITIES, tavernPlaces } from './render/tavernCompany';
import { heroArtwork } from './heroArtwork';
import { heroClassLabel, heroName } from './sim/heroNames';
import { levelOfKind } from './sim/levels';
import { powerText } from './sim/power';
import { ALL_HEROES } from './sim/units';
import { markReady } from './sim/upgradesReady';
import { questsWaiting } from './sim/quests';
import { hesterNews } from './render/tavernSpots';
import { todayKey } from './modes';
import { TrophyWallModal } from './trophyWall';
import { medal, type PbIcon } from './paintedButton';
import { onSettings } from './settings';
import { AmbientLayer } from './render/ambientLayer';
import { SCENE_LIFE } from './render/ambientScenes';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
};

export class PaintedTavern {
  readonly root = el('div', 'ptTavern');
  // (TAVERN-FIT, docs/notes/tavern-fit.md: the painting is a band, cropped to the company at their tables and sized from what the
  //  title, the tabs and the taller tab's content leave of the screen; `ptPanels` holds both tabs in one cell, so the band never jumps)
  private band = el('div', 'ptBand');
  private scene = el('div', 'ptScene');
  private guests = el('div', 'ptGuests');
  private list = el('div', 'ptCompany');
  private count = el('small', 'ptCount');
  private upgradeBtn: HTMLButtonElement;
  private questBtn: HTMLButtonElement;
  private stallBtn: HTMLButtonElement;
  private trophy = new TrophyWallModal();
  private meta?: Meta;
  private readonly hallDoor = el('button', 'hallDoor');
  private active = false;

  constructor(
    private onPick: (kind: string) => void,
    onRoster: () => void,
    private quests?: TavernQuests,
    private upgrades?: TavernUpgrades,
    private shop?: TavernShop,
  ) {
    const head = el('header', 'ptHead');
    const title = el('div');
    title.append(el('h2', '', 'The Tavern'), el('p', '', 'A hearth for your heroes'));
    const roster = this.button('All heroes', 'all-heroes', onRoster);
    roster.classList.add('ptRoster');
    head.append(title, roster);
    const backdrop = el('img', 'ptBackdrop');
    backdrop.src = 'ui/tavern-hearth.png';
    backdrop.alt = 'A busy candlelit tavern with a wooden bar, a dice table, supper and a glowing hearth.';
    backdrop.draggable = false;
    const caption = el('p', 'ptCaption', 'Your strongest five · tap a hero');
    const rearTable = el('img', 'ptTable ptTableRear');
    rearTable.src = 'ui/tavern/living-table-dice.webp';
    rearTable.alt = '';
    const frontTable = el('img', 'ptTable ptTableFront');
    frontTable.src = 'ui/tavern/living-table-supper.webp';
    frontTable.alt = '';
    rearTable.draggable = frontTable.draggable = false;
    const gwenArt = this.button('Talk to Gwen', 'gwen', () => this.quests?.onGwen());
    gwenArt.className = 'ptKeeper';
    gwenArt.replaceChildren();
    gwenArt.setAttribute('aria-label', 'Gwen, tavern keeper. Talk to Gwen');
    const keeper = el('img');
    keeper.src = 'ui/tavern/living-gwen.webp';
    keeper.alt = '';
    keeper.draggable = false;
    gwenArt.append(keeper);
    gwenArt.hidden = !this.quests;
    const warmth = el('div', 'ptWarmth');
    warmth.setAttribute('aria-hidden', 'true');
    const dice = el('div', 'ptDice');
    dice.setAttribute('aria-hidden', 'true');
    dice.append(el('i'), el('i'));
    const steam = el('div', 'ptSteam');
    steam.setAttribute('aria-hidden', 'true');
    steam.append(el('i'), el('i'), el('i'));
    // Reuse the room's own counter as a foreground layer, hiding Gwen's lower
    // body behind the bar while the guests remain in front of both layers.
    const barFront = el('img', 'ptBarFront');
    barFront.src = backdrop.src;
    barFront.alt = '';
    barFront.draggable = false;
    // (ALIVE: the room's light over its painting, its candles, lanterns and hearth lit; HEROES-STILL: drawn once, at rest, and never moving:
    //  the owner, "the heroes overview screens don't need a moving animation behind the art. It slows the game down when scrolling there")
    const life = new AmbientLayer(SCENE_LIFE.tavern, backdrop.src, { fit: 'fill' }, 'ptLife', true);
    this.scene.append(backdrop, life.root, warmth, gwenArt, barFront, this.guests, rearTable, frontTable, dice, steam);
    this.band.append(this.scene, caption);
    document.addEventListener('visibilitychange', () => this.syncMotion());
    onSettings(({ saver }) => this.root.classList.toggle('ptSaver', saver));
    this.syncMotion();
    const company = el('section', 'ptLedger');
    company.setAttribute('aria-label', 'Your strongest heroes');
    const heading = el('div', 'ptHeading');
    heading.append(el('h3', '', 'Your strongest heroes'), this.count);
    // (HALL-OF-HEROES: the Hall's door, with what it lends now: `update` fills its line)
    this.hallDoor.type = 'button';
    this.hallDoor.append(el('b', '', 'Hall of Heroes'), el('small', '', ''));
    this.hallDoor.addEventListener('click', () => { if (this.meta) openHall(this.meta, () => saveMeta(this.meta!), () => this.meta && this.update(this.meta)); });
    // (TAVERN-FIT: the old hint line, "Ranked by Power · select a hero to manage them", is said by the count's line and the rows' own labels)
    company.append(heading, this.hallDoor, this.list);
    const actions = el('nav', 'ptActions');
    actions.setAttribute('aria-label', 'Tavern services');
    this.upgradeBtn = this.button('Upgrades', 'upgrades', () => this.upgrades?.onUpgrades());
    this.questBtn = this.button('Quests', 'quests', () => this.quests?.onQuests());
    this.stallBtn = this.button('Hester’s shop', 'hester', () => this.shop?.onStall());
    const board = this.button('Quest board', 'quest-board', () => this.quests?.onBoard());
    const gwen = this.button('Talk to Gwen', 'gwen', () => this.quests?.onGwen());
    const trophies = this.button('Trophies', 'tav-trophies', () => { if (this.meta) this.trophy.open(this.meta); });
    this.questBtn.hidden = board.hidden = gwen.hidden = !this.quests;
    this.stallBtn.hidden = !this.shop;
    actions.append(this.upgradeBtn, this.questBtn, this.stallBtn, board, gwen, trophies);
    const sections = el('div', 'ptSections');
    sections.setAttribute('role', 'tablist');
    sections.setAttribute('aria-label', 'Tavern management');
    const panels = [company, actions];
    const tabs = ['Your heroes', 'Tavern services'].map((label, index) => {
      const tab = el('button', 'ptSectionTab', label);
      tab.type = 'button';
      tab.id = `ptTab${index}`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', `ptPanel${index}`);
      panels[index].id = `ptPanel${index}`;
      panels[index].setAttribute('role', 'tabpanel');
      panels[index].setAttribute('aria-labelledby', tab.id);
      // (FIRST-HOUR's scroll to the panel is gone with TAVERN-FIT: the whole page fits the screen)
      tab.addEventListener('click', () => select(index));
      tab.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : 1 - index;
        select(next);
        tabs[next].focus();
      });
      sections.append(tab);
      return tab;
    });
    const select = (index: number) => {
      tabs.forEach((tab, at) => {
        tab.setAttribute('aria-selected', String(at === index));
        tab.tabIndex = at === index ? 0 : -1;
        // (both stay in their shared cell, the other one out of sight, out of reach and out of the reader's way)
        panels[at].classList.toggle('ptPanelOff', at !== index);
        panels[at].inert = at !== index;
        panels[at].setAttribute('aria-hidden', String(at !== index));
      });
    };
    select(0);
    const both = el('div', 'ptPanels');
    both.append(company, actions);
    this.root.append(head, this.band, sections, both, this.trophy.root);
  }

  /** A service's button: its painted medallion (PAINTED-BUTTONS, the tavern sheet) and its word, on a painted plate. */
  private button(label: string, icon: PbIcon, run: () => void): HTMLButtonElement {
    const button = el('button', 'ptButton');
    button.type = 'button';
    button.append(medal(icon), el('span', '', label));
    button.addEventListener('click', run);
    return button;
  }

  update(meta: Meta): void {
    this.meta = meta;
    this.hallDoor.querySelector('small')!.textContent = hallLine(hallBonus(meta));
    const company = tavernCompany(meta);
    const owned = ALL_HEROES.filter((kind) => meta.unlocked.includes(kind));
    this.count.textContent = `${owned.length} recruited · by Power`;
    this.band.querySelector('.ptCaption')!.textContent = `${company.length === 5 ? 'Your strongest five' : 'Your strongest heroes'} · tap a hero`;
    const ready = owned.filter((kind) => markReady(meta, kind)).length;
    this.upgradeBtn.hidden = !this.upgrades || !ready;
    this.upgradeBtn.querySelector('span')!.textContent = `Upgrades · ${ready}`;
    this.questBtn.classList.toggle('ptReady', questsWaiting(meta));
    const news = hesterNews(meta, todayKey());
    this.stallBtn.classList.toggle('ptReady', news.fresh || !!news.visitor);
    this.stallBtn.querySelector('span')!.textContent = news.visitor ? 'Trader visiting' : news.fresh ? 'Shop · new stock' : 'Hester’s shop';
    // Reuse each guest's image node while strength changes. No loading flash on refresh.
    const existing = new Map([...this.guests.querySelectorAll<HTMLButtonElement>('.ptGuest')].map((node) => [node.dataset.kind!, node]));
    const keep = new Set(company.map(({ kind }) => kind));
    for (const [kind, node] of existing) if (!keep.has(kind)) node.remove();
    this.list.replaceChildren();
    const places = tavernPlaces(company.map(hero => hero.kind));
    company.forEach(({ kind, power }, rank) => {
      const name = heroName(kind);
      let guest = existing.get(kind);
      if (!guest) {
        guest = el('button', 'ptGuest');
        guest.type = 'button';
        guest.dataset.kind = kind;
        const painting = el('img', 'ptGuestArt');
        painting.alt = '';
        painting.draggable = false;
        painting.decoding = 'async';
        const hit = el('span', 'ptGuestHit');
        hit.setAttribute('aria-hidden', 'true');
        guest.append(painting, el('span', 'ptGuestName', name), hit);
        guest.addEventListener('click', () => this.onPick(kind));
      }
      const place = places[rank];
      const activity = TAVERN_ACTIVITIES[kind as keyof typeof TAVERN_ACTIVITIES];
      guest.dataset.place = String(place);
      guest.dataset.motion = activity.motion;
      guest.dataset.seat = TAVERN_SEATS[place].id;
      guest.dataset.flip = String((place === 0 ? 'left' : place === 1 ? 'right' : 'left') !== activity.facing);
      guest.style.setProperty('--life-delay', `${-rank * 1.73}s`);
      const painting = guest.querySelector<HTMLImageElement>('.ptGuestArt')!;
      const nextArt = tavernGuestArt(kind);
      if (painting.getAttribute('src') !== nextArt) painting.src = nextArt;
      guest.setAttribute('aria-label', `${name}, ${heroClassLabel(kind)}, Power ${powerText(power)}. ${activity.label}. Open hero`);
      this.guests.append(guest);
      const row = el('div', 'ptHeroRow');
      const pick = el('button', 'ptHeroPick');
      pick.type = 'button';
      pick.dataset.kind = kind;
      const portrait = heroArtwork(kind);
      const words = el('span', 'ptHeroWords');
      words.append(el('b', '', name), el('small', '', `${heroClassLabel(kind)} · Level ${levelOfKind(meta, kind)}`));
      pick.append(portrait, words, el('span', 'ptPower', `Power ${powerText(power)}`));
      pick.addEventListener('click', () => this.onPick(kind));
      row.append(pick);
      if (this.upgrades && markReady(meta, kind)) {
        const rise = this.button('Upgrade', 'upgrades', () => this.upgrades?.onRise(kind));
        rise.classList.add('ptRise');
        rise.setAttribute('aria-label', `Upgrade ${name}`);
        rise.title = `Upgrade ${name}`;
        row.append(rise);
      }
      this.list.append(row);
    });
    if (!company.length) this.list.append(el('p', 'ptHint', 'Recruit a hero to join you by the hearth.'));
    this.scene.classList.toggle('ptHasPlayers', company.some(hero => hero.kind === 'knight' || hero.kind === 'barbarian'));
    this.scene.classList.toggle('ptHasSupper', company.length >= 5);
  }

  private syncMotion(): void {
    this.root.classList.toggle('ptAlive', this.active && !document.hidden);
  }

  start(): void { this.active = true; this.syncMotion(); }
  stop(): void { this.active = false; this.syncMotion(); }
  paintOnce(): void {}
}
