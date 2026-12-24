// The fight's hero rows (BATTLE-HUD, docs/notes/battle-hud.md; the owner's pick of the mock-ups: layout B's rows). One row a placed hero, in the
// party's order: its portrait, name, health and pool bars with their numbers, and its two skills as wide chips (the skill's name, its cost, a
// cooldown sweep, a thin line filling towards the cost; greyed while it cannot be paid, "Lv 10" while locked). The ultimate's meter is a
// pearlescent glow filling along the row; full, the row brightens, a sheen crosses it and the portrait says TAP, and a tap on the row fires it
// (`orderUltimate`, the sim's own command). A tap on a chip opens that skill's sheet (and its Skill 1, Skill 2 and Ultimate tabs; a long press on
// a row opens the ultimate's), and the page holds the fight while it is open (`holding`). A cast lights the row in the skill's element and a
// cut-in banner (portrait, name, skill) slides in at the screen's left edge above the rows. A party over five takes two columns of
// compact rows. The Auto switch (`autoEl`) is placed by the page, by the king's spells.
//
// It only reads the battle and calls the sim's command; every name, cost and gap comes from the kit data (`fightHudRules.ts`). Nothing blinks:
// glows ease in and out, the pearl's colours drift (its position, not its brightness), and with reduced motion they hold still.

import { type Battle, type BattleEvent, type Unit } from './sim/battle';
import { heroClassLabel, heroName } from './sim/heroNames';
import { keyOf, type Skill } from './sim/abilities';
import { heroKitOf } from './sim/heroKits';
import { canOrderUltimate, orderUltimate } from './sim/orders';
import { FLARE_MS, flareNow, meterLook } from './ultBarRules';
import { portrait } from './render/sheets';
import { heroFace } from './heroFace';
import { paintedSkillIcon } from './combatSkillArt';
import { battleSheet } from './render/awakenLook';
import { GLOW, skillElement, type Element } from './render/fxRules';
import { reviveIn } from './sim/lives';
import { HeroLivePanel } from './heroLive';
import { menuFoot, menuTitle, ornateMenu, type OrnateMenu } from './ornateMenu';
import { pickNow, pickable, statNumbers, type RunSoFar, type StatNumbers } from './heroLiveRules';
import type { Rune } from './sim/runes';
import type { HeroStat } from './sim/fightStats';
import { barNumbers, chipLine, chipOf, hudLayout, sheetOf, ultOf, whichCast, type ChipView, type Which } from './fightHudRules';

export interface FightHudOpts {
  /** Permanent equipment can stay awakened in modes with local combat stats. */
  equipmentStep?: (kind: string) => number;
  /** The Auto ultimates button was flipped: the page keeps it (`Meta.ultAuto`) and tells the battle. (KING-FIRST 6: the Auto spells button
   *  went with hand casting; Auto never casts a spell.) */
  onAuto: (on: boolean) => void;
  /** Whether the ultimates fire on their own now (the ultimate's sheet says so). */
  autoOn?: () => boolean;
  /** A hero kind's use points with a skill (by key), for its sheet's level line (`skillLevels.ts`). */
  useOf?: (kind: string, key: string) => number;
  /** A tap was refused (a locked or unfilled ultimate). */
  onRefused?: (u: Unit) => void;
  /** Any tap on a hero's row (before its ultimate is ordered or refused). */
  onTap?: (u: Unit) => void;
  /** The top of the page's bottom panel: the skill's sheet and the cast banners sit just above it. */
  dockTop?: () => number;
  /** Whether ultimates play their full moment (`ultMoment.ts`, the setting): then the row lights but no banner shows, the moment has it all. */
  ultFull?: (unit: number) => boolean;
  /** The hero's painted art: the short version's banner for an ultimate shows its face. */
  ultArt?: (u: Unit) => string;
  /** HERO-LIVE-STATS: the hero's row of the fight's tally, and its XP into its level, for the stats panel. */
  statOf?: (id: number) => HeroStat | undefined;
  xpOf?: (u: Unit) => { into: number; need: number } | undefined;
  /** RUN-TALLY: the run's tally before this wave for a hero (the panel counts the whole run), and the runes it wears (shown read only). */
  runOf?: (u: Unit) => RunSoFar | undefined;
  wornOf?: (u: Unit) => readonly Rune[] | undefined;
  /** ULT-BAR: a hero's ultimate has just filled, or Auto has fired it before it showed full (the page plays its cue). */
  onUltFlare?: (u: Unit) => void;
  /** HERO-LIVE-STATS: the hero picked for the stats panel changed (the page rings it on the board). */
  onPick?: (id: number | null) => void;
}

