// HERO-WINDOWS (docs/notes/hero-windows.md): the Heroes tab as the keep's chapel. The owner: "I like the stained glass look. That keeps the themes
// we've been building in." Every hero is a stained-glass window, three across on pages that follow the finger; a hero still to answer is a
// dark, leaded window with only the shape, its pleas on the sill and a raven perched there; a secret hero is "???". A tap brings the window up
// at the page's full height with the hero's name, numbers and next step, and a swipe goes to the next hero. A hero who has answered has its
// window lit, once, the next time the page is seen (what was last shown is kept under `ARRIVALS_KEY`); a rank taken brightens its window.
//
// Cheap on a phone: a window is drawn as glass once (`render/glassGl.ts`), apart from the page's thread (`glassWorker.ts`), the page in view first and only its neighbours
// after; at rest only one small canvas moves over the pages (light, motes, candles, ravens), 30 frames a second, none with motion reduced
// or the page hidden. Left alone for a while, the page lets its pictures go. Looks only: it reads the meta and changes nothing.

import { MAX_RANK, RANK_SHARDS, takenRank, type Meta } from './sim/meta';
import { awakenedOf } from './sim/awaken';
import { ALL_HEROES } from './sim/units';
import { heroEpithet, heroName } from './sim/heroNames';
import { levelOfKind } from './sim/levels';
import { heroFigures, kindPower } from './sim/power';
import { markReady, talentPointsReady, upgradeOf, upgradeReady } from './sim/upgradesReady';
import { classOf } from './sim/armyWeakness';
import { traitById } from './sim/traits';
import { TREES } from './sim/talents';
import { count } from './sim/numWords';
import { isSecret } from './sim/secretHeroes';
import { isMythic } from './sim/mythicRules';
import { faceBox, faceUrl } from './heroFaceRules';
import { WINDOW_DATA } from './heroWindowsData';
import {
  ARCH, ARCH_OFF, BRIGHTEN_MS, COLS, HEAD_PX, HOLE, LIGHT, PIPS_PX, SORTS, SORT_WORDS, cropOf, fillOrder, hash, lightAt, pageLay, panesOf, rankLook,
  rgbOf, tallScale, windowOrder, type PageLay, type RankLook, type WindowShow, type WindowSort,
} from './heroWindowRules';
import { candleFlame, glowOf, holePath, layBody, layWindow, type Pic } from './windowPaint';
import { GlassGl } from './render/glassGl';
import type { GlassAsk, GlassReply } from './glassWorker';
import { SwipePager } from './swipePager';
import { ARRIVALS_KEY, circling, horizonOrder, horizonWords, ravenArtToLoad, revealsDue, secretKind, type HorizonWords } from './heroHorizonRules';
import { lettersBlock } from './heroLettersView';
import { secretFigure } from './secretView';
import { classSigil } from './classSigil';
import { iconEl } from './sweepIcons';
import { upMark } from './rankUpList';
import { FrameGate, sceneFps, stageRes } from './coolRules';
import { saverOn } from './settings';
import { menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import { loadImage } from './render/loadImage';
import { mapTick, play } from './render/sound';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
};
const button = (cls: string, text: string, on: () => void): HTMLButtonElement => {
  const b = el('button', cls, text);
  b.type = 'button';
  b.addEventListener('click', on);
  return b;
};

/** What the page's taps lead to (the game's own screens). */
export interface WindowHooks {
  /** An owned hero's own page. */
  onPick(kind: string): void;
  /** Its next step: a Rank up or an Awakening, or its talents. */
  onRise(kind: string): void;
  /** Its talents. */
  onTalents(kind: string): void;
  /** The Rookery, where the ravens are sent. */
  onRecruit(): void;
}

/** One window on a page: its place on the page's canvas (canvas px), and what is drawn there. */
interface Cell {
  kind: string;
  tall: boolean;
  page: number;
  g: CanvasRenderingContext2D;
  /** The left top of the arch and its scale (canvas px an arch unit), and how much it is widened. */
  x: number;
  y: number;
  s: number;
  kx: number;
  /** What it should show and what it shows (`sigOf`), '' the bare stone. */
  want: string;
  shows: string;
}

/** A window as drawn: whole in its arch, and its light. */
interface Glass {
  body: HTMLCanvasElement | ImageBitmap;
  glow: HTMLCanvasElement | ImageBitmap;
}
/** What a window's drawing needs (`planOf`). */
type Plan = Omit<GlassAsk, 'sig' | 'gen' | 'arch'>;

/** The window being lit, or brightened. */
interface Play {
  what: 'light' | 'rise';
  kind: string;
  start: number;
  cell: Cell | null;
  before: HTMLCanvasElement | null;
  after: HTMLCanvasElement | null;
  order: Float32Array | null;
  rung: boolean;
}

/** How many windows' glass is kept (small ones, tall ones), so a page come back to is there at once. */
const KEEP = { small: 36, tall: 4 } as const;
/** How many paintings are fetched and decoded at a time. */
const ASK = 3;
/** The page left this long lets its pictures go; the glass's own canvas goes sooner, with nothing left to draw. */
const REST_MS = 12000;
const GL_REST_MS = 8000;
/** How long the drawing apart is waited for before the page draws its windows itself. */
const FAR_WAIT_MS = 15000;
const ARCH_URL = 'ui/hero-windows/arch.webp';
const MOTES = 22;

function readShown(): string[] | null {
  try {
    const v = localStorage.getItem(ARRIVALS_KEY);
    return v ? (JSON.parse(v) as string[]) : null;
  } catch {
    return null;
  }
}
function writeShown(kinds: readonly string[]): void {
  try {
    localStorage.setItem(ARRIVALS_KEY, JSON.stringify(kinds));
  } catch {
    // (no storage: a window may not be seen lit, or be lit again; nothing else is lost)
  }
}

/** A painting or its leading, decoded off the page's own thread where the browser can. */
async function decoded(url: string): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function' && typeof fetch === 'function') {
    try {
      const r = await fetch(url);
      if (r.ok) return await createImageBitmap(await r.blob());
    } catch {
      // (asked for the plain way below)
    }
  }
  return loadImage(url);
}
/** Keep what is drawn next inside a window's opening. */
function clipHole(g: CanvasRenderingContext2D, x: number, y: number, s: number, kx: number): void {
  const was = g.getTransform();
  g.translate(x, y);
  g.scale(kx, 1);
  g.beginPath();
  holePath(g, 0, 0, s, -1);
  g.setTransform(was);
  g.clip();
}
const letGo = (im: ImageBitmap | HTMLImageElement): void => void ('close' in im && im.close());

