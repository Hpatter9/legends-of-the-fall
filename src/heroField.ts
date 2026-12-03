// HERO-FIELD (docs/notes/hero-field.md): the Heroes tab, in place of the Tavern. The owner: "an ethereal field with all the heroes
// lined up ... shadowed figures representing the heroes we don't have yet ... pan left or right and be zoomed ... 2 screens wide ... idle
// pose ... ethereal background animated ... clicking them would bring up the card."
//
// One canvas, about two screens wide (`heroFieldRules.ts`): a misty spirit plain (a stand-in drawn here until the painting lands,
// docs/notes/hero-field-art-prompts.md) with drifting motes, slow light shafts, faint runes and mist; every hero in the game standing on
// it in rows. An owned hero plays its battle sheet's idle, with a small plate of its name, level and stars under its feet; a hero not
// owned is a dark silhouette of its own idle frame with a faint rim and no name. A tap on an owned hero opens its sheet, on a silhouette a
// small ornate card saying how it joins; the gold chevron over a hero with a step ready opens that step. The Tavern's services stand
// over the field as a row of buttons. Looks only: it reads the meta and changes nothing.
//
// Cheap on a phone (COOL-RUN): only heroes on the screen are drawn and move; the plain is drawn once and copied; the loop runs at 30 frames
// a second at rest and 60 only while a finger moves the field (30 on the saver), not at all while the page is hidden; a silhouette and a
// plate are made once, a few a frame, as they first come into view. With reduced motion nothing moves: the field is drawn once a change.

import { MAX_RANK, heroRank, saveMeta, takenRank, type Meta } from './sim/meta';
import { ALL_HEROES, UNITS } from './sim/units';
import { heroName } from './sim/heroNames';
import { levelOfKind } from './sim/levels';
import { lockInfo } from './sim/contentHeroes';
import { kindPower } from './sim/power';
import { hallBonus, hallLine } from './sim/hall';
import { markReady } from './sim/upgradesReady';
import { openHall } from './hallView';
import { hesterNews } from './render/tavernSpots';
import { todayKey } from './modes';
import { TrophyWallModal } from './trophyWall';
import { medal, type PbIcon } from './paintedButton';
import { lookSheet } from './render/awakenLook';
import { gradeOfRank } from './render/tavernSpots';
import { loadAwakenedSheets, loadSomeSheets, sheetInfo } from './render/sheets';
import { canvasOf } from './render/smallRig';
import { loadImage } from './render/loadImage';
import { FIELD_ART } from './heroFieldArtData';
import { FrameGate } from './coolRules';
import { saverOn } from './settings';
import { menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import {
  chevronAt, clampCam, paintingFit, plateWidth, fieldFps, fieldOrder, fieldRes, fieldSize, homeCam, idleFrame, layField, onScreen, SKY_SHARE, tapChevron, tapHero,
  type Cam, type Spot,
} from './heroFieldRules';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
};

/** What the field's buttons and taps lead to (the page's own screens). */
export interface FieldHooks {
  /** An owned hero tapped: its sheet. */
  onPick(kind: string): void;
  /** The roster ("All heroes"). */
  onRoster(): void;
  /** The quick Upgrades list (Upgrade all, Auto all talents). */
  onUpgrades(): void;
  /** A hero's gold chevron: its next step (a Rank up, or its talents). */
  onRise(kind: string): void;
  /** Gwen's card (Talk to Gwen). */
  onGwen?(): void;
  /** Hester's Stall. */
  onStall?(): void;
  /** The Recruit tab (a silhouette's card, for a hero whose shards come from summoning). */
  onRecruit?(): void;
}

/** A plate under an owned hero's feet, at the screen's size (CSS px). */
const PLATE_H = 20;
/** The title's and the buttons' room (CSS px, as heroField.css lays them: the bar is 50 px buttons 6 px off the foot). */
const HEAD_PX = 40;
const BAR_PX = 58;
/** How many silhouettes or plates are made in one frame at most, so a first look never stops the page. */
const MAKE_PER_FRAME = 4;
/** The plain's motes and runes (world positions as shares of the field, made once). */
const MOTES = 46;
/** The plain's slow life (its shafts, mist and runes) is laid again a stripe a frame, in this many stripes: the whole field about four
 *  times a second at rest. */
const STRIPES = 8;
const RUNES = 14;

interface Hero {
  kind: string;
  owned: boolean;
  spot: Spot;
  ready: boolean;
  /** The sheet it is drawn from (its look at its rank for an owned hero, its own sheet for a silhouette). */
  sheet: string;
}

export class HeroField {
  readonly root = el('div', 'hfRoot');
  /** The plain with its life, at the field's size, under the heroes: moved and scaled by the compositor (a CSS transform), never copied. */
  private back = el('canvas', 'hfBack');
  private canvas = el('canvas', 'hfCanvas');
  private g = this.canvas.getContext('2d')!;
  private count = el('small', 'hfCount');
  private hallBtn: HTMLButtonElement;
  private upgradeBtn: HTMLButtonElement;
  private gwenBtn: HTMLButtonElement;
  private stallBtn: HTMLButtonElement;
  private trophy = new TrophyWallModal();
  private meta: Meta | null = null;
  private heroes: Hero[] = [];
  private w = 0;
  private h = 0;
  private vw = 0;
  private vh = 0;
  private res = 1;
  private cam: Cam | null = null;
  private raf = 0;
  private active = false;
  private gate = new FrameGate();
  private now = 0;
  private last = 0;
  private dirty = true;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private pointers = new Map<number, { x: number; y: number }>();
  private gesture: { moved: boolean; x: number; y: number; cam: Cam; dist: number; mid: [number, number] } | null = null;
  /** The plain, drawn once at the field's size (world px times `res`). */
  private plain: HTMLCanvasElement | null = null;
  private plainKey = '';
  /** The plain with its slow life laid on it, the part laid and when (`paintBack`); `backDraws` counts the layings (for the tools). */
  private backKey = '';
  private backCam = '';
  private backG: CanvasRenderingContext2D | null = null;
  /** The owner's painted plain (null until it has loaded: the stand-in drawn in code is shown meanwhile). */
  private painting: HTMLImageElement | null = null;
  private stripe = 0;
  backDraws = 0;
  private silhouettes = new Map<string, Pic>();
  private plates = new Map<string, Pic>();
  private asked = new Set<string>();
  private motes: { x: number; y: number; r: number; sp: number; ph: number }[] = [];
  private runes: { x: number; y: number; k: number; ph: number }[] = [];
  /** For the tools: frames drawn, heroes drawn in the last frame. */
  frames = 0;
  drawn = 0;

