// The party screen, the War Council (PARTY-LINE, docs/notes/party-line.md): a plain menu with the right amount said. A short head (the
// party's power, the army ahead and what it is weak to and resists), role filters and a search, a compact list of the heroes (face, name,
// class, level, power, the weakness ▲/▼) that turns in pages (arrows, dots or a swipe) and never scrolls, the Bonds of battle as one line
// that opens their card, and March to battle at the foot with the party standing on its bar (`partyLine.ts`). A tap on a row adds the hero
// or takes it out; a hold opens the hero's card. The page's ground is the army ahead's land (its painting once painted, else its own
// layers, blurred and darkened). A draft is kept until Start or Done, which saves it through `setParty`; Back throws it away. The rules of
// a party are in `src/sim/meta.ts`; the line's and the list's in `partyLineRules.ts`.
// (PARTY-LINE 2, docs/notes/party-line-2.md: the Satchel and the Plan, the pack's drawer, are gone from this page and from the game: a run
// carries the best remedies owned, `satchelFor`, and marches on the default orders, `defaultPicks`.)

import { offerPageTutorials } from './tutorialView';
import { facedNow } from './armyMatchView';
import { armyTags, pickedFor, RESIST_WORDS, WEAK_WORDS } from './armyWeaknessRules';
import { mythicFits, MYTHIC_LIMIT_WORDS } from './sim/mythicRules';
import { glyphWord, plateButton } from './paintedButton';
import { rosterRows, CARD_CLASS_NAMES } from './heroFilterRules';
import { councilRows, sortOf, sortsFor, SORT_WORDS, type CouncilSort } from './councilSortRules';
import { setSetting, settings } from './settings';
import { retired } from './sim/legacy';
import { heroRank, partySlots, saveMeta, setParty, type Meta } from './sim/meta';
import { heroName } from './sim/heroNames';
import { progressOf, xpOf } from './sim/levels';
import { levelBadge } from './levelBadge';
import { countTraits } from './sim/traits';
import { traitBadge } from './traitBadge';
import { pipsOf } from './traitHelp';
import { lookSheet } from './render/awakenLook';
import { portrait, wholeFigure } from './render/sheets';
import { drawHeroSheet } from './menuHeroes';
import { armyChallenge } from './sim/armyChallenge';
import { armyById, landsOf } from './sim/armies';
import { kindPower, partyPower, powerText } from './sim/power';
import { weakClassName } from './classWordsRules';
import { fillParty, ROLE_NAMES, roleOf, suggestParty, type PartyRole } from './sim/suggest';
import { CLASS_OF } from './sim/starter';
import { classSigil } from './classSigil';
import { landArt } from './render/paintedArt';
import { costMark, staminaGate } from './staminaView';
import { menuFoot, menuNote, menuPick, menuSection, menuWell, ornateMenu } from './ornateMenu';
import { PartyLine } from './partyLine';
import { partyFaceUrl } from './partyFaceRules';
import { partyFaceEl, warmPartyFaces } from './partyFaces';
import { awakenedOf } from './sim/awaken';
import { wholeScale } from './partyLineRules';
import { bondsLine, clampPage, dragOffset, dragSettle, gridShape, LINK_KEY, markOf, pageCount, pageOf, pageWith, traitLinks } from './partyLineRules';
import { classOf } from './sim/armyWeakness';
import { stars } from './menuHeroes';
import { takenRank } from './sim/meta';

import { play } from './render/sound';
import { iconEl, iconText } from './sweepIcons';
import { drawRelicRow, type CouncilCtx } from './relicCouncil';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** How long a press holds before it opens the hero's details instead of toggling it. */
const LONG_PRESS_MS = 450;
/** A tile of the grid at its least (CSS px, with its gap: `.plTile` in partyLine.css); the tiles stretch to fill the room. */
const TILE_W = 78;
const TILE_H = 72;
/** A tile's height less its figure's room: its padding, the stars' row and the level's row with their gaps (`.plTile` in partyLine.css). */
const TILE_CHROME = 31;