export class HeroWindows {
  readonly root = el('div', 'hwRoot');
  private meta: Meta | null = null;
  private show: WindowShow = 'all';
  private sort: WindowSort = 'strength';
  /** Every window in its order, and what the pages were last built from. */
  private list: string[] = [];
  private waiting: string[] = [];
  private built = '';
  private count = el('small', 'hwCount');
  private chips = el('div', 'hwChips');
  private pips = el('nav', 'hwPips');
  private body = el('div', 'hwBody');
  private life = el('canvas', 'hwLife');
  /** The shafts of light across the chapel: pieces of the page, only moved (drawn on the canvas they cost it most of its frame). */
  private shafts = [0, 1, 2].map(() => el('i', 'hwShaft'));
  private lg = this.life.getContext('2d')!;
  private tallBox = el('section', 'hwTall');
  private pages: SwipePager;
  private tall: SwipePager;
  private tallOn = false;
  private cells: Cell[] = [];
  private lay: PageLay | null = null;
  private vw = 0;
  private vh = 0;
  private res = 1;
  private lifeRes = 1;
  private arch: HTMLImageElement | null = null;
  private wall: HTMLImageElement | null = null;
  private raven: Pic | null = null;
  private ravenFly: Pic | null = null;
  private candle: Pic | null = null;
  private gl: GlassGl | null = null;
  private glLost = 0;
  private glRest = 0;
  private glass = new Map<string, Glass>();
  private last = new Map<string, string>();
  private asking = new Set<string>();
  private failed = new Map<string, number>();
  private ready: { sig: string; make: () => Glass | null }[] = [];
  /** The size the windows are asked for at, by count: an answer at another is let go. */
  private gen = 0;
  private bare: HTMLCanvasElement[] = [];
  /** The drawing apart from the page's thread; whether it has ever answered; and whether it cannot be had here. */
  private far: Worker | null = null;
  private farSaid = false;
  private farOff = false;
  private drawRaf = 0;
  /** Heroes who answered since the windows were last seen, their windows still dark; and heroes whose rank rose. */
  private due: string[] = [];
  private rose: string[] = [];
  private ranks: Map<string, number> | null = null;
  private play: Play | null = null;
  private active = false;
  private raf = 0;
  private gate = new FrameGate();
  private now = 0;
  private lastT = 0;
  private restAt = 0;
  private stirred = false;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** For the tools: frames of life drawn, and windows drawn as glass. */
  frames = 0;
  drawn = 0;