  constructor(private hooks: FieldHooks) {
    this.canvas.setAttribute('role', 'img');
    this.canvas.addEventListener('pointerdown', (e) => this.down(e));
    this.canvas.addEventListener('pointermove', (e) => this.move(e));
    this.canvas.addEventListener('pointerup', (e) => this.up(e));
    this.canvas.addEventListener('pointercancel', (e) => this.up(e, true));
    this.canvas.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    const head = el('header', 'hfHead');
    head.append(el('h2', '', 'The Hero Field'), this.count);
    const bar = el('nav', 'hfBar');
    bar.setAttribute('aria-label', 'Hero services');
    const roster = this.button('Roster', 'all-heroes', () => hooks.onRoster());
    roster.setAttribute('aria-label', 'All heroes');
    this.hallBtn = this.button('Hall', 'elders', () => this.meta && openHall(this.meta, () => saveMeta(this.meta!), () => this.meta && this.update(this.meta)));
    this.hallBtn.setAttribute('aria-label', 'Hall of Heroes');
    this.upgradeBtn = this.button('Upgrade', 'upgrades', () => hooks.onUpgrades());
    this.upgradeBtn.append(el('i', 'hfBadge'));
    const trophies = this.button('Trophies', 'tav-trophies', () => this.meta && this.trophy.open(this.meta));
    this.gwenBtn = this.button('Gwen', 'gwen', () => hooks.onGwen?.());
    this.gwenBtn.setAttribute('aria-label', 'Talk to Gwen');
    this.stallBtn = this.button('Shop', 'hester', () => hooks.onStall?.());
    this.gwenBtn.hidden = !hooks.onGwen;
    this.stallBtn.hidden = !hooks.onStall;
    bar.append(roster, this.hallBtn, this.upgradeBtn, trophies, this.gwenBtn, this.stallBtn);
    this.back.setAttribute('aria-hidden', 'true');
    this.root.append(this.back, this.canvas, head, bar, this.trophy.root);
    // (the motes and runes, laid the same each time: a small hash, no randomness)
    const hash = (i: number, s: number) => {
      const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    this.motes = Array.from({ length: MOTES }, (_, i) => ({ x: hash(i, 1), y: hash(i, 2), r: 0.8 + hash(i, 3) * 1.8, sp: 0.4 + hash(i, 4), ph: hash(i, 5) * Math.PI * 2 }));
    this.runes = Array.from({ length: RUNES }, (_, i) => ({ x: 0.04 + 0.92 * hash(i, 6), y: SKY_SHARE * 0.9 + (1 - SKY_SHARE) * 0.85 * hash(i, 7), k: Math.floor(hash(i, 8) * 6), ph: hash(i, 9) * Math.PI * 2 }));
    document.addEventListener('visibilitychange', () => this.kick());
    // (the owner's painting of the plain, laid as it loads in place of the stand-in)
    void loadImage('ui/hero-field/field.webp').then(
      (im) => {
        this.painting = im;
        this.plainKey = '';
        this.kick();
      },
      () => {},
    );
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.fit()).observe(this.root);
  }

  /** A service's button: its painted medallion over its word, gilded as the standard menu's choices. */
  private button(label: string, icon: PbIcon, run: () => void): HTMLButtonElement {
    const b = el('button', 'hfBtn omChoice');
    b.type = 'button';
    b.append(medal(icon, 'pbIco omIco'), el('b', '', label));
    b.addEventListener('click', run);
    return b;
  }

  update(meta: Meta): void {
    this.meta = meta;
    const owned = new Set(ALL_HEROES.filter((k) => meta.unlocked.includes(k)));
    this.count.textContent = `${owned.size} of ${ALL_HEROES.length} heroes`;
    this.hallBtn.querySelector('b')!.textContent = 'Hall';
    this.hallBtn.title = `Hall of Heroes · ${hallLine(hallBonus(meta))}`;
    const ready = [...owned].filter((k) => markReady(meta, k)).length;
    this.upgradeBtn.querySelector('.hfBadge')!.textContent = ready ? String(ready) : '';
    this.upgradeBtn.setAttribute('aria-label', ready ? `Upgrades, ${ready} ready: Upgrade all, Auto all talents` : 'Upgrades: Upgrade all, Auto all talents');
    this.upgradeBtn.classList.toggle('on', ready > 0);
    const news = hesterNews(meta, todayKey());
    this.stallBtn.classList.toggle('on', news.fresh || !!news.visitor);
    this.stallBtn.querySelector('b')!.textContent = news.visitor ? 'Trader' : news.fresh ? 'New!' : 'Shop';
    this.stallBtn.setAttribute('aria-label', news.visitor ? 'Hester’s shop: a trader visiting' : news.fresh ? 'Hester’s shop: new stock' : 'Hester’s shop');
    const order = fieldOrder(ALL_HEROES, owned, (k) => kindPower(meta, k));
    this.heroes = order.map((kind) => ({ kind, owned: owned.has(kind), spot: { x: 0, y: 0, fig: 0, row: 0, slot: 0 }, ready: owned.has(kind) && markReady(meta, kind), sheet: UNITS[kind].sheet }));
    // (each owned hero's plate is made again: its level or stars may have moved)
    this.plates.clear();
    this.canvas.setAttribute('aria-label', `The Hero Field: ${owned.size} of ${ALL_HEROES.length} heroes. Tap a hero for its card.`);
    this.lay();
    this.kick();
  }

  /** The field's size and the heroes' places, for the page's size now. */
  private lay(): void {
    if (!this.vw || !this.heroes.length) return;
    ({ w: this.w, h: this.h } = fieldSize(this.vw, this.vh));
    // (the title over the sky and the buttons' row at the foot, by their sizes in heroField.css: measured, they read 0 on a page not yet
    //  laid out)
    const spots = layField(this.heroes.length, this.w, this.h, Math.max(this.h * SKY_SHARE, HEAD_PX + 34), BAR_PX + 22);
    this.heroes.forEach((hero, i) => {
      hero.spot = spots[i];
      // (an owned hero in its look at its rank, once that sheet is loaded)
      if (hero.owned && this.meta) {
        const full = heroRank(this.meta, hero.kind);
        const look = lookSheet(hero.kind, full, gradeOfRank(full));
        hero.sheet = look;
      }
    });
    this.cam = this.cam ? clampCam(this.cam, this.vw, this.vh, this.w, this.h) : homeCam(this.vw, this.vh, this.w, this.h);
    this.dirty = true;
  }

