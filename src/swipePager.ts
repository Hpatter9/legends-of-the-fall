// HERO-WINDOWS (docs/notes/hero-windows.md): pages swiped sideways that follow the finger. Only the page in view and its two neighbours are
// made (a neighbour only once the pages are at rest, so making one never holds up a swipe); the rest are nothing until they are near. The page's own loop moves it (`step`), so it costs nothing at rest.
import { dragSettle } from './partyLineRules';

export interface PagerHooks {
  /** Make page `i` (its element is placed by the pager). */
  build(i: number): HTMLElement;
  /** Page `i` is no longer near: let go what it holds. */
  drop(i: number): void;
  /** The page in view has changed. */
  turned(i: number): void;
  /** Something moves: the page's loop should run. */
  kick(): void;
}

/** How far past the first and last page a finger can pull, as a share of its way. */
const GIVE = 0.3;
/** How quickly a page let go comes to rest (ms, the time to come two thirds of the way). */
const EASE_MS = 85;
/** How long after the pages come to rest a neighbour is made (ms). */
const NEXT_MS = 40;
/** A page this near its place (px) is as good as at rest. */
const SLOW_PX = 10;

export class SwipePager {
  readonly root = document.createElement('div');
  count = 0;
  at = 0;
  /** How far the page in view is from its place (px). */
  x = 0;
  width = 0;
  private live = new Map<number, HTMLElement>();
  private drag: { id: number; x0: number; y0: number; base: number; t0: number; on: boolean } | null = null;
  private swiped = false;
  private later = 0;

  constructor(cls: string, private hooks: PagerHooks, private reduced: boolean) {
    this.root.className = `hwPager ${cls}`;
    this.root.addEventListener('pointerdown', (e) => this.down(e));
    this.root.addEventListener('pointermove', (e) => this.move(e));
    this.root.addEventListener('pointerup', (e) => this.up(e));
    this.root.addEventListener('pointercancel', (e) => this.up(e, true));
    // (a finger that swiped has tapped nothing)
    this.root.addEventListener('click', (e) => {
      if (!this.swiped) return;
      this.swiped = false;
      e.stopPropagation();
      e.preventDefault();
    }, true);
  }

  get dragging(): boolean {
    return !!this.drag?.on;
  }
  get moving(): boolean {
    return this.dragging || this.x !== 0;
  }
  /** Whether they move enough for a pause to be seen (the last few px of a page coming to rest are not). */
  get swift(): boolean {
    return this.dragging || Math.abs(this.x) > SLOW_PX;
  }
  /** The pages made now, by number. */
  pages(): ReadonlyMap<number, HTMLElement> {
    return this.live;
  }

  /** Lay the pages afresh: how many, which is in view, and how wide. */
  set(count: number, at: number, width: number): void {
    this.clear();
    this.count = count;
    this.width = width;
    this.at = Math.max(0, Math.min(count - 1, at));
    this.x = 0;
    this.lay();
  }
  clear(): void {
    clearTimeout(this.later);
    this.later = 0;
    for (const [i, e] of this.live) {
      e.remove();
      this.hooks.drop(i);
    }
    this.live.clear();
  }

  /** Go to a page: slid to when it is the next one, else shown at once. */
  go(to: number): void {
    const t = Math.max(0, Math.min(this.count - 1, to));
    if (t === this.at) return;
    const d = t - this.at;
    this.x = Math.abs(d) === 1 && !this.reduced ? this.x + d * this.width : 0;
    this.at = t;
    this.lay();
    this.hooks.turned(t);
    this.hooks.kick();
  }

  /** Move on by `dt` ms; true while it still moves. */
  step(dt: number): boolean {
    if (this.dragging) return true;
    if (!this.x) return false;
    this.x *= Math.exp(-dt / EASE_MS);
    if (Math.abs(this.x) < 0.6 || this.reduced) this.x = 0;
    this.place();
    return this.x !== 0;
  }

  private lay(): void {
    this.make(this.at);
    this.place();
    this.soon();
  }
  private make(i: number): boolean {
    if (i < 0 || i >= this.count || this.live.has(i)) return false;
    const e = this.hooks.build(i);
    this.live.set(i, e);
    this.root.append(e);
    return true;
  }
  /** The pages no longer near let go, then the neighbours made, one at a time, once the pages are as good as at rest: anything put into the page
   *  or taken out has all its styles worked out afresh. */
  private soon(): void {
    if (this.later) return;
    this.later = window.setTimeout(() => {
      this.later = 0;
      if (!this.live.size) return;
      if (this.swift) return this.soon();
      const far = [...this.live.keys()].filter((i) => Math.abs(i - this.at) > 1);
      for (const i of far) {
        this.live.get(i)!.remove();
        this.live.delete(i);
        this.hooks.drop(i);
      }
      if (far.length) return this.soon();
      if (!this.make(this.at + 1) && !this.make(this.at - 1)) return;
      this.place();
      this.hooks.kick();
      this.soon();
    }, NEXT_MS);
  }
  private place(): void {
    for (const [i, e] of this.live) {
      e.style.transform = `translate3d(${(i - this.at) * this.width + this.x}px,0,0)`;
      // (only the page in view is read out and reached by a key)
      //  (said only when it changes, as it has every style in the page worked out afresh; the page left, once the pages are slow again)
      const out = i !== this.at;
      if (e.inert !== out && !(out && this.swift)) e.inert = out;
    }
  }

  private down(e: PointerEvent): void {
    this.swiped = false;
    if (this.drag) return;
    this.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, base: this.x, t0: e.timeStamp, on: false };
  }
  private move(e: PointerEvent): void {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    if (!d.on) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - d.y0)) return;
      d.on = true;
      // (swiped before the next page was made: made now)
      if (this.make(this.at + (dx < 0 ? 1 : -1))) this.place();
      d.x0 = e.clientX;
      d.base = this.x;
      this.root.setPointerCapture?.(e.pointerId);
      this.hooks.kick();
      return;
    }
    const x = d.base + dx;
    const past = (this.at === 0 && x > 0) || (this.at === this.count - 1 && x < 0);
    this.x = past ? x * GIVE : x;
    this.place();
  }
  private up(e: PointerEvent, cancelled = false): void {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    if (!d.on) return;
    this.swiped = true;
    // (the click this finger makes comes at once or not at all)
    setTimeout(() => (this.swiped = false), 60);
    const to = cancelled ? this.at : dragSettle(this.at, this.x, e.timeStamp - d.t0, this.count, this.width);
    if (to !== this.at) {
      this.x += (to - this.at) * this.width;
      this.at = to;
      this.lay();
      this.hooks.turned(to);
    }
    if (this.reduced) this.x = 0;
    this.place();
    this.hooks.kick();
  }
}