/** The role filter's chips: every hero, or one job in a party (short words, so the five fit at 360 wide). */
const ROLE_CHIPS: readonly { id: PartyRole | 'all'; word: string }[] = [
  { id: 'all', word: 'All' },
  { id: 'front', word: 'Front' },
  { id: 'striker', word: 'Striker' },
  { id: 'back', word: 'Back' },
  { id: 'support', word: 'Support' },
];

/** A small padlock for a quest's locked hero (drawn, so it is crisp at any size and needs no file). */
const PADLOCK = '<svg viewBox="0 0 12 14" width="11" height="13" aria-hidden="true"><path d="M3 6V4a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="1.5" y="6" width="9" height="7" rx="1.2" fill="currentColor"/></svg>';

export class Party {
  /** The draft: the kinds picked so far (saved only by Start or Done). */
  private picked: string[] = [];
  private campaign: { army: string; tier: number } | null = null;
  private mode: 'start' | 'edit' = 'edit';
  private note = '';
  private search = '';
  private role: PartyRole | 'all' = 'all';
  /** COUNCIL-SORT: the list's order (kept in the settings, `councilSort`). */
  private sort: CouncilSort = 'power';
  private page = 0;
  private per = 8;
  /** The grid's tile now (CSS px), for its figure's size. */
  private tileW = 80;
  private tileH = 100;
  /** PARTY-LINE 2: the hero last tapped, whose detail the hint line gives. */
  private detail: string | null = null;
  private held = false;
  /** A swipe turned the page: the click that ends it does nothing. */
  private swiped = false;
  private stopSheet: (() => void) | null = null;
  private onDone: () => void = () => {};
  /** A quest battle's party (batch 2 of the quests): its required cast, locked in, its title and rule, and where the picks go (they are
   *  the battle's own: the saved party is not changed). Null for the ordinary party screen. */
  private quest: { cast: readonly string[]; title: string; rule: string; fits: (kind: string) => boolean; then: (picked: string[]) => void } | null = null;
  /** PARTY-LINE: the party standing on the bar. */
  private line = new PartyLine();
  private ground = '';
  /** KEPT-RELICS: what the relic strip and its picker read (the heroes set, the army ahead), the Reliquary its "Relics" opens, and the
   *  save made at once when a socket changes (CASTLE-GATES). */
  private get relicCtx(): CouncilCtx {
    return {
      meta: this.meta,
      kinds: () => this.picked,
      army: () => this.campaign?.army,
      openReliquary: () => this.onReliquary(() => drawRelicRow(this.relicCtx)),
      save: () => saveMeta(this.meta),
      redraw: (slot) => drawRelicRow(this.relicCtx, slot),
    };
  }

  constructor(
    private meta: Meta,
    private onBack: () => void,
    /** CASTLE-GATES: open the Reliquary over the Council (`then`: after a change there, the strip redrawn). */
    private onReliquary: (then: () => void) => void = () => {},
  ) {
    $('party').insertBefore(this.line.root, $('party').querySelector(':scope > footer'));
    $('ptNoResults').append(plateButton({ label: 'Clear', icon: 'g-cross', cls: 'rosClear', onClick: () => this.clearFilters() }));
    $('ptBack').addEventListener('click', () => this.close(this.backTo ?? this.onBack));
    glyphWord($('ptBack'));
    $('ptGo').addEventListener('click', () => this.confirm());
    $('ptSuggest').addEventListener('click', () => this.suggest());
    $('ptSearch').addEventListener('input', () => {
      this.search = $<HTMLInputElement>('ptSearch').value;
      this.page = 0;
      this.draw();
    });
    $('ptSheet').addEventListener('click', (e) => e.target === $('ptSheet') && this.closeSheet());
    $('ptBonds').addEventListener('click', () => this.openBonds());
    $('plPrev').addEventListener('click', () => this.turn(this.page - 1, true));
    $('plNext').addEventListener('click', () => this.turn(this.page + 1, true));
    for (const c of ROLE_CHIPS) {
      const b = el('button', 'plRole', c.word);
      b.type = 'button';
      b.dataset.role = c.id;
      b.title = c.id === 'all' ? 'Every hero' : ROLE_NAMES[c.id];
      b.addEventListener('click', () => {
        this.role = c.id;
        this.page = 0;
        this.draw();
      });
      $('plRoles').append(b);
    }
    // (COUNCIL-SORT: "Sort by", between the role chips and the search: the sort in use, a tap opening the menu of sorts)
    const sortBtn = el('button', 'plSort');
    sortBtn.id = 'plSort';
    sortBtn.type = 'button';
    sortBtn.addEventListener('click', () => this.openSort());
    $('plRoles').after(sortBtn);
    this.drag($('ptGrid'));
    // (OWNER-LIST D: the owned heroes' painted tiles fetched and decoded now, well before the Council is opened)
    this.warmFaces();
    // (the list's page size follows the room it has)
    window.addEventListener('resize', () => !$('party').hidden && this.draw());
  }