  private fit(): void {
    const r = this.root.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const res = fieldRes(devicePixelRatio, saverOn());
    if (Math.round(r.width) === this.vw && Math.round(r.height) === this.vh && res === this.res) return;
    const was = this.vw;
    // (the plates and chevrons are made at the canvas's resolution: made again at a new one)
    if (res !== this.res) {
      this.plates.clear();
      this.chevrons.clear();
    }
    this.vw = Math.round(r.width);
    this.vh = Math.round(r.height);
    this.res = res;
    this.canvas.width = Math.round(this.vw * res);
    this.canvas.height = Math.round(this.vh * res);
    // (a new size: the camera opens centred again only the first time; after, it keeps its place)
    if (!was) this.cam = null;
    this.lay();
    this.kick();
  }

  /** The tools' look: the opening view, either end, or a camera of their own. */
  view(how: 'home' | 'left' | 'right' | Cam): void {
    if (!this.vw) return;
    const c = how === 'home' ? homeCam(this.vw, this.vh, this.w, this.h) : how === 'left' ? { x: 0, y: this.h / 2, s: this.cam?.s ?? 1 } : how === 'right' ? { x: this.w, y: this.h / 2, s: this.cam?.s ?? 1 } : how;
    this.cam = clampCam(c, this.vw, this.vh, this.w, this.h);
    this.kick();
  }
  /** For the tools: where a hero's feet are on the view, px, or null if it is not on the field. */
  heroOnScreen(kind: string): [number, number] | null {
    const h = this.heroes.find((x) => x.kind === kind);
    if (!h || !this.cam) return null;
    return [(h.spot.x - this.cam.x) * this.cam.s + this.vw / 2, (h.spot.y - this.cam.y) * this.cam.s + this.vh / 2];
  }
  camNow(): Cam | null {
    return this.cam ? { ...this.cam } : null;
  }