interface Row {
  id: number;
  el: HTMLElement;
  last: string;
  /** ULT-BAR: whether the row showed its ultimate full, when it last flared (battle time), and the flare's timer. */
  ready: boolean;
  flareAt?: number;
  flareT?: number;
}

/** HERO-LIVE-STATS: the stats panel is never shorter than this, even for a party of one or two (its head, bars, numbers and effects). */
const LIVE_MIN_PX = 214;

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
const elOf = (s: Skill): Element => skillElement(keyOf(s));

/** One of the fight's two Auto buttons (BATTLE-POLISH): its painted face by CSS, a short word under it, and a tap that flips it. */
function autoButton(cls: string, word: string, title: string, label: string, flip: (on: boolean) => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.innerHTML = `<span>AUTO</span><i class="sw"><b></b></i><em>${word}</em>`;
  b.title = title;
  b.setAttribute('aria-label', label);
  b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    flip(!b.classList.contains('on'));
  });
  return b;
}

/** The skill's painted motif at the control's requested size. */
function skillIcon(s: Skill, px: number, heals = false): string {
  return paintedSkillIcon(s, px, heals);
}

/** WAVE-DELAY: play a class's animation from its start: the class comes off now and goes back on with the next frame. */
function again(el: HTMLElement, cls: string): void {
  el.classList.remove(cls);
  requestAnimationFrame(() => el.classList.add(cls));
}

/** WAVE-DELAY: write a part of the page only when it would change (reading these back costs nothing; writing them, changed or
 *  not, makes the browser lay the page out again). */
function setText(el: globalThis.Element, v: string): void {
  if (el.textContent !== v) el.textContent = v;
}
function setWidth(el: HTMLElement, v: string): void {
  if (el.style.width !== v) el.style.width = v;
}
function setAttr(el: globalThis.Element, name: string, v: string): void {
  if (el.getAttribute(name) !== v) el.setAttribute(name, v);
}