  /** Open the screen on the saved party. `then` runs once the party is saved: a new run starts, or the hub returns. */
  /** This visit's own Back, if it has one (`open`'s `back`), else the screen's. */
  private backTo: (() => void) | null = null;

  /** STAMINA: what the run ahead costs to begin (0: free), written on the button. */
  private cost = 0;

  open(mode: 'start' | 'edit', then: () => void, campaign?: { army: string; tier: number }, back?: () => void, cost = 0): void {
    this.mode = mode;
    this.cost = cost;
    // (WAR-TABLE-BACK: a War Council opened from an army's page goes back to the war table; any other keeps the screen's own Back)
    this.backTo = back ?? null;
    this.campaign = campaign ?? null;
    this.quest = null;
    this.sort = sortOf(settings().councilSort, this.army);
    document.getElementById('party')?.classList.remove('questParty');
    this.picked = [...this.meta.party];
    this.note = '';
    this.detail = null;
    this.onDone = then;
    this.search = '';
    this.role = 'all';
    this.page = 0;
    $<HTMLInputElement>('ptSearch').value = '';
    iconText($('ptGo'), mode === 'start' ? '⚔ March with this warband' : 'Save company');
    costMark($('ptGo'), cost);
    $('party').hidden = false;
    this.warmFaces();
    this.draw(true);
    // (KEPT-RELICS 5: the Relics tutorial, the first War Council after the guided first run)
    offerPageTutorials('warCouncil');
  }

  /** OWNER-LIST D: fetch and decode every owned hero's painted tile (each once; a hero just joined or awakened adds its own). */
  private warmFaces(): void {
    warmPartyFaces(this.meta.unlocked.map((k) => partyFaceUrl(k, awakenedOf(this.meta, k))).filter((u): u is string => !!u));
  }

  /** Open the screen for a quest battle: the required cast already in, locked (a gold frame and a padlock), the other places filled from
   *  the saved party (no repeats, and only heroes who may fight in it). `then` gets the picks; nothing is saved. */
  openQuest(cast: readonly string[], title: string, rule: string, fits: (kind: string) => boolean, then: (picked: string[]) => void): void {
    this.open('start', () => {});
    this.quest = { cast, title, rule, fits, then };
    this.campaign = null;
    $('party').classList.add('questParty');
    this.picked = [...cast, ...this.meta.party.filter((k) => !cast.includes(k) && fits(k))].slice(0, this.slots);
    iconText($('ptGo'), '⚔ To the quest');
    this.draw(true);
  }

  /** The army ahead: the army marched on; else, on the company's own page, the army the lists look to (`facedNow`). A quest or the
   *  Muster faces no army's weaknesses. */
  private get army(): string | undefined {
    if (this.quest) return undefined;
    if (this.campaign) return this.campaign.army;
    return this.mode === 'edit' ? facedNow(this.meta) : undefined;
  }

  /** HEROES-FILTER: every hero as the list sees it: the roster's rows, but "in the party" is the draft being picked. */
  private rows() {
    return rosterRows(this.meta).map((r) => ({ ...r, inParty: this.picked.includes(r.kind) }));
  }

  /** The heroes the list shows: the save's own (a hero not yet owned is the Heroes tab's business), of the role chosen and matching the
   *  search, strongest first (the roster's rules: `viewRows`). */
  private shown(): string[] {
    // (COUNCIL-SORT: filtered by the role and the search, then in the sort chosen: strongest first unless another is)
    return councilRows(this.rows(), this.sort, this.role === 'all' ? undefined : this.role, this.search, this.army)
      .map((r) => r.kind)
      .filter((k) => this.meta.unlocked.includes(k));
  }