  start(): void {
    this.active = true;
    this.fit();
    this.kick();
  }
  stop(): void {
    this.active = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  /** Draw once now, at rest (the page is about to slide in or out). */
  paintOnce(): void {
    this.fit();
    if (this.cam) this.draw();
  }

  /** Something changed: draw again (and, unless motion is reduced, keep the loop going while the page shows). */
  private kick(): void {
    this.dirty = true;
    if (!this.active || this.raf || document.hidden) return;
    this.last = performance.now();
    this.gate.reset();
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  private loop(t: number): void {
    this.raf = 0;
    if (!this.active || document.hidden || !this.root.isConnected) return;
    // (with motion reduced the field moves only under a finger: drawn once a change, then the loop rests)
    const moving = !this.reduced || this.pointers.size > 0;
    if (moving || this.dirty) this.raf = requestAnimationFrame((n) => this.loop(n));
    if (!this.root.offsetParent) {
      this.last = t;
      return;
    }
    if (!this.gate.pass(t, fieldFps(this.pointers.size > 0, saverOn()))) return;
    this.now += Math.max(0, Math.min(100, t - this.last));
    this.last = t;
    if (!moving && !this.dirty) return;
    this.draw();
  }

  /* ------------------------------------------------------------ input */

  private local(e: { clientX: number; clientY: number }): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  private toWorld(x: number, y: number): [number, number] {
    const c = this.cam!;
    return [(x - this.vw / 2) / c.s + c.x, (y - this.vh / 2) / c.s + c.y];
  }
  private down(e: PointerEvent): void {
    if (!this.cam) return;
    this.canvas.setPointerCapture?.(e.pointerId);
    this.pointers.set(e.pointerId, { x: this.local(e)[0], y: this.local(e)[1] });
    this.restart();
    this.kick();
  }
  private restart(): void {
    const ps = [...this.pointers.values()];
    if (!ps.length) return;
    const mid: [number, number] = [ps.reduce((a, p) => a + p.x, 0) / ps.length, ps.reduce((a, p) => a + p.y, 0) / ps.length];
    const dist = ps.length > 1 ? Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) : 0;
    this.gesture = { moved: this.gesture?.moved ?? false, x: mid[0], y: mid[1], cam: { ...this.cam! }, dist, mid };
  }
  private move(e: PointerEvent): void {
    if (!this.pointers.has(e.pointerId) || !this.gesture || !this.cam) return;
    const [x, y] = this.local(e);
    this.pointers.set(e.pointerId, { x, y });
    const ps = [...this.pointers.values()];
    const g = this.gesture;
    const mid: [number, number] = [ps.reduce((a, p) => a + p.x, 0) / ps.length, ps.reduce((a, p) => a + p.y, 0) / ps.length];
    if (Math.hypot(mid[0] - g.x, mid[1] - g.y) > 6) g.moved = true;
    let s = g.cam.s;
    if (ps.length > 1 && g.dist > 0) {
      s = g.cam.s * (Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) / g.dist);
      g.moved = true;
    }
    // (the world point under the gesture's start stays under the fingers)
    const wx = (g.mid[0] - this.vw / 2) / g.cam.s + g.cam.x;
    const wy = (g.mid[1] - this.vh / 2) / g.cam.s + g.cam.y;
    this.cam = clampCam({ x: wx - (mid[0] - this.vw / 2) / s, y: wy - (mid[1] - this.vh / 2) / s, s }, this.vw, this.vh, this.w, this.h);
    this.dirty = true;
  }
  private up(e: PointerEvent, cancelled = false): void {
    if (!this.pointers.has(e.pointerId)) return;
    const [x, y] = this.local(e);
    this.pointers.delete(e.pointerId);
    const g = this.gesture;
    if (!this.pointers.size) {
      this.gesture = null;
      if (g && !g.moved && !cancelled) this.tap(x, y);
    } else this.restart();
    this.kick();
  }
  private wheel(e: WheelEvent): void {
    if (!this.cam) return;
    e.preventDefault();
    const [x, y] = this.local(e);
    const [wx, wy] = this.toWorld(x, y);
    // (a sideways wheel or a trackpad's swipe pans; an upright wheel zooms about the pointer)
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      this.cam = clampCam({ ...this.cam, x: this.cam.x + e.deltaX / this.cam.s }, this.vw, this.vh, this.w, this.h);
    } else {
      const s = this.cam.s * Math.exp(-e.deltaY / 400);
      this.cam = clampCam({ x: wx - (x - this.vw / 2) / s, y: wy - (y - this.vh / 2) / s, s }, this.vw, this.vh, this.w, this.h);
    }
    this.kick();
  }
  private tap(x: number, y: number): void {
    const p = this.toWorld(x, y);
    const s = this.cam!.s;
    const chev = this.heroes.find((h) => h.ready && tapChevron(p, s, h.spot));
    if (chev) return this.hooks.onRise(chev.kind);
    const i = tapHero(p, s, this.heroes.map((h) => h.spot));
    if (i < 0) return;
    const hero = this.heroes[i];
    if (hero.owned) this.hooks.onPick(hero.kind);
    else this.openLocked(hero.kind);
  }

  /** A silhouette's card: how the hero joins (its shards, or its tale), a standard ornate card. */
  private openLocked(kind: string): void {
    const m = this.meta;
    if (!m) return;
    const lock = lockInfo(m, kind);
    if (!lock) return;
    const menu = ornateMenu({ id: 'hfLocked', eyebrow: 'The Hero Field', title: lock.named ? heroName(kind) : 'A hero not yet met', sub: lock.short, asked: true });
    const well = menuWell(menu.body);
    well.append(el('p', 'hfLockLine', `${lock.line}.`));
    if (lock.need > 0 && lock.now > 0) {
      const bar = el('div', 'hfLockBar');
      const fill = el('i');
      fill.style.width = `${Math.round((100 * lock.now) / lock.need)}%`;
      bar.append(fill);
      well.append(bar);
    }
    menuNote(menu.body, lock.named || lock.need ? 'Every hero is as strong as any other: collect the ones you like.' : 'Its tale is told in Gwen’s tavern, on the war table’s quest notes, once you are ready for it.');
    const recruit = lock.need > 0 && this.hooks.onRecruit;
    menuFoot(menu, {
      back: { word: 'close' },
      ...(recruit ? { primary: { label: 'To the Recruit tab', onClick: () => { menu.close(); this.hooks.onRecruit!(); } } } : {}),
    });
  }

  /* ------------------------------------------------------------ drawing */

  private draw(): void {
    const cam = this.cam;
    if (!cam || !this.vw) return;
    this.dirty = false;
    this.frames++;
    const g = this.g;
    const res = this.res;
    const t = this.reduced ? 0 : this.now;
    this.paintPlain();
    const vx0 = cam.x - this.vw / 2 / cam.s;
    const vy0 = cam.y - this.vh / 2 / cam.s;
    const vwW = this.vw / cam.s;
    const vhW = this.vh / cam.s;
    // (the plain's slow life (its shafts of light, its mist, its runes) is laid on a copy of the plain a stripe a frame; each frame copies
    //  the view of it. A finger moving the field copies only, so a drag costs a blit and the heroes)
    this.layBack(t);
    // (the plain moved to the camera by the compositor: only when the camera moved)
    const bc = `${cam.x.toFixed(2)},${cam.y.toFixed(2)},${cam.s.toFixed(4)}`;
    if (bc !== this.backCam) {
      this.backCam = bc;
      const br = this.bgRes();
      this.back.style.transform = `translate(${this.vw / 2 - cam.x * cam.s}px, ${this.vh / 2 - cam.y * cam.s}px) scale(${cam.s / br})`;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const k = res * cam.s;
    g.setTransform(k, 0, 0, k, res * (this.vw / 2 - cam.x * cam.s), res * (this.vh / 2 - cam.y * cam.s));
    this.drawMotes(t, vx0, vy0, vwW, vhW);
    // (the heroes on the screen, back to front; the rest are not drawn at all)
    let made = 0;
    let n = 0;
    const seen = this.heroes.filter((h) => onScreen(h.spot, cam, this.vw, this.vh));
    seen.sort((a, b) => a.spot.y - b.spot.y || a.spot.x - b.spot.x);
    const want: string[] = [];
    for (const hero of seen) {
      // (a look not loaded yet is asked for, and the hero's own sheet stands in meanwhile)
      let info = sheetInfo(hero.sheet);
      if (!info) {
        want.push(hero.sheet);
        info = sheetInfo(UNITS[hero.kind].sheet);
        if (!info) continue;
      }
      const sp = hero.spot;
      // (a soft shadow at its feet)
      g.globalAlpha = hero.owned ? 0.75 : 1;
      g.drawImage(this.sprites().shadow, sp.x - sp.fig * 0.32, sp.y - sp.fig * 0.09, sp.fig * 0.64, sp.fig * 0.18);
      g.globalAlpha = 1;
      const scale = sp.fig / info.figure;
      const dw = info.w * scale;
      const dh = info.h * scale;
      // (each faces the middle of the field)
      const mirror = (sp.x > this.w / 2) === info.facesRight;
      g.save();
      g.translate(sp.x, sp.y + sp.fig * 0.04);
      if (mirror) g.scale(-1, 1);
      g.imageSmoothingEnabled = false;
      if (hero.owned) {
        const idle = Math.max(0, info.rows.indexOf('idle'));
        const count = info.counts.idle ?? 1;
        const f = idleFrame(t, count, this.heroes.indexOf(hero), this.reduced);
        g.drawImage(info.img, f * info.w, idle * info.h, info.w, info.h, -dw / 2, -dh, dw, dh);
      } else {
        let sil = this.silhouettes.get(hero.kind);
        if (!sil && made < MAKE_PER_FRAME) {
          sil = bake(this.silhouettes, hero.kind, silhouetteOf(info));
          made++;
        }
        if (sil) {
          // (the silhouette has a pixel of rim each side: drawn a pixel bigger)
          const px = scale;
          g.drawImage(sil, -dw / 2 - px * 2, -dh - px * 2, dw + px * 4, dh + px * 4);
        } else this.dirty = true;
      }
      g.restore();
      n++;
    }
    this.drawn = n;
    // (the plates and chevrons, at the screen's own size so the words stay crisp at any zoom)
    g.setTransform(res, 0, 0, res, 0, 0);
    for (const hero of seen) {
      if (!hero.owned || !this.meta) continue;
      const sp = hero.spot;
      const sx = (sp.x - cam.x) * cam.s + this.vw / 2;
      const sy = (sp.y - cam.y) * cam.s + this.vh / 2;
      const pw = plateWidth(sp.slot, cam.s);
      const key = `${hero.kind}@${pw}`;
      let plate = this.plates.get(key);
      if (!plate && made < MAKE_PER_FRAME) {
        plate = bake(this.plates, key, this.plateOf(hero.kind, pw));
        made++;
      }
      if (plate) g.drawImage(plate, Math.round(sx - pw / 2), Math.round(sy + 1), pw, PLATE_H);
      else this.dirty = true;
      if (hero.ready) {
        const [cx, cy] = chevronAt(sp);
        const bob = this.reduced ? 0 : Math.sin(t / 300 + sp.x) * 1.5;
        const r = Math.round(Math.max(6, Math.min(10, sp.fig * cam.s * 0.11)));
        const chev = this.chevron(r);
        g.drawImage(chev, (cx - cam.x) * cam.s + this.vw / 2 - r - 4, (cy - cam.y) * cam.s + this.vh / 2 + bob - r - 4, 2 * r + 8, 2 * r + 8);
      }
    }
    // (sheets not loaded yet (a look at a new rank), asked for once as they come into view)
    const ask = want.filter((s) => !this.asked.has(s));
    if (ask.length) {
      for (const s of ask) this.asked.add(s);
      const kinds = this.heroes.filter((h) => ask.includes(h.sheet)).map((h) => h.kind);
      void Promise.all([loadSomeSheets(ask), loadAwakenedSheets(kinds)]).then(() => {
        this.lay();
        this.kick();
      });
    }
  }

  /** The plain's still picture, drawn once at the field's size: a stand-in in code until the painting lands. */
  private paintPlain(): void {
    const res = this.bgRes();
    const key = `${this.w}x${this.h}@${res}${this.painting ? ':painted' : ''}`;
    if (this.plain && this.plainKey === key) return;
    const c = (this.plain ??= canvasOf(1, 1));
    c.width = Math.round(this.w * res);
    c.height = Math.round(this.h * res);
    const g = c.getContext('2d')!;
    g.setTransform(res, 0, 0, res, 0, 0);
    if (this.painting) {
      const f = this.artFit();
      g.imageSmoothingQuality = 'high';
      g.drawImage(this.painting, f.x, f.y, f.w, f.h);
    } else paintPlain(g, this.w, this.h);
    this.plainKey = key;
  }

  /** Where the painting lies on the field (world px). */
  private artFit(): { x: number; y: number; w: number; h: number } {
    return paintingFit(this.w, this.h, FIELD_ART.w, FIELD_ART.h, FIELD_ART.horizon);
  }

  /** The plain's resolution: soft light and mist lose nothing drawn at a little over a pixel a CSS pixel and stretched, and the two
   *  canvases of the field's size cost a quarter of the memory they would at a phone's two. */
  private bgRes(): number {
    return Math.min(this.res, 1.25);
  }

  /** Keep the plain's life laid: the whole field at once when it is new (or the size changed), else one stripe of `STRIPES` a frame in
   *  turn, so the laying's cost is spread thin; none while a finger moves the field (the drag copies only), and none again once laid
   *  with motion reduced. */
  private layBack(t: number): void {
    const H = this.h;
    if (this.backKey !== this.plainKey) {
      for (let i = 0; i < STRIPES; i++) this.paintBack(t, (i * H) / STRIPES, ((i + 1) * H) / STRIPES);
      this.backKey = this.plainKey;
      this.stripe = 0;
      return;
    }
    if (this.reduced || this.pointers.size > 0) return;
    const i = this.stripe;
    this.paintBack(t, (i * H) / STRIPES, ((i + 1) * H) / STRIPES);
    this.stripe = (i + 1) % STRIPES;
  }

  /** Lay the plain's life on its copy, across the field between `y0` and `y1` (world px): three shafts of pale gold light from the upper
   *  left, breathing slowly; two banks of mist drifting, one each way; the runes floating over the grass, glowing in turn. */
  private paintBack(t: number, y0: number, y1: number): void {
    const W = this.w;
    const H = this.h;
    const res = this.bgRes();
    const back = this.back;
    if (back.width !== this.plain!.width || back.height !== this.plain!.height) {
      [back.width, back.height] = [this.plain!.width, this.plain!.height];
      back.style.width = `${back.width}px`;
      back.style.height = `${back.height}px`;
      this.backCam = '';
    }
    const g = (this.backG ??= back.getContext('2d')!);
    const x0 = 0;
    const x1 = W;
    // (whole device pixels, so two stripes meet without a seam)
    const py0 = Math.floor(y0 * res);
    const py1 = Math.min(back.height, Math.ceil(y1 * res));
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this.plain!, 0, py0, back.width, py1 - py0, 0, py0, back.width, py1 - py0);
    g.save();
    g.beginPath();
    g.rect(0, py0, back.width, py1 - py0);
    g.clip();
    g.setTransform(res, 0, 0, res, 0, 0);
    const sp = this.sprites();
    const horizon = H * SKY_SHARE;
    // (ALIVE: on the painting, its own shafts in the upper left breathe, the stars of its rune ring glow in turn and its far stones
    //  glint; on the stand-in, three shafts across the field and runes scattered over the grass)
    const art = this.painting ? this.artFit() : null;
    const shafts = art ? FIELD_ART.shafts.map(([sx]) => art.x + sx * art.w) : [0, 1, 2].map((i) => W * (0.12 + i * 0.33));
    shafts.forEach((x, i) => {
      if (x + H * 0.7 < x0 || x - 40 > x1) return;
      g.globalAlpha = Math.max(0, Math.min(1, (art ? 0.45 : 0.65) + 0.35 * Math.sin(t / 2600 + i * 2.1)));
      if (art) g.drawImage(sp.shaft, x - 30, 0, H * 0.4 + 100, H * 0.62);
      else g.drawImage(sp.shaft, x - 40, 0, H * 0.55 + 140, H);
    });
    for (let i = 0; i < 2; i++) {
      const y = horizon + (H - horizon) * (0.25 + i * 0.45);
      if (y + 50 < y0 || y - 50 > y1) continue;
      const drift = this.reduced ? 0 : (((t / 1000) * (i ? -6 : 4)) % W + W) % W;
      g.globalAlpha = i ? 1 : 0.8;
      // (the bank is two field-widths of mist, drawn twice so it wraps)
      for (const off of [drift - W, drift]) g.drawImage(sp.mist, off, y - 50, W, 100);
    }
    if (art) {
      FIELD_ART.runes.forEach(([rx, ry], i) => {
        const x = art.x + rx * art.w;
        const y = art.y + ry * art.h;
        if (y < y0 - 40 || y > y1 + 40) return;
        const big = i === FIELD_ART.bigRune ? 1.6 : 1;
        // (each star in its turn round the ring, a slow wave of light passing round it)
        g.globalAlpha = this.reduced ? 0.55 : 0.3 + 0.6 * Math.max(0, Math.sin(t / 900 - (i / FIELD_ART.runes.length) * Math.PI * 2));
        const size = 44 * big;
        g.drawImage(sp.star, x - size / 2, y - size / 2, size, size);
      });
      FIELD_ART.stones.forEach(([rx, ry], i) => {
        const x = art.x + rx * art.w;
        const y = art.y + ry * art.h;
        if (y < y0 - 30 || y > y1 + 30) return;
        const tw = this.reduced ? 0.4 : Math.max(0, Math.sin(t / 700 + i * 2.3)) ** 3;
        g.globalAlpha = tw;
        g.drawImage(sp.star, x - 12, y - 12, 24, 24);
      });
    }
    for (const r of art ? [] : this.runes) {
      const x = r.x * W;
      const y = r.y * H + (this.reduced ? 0 : Math.sin(t / 1700 + r.ph) * 3);
      if (x < x0 - 30 || x > x1 + 30 || y < y0 - 30 || y > y1 + 30) continue;
      g.globalAlpha = this.reduced ? 0.6 : 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t / 1300 + r.ph));
      const size = (7 + (y / H) * 5) * 3.2;
      g.drawImage(sp.runes[r.k % sp.runes.length], x - size / 2, y - size / 2, size, size);
    }
    g.restore();
    this.backDraws++;
  }

  /** The motes, rising and swaying over the plain and twinkling, fading as they near the sky. Still with motion reduced. */
  private drawMotes(t: number, vx0: number, vy0: number, vw: number, vh: number): void {
    const g = this.g;
    const W = this.w;
    const H = this.h;
    const horizon = H * SKY_SHARE;
    const dot = this.sprites().mote;
    for (const m of this.motes) {
      const rise = this.reduced ? 0 : (t / 1000) * 9 * m.sp;
      const y = horizon + ((((m.y * (H - horizon) - rise) % (H - horizon)) + (H - horizon)) % (H - horizon));
      const x = m.x * W + (this.reduced ? 0 : Math.sin(t / 1500 + m.ph) * 8);
      if (x < vx0 - 10 || x > vx0 + vw + 10 || y < vy0 - 10 || y > vy0 + vh + 10) continue;
      const fade = Math.min(1, (y - horizon) / 80);
      const tw = this.reduced ? 0.7 : 0.5 + 0.5 * Math.sin(t / 400 + m.ph * 3);
      g.globalAlpha = fade * tw;
      const r = m.r * 2.4;
      g.drawImage(dot, x - r, y - r, r * 2, r * 2);
    }
    g.globalAlpha = 1;
  }

  /** The small pictures the plain's life is drawn with, made once: a mote, a shaft of light, a bank of mist, the six runes, a shadow. */
  private kit: { mote: Pic; shaft: Pic; mist: Pic; runes: Pic[]; shadow: Pic; star: Pic } | null = null;
  private sprites(): NonNullable<HeroField['kit']> {
    if (this.kit) return this.kit;
    const mote = canvasOf(24, 24);
    {
      const g = mote.getContext('2d')!;
      const r = g.createRadialGradient(12, 12, 0, 12, 12, 12);
      r.addColorStop(0, 'rgba(255,255,240,1)');
      r.addColorStop(0.25, 'rgba(230,245,255,.85)');
      r.addColorStop(0.6, 'rgba(190,225,255,.25)');
      r.addColorStop(1, 'rgba(190,225,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 24, 24);
    }
    // (a shaft, drawn small and stretched: soft-edged, pale gold, fading to nothing at its foot)
    const shaft = canvasOf(64, 128);
    {
      const g = shaft.getContext('2d')!;
      const grad = g.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, 'rgba(255,226,160,.3)');
      grad.addColorStop(0.6, 'rgba(255,226,160,.14)');
      grad.addColorStop(1, 'rgba(255,226,160,0)');
      g.fillStyle = grad;
      g.filter = 'blur(2px)';
      g.beginPath();
      g.moveTo(4, 0);
      g.lineTo(18, 0);
      g.lineTo(62, 128);
      g.lineTo(36, 128);
      g.closePath();
      g.fill();
    }
    const mist = canvasOf(512, 64);
    {
      const g = mist.getContext('2d')!;
      for (let k = 0; k < 2; k++) {
        const grad = g.createLinearGradient(0, 0, 0, 64);
        grad.addColorStop(0, 'rgba(200,220,255,0)');
        grad.addColorStop(0.5, 'rgba(200,220,255,.09)');
        grad.addColorStop(1, 'rgba(200,220,255,0)');
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(0, 64);
        // (a wavy top, whole waves across so the bank wraps without a seam)
        for (let x = 0; x <= 512; x += 8) g.lineTo(x, 22 + k * 6 + Math.sin((x / 512) * Math.PI * 2 * (3 + k)) * 8);
        g.lineTo(512, 64);
        g.closePath();
        g.fill();
      }
    }
    const runes = Array.from({ length: 6 }, (_, k) => {
      const c = canvasOf(48, 48);
      drawRune(c.getContext('2d')!, 24, 24, 13, k, 1);
      return c;
    });
    const shadow = canvasOf(64, 18);
    {
      const g = shadow.getContext('2d')!;
      const r = g.createRadialGradient(32, 9, 2, 32, 9, 32);
      r.addColorStop(0, 'rgba(8,12,28,.6)');
      r.addColorStop(0.7, 'rgba(8,12,28,.35)');
      r.addColorStop(1, 'rgba(8,12,28,0)');
      g.fillStyle = r;
      g.setTransform(1, 0, 0, 18 / 64, 0, 0);
      g.beginPath();
      g.arc(32, 32, 32, 0, Math.PI * 2);
      g.fill();
    }
    // (a star's glow, for the painted ring's stars and the stones' glints: a soft cyan-gold bloom with a four-pointed flare)
    const star = canvasOf(64, 64);
    {
      const g = star.getContext('2d')!;
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,250,220,.95)');
      r.addColorStop(0.2, 'rgba(190,240,255,.55)');
      r.addColorStop(0.55, 'rgba(150,220,255,.14)');
      r.addColorStop(1, 'rgba(150,220,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = 'rgba(255,240,200,.7)';
      for (const [a, b] of [[30, 2], [2, 30]]) {
        g.beginPath();
        g.ellipse(32, 32, a, b, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    const kit: NonNullable<HeroField['kit']> = (this.kit = { mote, shaft, mist, runes, shadow, star });
    // (each as a bitmap once it is ready: drawn far faster than a small canvas, which the page sends to the graphics card again each time)
    const sprites = new Map<string, Pic>();
    for (const name of ['mote', 'shaft', 'mist', 'shadow', 'star'] as const) {
      bake(sprites, name, kit[name] as HTMLCanvasElement, (b) => (kit[name] = b));
    }
    runes.forEach((c, i) => bake(sprites, `rune${i}`, c, (b) => (kit.runes[i] = b)));
    return kit;
  }

  /** The gold chevron at a size (screen px across its ring), made once a size. */
  private chevrons = new Map<number, Pic>();
  private chevron(r: number): Pic {
    let c = this.chevrons.get(r);
    if (!c) {
      const made = canvasOf(Math.round((2 * r + 8) * this.res), Math.round((2 * r + 8) * this.res));
      const g = made.getContext('2d')!;
      g.setTransform(this.res, 0, 0, this.res, 0, 0);
      drawChevron(g, r + 4, r + 4, r);
      c = bake(this.chevrons, r, made);
    }
    return c;
  }

  /** An owned hero's plate: its name, its level and its stars, on a dark plate with a brass rim (CSS px times `res`). */
  private plateOf(kind: string, PLATE_W: number): HTMLCanvasElement {
    const m = this.meta!;
    const c = canvasOf(Math.round(PLATE_W * this.res), Math.round(PLATE_H * this.res));
    const g = c.getContext('2d')!;
    g.setTransform(this.res, 0, 0, this.res, 0, 0);
    g.fillStyle = 'rgba(14,24,30,.82)';
    g.strokeStyle = 'rgba(200,168,100,.9)';
    g.lineWidth = 1;
    g.beginPath();
    g.roundRect?.(0.5, 0.5, PLATE_W - 1, PLATE_H - 1, 4);
    g.fill();
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#ffebbc';
    let size = 9.5;
    const name = heroName(kind);
    g.font = `600 ${size}px Georgia, serif`;
    while (size > 7.5 && g.measureText(name).width > PLATE_W - 6) g.font = `600 ${(size -= 0.5)}px Georgia, serif`;
    g.fillText(fitText(g, name, PLATE_W - 6), PLATE_W / 2, 6.5);
    const lv = `Lv ${levelOfKind(m, kind)}`;
    const rank = Math.min(takenRank(m, kind), MAX_RANK);
    g.font = '8.5px Georgia, serif';
    const lw = g.measureText(lv).width;
    const sw = rank * 7;
    const x0 = PLATE_W / 2 - (lw + (rank ? 3 + sw : 0)) / 2;
    g.textAlign = 'left';
    g.fillStyle = '#cfe2ff';
    g.fillText(lv, x0, 15);
    for (let i = 0; i < rank; i++) star(g, x0 + lw + 6.5 + i * 7, 14.5, 3.2, '#ffd36a');
    return c;
  }
}

/** A picture the field draws: a canvas, or the bitmap it is turned into once ready. */
type Pic = HTMLCanvasElement | ImageBitmap;

/** Keep a canvas just made in `map` under `key`, and swap in its bitmap once the browser has made it (a bitmap is drawn far faster than a
 *  small canvas, which the page hands to the graphics card again at each draw). Returns the canvas, to draw meanwhile. */
function bake<K>(map: Map<K, Pic>, key: K, c: HTMLCanvasElement, done?: (b: ImageBitmap) => void): HTMLCanvasElement {
  map.set(key, c);
  if (typeof createImageBitmap === 'function')
    void createImageBitmap(c).then(
      (b) => {
        // (only if it is still the one kept: the plates are made again as the save changes)
        if (map.get(key) === c) map.set(key, b);
        done?.(b);
      },
      () => {},
    );
  return c;
}

/** A silhouette of a sheet's first idle frame: tinted near black, with a faint pale rim (a pixel each side, so drawn a little bigger). */
function silhouetteOf(info: NonNullable<ReturnType<typeof sheetInfo>>): HTMLCanvasElement {
  const pad = 2;
  const c = canvasOf(info.w + pad * 2, info.h + pad * 2);
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  const idle = Math.max(0, info.rows.indexOf('idle'));
  // (the rim: the frame drawn round its own place, in a cold pale blue)
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) g.drawImage(info.img, 0, idle * info.h, info.w, info.h, pad + dx, pad + dy, info.w, info.h);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = 'rgba(150,190,255,.55)';
  g.fillRect(0, 0, c.width, c.height);
  // (the body itself, near black, over the rim)
  const body = canvasOf(info.w, info.h);
  const bg = body.getContext('2d')!;
  bg.imageSmoothingEnabled = false;
  bg.drawImage(info.img, 0, idle * info.h, info.w, info.h, 0, 0, info.w, info.h);
  bg.globalCompositeOperation = 'source-in';
  bg.fillStyle = '#0b0d16';
  bg.fillRect(0, 0, info.w, info.h);
  g.globalCompositeOperation = 'source-over';
  g.drawImage(body, pad, pad);
  return c;
}

/** The plain's still picture (the stand-in): a deep indigo dusk over a misty silver-blue meadow, a gold glow on the horizon, far
 *  standing stones and arches at either side. */
export function paintPlain(g: CanvasRenderingContext2D, W: number, H: number): void {
  const horizon = H * SKY_SHARE;
  const sky = g.createLinearGradient(0, 0, 0, horizon + 20);
  sky.addColorStop(0, '#120b2a');
  sky.addColorStop(0.55, '#2b2156');
  sky.addColorStop(1, '#6b5a8e');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, horizon + 20);
  // (the gold glow low in the middle of the sky)
  const sun = g.createRadialGradient(W / 2, horizon, 10, W / 2, horizon, W * 0.45);
  sun.addColorStop(0, 'rgba(255,220,150,.75)');
  sun.addColorStop(0.3, 'rgba(240,180,140,.28)');
  sun.addColorStop(1, 'rgba(240,180,140,0)');
  g.fillStyle = sun;
  g.fillRect(0, 0, W, horizon + 40);
  // (faint stars)
  for (let i = 0; i < 60; i++) {
    const x = ((i * 977) % 1000) / 1000 * W;
    const y = ((i * 613) % 1000) / 1000 * horizon * 0.8;
    g.fillStyle = `rgba(230,235,255,${0.25 + ((i * 37) % 10) / 25})`;
    g.fillRect(x, y, 1.2, 1.2);
  }
  // (the far hills, in layers fading into the haze)
  const hills = (base: number, amp: number, col: string, seed: number) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, base + Math.sin(x / (90 + seed * 20) + seed) * amp + Math.sin(x / 37 + seed * 3) * amp * 0.3);
    g.lineTo(W, H);
    g.closePath();
    g.fill();
  };
  hills(horizon - 8, 10, '#3c3a6e', 1);
  // (standing stones and broken arches on the far left and right)
  g.fillStyle = '#2a2850';
  const stone = (x: number, w: number, hgt: number) => g.fillRect(x, horizon - hgt, w, hgt + 6);
  for (const [x, w, hgt] of [[0.04, 7, 26], [0.07, 9, 34], [0.1, 6, 22], [0.88, 8, 30], [0.92, 10, 38], [0.95, 6, 24]] as const) stone(x * W, w, hgt);
  for (const ax of [0.15, 0.82]) {
    g.beginPath();
    g.moveTo(ax * W - 18, horizon + 4);
    g.lineTo(ax * W - 18, horizon - 26);
    g.arc(ax * W, horizon - 26, 18, Math.PI, 0);
    g.lineTo(ax * W + 18, horizon + 4);
    g.lineTo(ax * W + 11, horizon + 4);
    g.lineTo(ax * W + 11, horizon - 26);
    g.arc(ax * W, horizon - 26, 11, 0, Math.PI, true);
    g.lineTo(ax * W - 11, horizon + 4);
    g.closePath();
    g.fill();
  }
  hills(horizon + 4, 6, '#4a5a8a', 2);
  // (the meadow: silver-blue, lighter in the middle distance, darker at the front)
  const meadow = g.createLinearGradient(0, horizon, 0, H);
  meadow.addColorStop(0, '#5f74a6');
  meadow.addColorStop(0.25, '#465e8c');
  meadow.addColorStop(0.7, '#2c3f66');
  meadow.addColorStop(1, '#1a2744');
  g.fillStyle = meadow;
  g.fillRect(0, horizon + 10, W, H - horizon - 10);
  // (the haze where the meadow meets the sky)
  const haze = g.createLinearGradient(0, horizon - 30, 0, horizon + 60);
  haze.addColorStop(0, 'rgba(200,210,255,0)');
  haze.addColorStop(0.5, 'rgba(210,215,250,.45)');
  haze.addColorStop(1, 'rgba(200,210,255,0)');
  g.fillStyle = haze;
  g.fillRect(0, horizon - 30, W, 90);
  // (soft light pools on the grass, and tufts of pale grass)
  for (let i = 0; i < 9; i++) {
    const x = ((i * 431 + 120) % 1000) / 1000 * W;
    const y = horizon + 40 + ((i * 271) % 1000) / 1000 * (H - horizon - 60);
    const pool = g.createRadialGradient(x, y, 4, x, y, 120);
    pool.addColorStop(0, 'rgba(170,200,255,.14)');
    pool.addColorStop(1, 'rgba(170,200,255,0)');
    g.fillStyle = pool;
    g.beginPath();
    g.ellipse(x, y, 160, 50, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(190,215,255,.16)';
  g.lineWidth = 1;
  for (let i = 0; i < 520; i++) {
    const x = ((i * 7919) % 10000) / 10000 * W;
    const y = horizon + 20 + ((i * 104729) % 10000) / 10000 * (H - horizon - 20);
    const l = 3 + (y / H) * 6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + ((i % 3) - 1) * 1.5, y - l);
    g.stroke();
  }
  // (a vignette, darker at the field's far ends and its foot)
  const vig = g.createLinearGradient(0, 0, W, 0);
  vig.addColorStop(0, 'rgba(8,6,20,.45)');
  vig.addColorStop(0.12, 'rgba(8,6,20,0)');
  vig.addColorStop(0.88, 'rgba(8,6,20,0)');
  vig.addColorStop(1, 'rgba(8,6,20,.45)');
  g.fillStyle = vig;
  g.fillRect(0, 0, W, H);
}