export class FightHud {
  private rows: Row[] = [];
  private key = '';
  private b: Battle | null = null;
  /** The Auto ultimates button: the page puts it beside the king's spells. */
  readonly autoEl: HTMLButtonElement;
  /** The Auto button's holder, as the page places it: it wraps onto a line of its own when the row is full. */
  readonly autosEl: HTMLElement;
  /** The skill's sheet while it is open: a standard ornate menu (`ornateMenu.ts`), its icon's holder and the column its words are drawn in. */
  private info?: { menu: OrnateMenu; icon: HTMLElement; box: HTMLElement };
  private fxLayer: HTMLElement;
  private open: { id: number; which: Which } | null = null;
  /** True while a skill's sheet is open: the page holds the fight. */
  holding = false;
  private compact = false;
  private reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** A long press on a row (it opens the ultimate's sheet, and the tap that ends it fires nothing). */
  private press: { timer: number; fired: boolean } | null = null;
  /** HERO-LIVE-STATS: the stats panel, shown in the rows' place while a hero is picked, and each hero's numbers as the fight began. */
  private live: HeroLivePanel;
  private base = new Map<number, StatNumbers>();
  /** The hero picked for the stats panel (null: the skills panel shows). */
  picked: number | null = null;

  constructor(
    readonly root: HTMLElement,
    private opts: FightHudOpts,
  ) {
    root.classList.add('fightHud');
    // (Auto ultimates: the heroes' ultimates fire when ready. KING-FIRST 6, the owner's rule "no auto cast": the Auto spells button that
    // stood beside it (BATTLE-POLISH) is gone, and this one says it never casts a spell)
    this.autoEl = autoButton('fhAuto fhAutoUlt', 'ULT', 'Auto ultimates: every ultimate fires on its own when it is ready. It never casts your king\'s spells', 'Auto ultimates', (on) => {
      this.setAuto(on);
      this.opts.onAuto(on);
    });
    this.autosEl = document.createElement('div');
    this.autosEl.className = 'fhAutos';
    this.autosEl.append(this.autoEl);
    this.fxLayer = document.createElement('div');
    this.fxLayer.className = 'fhFx';
    document.body.append(this.fxLayer);
    this.live = new HeroLivePanel({ statOf: opts.statOf, xp: opts.xpOf, run: opts.runOf, wornOf: opts.wornOf, equipmentStep: opts.equipmentStep, onClose: () => this.pick(null) });
  }

  /* ---------------------------------------------------------- HERO-LIVE-STATS: the stats panel */

  /** Pick a hero for the stats panel (its rows give way to it), or none to bring the skills back. */
  pick(id: number | null): void {
    if (this.plain) id = null;
    const u = id === null ? undefined : this.b?.units.find((x) => x.id === id);
    const next = pickable(u) && this.b?.phase === 'fight' ? u.id : null;
    if (next === this.picked) return;
    // (the panel takes the rows' own height, so the board above it neither moves nor loses more of itself; read once, on the tap)
    if (next !== null && this.picked === null) this.live.el.style.height = `${Math.max(LIVE_MIN_PX, Math.round(this.root.getBoundingClientRect().height))}px`;
    this.picked = next;
    this.root.classList.toggle('picking', next !== null);
    this.live.show(this.b, next === null ? undefined : u);
    if (next !== null && this.b) this.live.refresh(this.b, this.base, true);
    this.opts.onPick?.(next);
  }


  /** Show the Auto ultimates button as on or off. */
  setAuto(on: boolean, shown = true): void {
    this.autoEl.classList.toggle('on', on);
    this.autoEl.setAttribute('aria-pressed', String(on));
    // (FIRST-HOUR 2: the button shows only once a hero on the field has an ultimate to fire: a new save's heroes learn theirs at level 30)
    this.autoEl.hidden = !shown;
  }

  /** The heroes the rows show: the placed heroes with a kit, in the order they were placed (the party's order). */
  private heroes(b: Battle): Unit[] {
    return b.units.filter((u) => heroKitOf(u));
  }

  /** Rebuild the rows when the heroes change (a new fight, a hero placed, a level gained that opens a skill); true when they were rebuilt. */
  build(b: Battle): boolean {
    // (FIX-RUNS: another battle, though it be the same wave with the same heroes: the pick is forgotten, or it began paused on that hero's stats)
    if (this.b && this.b !== b) this.pick(null);
    this.b = b;
    const units = this.heroes(b);
    const key = units.map((u) => `${u.id}:${u.def}:${u.grade ?? 1}:${u.level ?? 1}`).join() + `@${b.seed}`;
    if (key === this.key) return false;
    const fresh = !this.key.endsWith(`@${b.seed}`);
    this.key = key;
    this.closeInfo();
    this.root.replaceChildren();
    this.rows = [];
    // (HERO-LIVE-STATS: a new fight forgets the pick and the opening numbers; a hero gaining a level mid-fight keeps them)
    if (fresh) this.base.clear();
    if (fresh || !units.some((u) => u.id === this.picked)) this.pick(null);
    this.live.el.style.height = '';
    const lay = hudLayout(units.length);
    this.compact = lay.pairs;
    this.root.classList.toggle('pairs', lay.pairs);
    this.root.style.setProperty('--fh-rows', String(lay.rows));
    // (two columns fill down, so the party's order reads down the first column and then the second)
    for (const u of units) this.root.append(this.row(u));
    this.root.append(this.live.el);
    this.refresh(b);
    return true;
  }

  private row(u: Unit): HTMLElement {
    const hk = heroKitOf(u)!;
    const el = document.createElement('div');
    el.className = `fhRow${(u.grade ?? 1) > 3 ? ' g4' : ''}`;
    el.dataset.unit = String(u.id);
    el.setAttribute('role', 'button');
    const chip = (n: 1 | 2 | 3, s: Skill, heals = false) =>
      `<span class="fhChip" data-skill="${n}" role="button" tabindex="0" style="--el:${hex(GLOW[elOf(s)])}">${this.compact ? '' : skillIcon(s, 14, heals)}<span class="fhSk"><b></b><em></em></span><i class="fhCd"></i><i class="fhPay"></i></span>`;
    el.innerHTML =
      '<i class="fhPearl"></i><i class="fhSheen"></i>' +
      '<span class="fhPic"><i class="fhRing"></i><span class="fhPlate" hidden>ULT</span></span>' +
      '<span class="fhName"></span>' +
      `<span class="fhBar hp"><i></i><b></b></span><span class="fhBar res ${hk.pool}"><i></i><b></b></span>` +
      `<span class="fhChips">${chip(1, hk.s1.skill, hk.s1.heals)}${chip(2, hk.s2.skill, hk.s2.heals)}${hk.s3 ? chip(3, hk.s3.skill, hk.s3.heals) : ''}</span>` +
      '<span class="fhCast"></span>';
    const step = this.opts.equipmentStep?.(u.def) ?? u.awaken ?? 0;
    // (HUD-FACES: the hero's painted face, cut to its face box; the pixel portrait until the painting loads, and for any without one)
    const pic = heroFace(u.def, step, 72, portrait(battleSheet(u.def, step, u.grade ?? 1), 40, u.grade ?? 1));
    pic.classList.add('fhPortrait');
    el.querySelector('.fhPic')!.prepend(pic);
    el.querySelector('.fhName')!.textContent = heroName(u.def);
    for (const c of el.querySelectorAll<HTMLElement>('.fhChip')) {
      c.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.press?.fired) return void (this.press = null);
        if (this.plain) return this.tapUlt(u.id);
        this.openInfo(u.id, Number(c.dataset.skill) as 1 | 2 | 3);
      });
    }
    // (a long press anywhere on the row opens the ultimate's sheet; a tap fires the ultimate, as the hero bar's portrait did)
    el.addEventListener('pointerdown', () => {
      this.endPress();
      this.press = { fired: false, timer: window.setTimeout(() => {
        if (!this.press) return;
        if (this.plain) return;
        this.press.fired = true;
        this.openInfo(u.id, 'ult');
      }, 500) };
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave'] as const) el.addEventListener(ev, () => this.press && clearTimeout(this.press.timer));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.press?.fired) return void (this.press = null);
      this.tapUlt(u.id);
    });
    this.rows.push({ id: u.id, el, last: '', ready: false });
    return el;
  }

  private endPress(): void {
    if (this.press) clearTimeout(this.press.timer);
    this.press = null;
  }

  /** THE FALL: nothing opens over the fight: a tap anywhere on a row is the ultimate's, no skill's sheet and no stats. */
  plain = false;
  private tapUlt(id: number): void {
    const b = this.b;
    const u = b?.units.find((x) => x.id === id);
    if (!b || !u) return;
    this.opts.onTap?.(u);
    if (orderUltimate(b, id)) this.refresh(b);
    // (HERO-LIVE-STATS: a tap on a row whose ultimate cannot fire picks its hero for the stats panel; a full meter still fires on a tap)
    else if (u.ultOrder === undefined && b.phase === 'fight') this.pick(id);
    else if (!ultOf(b, u).locked && !canOrderUltimate(b, id) && u.ultOrder === undefined) {
      // (a hero without its ultimate yet does nothing: it has no meter to point at)
      this.opts.onRefused?.(u);
      this.lapse(id);
    }
  }

  /** ULT-BAR: a row's ultimate has just filled (or Auto has fired it): a burst of gold over the row, once, and the page's cue. */
  private flare(r: { el: HTMLElement; flareAt?: number; flareT?: number }, u: Unit, t: number): void {
    r.flareAt = t;
    again(r.el, 'flare');
    window.clearTimeout(r.flareT);
    r.flareT = window.setTimeout(() => r.el.classList.remove('flare'), FLARE_MS);
    this.opts.onUltFlare?.(u);
  }

  /** An order lapsed (or a tap was refused): the row shakes once. */
  lapse(id: number): void {
    const r = this.rows.find((x) => x.id === id);
    if (!r) return;
    again(r.el, 'nudge');
  }

  /** Bring every row up to date (each frame: a row is only written when what it shows has changed). */
  refresh(b: Battle): void {
    this.b = b;
    // (HERO-LIVE-STATS: each hero's numbers as the fight began, read once; the panel follows the picked hero a few times a second)
    if (b.phase === 'fight') for (const r of this.rows) if (!this.base.has(r.id)) {
      const u = b.units.find((x) => x.id === r.id);
      if (u) this.base.set(r.id, statNumbers(b, u));
    }
    const pk = pickNow(b, this.picked);
    if (pk !== this.picked) this.pick(pk);
    if (this.picked !== null) this.live.refresh(b, this.base);
    // (the rows are hidden under the panel: nothing of theirs is written until they show again)
    for (const r of this.picked === null ? this.rows : []) {
      const u = b.units.find((x) => x.id === r.id);
      if (!u) continue;
      const ult = ultOf(b, u);
      const bars = barNumbers(u);
      const chips = ([1, 2, 3] as const).map((n) => chipOf(b, u, n)).filter((c): c is ChipView => !!c);
      const lines = chips.map((c) => chipLine(c, this.compact));
      // (TEN-LIVES: the seconds until a life raises it, if one will)
      const back = reviveIn(b, u);
      const secs = back === null ? '' : String(Math.max(1, Math.ceil(back / 1000)));
      const ready = ult.ready && !ult.queued;
      if (flareNow(r.ready, ready, false, b.t, r.flareAt)) this.flare(r, u, b.t);
      r.ready = ready;
      const state = `${secs}|${Math.round(ult.meter * 60)}|${bars.hp}|${bars.pool}|${lines.join(',')}|${chips.map((c) => `${c.chip}${+c.short}${Math.round(c.cd * 24)}${Math.round(c.pay * 24)}`).join()}|${+ult.ready}${+ult.queued}${+ult.locked}${+u.alive}`;
      if (state === r.last) continue;
      r.last = state;
      const el = r.el;
      el.style.setProperty('--ult', ult.meter.toFixed(3));
      // (ULT-BAR: the glow builds as the meter nears full; full, the row flares once, then pulses)
      el.classList.toggle('near', meterLook(ult.meter, ult.ready, ult.locked) === 'near');
      el.classList.toggle('ready', ult.ready && !ult.queued);
      el.classList.toggle('queued', ult.queued);
      el.classList.toggle('locked', ult.locked);
      el.classList.toggle('fallen', !u.alive);
      el.classList.toggle('rising', !!secs);
      if (secs) setAttr(el, 'data-revive', secs);
      else if (el.dataset.revive !== undefined) delete el.dataset.revive;
      // (WAVE-DELAY: each part is written only when its own words or width have changed. Writing the same words again still makes the
      // browser lay the page out afresh, and a row changes most frames (its meters move): that was the fight's largest single cost)
      const plate = el.querySelector('.fhPlate') as HTMLElement;
      // (ULT-BAR: a full meter says so over the portrait; the row's title and the auto switch say how it fires)
      setText(plate, ult.queued ? '…' : 'ULT');
      if (plate.hidden !== !(ult.ready || ult.queued)) plate.hidden = !(ult.ready || ult.queued);
      const [hp, pool] = el.querySelectorAll<HTMLElement>('.fhBar');
      setWidth(hp.firstElementChild as HTMLElement, `${(bars.hpShare * 100).toFixed(1)}%`);
      setText(hp.querySelector('b')!, bars.hp);
      setWidth(pool.firstElementChild as HTMLElement, `${(bars.poolShare * 100).toFixed(1)}%`);
      setText(pool.querySelector('b')!, bars.pool);
      el.querySelectorAll<HTMLElement>('.fhChip').forEach((ce, i) => {
        const c = chips[i];
        ce.style.setProperty('--cd', c.cd.toFixed(3));
        ce.style.setProperty('--pay', c.pay.toFixed(3));
        ce.classList.toggle('shut', !c.open);
        ce.classList.toggle('short', c.short);
        ce.classList.toggle('cool', c.open && c.cd > 0);
        ce.classList.toggle('revive', c.revive);
        setText(ce.querySelector('b')!, c.chip);
        setText(ce.querySelector('em')!, lines[i]);
        setAttr(ce, 'title', `${c.name}: ${c.open ? `${c.cost} ${c.tag}` : lines[i]} (tap for more)`);
      });
      setAttr(el, 'title', ult.locked ? heroClassLabel(u.def) : `${heroClassLabel(u.def)}: tap the row when it pulses ULT to fire its ultimate (hold for its sheet)`);
      setAttr(el, 'aria-label', `${heroClassLabel(u.def)}${ult.locked ? '' : ult.ready ? ', ultimate ready: tap to fire' : `, ultimate ${Math.round(ult.meter * 10) * 10}%`}`);
    }
    // (an open sheet follows the hero's numbers while the fight is held: a tab's change shows at once)
  }

  /* ---------------------------------------------------------- the skill's sheet */

  /** Open a move's sheet; the fight is held (the page reads `holding`) until it is closed. The sheet is a standard ornate menu, set just
   *  above the hero rows: the move's name is its title, with its icon beside it; the tabs change the move in place; a tap outside it,
   *  Close, Escape or the phone's Back resumes the fight. */
  openInfo(id: number, which: Which): void {
    const b = this.b;
    const u = b?.units.find((x) => x.id === id);
    if (!b || !u) return;
    const use = this.opts.useOf;
    const v = sheetOf(b, u, which, this.opts.autoOn?.() ?? false, use ? (key) => use(u.def, key) : undefined);
    if (!v) return;
    const hk = heroKitOf(u)!;
    const heals = which === 'ult' ? false : hk.slots[which - 1]?.heals;
    const el = elOf(v.skill);
    const sub = `${heroName(u.def)} · ${v.label} · ${el}`;
    const tab = (w: Which, label: string) => `<button type="button" data-tab="${w}" class="${w === which ? 'on' : ''}"${w === which ? ' aria-current="true"' : ''}>${label}</button>`;
    const info = this.info ?? this.buildInfo(v.name, sub);
    menuTitle(info.menu, v.name, sub);
    info.menu.card.setAttribute('aria-label', v.name);
    info.menu.card.style.setProperty('--el', hex(GLOW[el]));
    info.icon.innerHTML = skillIcon(v.skill, 32, heals);
    const box = info.box;
    box.innerHTML = `<div class="fsTabs">${tab(1, 'Skill 1')}${tab(2, 'Skill 2')}${hk.s3 ? tab(3, 'Skill 3') : ''}${tab('ult', 'Ultimate')}</div>` + '<p></p><dl></dl><ul class="fsTiers"></ul>';
    box.querySelector('p')!.textContent = v.text;
    const dl = box.querySelector('dl')!;
    for (const [k, t] of v.rows) {
      const dt = document.createElement('dt');
      dt.textContent = k;
      const dd = document.createElement('dd');
      dd.textContent = t;
      dl.append(dt, dd);
    }
    const ul = box.querySelector('ul')!;
    for (const t of v.tiers) {
      const li = document.createElement('li');
      li.className = `${t.on ? 'on' : ''}${t.now ? ' now' : ''}`;
      const b2 = document.createElement('b');
      b2.textContent = t.now ? `${t.title} · now` : t.title;
      const sp = document.createElement('span');
      sp.textContent = t.text;
      li.append(b2, sp);
      ul.append(li);
    }
    const dock = this.opts.dockTop?.();
    info.menu.root.style.setProperty('--fs-dock', `${dock !== undefined ? Math.max(8, Math.round(innerHeight - dock)) : 8}px`);
    this.open = { id, which };
    this.holding = true;
  }

  /** The sheet's menu, built as it first opens: the icon's holder beside the title, the column for the tabs and the move's words, and in
   *  the foot Close with the "Fight paused" line beside it. */
  private buildInfo(title: string, sub: string): { menu: OrnateMenu; icon: HTMLElement; box: HTMLElement } {
    const menu = ornateMenu({
      id: 'skillSheet', title, sub, asked: true,
      onClose: () => {
        this.info = undefined;
        this.open = null;
        this.holding = false;
      },
    });
    const head = menu.card.querySelector<HTMLElement>('.omHead')!;
    const icon = document.createElement('span');
    icon.className = 'fsIcon';
    const words = document.createElement('div');
    words.className = 'fsWords';
    words.append(head.querySelector('.omTitle')!, head.querySelector('.omSub')!);
    head.insertBefore(words, head.querySelector('.omRule'));
    head.insertBefore(icon, words);
    const box = document.createElement('div');
    box.className = 'fsBody';
    // (a tab: the same hero's other move, in the same sheet)
    box.addEventListener('click', (e) => {
      const tab = (e.target as HTMLElement).closest<HTMLElement>('[data-tab]');
      if (!tab || !this.open) return;
      const w = tab.dataset.tab!;
      this.openInfo(this.open.id, w === 'ult' ? 'ult' : (Number(w) as 1 | 2 | 3));
    });
    menu.body.append(box);
    const held = document.createElement('div');
    held.className = 'fsHeld';
    held.textContent = 'Fight paused · tap outside to resume';
    menuFoot(menu, { back: { word: 'close' } });
    // (beside Close in the foot, always in sight, so the move's words keep the sheet's height)
    menu.foot.append(held);
    // (a tap outside the sheet resumes the fight)
    menu.root.addEventListener('click', (e) => e.target === menu.root && menu.close());
    return (this.info = { menu, icon, box });
  }

  closeInfo(): void {
    this.info?.menu.close();
    this.open = null;
    this.holding = false;
  }

  /** The sheet is open (for the screenshots and the page). */
  get sheetOpen(): boolean {
    return !!this.info;
  }

  /** Take the HUD's floating parts off the page (the fight screen is left). */
  hideFloating(): void {
    this.closeInfo();
    this.pick(null);
    this.fxLayer.replaceChildren();
  }

  /* ---------------------------------------------------------- the cast moment */

  /** The battle's events for this tick: a hero's skill or ultimate lights its row and shows the cut-in banner. */
  onEvents(b: Battle, events: BattleEvent[]): void {
    for (const e of events) {
      if (e.kind !== 'skill') continue;
      const u = b.units.find((x) => x.id === e.by);
      if (!u || !heroKitOf(u)) continue;
      const which = whichCast(u, e.name);
      // (ULT-BAR: an ultimate Auto fired before its row could show it full flares as it goes)
      const r = which === 'ult' ? this.rows.find((x) => x.id === u.id) : undefined;
      if (r && flareNow(r.ready, r.ready, true, b.t, r.flareAt)) this.flare(r, u, b.t);
      if (which) this.cast(u, which, e.name);
    }
  }

  /** Play a cast as if the battle had sent it (for the screenshots: its effects stay up until `clearFx`). */
  demoCast(id: number, which: Which): void {
    const u = this.b?.units.find((x) => x.id === id);
    const hk = u && heroKitOf(u);
    if (!u || !hk) return;
    this.keep = true;
    const s = which === 'ult' ? undefined : hk.slots[which - 1]?.skill;
    this.cast(u, which, s ? keyOf(s) : '');
    this.keep = false;
  }

  clearFx(): void {
    this.fxLayer.replaceChildren();
    for (const el of this.root.querySelectorAll('.casting, .fired')) el.classList.remove('casting', 'fired');
  }

  private keep = false;
  private later(ms: number, f: () => void): void {
    if (!this.keep) setTimeout(f, ms);
  }

  private cast(u: Unit, which: Which, key: string): void {
    const hk = heroKitOf(u)!;
    const ult = ultOf(this.b!, u).skill;
    const s = which === 'ult' ? ult : which === 2 && hk.s2.revive && keyOf(hk.s2.revive.skill) === key ? hk.s2.revive.skill : hk.slots[which - 1]?.skill;
    const r = this.rows.find((x) => x.id === u.id);
    if (!s || !r) return;
    const colour = hex(GLOW[elOf(s)]);
    // (the row: lit in the element's colour with the skill's name over it, the chip that went off bright; all of it eases out, nothing blinks)
    const el = r.el;
    el.style.setProperty('--cast', colour);
    // (WAVE-DELAY: the flash is begun again on the next frame, not by asking the row its width, which makes the browser lay the whole
    // page out on the spot: a stop at every skill's cast on a phone)
    again(el, 'casting');
    this.later(1100, () => el.classList.remove('casting'));
    (el.querySelector('.fhCast') as HTMLElement).textContent = s.name;
    const chip = which === 'ult' ? null : el.querySelector<HTMLElement>(`.fhChip[data-skill="${which}"]`);
    if (chip) {
      again(chip, 'fired');
      this.later(1100, () => chip.classList.remove('fired'));
    }
    if (which === 'ult' && this.opts.ultFull?.(u.id)) return;
    this.banner(u, s, colour, which === 'ult');
  }

  /** A slim cut-in banner at the screen's left edge, just above the hero rows (the owner: the banners by the caster hid too much of the
   *  fight): the portrait, the hero's name and the skill's name on a ribbon of the element's colour. Banners stack upwards, three at most. */
  private banner(u: Unit, s: Skill, colour: string, ult: boolean): void {
    let stack = this.fxLayer.querySelector<HTMLElement>('.fhCutStack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'fhCutStack';
      this.fxLayer.append(stack);
    }
    const dock = this.opts.dockTop?.();
    stack.style.bottom = `${dock !== undefined ? Math.max(8, Math.round(innerHeight - dock) + 6) : 8}px`;
    // (one banner a hero at a time: a new cast takes the old one's place; the oldest goes when a fourth comes)
    stack.querySelector(`[data-unit="${u.id}"]`)?.remove();
    while (stack.children.length >= 3) stack.firstElementChild!.remove();
    const el = document.createElement('div');
    el.className = `fhCutIn${ult ? ' ult' : ''}`;
    el.dataset.unit = String(u.id);
    el.style.setProperty('--cast', colour);
    // (an ultimate's banner (the short version) shows the hero's painted face; a skill's, its pixel portrait)
    const art = ult ? this.opts.ultArt?.(u) : undefined;
    if (art) {
      const img = document.createElement('img');
      img.className = 'face';
      img.alt = '';
      img.src = art;
      el.append(img);
    } else el.append(portrait(battleSheet(u.def, this.opts.equipmentStep?.(u.def) ?? u.awaken ?? 0, u.grade ?? 1), 22, u.grade ?? 1));
    const small = document.createElement('small');
    small.textContent = heroName(u.def);
    const name = document.createElement('b');
    name.textContent = s.name;
    el.append(small, name);
    stack.append(el);
    this.later(this.reduced ? 1200 : 1400, () => el.remove());
  }
}