  private get slots(): number {
    return partySlots(this.meta);
  }

  private confirm(): void {
    if (this.quest) {
      const q = this.quest;
      if (this.picked.length !== this.slots || !q.cast.every((k) => this.picked.includes(k))) return;
      this.close();
      return q.then([...this.picked]);
    }
    // (STAMINA: too little for the run ahead: its card opens over the War Council, which waits as it stands)
    if (this.cost && !staminaGate(this.meta, this.cost)) return;
    if (!setParty(this.meta, this.picked)) return;
    saveMeta(this.meta);
    this.close();
    this.onDone();
  }

  private close(then?: () => void): void {
    this.closeSheet();
    document.getElementById('ptBondsCard')?.dispatchEvent(new Event('omclose'));
    this.line.stop();
    $('party').hidden = true;
    then?.();
  }

  private clearFilters(): void {
    this.search = '';
    $<HTMLInputElement>('ptSearch').value = '';
    this.role = 'all';
    this.page = 0;
    this.draw();
  }

  /** Fill the draft with the best party the unlocked heroes make (nothing is saved until Start or Done). */
  private suggest(): void {
    // (a quest's cast stays in; the rest are suggested from those who may fight in it)
    const q = this.quest;
    // (ARMY-WEAKNESS: the army ahead is preferred, `ARMY_SCORE`; the hint names the heroes picked for it)
    const faced = q ? undefined : this.army ?? facedNow(this.meta);
    this.detail = null;
    this.picked = q
      ? [...q.cast, ...suggestParty(this.meta.unlocked.filter((k) => !q.cast.includes(k) && q.fits(k)), this.slots - q.cast.length, (k) => kindPower(this.meta, k))]
      : suggestParty(this.meta.unlocked.filter((k) => !retired(this.meta, k)), this.slots, (k) => kindPower(this.meta, k), faced);
    // (FIRST-HOUR-2: every open slot filled that can be, so March is not left shut)
    const free = this.meta.unlocked.filter((k) => !retired(this.meta, k) && (!q || q.fits(k)));
    this.picked = fillParty(this.picked, free, this.slots, (k) => kindPower(this.meta, k));
    const forArmy = pickedFor(faced, this.picked, heroName);
    this.note = forArmy ?? `Auto-pick: ${this.picked.map(heroName).join(', ')}`;
    this.draw();
  }

  /** Add a hero to the party, or take it out. A full party asks for one out first. */
  private toggle(kind: string): void {
    // (a quest's required hero stays: a word says why)
    if (this.quest?.cast.includes(kind)) {
      this.note = `${heroName(kind)} must fight in this one.`;
      return this.draw();
    }
    if (this.quest && !this.picked.includes(kind) && !this.quest.fits(kind)) {
      this.note = `${heroName(kind)} may not fight in this one: ${this.quest.rule}.`;
      return this.draw();
    }
    // (DEPTH-BUILD: a hero mentoring in the Hall of Legends does not march; recall it from the Hall first)
    if (!this.picked.includes(kind) && retired(this.meta, kind)) {
      this.note = `${heroName(kind)} is mentoring in the Mentors’ Lodge: recall them there first.`;
      return this.draw();
    }
    if (!this.picked.includes(kind) && !mythicFits(this.picked, kind)) {
      this.note = MYTHIC_LIMIT_WORDS;
      return this.draw();
    }
    if (this.picked.includes(kind)) {
      this.picked = this.picked.filter((k) => k !== kind);
      this.note = '';
    } else if (this.picked.length < this.slots) {
      this.picked.push(kind);
      this.note = '';
      play('tap');
    } else this.note = 'The party is full: take a hero out first.';
    this.draw();
  }

