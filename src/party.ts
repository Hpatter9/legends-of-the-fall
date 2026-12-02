// The party screen, the War Council (PARTY-LINE, docs/notes/party-line.md): a plain menu with the right amount said. A short head (the
// party's power, the army ahead and what it is weak to and resists), role filters and a search, a compact list of the heroes (face, name,
// class, level, power, the weakness ▲/▼) that turns in pages (arrows, dots or a swipe) and never scrolls, the Bonds of battle as one line
// that opens their card, and March to battle at the foot with the party standing on its bar (`partyLine.ts`). A tap on a row adds the hero
// or takes it out; a hold opens the hero's card. The page's ground is the army ahead's land (its painting once painted, else its own
// layers, blurred and darkened). A draft is kept until Start or Done, which saves it through `setParty`; Back throws it away. The rules of
// a party are in `src/sim/meta.ts`; the line's and the list's in `partyLineRules.ts`.
// (HEROES-FILTER: the Satchel and the Plan, the March orders, are off this page: they are in the pack, a drawer pulled out from the right
// edge, `partyPack.ts`; the page keeps one line of what is packed.)

import { facedNow } from './armyMatchView';
import { armyTags, pickedFor, RESIST_WORDS, WEAK_WORDS } from './armyWeaknessRules';
import { mythicFits, MYTHIC_LIMIT_WORDS } from './sim/mythicRules';
import { glyphWord, plateButton } from './paintedButton';
import { PartyPack } from './partyPack';
import { rosterRows, viewRows, CARD_CLASS_NAMES, type RosterView } from './heroFilterRules';
import { retired } from './sim/legacy';
import { heroRank, partySlots, saveMeta, setParty, type Meta } from './sim/meta';
import { heroName } from './sim/heroNames';
import { progressOf, xpOf } from './sim/levels';
import { levelBadge } from './levelBadge';
import { countTraits } from './sim/traits';
import { traitBadge } from './traitBadge';
import { pipsOf } from './traitHelp';
import { lookSheet } from './render/awakenLook';
import { portrait } from './render/sheets';
import { drawHeroSheet } from './menuHeroes';
import { armyChallenge } from './sim/armyChallenge';
import { armyById, landsOf } from './sim/armies';
import { kindPower, partyPower, powerText } from './sim/power';
import { ROLE_NAMES, roleOf, suggestParty, type PartyRole } from './sim/suggest';
import { CLASS_OF } from './sim/starter';
import { classSigil } from './classSigil';
import { landArt } from './render/paintedArt';
import { menuFoot, menuNote, menuSection, menuWell, ornateMenu } from './ornateMenu';
import { PartyLine } from './partyLine';
import { bondsLine, clampPage, markOf, pageCount, pageOf, pageWith, perPage, swipeTo } from './partyLineRules';