/** A faint rune: an abstract carved mark of a few strokes, glowing cyan-gold. */
function drawRune(g: CanvasRenderingContext2D, x: number, y: number, r: number, k: number, glow: number): void {
  g.save();
  g.translate(x, y);
  g.strokeStyle = `rgba(170,240,255,${glow})`;
  g.shadowColor = 'rgba(160,230,255,.9)';
  g.shadowBlur = 6;
  g.lineWidth = 1.2;
  g.beginPath();
  const shapes: (() => void)[] = [
    () => { g.moveTo(0, -r); g.lineTo(0, r); g.moveTo(0, -r * 0.3); g.lineTo(r * 0.6, -r * 0.8); },
    () => { g.moveTo(-r * 0.6, r); g.lineTo(0, -r); g.lineTo(r * 0.6, r); g.moveTo(-r * 0.3, r * 0.2); g.lineTo(r * 0.3, r * 0.2); },
    () => { g.arc(0, 0, r * 0.7, 0, Math.PI * 2); g.moveTo(0, -r); g.lineTo(0, r); },
    () => { g.moveTo(-r * 0.6, -r); g.lineTo(r * 0.6, r); g.moveTo(r * 0.6, -r); g.lineTo(-r * 0.6, r); },
    () => { g.moveTo(-r * 0.5, -r); g.lineTo(r * 0.5, 0); g.lineTo(-r * 0.5, r); },
    () => { g.moveTo(0, -r); g.lineTo(0, r); g.moveTo(-r * 0.6, -r * 0.4); g.lineTo(r * 0.6, -r * 0.4); g.moveTo(-r * 0.6, r * 0.3); g.lineTo(r * 0.6, r * 0.3); },
  ];
  shapes[k % shapes.length]();
  g.stroke();
  g.restore();
}

/** The gold chevron over a hero with a step ready (screen px). */
function drawChevron(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.save();
  g.fillStyle = 'rgba(20,14,6,.75)';
  g.beginPath();
  g.arc(x, y, r + 3, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#ffd36a';
  g.lineWidth = 3;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(x - r * 0.6, y + r * 0.25);
  g.lineTo(x, y - r * 0.4);
  g.lineTo(x + r * 0.6, y + r * 0.25);
  g.stroke();
  g.restore();
}

/** A five-pointed star, filled. */
function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  g.beginPath();
  for (let n = 0; n < 10; n++) {
    const a = -Math.PI / 2 + (n * Math.PI) / 5;
    const d = n % 2 ? r * 0.45 : r;
    if (n) g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    else g.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}

/** A word cut with an ellipsis to fit a width. */
function fitText(g: CanvasRenderingContext2D, s: string, w: number): string {
  if (g.measureText(s).width <= w) return s;
  let t = s;
  while (t.length > 1 && g.measureText(`${t}…`).width > w) t = t.slice(0, -1);
  return `${t}…`;
}