  /** A press that holds opens the hero's details; the click that follows a held press does nothing. */
  private holdTo(card: HTMLElement, kind: string): void {
    let timer = 0;
    let x = 0;
    let y = 0;
    card.addEventListener('pointerdown', (e) => {
      this.held = false;
      x = e.clientX;
      y = e.clientY;
      timer = window.setTimeout(() => {
        this.held = true;
        this.openSheet(kind);
      }, LONG_PRESS_MS);
    });
    // (a finger that moves is a swipe, not a hold)
    card.addEventListener('pointermove', (e) => Math.hypot(e.clientX - x, e.clientY - y) > 10 && clearTimeout(timer));
    for (const end of ['pointerup', 'pointerleave', 'pointercancel']) card.addEventListener(end, () => clearTimeout(timer));
    card.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** PARTY-LINE 2: the grid's strip of pages follows a finger sideways and settles on a page (`dragOffset`, `dragSettle`); the arrows and
   *  the dots turn it too. Nothing scrolls up or down. */
  private drag(box: HTMLElement): void {
    let x = 0;
    let y = 0;
    let at = 0;
    let down = false;
    let sideways = false;
    const track = () => box.querySelector<HTMLElement>('.plTrack');
    const end = (e: PointerEvent) => {
      if (!down) return;
      down = false;
      if (!sideways) return;
      const dx = e.clientX - x;
      const n = pageCount(this.shown().length, this.per);
      this.swiped = true;
      this.turn(dragSettle(this.page, dx, performance.now() - at, n, track()?.clientWidth ?? box.clientWidth), true);
    };
    box.addEventListener('pointerdown', (e) => {
      down = true;
      sideways = false;
      this.swiped = false;
      x = e.clientX;
      y = e.clientY;
      at = performance.now();
    });
    box.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - x;
      if (!sideways && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - y)) sideways = true;
      if (!sideways) return;
      const t = track();
      if (!t) return;
      t.style.transition = 'none';
      t.style.transform = `translateX(${dragOffset(this.page, dx, pageCount(this.shown().length, this.per), t.clientWidth)}px)`;
    });
    box.addEventListener('pointerup', end);
    box.addEventListener('pointerleave', end);
    box.addEventListener('pointercancel', end);
  }

  /** Turn to a page: the strip slides there (at once with reduced motion), and the dots and arrows follow. */
  private turn(page: number, slide = false): void {
    const to = clampPage(page, this.shown().length, this.per);
    this.page = to;
    this.placeTrack(slide);
    this.drawPager();
  }

  private placeTrack(slide: boolean): void {
    const t = $('ptGrid').querySelector<HTMLElement>('.plTrack');
    if (!t) return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    t.style.transition = slide && !calm ? 'transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none';
    t.style.transform = `translateX(${-this.page * t.clientWidth}px)`;
  }

  private drawPager(): void {
    const pages = pageCount(this.shown().length, this.per);
    const dots = $('plDots');
    dots.replaceChildren();
    for (let i = 0; i < pages; i++) {
      const d = el('button', `plDot${i === this.page ? ' on' : ''}`);
      d.type = 'button';
      d.setAttribute('aria-label', `Page ${i + 1} of ${pages}`);
      d.addEventListener('click', () => this.turn(i, true));
      dots.append(d);
    }
    $<HTMLButtonElement>('plPrev').disabled = this.page <= 0;
    $<HTMLButtonElement>('plNext').disabled = this.page >= pages - 1;
    $('plPager').classList.toggle('one', pages < 2);
  }

  /** A tile's tap: the hero in or out, and its detail in the hint line (not after a hold, which opened its card, nor after a drag, which
   *  turned the page). */
  private tapped(kind: string): void {
    if (this.held) return void (this.held = false);
    if (this.swiped) return void (this.swiped = false);
    this.detail = kind;
    this.toggle(kind);
  }

  private openSheet(kind: string): void {
    this.closeSheet();
    $('ptSheet').hidden = false;
    this.stopSheet = drawHeroSheet($('ptSheetBox'), this.meta, kind, () => this.closeSheet());
  }

  private closeSheet(): void {
    this.stopSheet?.();
    this.stopSheet = null;
    $('ptSheet').hidden = true;
    // (CLOSE-SCREENS: the sheet left is emptied; the party's page under it stays, as the place the player is in)
    $('ptSheetBox').replaceChildren();
  }

  /** The Trait perks' card (a standard card): every trait the party touches, what it gives now or would give. */
  private openBonds(): void {
    const counts = countTraits(this.picked);
    const menu = ornateMenu({ id: 'ptBondsCard', eyebrow: 'The War Council', title: 'Trait perks', sub: 'Heroes who share a trait wake its perk: two, three and four of a trait each open a stronger tier.', asked: true });
    const grid = menuSection(menu.body, 'Your company', bondsLine(counts), 2);
    const sec = grid.parentElement!;
    grid.remove();
    if (!counts.length) menuNote(sec, 'Pick heroes who share a trait to wake a bond.');
    else {
      const well = menuWell(sec);
      well.id = 'ptTraits';
      for (const c of counts) {
        const next = c.trait.tiers[Math.min(c.trait.tiers.length - 1, c.tier + 1)];
        const line = el('div', `ptTrait${c.active ? ' on' : ''}`);
        // (an active trait says what it gives now; one still asleep says what it would give)
        const text = c.active ? c.trait.tiers[c.tier].text : next.text;
        line.append(traitBadge(c.trait.id, { small: true }), el('b', '', c.trait.name), iconEl('span', 'pips', pipsOf(c.count, c.goal)), el('span', 'fx', text));
        well.append(line);
      }
    }
    menuFoot(menu, { back: { word: 'close' } });
  }

  /** The page's ground: the army ahead's land, its painting where one is painted (`paintedArt.ts`), else its own layers blurred and
   *  darkened; it changes by itself the day the painting lands. */
  private drawGround(): void {
    const a = this.army ? armyById(this.army) : undefined;
    const land = a ? landsOf(a)[0] : 'plains';
    if (land === this.ground) return;
    this.ground = land;
    const box = $('plGround');
    box.replaceChildren();
    const art = landArt(land);
    const layer = el('div', 'url' in art ? 'plPainting' : 'plLayers');
    layer.style.backgroundImage = 'url' in art ? `url("${art.url}")` : art.layers.slice().reverse().map((u) => `url("${u}")`).join(', ');
    box.append(layer, el('div', 'plVeil'));
  }

  /** The head: the party's power, and the army ahead with its challenge and its weaknesses and resistances (a quest's title and rule). */
  private drawHead(): void {
    const m = this.meta;
    $('ptCount').textContent = powerText(partyPower(m, this.picked));
    const army = this.army ? armyById(this.army) : undefined;
    const match = $('plMatch');
    match.replaceChildren();
    if (this.quest) {
      $('plFoeName').textContent = this.quest.title;
      $('ptChallenge').textContent = this.quest.rule;
    } else if (army) {
      $('plFoeName').textContent = `vs ${army.name}`;
      $('ptChallenge').textContent = this.campaign ? (() => {
        const advice = armyChallenge(m, army, this.campaign!.tier, this.picked);
        return `${advice.label} · target ${powerText(advice.target)}`;
      })() : 'The army ahead';
    } else {
      $('plFoeName').textContent = 'Your company';
      $('ptChallenge').textContent = `${this.picked.length} of ${this.slots} chosen`;
    }
    const t = armyTags(army?.id);
    if (!t) return;
    const part = (label: string, cls: string, tags: { id: string; name: string }[], title: string) => {
      const p = el('span', `plMatchPart ${cls}`);
      p.title = title;
      p.append(el('small', '', label));
      for (const c of tags) {
        const chip = el('span', 'plMatchClass');
        chip.append(classSigil(c.id, 13), document.createTextNode(c.name));
        p.append(chip);
      }
      return p;
    };
    match.append(part('Weak to', 'weak', t.weak, WEAK_WORDS), part('Resists', 'resist', t.resist, RESIST_WORDS));
  }

  /** One hero's tile (PARTY-LINE 2: compact; OWNER-LIST D: its face its painting): its face, rank stars, level and class sigil, its mark against the army ahead, and whether it
   *  is in. Its name, class and power are the hint line's when it is tapped (`detailLine`); a hold opens its card. */
  private tile(kind: string): HTMLButtonElement {
    const m = this.meta;
    const on = this.picked.includes(kind);
    const locked = !!this.quest?.cast.includes(kind);
    const mark = markOf(this.army, kind);
    const r = el('button', `plTile${on ? ' on' : ''}${locked ? ' quest' : ''}${retired(m, kind) ? ' resting' : ''}${this.detail === kind ? ' seen' : ''}`);
    r.type = 'button';
    r.dataset.kind = kind;
    r.setAttribute('role', 'listitem');
    r.setAttribute('aria-pressed', String(on));
    r.setAttribute('aria-label', `${heroName(kind)}${on ? ', in the party' : ''}: tap to ${on ? 'take out' : 'add'}, hold for the hero's card`);
    // (OWNER-LIST D: the hero's painting cut to its face and shoulders, its awakened form's once awakened; the sprite stands in until the
    //  picture has decoded, and for a hero with no painting)
    const url = partyFaceUrl(kind, awakenedOf(m, kind));
    const face = el('span', `plFace${url ? ' art' : ''}`);
    const sprite = this.figureOf(lookSheet(kind, heroRank(m, kind), 1));
    face.append(url ? partyFaceEl(url, sprite) : sprite);
    const foot = el('span', 'plTileFoot');
    const c = classOf(kind);
    if (c) foot.append(classSigil(c, 14));
    foot.append(levelBadge(progressOf(xpOf(m, kind)).level));
    r.append(face, iconEl('span', 'plStars', stars(takenRank(m, kind))), foot);
    if (mark) {
      const arrow = el('span', `plMark ${mark}`, mark === 'weak' ? '▲' : '▼');
      arrow.title = mark === 'weak' ? 'The army ahead is weak to this hero' : 'The army ahead resists this hero';
      r.append(arrow);
    }
    const tick = el('span', 'plTick');
    if (locked) tick.innerHTML = PADLOCK;
    else tick.textContent = on ? '◆' : '';
    r.append(tick);
    r.addEventListener('click', () => this.tapped(kind));
    this.holdTo(r, kind);
    return r;
  }

  /** PARTY-LINE 2: a tile's figure, the whole of it, at a whole number of device pixels to an art pixel, filling about 70% of the tile's
   *  height (`wholeScale`). */
  private figureOf(sheet: string): HTMLCanvasElement {
    const c = wholeFigure(sheet, 9999, 9999);
    if (!c.width) return portrait(sheet, Math.round(this.tileH * 0.6));
    // (the room the stars and the level leave it: `.plTile`'s padding and rows in partyLine.css, TILE_CHROME)
    const s = wholeScale(c.width, c.height, this.tileH * 0.7, this.tileW - 6, this.tileH - TILE_CHROME, Math.min(3, window.devicePixelRatio || 1));
    c.style.width = `${s.w}px`;
    c.style.height = `${s.h}px`;
    return c;
  }

  /** The tapped hero's detail for the hint line: "Vuk · Fighter · Power 3,383 · ▲ the army is weak to them". */
  private detailLine(kind: string): string {
    const cls = CLASS_OF[kind];
    const mark = markOf(this.army, kind);
    // (FIRST-HOUR-2: the class trait an army is weak to beside the card's class: "Aisling · Marksman (Shooter)")
    const weakCls = weakClassName(kind);
    const job = cls ? CARD_CLASS_NAMES[cls] : ROLE_NAMES[roleOf(kind)];
    const parts = [heroName(kind), retired(this.meta, kind) ? 'In the Mentors’ Lodge' : weakCls && weakCls !== job ? `${weakCls} (${job})` : job, `Power ${powerText(kindPower(this.meta, kind))}`];
    if (mark) parts.push(mark === 'weak' ? '▲ the army is weak to them' : '▼ the army resists them');
    return parts.join(' · ');
  }

  /** COUNCIL-SORT: the sorts, a standard card: a pick re-lays the list from its first page, and is kept for the next visit. */
  private openSort(): void {
    const menu = ornateMenu({ id: 'ptSortCard', eyebrow: 'The War Council', title: 'Sort by', asked: true });
    const grid = menuSection(menu.body, undefined, undefined, 2);
    const current = sortOf(this.sort, this.army);
    menuPick(grid, sortsFor(this.army), current, (s) => ({ title: SORT_WORDS[s].name, lines: [SORT_WORDS[s].line] }), (s) => {
      this.sort = s;
      setSetting('councilSort', s);
      this.page = 0;
      menu.close();
      this.draw();
    });
    menuFoot(menu, { back: { word: 'close' } });
  }

  private draw(fresh = false): void {
    const slots = this.slots;
    const full = this.picked.length === slots;
    this.drawGround();
    this.drawHead();
    for (const b of $('plRoles').children) (b as HTMLElement).classList.toggle('on', (b as HTMLElement).dataset.role === this.role);
    const sort = sortOf(this.sort, this.army);
    const sortBtn = $('plSort');
    if (sortBtn.dataset.sort !== sort) {
      sortBtn.dataset.sort = sort;
      sortBtn.replaceChildren(el('small', '', 'Sort'), el('b', '', SORT_WORDS[sort].short));
      sortBtn.setAttribute('aria-label', `Sort by: ${SORT_WORDS[sort].name}`);
    }

    // the grid: three or four across, as many rows as fit, a page at a time on a strip that slides sideways; never a scroll
    const grid = $('ptGrid');
    const kinds = this.shown();
    // (FIX-UI: shown before it is measured: hidden after a search with no answer (and the "no hero" line in its room) it measured next to nothing, and came back as one row of three
    // giant tiles)
    $('ptNoResults').hidden = true;
    grid.hidden = false;
    const shape = gridShape(grid.clientWidth - 8, grid.clientHeight - 8, TILE_W, TILE_H);
    this.per = shape.cols * shape.rows;
    this.tileW = (grid.clientWidth - 8 - 4 * (shape.cols - 1)) / shape.cols;
    this.tileH = (grid.clientHeight - 8 - 4 * (shape.rows - 1)) / shape.rows;
    // (opening on a saved party, the grid opens where its first hero is, so a full five is seen chosen)
    if (fresh && this.picked.length) this.page = pageWith(kinds, this.picked[0], this.per);
    this.page = clampPage(this.page, kinds.length, this.per);
    const track = el('div', 'plTrack');
    const pages = pageCount(kinds.length, this.per);
    for (let i = 0; i < pages; i++) {
      const page = el('div', 'plPage');
      page.style.gridTemplateColumns = `repeat(${shape.cols}, minmax(0, 1fr))`;
      page.style.gridTemplateRows = `repeat(${shape.rows}, minmax(0, 1fr))`;
      page.append(...pageOf(kinds, i, this.per).map((k) => this.tile(k)));
      track.append(page);
    }
    grid.replaceChildren(track);
    this.placeTrack(false);
    $('ptNoResults').hidden = !!kinds.length;
    grid.hidden = !kinds.length;
    this.drawPager();

    // the bonds in one line, the hint, the foot
    const counts = countTraits(this.picked);
    $('ptBondCount').textContent = bondsLine(counts);
    const hint = $('ptHint');
    hint.textContent = this.note || (this.detail ? this.detailLine(this.detail) : this.quest ? `${this.quest.title} · ${this.quest.rule}` : full ? 'Tap a hero to take them out · hold for their card' : 'Tap a hero to add them · hold for their card');
    hint.classList.toggle('full', !!this.note);
    // (the key to the line's links, once any is drawn: PARTY-LINE 2)
    const key = traitLinks(this.picked).length ? ` · ${LINK_KEY}` : '';
    // (FIRST-HOUR-2 A: the band a run hires from, not a party on the field)
    $('ptStatus').textContent = (full ? `Warband of ${slots}: hired in battle` : `Choose ${slots - this.picked.length} more for the warband`) + key;
    // (KEPT-RELICS: the king's three relics beside the Bonds, `relicCouncil.ts`)
    drawRelicRow(this.relicCtx);
    $('plExtras').hidden = [...$('plExtras').children].every((c) => (c as HTMLElement).hidden);
    $<HTMLButtonElement>('ptGo').disabled = !full;

    // the line on the bar
    this.line.setLooks((k) => lookSheet(k, heroRank(this.meta, k), 1), this.army);
    this.line.set(this.picked, slots, fresh);
  }
}