import { partyWear, repairAllCost } from './sim/wear';
import { stallRepairAll } from './sim/stall';
import { play } from './render/sound';
import { todayKey } from './modes';
import { iconEl, iconText } from './sweepIcons';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** How long a press holds before it opens the hero's details instead of toggling it. */
const LONG_PRESS_MS = 450;
/** A row of the list, with the gap under it (CSS px: `.plRow` in partyLine.css). */
const ROW_H = 46;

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
  private page = 0;
  private per = 6;
  private held = false;
  /** A swipe turned the page: the click that ends it does nothing. */
  private swiped = false;
  private stopSheet: (() => void) | null = null;
  private onDone: () => void = () => {};
  /** A quest battle's party (batch 2 of the quests): its required cast, locked in, its title and rule, and where the picks go (they are
   *  the battle's own: the saved party is not changed). Null for the ordinary party screen. */
  private quest: { cast: readonly string[]; title: string; rule: string; fits: (kind: string) => boolean; then: (picked: string[]) => void } | null = null;
  /** UI-STANDARD: the March orders (an army's start, once any order is open): their line, and what opens them with the picks so far. */
  private orders: { line: () => string; open: (party: readonly string[], redraw: () => void) => void } | null = null;
  /** HEROES-FILTER: the pack, the drawer that holds the Satchel and the Plan. */
  private pack: PartyPack;
  /** PARTY-LINE: the party standing on the bar. */
  private line = new PartyLine();
  private ground = '';

  constructor(
    private meta: Meta,
    private onBack: () => void,
  ) {
    this.pack = new PartyPack(meta);
    $('party').append(this.pack.tab);
    $('plExtras').append(this.pack.line);
    $('party').insertBefore(this.line.root, $('party').querySelector(':scope > footer'));
    $('ptNoResults').append(plateButton({ label: 'Clear', icon: 'g-cross', cls: 'rosClear', onClick: () => this.clearFilters() }));
    $('ptBack').addEventListener('click', () => this.close(this.onBack));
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
    $('plPrev').addEventListener('click', () => this.turn(this.page - 1));
    $('plNext').addEventListener('click', () => this.turn(this.page + 1));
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
    this.swipe($('ptGrid'));
    // (the list's page size follows the room it has)
    window.addEventListener('resize', () => !$('party').hidden && this.draw());
  }

  /** Open the screen on the saved party. `then` runs once the party is saved: a new run starts, or the hub returns. */
  open(mode: 'start' | 'edit', then: () => void, campaign?: { army: string; tier: number }): void {
    this.mode = mode;
    this.campaign = campaign ?? null;
    this.quest = null;
    document.getElementById('party')?.classList.remove('questParty');
    this.picked = [...this.meta.party];
    this.note = '';
    this.onDone = then;
    this.orders = null;
    this.pack.reset();
    this.search = '';
    this.role = 'all';
    this.page = 0;
    $<HTMLInputElement>('ptSearch').value = '';
    iconText($('ptGo'), mode === 'start' ? '⚔ March to battle' : 'Save company');
    $('party').hidden = false;
    this.draw(true);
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

  /** UI-STANDARD: give the March orders for this start (`null` takes them away). Set after `open`, which clears them. They are the pack's
   *  Plan (HEROES-FILTER): its tab names them and opens them in the standard menu. */
  setOrders(o: { line: () => string; open: (party: readonly string[], redraw: () => void) => void } | null): void {
    this.orders = o;
    this.drawOrders();
  }

  /** The Plan of the pack: the orders set, unless this is a quest battle (which has none). */
  private drawOrders(): void {
    const o = this.orders;
    this.pack.setPlan(o && !this.quest ? { line: o.line, open: (redraw) => o.open([...this.picked], redraw) } : null);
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
    const v: RosterView = { sort: 'power', roles: this.role === 'all' ? undefined : [this.role] };
    return viewRows(this.rows(), v, this.search)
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
    if (!setParty(this.meta, this.picked)) return;
    saveMeta(this.meta);
    this.close();
    this.onDone();
  }

  private close(then?: () => void): void {
    this.closeSheet();
    document.getElementById('ptBondsCard')?.dispatchEvent(new Event('omclose'));
    this.pack.close(true);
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
    this.picked = q
      ? [...q.cast, ...suggestParty(this.meta.unlocked.filter((k) => !q.cast.includes(k) && q.fits(k)), this.slots - q.cast.length, (k) => kindPower(this.meta, k))]
      : suggestParty(this.meta.unlocked.filter((k) => !retired(this.meta, k)), this.slots, (k) => kindPower(this.meta, k), faced);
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
      this.note = `${heroName(kind)} is in the Hall of Legends: recall them there first.`;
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

  /** The list turns a page at a pull left or right (`swipeTo`). */
  private swipe(box: HTMLElement): void {
    let x = 0;
    let y = 0;
    let down = false;
    box.addEventListener('pointerdown', (e) => {
      down = true;
      this.swiped = false;
      x = e.clientX;
      y = e.clientY;
    });
    box.addEventListener('pointerup', (e) => {
      if (!down) return;
      down = false;
      const n = pageCount(this.shown().length, this.per);
      const to = swipeTo(e.clientX - x, e.clientY - y, this.page, n);
      if (to !== this.page) {
        this.swiped = true;
        this.turn(to);
      }
    });
    box.addEventListener('pointercancel', () => (down = false));
  }

  private turn(page: number): void {
    const to = clampPage(page, this.shown().length, this.per);
    if (to === this.page) return;
    this.page = to;
    this.draw();
  }

  /** A row's tap: the hero in or out (not after a hold, which opened its card, nor after a swipe, which turned the page). */
  private tapped(kind: string): void {
    if (this.held) return void (this.held = false);
    if (this.swiped) return void (this.swiped = false);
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

  /** The Bonds of battle's card (a standard card): every trait the party touches, what it gives now or would give. */
  private openBonds(): void {
    const counts = countTraits(this.picked);
    const menu = ornateMenu({ id: 'ptBondsCard', eyebrow: 'The War Council', title: 'Bonds of battle', sub: 'Heroes who share a trait wake its bond: the more of them, the stronger.', asked: true });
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

  /** SHOP-BOOKS-GEAR: an amber strip while the company wears worn or broken gear, with one tap to mend it all (at the stall's price,
   *  counting for standing). Start is never blocked. */
  private drawWear(): void {
    let strip = document.getElementById('ptWear') as HTMLButtonElement | null;
    if (!strip) {
      strip = el('button', 'ptWear');
      strip.id = 'ptWear';
      $('plExtras').append(strip);
    }
    const w = partyWear(this.meta, this.picked);
    const { cost } = repairAllCost(this.meta, this.picked);
    strip.hidden = !w.worn && !w.broken;
    if (strip.hidden) return;
    const parts = [w.worn ? `${w.worn} worn` : '', w.broken ? `${w.broken} broken` : ''].filter(Boolean).join(', ');
    strip.textContent = `${parts} · Repair all · ${cost}`;
    strip.disabled = this.meta.crowns < cost;
    strip.onclick = () => {
      if (!stallRepairAll(this.meta, todayKey(), this.picked)) return;
      saveMeta(this.meta);
      play('coin');
      this.draw();
    };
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
        chip.append(classSigil(c.id, 15), document.createTextNode(c.name));
        p.append(chip);
      }
      return p;
    };
    match.append(part('Weak to', 'weak', t.weak, WEAK_WORDS), part('Resists', 'resist', t.resist, RESIST_WORDS));
  }

  /** One hero's row: face, name, class, level, power, its mark against the army ahead, and whether it is in. */
  private row(kind: string): HTMLButtonElement {
    const m = this.meta;
    const on = this.picked.includes(kind);
    const locked = !!this.quest?.cast.includes(kind);
    const mark = markOf(this.army, kind);
    const r = el('button', `plRow${on ? ' on' : ''}${locked ? ' quest' : ''}${retired(m, kind) ? ' resting' : ''}`);
    r.type = 'button';
    r.dataset.kind = kind;
    r.setAttribute('role', 'listitem');
    r.setAttribute('aria-pressed', String(on));
    r.setAttribute('aria-label', `${heroName(kind)}${on ? ', in the party' : ''}: tap to ${on ? 'take out' : 'add'}, hold for the hero's card`);
    const face = el('span', 'plFace');
    face.append(portrait(lookSheet(kind, heroRank(m, kind), 1), 34));
    const words = el('span', 'plWho');
    const cls = CLASS_OF[kind];
    words.append(el('b', '', heroName(kind)), el('small', '', retired(m, kind) ? 'In the Hall of Legends' : cls ? CARD_CLASS_NAMES[cls] : ROLE_NAMES[roleOf(kind)]));
    r.append(face, words, levelBadge(progressOf(xpOf(m, kind)).level), el('span', 'plPow', powerText(kindPower(m, kind))));
    const arrow = el('span', `plMark${mark ? ` ${mark}` : ''}`, mark === 'weak' ? '▲' : mark === 'resist' ? '▼' : '');
    if (mark) arrow.title = mark === 'weak' ? 'The army ahead is weak to this hero' : 'The army ahead resists this hero';
    r.append(arrow);
    const tick = el('span', 'plTick');
    if (locked) tick.innerHTML = PADLOCK;
    else tick.textContent = on ? '◆' : '';
    r.append(tick);
    r.addEventListener('click', () => this.tapped(kind));
    this.holdTo(r, kind);
    return r;
  }

  private draw(fresh = false): void {
    const slots = this.slots;
    const full = this.picked.length === slots;
    this.drawGround();
    this.drawHead();
    for (const b of $('plRoles').children) (b as HTMLElement).classList.toggle('on', (b as HTMLElement).dataset.role === this.role);

    // the list: the page that fits, never a scroll
    const grid = $('ptGrid');
    const kinds = this.shown();
    this.per = perPage(grid.clientHeight - 8, ROW_H);
    // (opening on a saved party, the list opens where its first hero is, so a full five is seen chosen)
    if (fresh && this.picked.length) this.page = pageWith(kinds, this.picked[0], this.per);
    this.page = clampPage(this.page, kinds.length, this.per);
    grid.replaceChildren(...pageOf(kinds, this.page, this.per).map((k) => this.row(k)));
    $('ptNoResults').hidden = !!kinds.length;
    grid.hidden = !kinds.length;
    const pages = pageCount(kinds.length, this.per);
    const dots = $('plDots');
    dots.replaceChildren();
    for (let i = 0; i < pages; i++) {
      const d = el('button', `plDot${i === this.page ? ' on' : ''}`);
      d.type = 'button';
      d.setAttribute('aria-label', `Page ${i + 1} of ${pages}`);
      d.addEventListener('click', () => this.turn(i));
      dots.append(d);
    }
    $<HTMLButtonElement>('plPrev').disabled = this.page <= 0;
    $<HTMLButtonElement>('plNext').disabled = this.page >= pages - 1;
    $('plPager').classList.toggle('one', pages < 2);

    // the bonds in one line, the hint, the foot
    const counts = countTraits(this.picked);
    $('ptBondCount').textContent = bondsLine(counts);
    const hint = $('ptHint');
    hint.textContent = this.note || (this.quest ? `${this.quest.title} · ${this.quest.rule}` : full ? 'Tap a hero to take them out · hold for their card' : 'Tap a hero to add them · hold for their card');
    hint.classList.toggle('full', !!this.note);
    $('ptStatus').textContent = full ? `${slots} of ${slots} ready` : `${slots - this.picked.length} more ${slots - this.picked.length === 1 ? 'hero' : 'heroes'} needed`;
    this.drawWear();
    this.drawOrders();
    $('plExtras').hidden = [...$('plExtras').children].every((c) => (c as HTMLElement).hidden);
    $<HTMLButtonElement>('ptGo').disabled = !full;

    // the line on the bar
    this.line.setLooks((k) => lookSheet(k, heroRank(this.meta, k), 1), this.army);
    this.line.set(this.picked, slots, fresh);
  }
}