  constructor(private hooks: WindowHooks) {
    const head = el('header', 'hwHead');
    const title = el('div', 'hwTitle');
    title.append(el('h2', '', 'The Windows'), this.count);
    head.append(title, this.chips);
    const kick = () => this.kick();
    this.pages = new SwipePager('hwPages', { build: (i) => this.buildPage(i), drop: (i) => this.dropCells(false, i), turned: () => this.drawPips(), kick }, this.reduced);
    this.tall = new SwipePager('hwOnes', { build: (i) => this.buildOne(i), drop: (i) => this.dropCells(true, i), turned: () => mapTick(), kick }, this.reduced);
    this.life.setAttribute('aria-hidden', 'true');
    this.shafts.forEach((e) => e.setAttribute('aria-hidden', 'true'));
    const back = button('hwBack', '‹ Back', () => this.closeOne());
    this.tallBox.hidden = true;
    this.tallBox.append(this.tall.root, back);
    this.tallBox.addEventListener('omback', (e) => {
      e.preventDefault();
      this.closeOne();
    });
    this.pips.setAttribute('aria-label', 'Pages of windows');
    this.body.append(this.pages.root);
    this.root.append(head, this.body, this.pips, this.tallBox, ...this.shafts, this.life);
    // (a finger down while a window is being lit: it is lit at once)
    this.root.addEventListener('pointerdown', () => this.play?.what === 'light' && this.endPlay(true), true);
    this.root.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const p = this.tallOn ? this.tall : this.pages;
      p.go(p.at + (e.key === 'ArrowRight' ? 1 : -1));
    });
    document.addEventListener('visibilitychange', () => this.kick());
    const got = (set: (im: HTMLImageElement) => void) => (im: HTMLImageElement) => {
      set(im);
      this.relay();
    };
    void loadImage(ARCH_URL).then(got((im) => (this.arch = im)), () => {});
    void loadImage('ui/hero-windows/wall.webp').then(got((im) => (this.wall = im)), () => {});
    void decoded('ui/war-table/candle.webp').then((im) => (this.candle = im), () => {});
    const art = ravenArtToLoad(typeof __RAVEN_ART__ !== 'undefined' ? __RAVEN_ART__ : []);
    if (art.perch) void decoded(art.perch).then((im) => ((this.raven = im), this.kick()), () => {});
    if (art.fly) void decoded(art.fly).then((im) => (this.ravenFly = im), () => {});
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.fit()).observe(this.root);
  }

  /* ------------------------------------------------------------ what is shown */

  update(meta: Meta): void {
    this.meta = meta;
    const owned = ALL_HEROES.filter((k) => meta.unlocked.includes(k));
    this.waiting = horizonOrder(meta, ALL_HEROES);
    // (the windows to light: the heroes who answered since the page was last seen; on a first look what is shown is noted, and none is played.
    //  The Rookery shows the answer itself and never writes the list)
    const shown = readShown();
    if (!shown) writeShown(this.waiting);
    const due = revealsDue(shown, new Set(owned)).filter((k) => !this.due.includes(k) && this.play?.kind !== k);
    this.due.push(...due);
    // (the ranks taken since the page last looked: their windows brighten when they are next in sight)
    const ranks = new Map(owned.map((k) => [k, takenRank(meta, k) + awakenedOf(meta, k)]));
    if (this.ranks) for (const [k, n] of ranks) if ((this.ranks.get(k) ?? n) < n && !this.rose.includes(k)) this.rose.push(k);
    this.ranks = ranks;
    const rise = owned.filter((k) => upgradeReady(meta, k)).length;
    if ((this.show === 'rise' && !rise) || (this.show === 'wait' && !this.waiting.length)) this.show = 'all';
    this.list = windowOrder(owned, this.waiting, this.show, this.sort, {
      power: (k) => kindPower(meta, k), cls: (k) => traitById(classOf(k) ?? '')?.name ?? '', name: heroName, ready: (k) => upgradeReady(meta, k),
    });
    this.count.textContent = `${owned.length} of ${ALL_HEROES.length} heroes`;
    this.drawChips(rise);
    const sig = [this.show, this.sort, this.due.join(), ...this.list.map((k) => `${this.sigOf(k, false)} ${levelOfKind(meta, k)} ${markReady(meta, k)} ${this.lit(k) ? JSON.stringify(heroFigures(meta, k)) : horizonWords(meta, k).plate}`)].join('|');
    if (sig !== this.built) {
      this.built = sig;
      this.relay();
    }
    if (this.active) this.kick();
  }

  /** Whether a hero's window has light in it (owned, and not waiting to be lit). */
  private lit(kind: string): boolean {
    return !!this.meta?.unlocked.includes(kind) && !this.due.includes(kind) && !(this.play?.what === 'light' && this.play.kind === kind);
  }
  private lookOf(kind: string): RankLook {
    const m = this.meta!;
    return m.unlocked.includes(kind) ? rankLook(takenRank(m, kind), awakenedOf(m, kind)) : rankLook(0, 0);
  }
  /** What a window shows, in a word: its hero, its size, its painting, its rank, or that it is dark. */
  private sigOf(kind: string, tall: boolean, lit = this.lit(kind)): string {
    const m = this.meta!;
    return `${kind}${tall ? ':tall' : ''}:${lit ? `${takenRank(m, kind)}.${awakenedOf(m, kind)}` : isSecret(m, kind) ? 'secret' : 'dark'}`;
  }

  private drawChips(rise: number): void {
    const chip = (show: WindowShow, words: string, icon?: HTMLElement): HTMLButtonElement => {
      const b = button(`hwChip${this.show === show ? ' on' : ''}`, '', () => this.filter(show));
      b.setAttribute('aria-pressed', String(this.show === show));
      if (icon) b.append(icon);
      b.append(el('span', '', words));
      return b;
    };
    const sort = button('hwSort', '', () => {
      this.sort = SORTS[(SORTS.indexOf(this.sort) + 1) % SORTS.length];
      mapTick();
      this.again();
    });
    sort.setAttribute('aria-label', `Order of the windows: ${SORT_WORDS[this.sort]}. Tap to change.`);
    sort.append(el('i'), el('span', '', SORT_WORDS[this.sort]));
    this.chips.replaceChildren(
      chip('all', 'All'),
      ...(rise ? [chip('rise', `${rise} to rank up`, upMark())] : []),
      ...(this.waiting.length ? [chip('wait', `${this.waiting.length} to answer`, el('i', 'hwRavenMark'))] : []),
      sort,
    );
  }
  private filter(show: WindowShow): void {
    this.show = this.show === show ? 'all' : show;
    mapTick();
    this.again();
  }
  /** The windows in a new order: from the first page. */
  private again(): void {
    this.pages.at = 0;
    this.built = '';
    this.update(this.meta!);
  }

  private drawPips(): void {
    const n = this.pages.count;
    // (the same pages, another in view: only the marks change)
    if (n > 1 && this.pips.childElementCount === n) {
      [...this.pips.children].forEach((b, i) => {
        const on = i === this.pages.at;
        if (b.classList.contains('on') === on) return;
        b.classList.toggle('on', on);
        if (on) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
      });
      return;
    }
    this.pips.replaceChildren(
      ...(n < 2 ? [] : Array.from({ length: n }, (_, i) => {
        const b = button(`hwPip${i === this.pages.at ? ' on' : ''}`, '', () => this.pages.go(i));
        b.setAttribute('aria-label', `Page ${i + 1} of ${n}`);
        if (i === this.pages.at) b.setAttribute('aria-current', 'page');
        return b;
      })),
    );
  }

  /* ------------------------------------------------------------ the pages */

  private fit(): void {
    const r = this.root.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const res = Math.min(2, stageRes(devicePixelRatio, saverOn()));
    if (Math.round(r.width) === this.vw && Math.round(r.height) === this.vh && res === this.res) return;
    [this.vw, this.vh, this.res] = [Math.round(r.width), Math.round(r.height), res];
    // (made again at the new size)
    this.letGlass();
    this.last.clear();
    this.bare = [];
    this.gen++;
    this.asking.clear();
    this.ready.splice(0).forEach((q) => q.make());
    this.lifeRes = Math.min(1.5, res);
    this.life.width = Math.round(this.vw * this.lifeRes);
    this.life.height = Math.round(this.vh * this.lifeRes);
    this.relay();
  }

  /** Lay the pages afresh, each window from what is kept of it. */
  private relay(): void {
    if (!this.vw || !this.meta || !this.arch) return;
    this.lay = pageLay(this.vw, this.vh - HEAD_PX - PIPS_PX);
    if (this.play) this.endPlay(false);
    this.pages.set(Math.ceil(this.list.length / this.lay.per), this.pages.at, this.vw);
    this.drawPips();
    if (this.tallOn) {
      const kind = this.oneKind();
      if (!kind || !this.list.includes(kind)) this.closeOne();
      else this.tall.set(this.list.length, this.list.indexOf(kind), this.vw);
    }
    this.pump();
    this.kick();
  }

  private pageCanvas(h: number): { c: HTMLCanvasElement; g: CanvasRenderingContext2D } {
    const c = el('canvas');
    c.width = Math.round(this.vw * this.res);
    c.height = Math.round(h * this.res);
    c.style.cssText = `width:${this.vw}px;height:${h}px`;
    c.setAttribute('aria-hidden', 'true');
    const g = c.getContext('2d')!;
    if (this.wall) {
      const p = g.createPattern(this.wall, 'repeat')!;
      p.setTransform(new DOMMatrix().scale(0.42 * this.res));
      g.fillStyle = p;
      g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = 'rgb(6 8 14 / .35)';
      g.fillRect(0, 0, c.width, c.height);
    }
    return { c, g };
  }

  private buildPage(i: number): HTMLElement {
    const L = this.lay!;
    const m = this.meta!;
    const h = this.vh - HEAD_PX - PIPS_PX;
    const page = el('div', 'hwPage');
    const { c, g } = this.pageCanvas(h);
    page.append(c);
    this.list.slice(i * L.per, (i + 1) * L.per).forEach((kind, j) => {
      const x = (j % COLS) * L.cell;
      const y = Math.floor(j / COLS) * L.row;
      const cell: Cell = { kind, tall: false, page: i, g, x: (x + L.side) * this.res, y: (y - ARCH_OFF * L.s) * this.res, s: L.s * this.res, kx: L.kx, want: this.sigOf(kind, false), shows: '' };
      this.cells.push(cell);
      this.paintCell(cell);
      const own = m.unlocked.includes(kind);
      const w = own ? null : horizonWords(m, kind);
      const b = button(`hwPick${own ? '' : ' wait'}`, '', () => {
        mapTick();
        this.openOne(kind);
      });
      b.dataset.kind = kind;
      b.style.cssText = `left:${x}px;top:${y}px;width:${L.cell}px;height:${L.row}px`;
      const words = el('span', 'hwWords');
      words.style.top = `${(ARCH.foot - ARCH_OFF) * L.s - 5}px`;
      const rank = own ? takenRank(m, kind) : 0;
      words.append(el('b', '', own ? heroName(kind) : w!.name), own ? iconEl('small', '', `Lv ${levelOfKind(m, kind)}${rank ? ` ★${rank}` : ''}`) : el('small', '', w!.secret ? 'a secret, for now' : `${w!.now} of ${w!.need} pleas`));
      b.setAttribute('aria-label', own ? `${heroName(kind)}, level ${levelOfKind(m, kind)}, rank ${rank}` : w!.secret ? 'A secret hero' : `${w!.name}, still to answer: ${w!.now} of ${w!.need} pleas`);
      b.append(words);
      page.append(b);
      if (own && this.lit(kind) && markReady(m, kind)) {
        const up = button('hwRise', '', () => {
          mapTick();
          this.hooks.onRise(kind);
        });
        up.setAttribute('aria-label', `${heroName(kind)}: a step is ready`);
        up.style.cssText = `left:${x + L.cell - 44}px;top:${y - 2}px`;
        up.append(upMark());
        page.append(up);
      }
    });
    return page;
  }

  private dropCells(tall: boolean, page: number): void {
    this.cells = this.cells.filter((c) => c.tall !== tall || c.page !== page);
  }

  /* ------------------------------------------------------------ one hero, the window at the page's full height */

  /** The hero whose tall window is in view. */
  private oneKind(): string | null {
    return (this.tall.pages().get(this.tall.at) as HTMLElement | undefined)?.dataset.kind ?? null;
  }

  openOne(kind: string): void {
    if (!this.list.includes(kind) || !this.lay) return;
    if (this.play) this.endPlay(true);
    this.tallOn = true;
    this.tallBox.hidden = false;
    this.root.classList.add('one');
    this.body.inert = this.chips.inert = this.pips.inert = true;
    this.tall.set(this.list.length, this.list.indexOf(kind), this.vw);
    this.pump();
    this.kick();
  }
  closeOne(): void {
    if (!this.tallOn) return;
    const kind = this.oneKind();
    this.tallOn = false;
    this.tallBox.hidden = true;
    this.root.classList.remove('one');
    this.body.inert = this.chips.inert = this.pips.inert = false;
    this.tall.clear();
    // (back to the page the hero last looked at is on)
    const at = kind ? this.list.indexOf(kind) : -1;
    if (at >= 0 && this.lay) this.pages.go(Math.floor(at / this.lay.per));
    this.kick();
  }

  private buildOne(i: number): HTMLElement {
    const m = this.meta!;
    const kind = this.list[i];
    const page = el('article', 'hwOne');
    page.dataset.kind = kind;
    const { c, g } = this.pageCanvas(this.vh);
    page.append(c);
    const s = tallScale(this.vw);
    const cell: Cell = { kind, tall: true, page: i, g, x: ((this.vw - ARCH.w * s) / 2) * this.res, y: -ARCH_OFF * s * this.res, s: s * this.res, kx: 1, want: this.sigOf(kind, true), shows: '' };
    this.cells.push(cell);
    this.paintCell(cell);
    page.append(m.unlocked.includes(kind) ? this.ownCard(kind) : this.waitCard(horizonWords(m, kind)));
    return page;
  }

  private ownCard(kind: string): HTMLElement {
    const m = this.meta!;
    const card = el('div', 'om hwCard');
    const figs = heroFigures(m, kind);
    const rank = takenRank(m, kind);
    const awake = awakenedOf(m, kind);
    const cls = classOf(kind) ?? '';
    const line = el('p', 'hwCls');
    line.append(classSigil(cls, 24), el('span', '', traitById(cls)?.name ?? ''));
    const stats = el('dl', 'hwStats');
    const stat = (name: string, v: HTMLElement | string) => {
      const d = el('div');
      const dd = el('dd');
      dd.append(v);
      d.append(el('dt', '', name), dd);
      stats.append(d);
    };
    stat('Level', String(levelOfKind(m, kind)));
    stat('Health', Math.round(figs.hp).toLocaleString('en-GB'));
    stat('Attack', Math.round(figs.atk).toLocaleString('en-GB'));
    const marks = iconEl('span', 'hwStars', awake ? '★'.repeat(awake) : '★'.repeat(rank) + '☆'.repeat(MAX_RANK - rank), awake ? 'awaken' : undefined);
    marks.setAttribute('aria-hidden', 'true');
    stat(awake ? `Awakened ${awake}` : `Rank ${rank}`, marks);
    const up = upgradeOf(m, kind);
    const can = upgradeReady(m, kind);
    const have = m.shards[kind] ?? 0;
    const short = rank < MAX_RANK ? RANK_SHARDS[rank] - have : 0;
    // (the next step: a button while there is something to do about it, taking the rank or sending for the oaths it wants)
    const says = can ? (up!.what === 'awaken' ? 'Awaken: all is ready' : `Rank up: rank ${up!.to} is ready`) : short > 0 ? `Rank ${rank + 1} needs ${short} more renewed ${short === 1 ? 'oath' : 'oaths'} ›` : up ? 'Its awakening waits for ores' : awake ? 'Its window can shine no brighter for now' : 'The top rank is reached';
    const next = can || short > 0 ? button(`hwNext${can ? ' can' : ''}`, '', () => (can ? this.hooks.onRise(kind) : this.hooks.onRecruit())) : el('p', 'hwNext');
    if (can) next.append(upMark());
    next.append(el('span', '', says));
    const foot = el('div', 'omFoot');
    foot.append(button('omBack', 'Open hero', () => this.hooks.onPick(kind)));
    // (the owner's ask: an obvious way to the talents, alight while there are points to spend)
    if (TREES[kind]) {
      const points = talentPointsReady(m, kind);
      const b = button(`omPrimary hwTalents${points ? ' lit' : ''}`, 'Talents', () => this.hooks.onTalents(kind));
      if (points) b.append(el('span', 'hwPoints', String(points)));
      b.setAttribute('aria-label', points ? `Talents: ${count(points, 'point')} to spend` : 'Talents');
      foot.append(b);
    }
    card.append(el('h3', 'omTitle', heroName(kind)), el('p', 'hwEpithet', heroEpithet(kind)), line, stats, next, foot);
    return card;
  }

  private waitCard(w: HorizonWords): HTMLElement {
    const card = el('div', 'om hwCard wait');
    card.append(el('h3', 'omTitle', w.name), el('p', 'hwEpithet', w.secret ? secretKind(w.kind) : heroEpithet(w.kind)));
    if (w.cls) {
      const line = el('p', 'hwCls');
      line.append(classSigil(classOf(w.kind) ?? '', 24), el('span', '', w.cls));
      card.append(line);
    }
    if (w.need && w.progress) {
      const bar = el('div', 'hwBar');
      const fill = el('i');
      fill.style.width = `${Math.round((100 * Math.min(w.now, w.need)) / w.need)}%`;
      bar.append(fill);
      card.append(el('p', 'hwProg', w.progress), bar);
    }
    card.append(el('p', 'hwHow', w.how));
    if (w.secret && !isMythic(w.kind)) card.append(el('p', 'hwHow', 'It is met at the end of a tale.'));
    if (!w.secret) {
      const foot = el('div', 'omFoot');
      foot.append(button('omBack', 'Letters', () => this.openLetters(w)), button('omPrimary', 'To the Rookery', () => this.hooks.onRecruit()));
      card.append(foot);
    }
    return card;
  }

  /** RAVENS: the replies a hero's ravens have brought back so far, on a standard ornate card. */
  private openLetters(w: HorizonWords): void {
    const menu = ornateMenu({ id: 'hwLetters', eyebrow: 'Your ravens plead with', title: w.name, asked: true });
    const well = menuWell(menu.body);
    if (w.secret) well.append(secretFigure(48));
    well.append(el('p', '', w.how));
    if (w.letters.length) menu.body.append(lettersBlock(w.letters));
    else menuNote(menu.body, 'No letter has come back yet.');
    menuFoot(menu, { back: { word: 'close' }, primary: { label: 'To the Rookery', onClick: () => { menu.close(); this.hooks.onRecruit(); } } });
  }

  /* ------------------------------------------------------------ the glass */

  private glassFor(sig: string): Glass | undefined {
    const g = this.glass.get(sig);
    if (g) {
      // (kept by its last use)
      this.glass.delete(sig);
      this.glass.set(sig, g);
    }
    return g;
  }

  /** Lay a window from what is kept: as it should be if that is drawn, else as it last was, else the stone with night in it. */
  private paintCell(c: Cell): void {
    const was = this.last.get(`${c.kind}${c.tall}`);
    const rising = this.rose.includes(c.kind) || (this.play?.what === 'rise' && this.play.kind === c.kind);
    let sig = this.glass.has(c.want) ? c.want : was && this.glass.has(was) ? was : '';
    // (a rank just taken: the window as it was, until it brightens)
    if (rising && was && was !== c.want && this.glass.has(was)) sig = was;
    if (sig && sig === c.shows) return;
    this.layCell(c, c.g, c.x, c.y, sig);
    c.shows = sig;
    if (sig) this.last.set(`${c.kind}${c.tall}`, sig);
  }
  private layCell(c: Cell, g: CanvasRenderingContext2D, x: number, y: number, sig: string): void {
    const glass = sig ? this.glassFor(sig) : undefined;
    const dark = !sig || /:(dark|secret)$/.test(sig);
    const [r, a] = dark ? [0, 0] : sig.split(':').pop()!.split('.').map(Number);
    layWindow(g, x, y, c.s, c.kx, glass?.body ?? this.bareOf(c), rankLook(r, a).light, dark ? null : (glass?.glow ?? null));
  }
  /** The arch with night in it, for a window not drawn yet (one for the pages, one for the tall window). */
  private bareOf(c: Cell): HTMLCanvasElement {
    return (this.bare[c.tall ? 1 : 0] ??= layBody(c.s, c.kx, null, this.arch!, rankLook(0, 0), true, null));
  }
  /** A whole window on a canvas of its own (its arch and the light round it), for one being lit or brightened. */
  private pictureOf(c: Cell, sig: string): HTMLCanvasElement {
    const p = el('canvas');
    p.width = Math.ceil(ARCH.w * c.s * c.kx);
    p.height = Math.ceil(ARCH.h * c.s);
    this.layCell(c, p.getContext('2d')!, 0, 0, sig);
    return p;
  }

  /** The next window to draw: the page in view first, then its neighbours; the tall one before the pages under it. */
  private nextWanted(): Cell | null {
    let best: Cell | null = null;
    let rank = 1e9;
    for (const c of this.cells) {
      if (this.glass.has(c.want) || this.asking.has(c.want) || (this.failed.get(c.want) ?? 0) > 2) continue;
      const p = c.tall ? this.tall : this.pages;
      const r = Math.abs(c.page - p.at) * 2 + (c.tall === this.tallOn ? 0 : 1);
      if (r < rank) [best, rank] = [c, r];
    }
    return best;
  }

  /** Ask for what the windows near need, a few at a time, and lay them as they come. */
  private pump(): void {
    if (!this.meta || !this.arch || document.hidden) return;
    while (this.asking.size < ASK) {
      const c = this.nextWanted();
      if (!c) break;
      const sig = c.want;
      const gen = this.gen;
      const plan = this.planOf(sig, c.kind, c.tall);
      if (!plan) {
        this.failed.set(sig, 9);
        continue;
      }
      this.asking.add(sig);
      const far = this.apart();
      if (far) {
        far.postMessage({ sig, gen, arch: ARCH_URL, ...plan } satisfies GlassAsk);
        continue;
      }
      void Promise.all([decoded(plan.art), decoded(plan.lead)]).then(
        ([art, lead]) =>
          this.come(sig, gen, () => {
            const g = this.near(sig) ? this.drawHere(plan, art, lead) : null;
            this.gl?.forget(art);
            this.gl?.forget(lead);
            letGo(art);
            letGo(lead);
            return g;
          }),
        () => this.missed(sig, gen),
      );
    }
    if (this.asking.size) clearTimeout(this.glRest), (this.glRest = 0);
    else if ((this.gl || this.far) && !this.glRest) this.glRest = window.setTimeout(() => this.endGl(), GL_REST_MS);
  }
  private near(sig: string): boolean {
    return this.cells.some((c) => c.want === sig);
  }
  /** A window's pictures are here: laid on its page in its turn. */
  private come(sig: string, gen: number, make: () => Glass | null): void {
    // (the page has another size now, and has asked again)
    if (gen !== this.gen) return void make();
    this.ready.push({ sig, make });
    if (!this.drawRaf) this.drawRaf = requestAnimationFrame(() => this.drawOne());
  }
  private missed(sig: string, gen: number): void {
    if (gen !== this.gen) return;
    this.asking.delete(sig);
    this.failed.set(sig, (this.failed.get(sig) ?? 0) + 1);
    setTimeout(() => this.pump(), 1500);
  }

  /** The drawing apart from the page's thread (`glassWorker.ts`), or null where it cannot be had: the page draws its windows itself then. */
  private apart(): Worker | null {
    if (this.far || this.farOff) return this.far;
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') return (this.farOff = true), null;
    try {
      const w = (this.far = new Worker('glass.js'));
      w.onmessage = (e: MessageEvent<GlassReply>) => {
        const { sig, gen, body, glow, fault } = e.data;
        this.farSaid = true;
        if (fault === 'gl') return this.noFar();
        if (fault || !body || !glow) return this.missed(sig, gen);
        this.come(sig, gen, () => {
          if (gen === this.gen && this.near(sig)) return { body, glow };
          body.close();
          glow.close();
          return null;
        });
      };
      w.onerror = () => this.noFar();
      // (one that never answers is not waited for)
      setTimeout(() => this.far === w && !this.farSaid && this.noFar(), FAR_WAIT_MS);
    } catch {
      this.farOff = true;
    }
    return this.far;
  }
  /** No drawing apart here: what was asked of it is asked again, and drawn on the page. */
  private noFar(): void {
    if (this.farOff) return;
    this.farOff = true;
    this.far?.terminate();
    this.far = null;
    this.asking.clear();
    for (const r of this.ready) this.asking.add(r.sig);
    this.pump();
  }

  private endGl(): void {
    this.glRest = 0;
    this.gl?.end();
    this.gl = null;
    this.far?.postMessage('end');
  }

  private drawOne(): void {
    this.drawRaf = 0;
    // (while the pages move only a window in sight and still bare is laid: the pages follow the finger first. One drawn on the page itself, one
    //  every other frame)
    const moving = this.pages.swift || this.tall.swift;
    const p = this.tallOn ? this.tall : this.pages;
    const at = moving ? this.ready.findIndex((r) => this.cells.some((c) => c.want === r.sig && !c.shows && c.tall === this.tallOn && Math.abs(c.page - p.at) <= 1)) : 0;
    const next = this.ready[at];
    if (next && (this.far || this.drawn % 2)) {
      this.ready.splice(at, 1);
      this.asking.delete(next.sig);
      const glass = next.make();
      if (glass) this.keep(next.sig, glass);
      for (const c of this.cells) if (c.want === next.sig && !(this.play?.kind === c.kind)) this.paintCell(c);
      this.pump();
      this.kick();
    }
    this.drawn++;
    if (this.ready.length) this.drawRaf = requestAnimationFrame(() => this.drawOne());
  }
  /** Keep a window drawn, and let the oldest go that no page shows. */
  private keep(sig: string, glass: Glass): void {
    this.glass.set(sig, glass);
    for (const tall of [true, false]) {
      const mine = [...this.glass.keys()].filter((k) => k.includes(':tall') === tall);
      for (const k of mine.slice(0, Math.max(0, mine.length - (tall ? KEEP.tall : KEEP.small)))) if (!this.cells.some((c) => c.want === k || c.shows === k)) this.letGlass(k);
    }
  }
  private letGlass(sig?: string): void {
    for (const k of sig ? [sig] : [...this.glass.keys()]) {
      const g = this.glass.get(k);
      if (g) for (const p of [g.body, g.glow]) if ('close' in p) p.close();
      this.glass.delete(k);
    }
  }

  /** All a window's drawing needs: its two pictures, its glass, and how it lies in its arch. */
  private planOf(sig: string, kind: string, tall: boolean): Plan | null {
    const how = sig.split(':').pop()!;
    const dark = how === 'dark' || how === 'secret';
    const awake = dark ? 0 : awakenedOf(this.meta!, kind);
    const key = `${kind}${awake ? '-awakened' : ''}`;
    const d = WINDOW_DATA[key];
    const face = faceBox(kind, awake);
    if (!d || !face) return null;
    const s = (tall ? tallScale(this.vw) : this.lay!.s) * this.res;
    const kx = tall ? 1 : this.lay!.kx;
    const look = dark ? rankLook(0, 0) : this.lookOf(kind);
    // (a secret's panes are laid from a word of their own, so nothing in them is the hero's)
    const panes = panesOf(how === 'secret' ? `secret${Math.floor(hash(kind) * 97)}` : key, tall);
    return {
      art: faceUrl(kind, awake), lead: `ui/hero-windows/${key}.webp`, s, kx, look, dark,
      w: Math.max(8, Math.round(HOLE.w * s * kx)), h: Math.max(8, Math.round(HOLE.h * s)),
      job: { crop: cropOf(key, face, tall), glass: d.glass.map(rgbOf), panes, lum: d.lum, whole: d.whole, line: tall ? 0.0052 : 0.0085, metal: look.lead, light: look.light, dark, shape: how !== 'secret' },
    };
  }

  /** A window drawn on the page's own thread, where it cannot be drawn apart. */
  private drawHere(p: Plan, art: ImageBitmap | HTMLImageElement, lead: ImageBitmap | HTMLImageElement): Glass {
    const { w, h, job, dark } = p;
    if (this.gl?.lost) {
      this.gl.end();
      this.gl = null;
      this.glLost++;
    }
    if (!this.gl && this.glLost < 3) this.gl = new GlassGl();
    let pic: Pic = this.gl?.canvas as HTMLCanvasElement;
    if (!this.gl?.draw({ ...job, art, lead }, w, h)) {
      // (no glass to be had here: the painting before its class's light, unleaded)
      const c = (pic = Object.assign(el('canvas'), { width: w, height: h }));
      const g = c.getContext('2d')!;
      const f = g.createRadialGradient(w / 2, h * 0.38, 0, w / 2, h * 0.45, h * 0.7);
      const crop = job.crop;
      (dark ? ['#1d2b42', '#131d2e', '#0a101c'] : job.glass.map((q) => `rgb(${q.map((v) => Math.round(v * 255)).join(' ')})`)).forEach((k, i) => f.addColorStop(i / 2, k));
      g.fillStyle = f;
      g.fillRect(0, 0, w, h);
      if (job.shape) {
        if (dark) g.filter = 'brightness(.12)';
        g.drawImage(art, (-crop[0] / crop[2]) * w, (-crop[1] / crop[3]) * h, w / crop[2], h / crop[3]);
      }
    }
    const glow = glowOf(pic);
    return { body: layBody(p.s, p.kx, pic, this.arch!, p.look, dark, glow), glow };
  }

  /* ------------------------------------------------------------ a window lit, a window brightened */

  /** Whether something stands over the page (a card, a hero's own page). */
  private covered(): boolean {
    return !!document.querySelector('.omVeil, #hmSheet:not([hidden]), .earnedArrival');
  }

  /** Begin the next window due to be lit or brightened, once it can be seen and both its pictures are ready. */
  private nextPlay(): void {
    if (this.play || !this.active || !this.lay || this.pages.moving || this.tall.moving || (!this.due.length && !this.rose.length) || this.covered()) return;
    if (this.due.length) {
      const kind = this.due[0];
      if (this.tallOn) this.closeOne();
      const at = this.list.indexOf(kind);
      // (not among the windows shown now: every one of them is shown again)
      if (at < 0) return this.show === 'all' ? void this.due.shift() : this.filter('all');
      const page = Math.floor(at / this.lay.per);
      if (page !== this.pages.at) return this.pages.go(page);
      const cell = this.cells.find((c) => c.kind === kind && !c.tall && c.page === page);
      const lit = this.sigOf(kind, false, true);
      if (!cell || !this.glass.has(cell.want)) return;
      if (!this.glass.has(lit)) {
        if (cell.want !== lit) this.askFor(cell, lit);
        return;
      }
      this.due.shift();
      // (noted as it begins, so leaving half way never plays it twice)
      writeShown([...this.due, ...this.waiting]);
      const dark = this.sigOf(kind, false, false);
      const cut = HOLE.w / 9;
      const [w, h] = [Math.round(HOLE.w / cut) * 5, Math.round(HOLE.h / cut) * 5];
      this.play = { what: 'light', kind, start: this.now, cell, before: this.pictureOf(cell, dark), after: this.pictureOf(cell, lit), order: fillOrder(panesOf(kind, false), kind, w, h), rung: false };
      this.last.set(`${kind}false`, lit);
      return;
    }
    const kind = this.rose[0];
    const cell = this.cells.find((c) => c.kind === kind && c.tall === this.tallOn && c.page === (this.tallOn ? this.tall : this.pages).at);
    if (!cell || !cell.shows) return void (this.rose.length > 1 ? this.rose.push(this.rose.shift()!) : this.tallOn || this.rose.shift());
    if (!this.glass.has(cell.want)) return;
    this.rose.shift();
    if (cell.shows === cell.want) return;
    this.play = { what: 'rise', kind, start: this.now, cell, before: this.pictureOf(cell, cell.shows), after: this.pictureOf(cell, cell.want), order: null, rung: false };
  }
  /** Ask for a window's picture as it is about to be (lit), beside the one it shows. */
  private askFor(cell: Cell, sig: string): void {
    cell.want = sig;
    this.stirred = true;
    this.pump();
  }

  private stepPlay(): void {
    const p = this.play;
    if (!p?.cell) return;
    const c = p.cell;
    const ms = this.now - p.start;
    if (p.what === 'rise') {
      const k = Math.min(1, ms / BRIGHTEN_MS);
      if (!p.rung) play('sparkle'), (p.rung = true);
      // (the new comes up over the old, the same at any frame rate)
      c.g.drawImage(p.before!, c.x, c.y);
      c.g.globalAlpha = k * k * (3 - 2 * k);
      c.g.drawImage(p.after!, c.x, c.y);
      c.g.globalAlpha = 1;
      if (k >= 1) this.endPlay(true);
      return;
    }
    const at = lightAt(ms, this.reduced);
    if (at.phase === 'done') return this.endPlay(true);
    if (at.phase === 'fade') {
      if (!p.rung) play('holyChime'), (p.rung = true);
      c.g.drawImage(p.before!, c.x, c.y);
      c.g.globalAlpha = at.k;
      c.g.drawImage(p.after!, c.x, c.y);
      c.g.globalAlpha = 1;
      return;
    }
    if (at.phase === 'hold' || at.phase === 'wing') return void (ms < 60 && c.g.drawImage(p.before!, c.x, c.y));
    if (!p.rung) play('holyChime'), (p.rung = true);
    if (at.phase === 'rest') {
      c.g.drawImage(p.after!, c.x, c.y);
      return;
    }
    // (the panes fill from the middle out, each flaring as its colour comes; the stone round them comes up with the light)
    const w = Math.round(9) * 5;
    const h = Math.round(p.order!.length / w);
    const mask = el('canvas');
    [mask.width, mask.height] = [w, h];
    const mg = mask.getContext('2d')!;
    const img = mg.createImageData(w, h);
    const flare = mg.createImageData(w, h);
    const e = at.k * 1.3;
    for (let i = 0; i < p.order!.length; i++) {
      const v = Math.max(0, Math.min(1, (e - p.order![i]) / 0.16));
      img.data[i * 4 + 3] = v * 255;
      flare.data.set([255, 244, 214, 190 * Math.max(0, 1 - Math.abs(v - 0.7) / 0.7) * (v > 0 ? 1 : 0)], i * 4);
    }
    const W = Math.ceil(ARCH.w * c.s * c.kx);
    const H = Math.ceil(ARCH.h * c.s);
    const hole = [HOLE.x * c.s * c.kx, HOLE.y * c.s, HOLE.w * c.s * c.kx, HOLE.h * c.s] as const;
    const t = el('canvas');
    [t.width, t.height] = [W, H];
    const tg = t.getContext('2d')!;
    tg.imageSmoothingQuality = 'high';
    mg.putImageData(img, 0, 0);
    tg.drawImage(mask, ...hole);
    tg.globalCompositeOperation = 'source-in';
    tg.drawImage(p.after!, 0, 0);
    c.g.drawImage(p.before!, c.x, c.y);
    c.g.globalAlpha = at.k * at.k;
    c.g.drawImage(p.after!, c.x, c.y);
    // (its glass, not yet filled, stays dark under that; none of the filling is outside the arch's opening)
    c.g.globalAlpha = 1;
    c.g.save();
    clipHole(c.g, c.x, c.y, c.s, c.kx);
    c.g.drawImage(p.before!, hole[0], hole[1], hole[2], hole[3], c.x + hole[0], c.y + hole[1], hole[2], hole[3]);
    c.g.drawImage(t, c.x, c.y);
    mg.putImageData(flare, 0, 0);
    c.g.globalCompositeOperation = 'lighter';
    c.g.drawImage(mask, c.x + hole[0], c.y + hole[1], hole[2], hole[3]);
    c.g.restore();
  }

  /** The window as it ends, and its words with it. */
  private endPlay(draw: boolean): void {
    const p = this.play;
    this.play = null;
    if (!p?.cell) return;
    const lit = this.sigOf(p.kind, p.cell.tall);
    p.cell.want = lit;
    this.last.set(`${p.kind}${p.cell.tall}`, lit);
    p.cell.shows = '';
    if (!draw) return;
    // (its other window too, the small one behind a tall one, which waited as it was)
    for (const c of this.cells) if (c.kind === p.kind) this.paintCell(c);
    if (p.what === 'light' && this.meta) {
      this.built = '';
      this.update(this.meta);
    }
  }

  /** For the tools: the window being lit or brightened, and how far through. */
  revealNow(): { kind: string; phase: string; k: number } | null {
    if (!this.play) return null;
    const ms = this.now - this.play.start;
    return this.play.what === 'rise' ? { kind: this.play.kind, phase: 'rise', k: Math.min(1, ms / BRIGHTEN_MS) } : { kind: this.play.kind, ...lightAt(ms, this.reduced) };
  }

  /* ------------------------------------------------------------ the loop */

  start(): void {
    this.active = true;
    clearTimeout(this.restAt);
    this.restAt = 0;
    this.fit();
    if (this.meta && this.vw && !this.pages.pages().size) this.relay();
    this.pump();
    this.kick();
  }
  stop(): void {
    this.active = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (!this.restAt) this.restAt = window.setTimeout(() => this.rest(), REST_MS);
  }
  /** The page left a while: its pages and pictures are let go, and made again as it is next opened. */
  private rest(): void {
    this.restAt = 0;
    if (this.active || this.root.offsetParent) return;
    if (this.play) this.endPlay(false);
    if (this.tallOn) this.closeOne();
    this.pages.clear();
    this.letGlass();
    this.last.clear();
    this.bare = [];
    this.endGl();
    this.far?.terminate();
    this.far = null;
    this.farSaid = false;
    // (what it was still asked for is asked again when the page is next opened)
    this.gen++;
    this.asking.clear();
    this.ready.splice(0).forEach((q) => q.make());
  }
  /** Drawn once, at rest (the page is about to slide in). */
  paintOnce(): void {
    this.fit();
    if (this.meta && this.vw && !this.pages.pages().size) this.relay();
    this.drawLife();
  }

  private kick(): void {
    this.stirred = true;
    this.pump();
    if (!this.active || this.raf || document.hidden) return;
    this.lastT = performance.now();
    this.gate.reset();
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }
  private loop(t: number): void {
    this.raf = 0;
    if (!this.active || document.hidden || !this.root.isConnected) return;
    const moving = this.pages.moving || this.tall.moving;
    const busy = moving || !!this.play || this.due.length > 0 || this.rose.length > 0;
    // (with motion reduced nothing moves but under a finger: drawn once a change, then the loop rests)
    if (!this.reduced || busy || this.stirred) this.raf = requestAnimationFrame((n) => this.loop(n));
    // (not asked while a finger moves the pages, which are then in sight: asking has the page laid out at once)
    if (!moving && !this.root.offsetParent) return void (this.lastT = t);
    const dt = Math.max(0, Math.min(100, t - this.lastT));
    if (moving) {
      // (the pages keep the screen's own pace under a finger)
      this.lastT = t;
      this.now += dt;
      this.pages.step(dt);
      this.tall.step(dt);
      this.drawLife();
      return;
    }
    if (!this.gate.pass(t, this.play ? 60 : sceneFps(saverOn()))) return;
    this.lastT = t;
    this.now += dt;
    this.stirred = false;
    this.nextPlay();
    this.stepPlay();
    this.drawLife();
  }

  /* ------------------------------------------------------------ the chapel's life: light, motes, candles, ravens */

  private kit: { beam: HTMLCanvasElement; band: HTMLCanvasElement; mote: HTMLCanvasElement } | null = null;
  private sprites(): NonNullable<HeroWindows['kit']> {
    if (this.kit) return this.kit;
    const beam = el('canvas');
    [beam.width, beam.height] = [64, 128];
    const g = beam.getContext('2d')!;
    const across = g.createLinearGradient(0, 0, 64, 0);
    ['#ffe9c000', '#ffe9c0', '#ffe9c000'].forEach((c, i) => across.addColorStop(i / 2, c));
    g.fillStyle = across;
    g.fillRect(0, 0, 64, 128);
    // (whole from top to foot: the band a rank taken sends over the glass)
    const band = el('canvas');
    [band.width, band.height] = [64, 4];
    band.getContext('2d')!.drawImage(beam, 0, 0);
    g.globalCompositeOperation = 'destination-in';
    const down = g.createLinearGradient(0, 0, 0, 128);
    ['#0000', '#000', '#0008', '#0000'].forEach((c, i) => down.addColorStop([0, 0.25, 0.65, 1][i], c));
    g.fillStyle = down;
    g.fillRect(0, 0, 64, 128);
    const mote = el('canvas');
    mote.width = mote.height = 16;
    const h = mote.getContext('2d')!;
    const f = h.createRadialGradient(8, 8, 0, 8, 8, 8);
    f.addColorStop(0, '#fff6dc');
    f.addColorStop(0.3, '#ffe9b080');
    f.addColorStop(1, '#ffe9b000');
    h.fillStyle = f;
    h.fillRect(0, 0, 16, 16);
    return (this.kit = { beam, band, mote });
  }

  private drawLife(): void {
    const g = this.lg;
    if (!this.vw || !this.lay || !this.meta) return;
    this.frames++;
    const t = this.reduced ? 0 : this.now;
    const R = this.lifeRes;
    const { beam, mote } = this.sprites();
    g.setTransform(R, 0, 0, R, 0, 0);
    g.clearRect(0, 0, this.vw, this.vh);
    const p = this.tallOn ? this.tall : this.pages;
    const top = this.tallOn ? 0 : HEAD_PX;
    for (const c of this.cells) {
      if (c.tall !== this.tallOn) continue;
      const ox = (c.page - p.at) * this.vw + p.x;
      if (Math.abs(ox) >= this.vw) continue;
      const s = c.s / this.res;
      const x = ox + c.x / this.res;
      const y = top + c.y / this.res;
      const w = ARCH.w * s * c.kx;
      const foot = y + ARCH.foot * s;
      const ph = hash(c.kind, 5) * 6.283;
      const playing = this.play?.cell === c ? this.play : null;
      const glow = c.shows && this.glass.get(c.shows)?.glow;
      if (glow && !/:(dark|secret)$/.test(c.shows) && !(playing?.what === 'light')) {
        const look = this.lookOf(c.kind);
        const slow = Math.sin(t / 3400 + ph);
        // its colours on the sill and the stone under it, drifting as the light does
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = (0.09 + 0.08 * slow) * look.light;
        // (a tall window's foot is behind its hero's card)
        if (!c.tall) g.drawImage(glow, 0, 22, 40, 34, x - w * 0.06 + slow * w * 0.035, foot - 7 * s, w * 1.12, 92 * s);
        // and a slow band of light through the glass
        g.globalAlpha = 0.17 * look.light;
        const bx = x + w * (0.5 + 0.27 * Math.sin(t / 5200 + ph));
        g.drawImage(beam, bx - w * 0.16, y + (HOLE.y + 40) * s, w * 0.32, (HOLE.h - 60) * s);
        if (look.rays) {
          g.globalAlpha = 0.2 + 0.08 * slow;
          g.drawImage(glow, x - w * 0.1, y - w * 0.06, w * 1.2, ARCH.foot * s * 1.1);
        }
        if (playing) {
          this.drawRise(g, c, x, y, s, w, playing, glow);
        }
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
      }
      const own = this.lit(c.kind) && !playing;
      if (!own && playing?.what !== 'rise') this.drawRaven(g, c, x, y, s, w, foot, t, playing);
    }
    // the shafts across the chapel (pieces of the page, only moved), and the motes in them
    this.shafts.forEach((e, i) => {
      e.style.opacity = this.reduced ? '0' : (0.075 + 0.025 * Math.sin(t / 2900 + i * 2.1)).toFixed(3);
      if (!this.reduced) e.style.transform = `translateX(${(Math.sin(t / 7000 + i) * 18).toFixed(1)}px) skewX(-22.8deg)`;
    });
    if (!this.reduced) {
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < MOTES; i++) {
        const h = (n: number) => hash('mote', i * 7 + n);
        const y = top + ((h(1) * this.vh + (t / 1000) * (3 + h(2) * 5)) % (this.vh - top));
        const x = h(3) * this.vw + Math.sin(t / (2600 + h(4) * 2400) + h(5) * 6) * 16;
        const r = 3 + h(6) * 5;
        g.globalAlpha = (0.2 + 0.6 * h(7)) * (0.55 + 0.45 * Math.sin(t / (900 + h(8) * 900) + h(9) * 6));
        g.drawImage(mote, x - r / 2, y - r / 2, r, r);
      }
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
    }
    this.drawCandles(g, p, top, t);
  }

  /** A rank taken: a slanting band of light passes over the glass, the metal round it flares, and its colours swell on the stone; none of it
   *  over the hero's card. (With motion reduced the new window only comes up.) */
  private drawRise(g: CanvasRenderingContext2D, c: Cell, x: number, y: number, s: number, w: number, p: Play, glow: HTMLCanvasElement | ImageBitmap): void {
    if (this.reduced) return;
    const k = Math.min(1, (this.now - p.start) / BRIGHTEN_MS);
    const swell = Math.sin(Math.PI * k);
    const h = ARCH.foot * s;
    g.save();
    if (c.tall) {
      g.beginPath();
      g.rect(0, 0, this.vw, this.candleFoot(c.page));
      g.clip();
    }
    g.globalAlpha = 0.4 * swell;
    g.drawImage(glow, x - w * 0.15, y - w * 0.08, w * 1.3, ARCH.h * s * 1.12);
    // the metal's flare
    g.save();
    g.translate(x, y);
    g.scale(c.kx, 1);
    for (const [wide, a] of [[26, 0.12], [15, 0.2], [6, 0.55]]) {
      g.beginPath();
      holePath(g, 0, 0, s, -5);
      g.lineWidth = wide * s;
      g.globalAlpha = a * swell;
      g.strokeStyle = '#ffe6a0';
      g.stroke();
    }
    g.restore();
    // the band of light, in the glass alone
    const base = g.getTransform();
    clipHole(g, x, y, s, c.kx);
    g.setTransform(base);
    g.transform(1, 0, -0.35, 1, x + w * (k * 2.1 - 0.35) + h * 0.12, y);
    g.globalAlpha = 0.62 * swell;
    const { band } = this.sprites();
    g.drawImage(band, -w * 0.16, 0, w * 0.32, h);
    g.globalAlpha = 0.5 * swell;
    g.drawImage(band, w * 0.22, 0, w * 0.07, h);
    g.restore();
  }

  /** Two candles a page: by the piers of the lowest row, or on the tall window's sill. */
  private drawCandles(g: CanvasRenderingContext2D, p: SwipePager, top: number, t: number): void {
    if (!this.candle) return;
    const L = this.lay!;
    for (const i of p.pages().keys()) {
      const ox = (i - p.at) * this.vw + p.x;
      if (Math.abs(ox) >= this.vw) continue;
      const s = this.tallOn ? tallScale(this.vw) : L.s;
      const w = this.tallOn ? 50 : 25;
      // (the lowest row with a window in it: a short page's candles stand by its windows, not on the bare wall)
      const rows = Math.ceil(Math.min(L.per, this.list.length - i * L.per) / COLS);
      const base = this.tallOn ? this.candleFoot(i) : top + (rows - 1) * L.row + (ARCH.foot - ARCH_OFF) * s + 4;
      for (const [j, at] of (this.tallOn ? [0.085, 0.915] : [1 / 3, 2 / 3]).entries()) {
        const x = ox + this.vw * at;
        const h = (w * 380) / 318;
        g.drawImage(this.candle, x - w * 0.42, base - h, w, h);
        candleFlame(g, x - w * 0.42 + w * 0.39, base - h * 0.985, w * 0.3, this.reduced ? 0 : t + j * 700 + i * 300);
      }
    }
  }
  /** Where the tall window's candles stand: on the top of the hero's card. */
  private candleFoot(page: number): number {
    const card = this.tall.pages().get(page)?.querySelector<HTMLElement>('.hwCard');
    return card ? card.offsetTop + 5 : this.vh * 0.62;
  }

  /** A dark window's raven: perched on the sill, away as its hero answers; a secret's, a shadow circling behind the glass. */
  private drawRaven(g: CanvasRenderingContext2D, c: Cell, x: number, y: number, s: number, w: number, foot: number, t: number, playing: Play | null): void {
    const secret = isSecret(this.meta!, c.kind);
    const size = (c.tall ? 150 : 128) * s;
    // (its feet on the sill, clear of the name under it; a tall window's sill is the top of its hero's card)
    const sill = c.tall ? this.candleFoot(c.page) - 1 : foot - 8 * s;
    if (secret || playing) {
      if (!this.ravenFly) return;
      const cel = Math.floor(t / 90) % 8;
      const S = this.ravenFly.height;
      if (secret) {
        const at = circling(t * 0.8, c.kind);
        g.globalAlpha = 0.5;
        g.save();
        g.translate(x + w / 2 + at.dx * w * 0.2, y + 270 * s + at.dy * w * 0.4);
        g.scale(at.right ? 1 : -1, 1);
        g.drawImage(this.ravenFly, cel * S, 0, S, S, -size * 0.4, -size * 0.4, size * 0.8, size * 0.8);
        g.restore();
        g.globalAlpha = 1;
        return;
      }
      const ms = this.now - playing!.start;
      if (!this.reduced && ms >= LIGHT.hold) {
        const k = (ms - LIGHT.hold) / (LIGHT.wing * 1.7);
        if (k >= 1) return;
        g.globalAlpha = 1 - Math.max(0, k - 0.7) / 0.3;
        const Z = size * (1 + k * 0.7);
        g.drawImage(this.ravenFly, cel * S, 0, S, S, x + w * 0.5 - Z / 2 + k * w * 0.9, sill - Z * 0.8 - k * k * w * 1.5 - k * w * 0.25, Z, Z);
        g.globalAlpha = 1;
        return;
      }
      if (this.reduced) return;
    }
    if (!this.raven) return;
    // (it stands still, and now and then looks round)
    const beat = Math.floor(t / 700 + hash(c.kind, 8) * 40);
    const S = this.raven.height;
    const cel = hash(c.kind, beat) < 0.2 ? 1 + Math.floor(hash(c.kind, beat + 5000) * 3) : 0;
    const left = hash(c.kind, 11) < 0.5;
    g.save();
    g.translate(x + w * (left ? 0.34 : 0.66), sill);
    g.scale(left ? 1 : -1, 1);
    g.drawImage(this.raven, cel * S, 0, S, S, -size / 2, -size * 0.85, size, size);
    g.restore();
  }
}
