// ALIVE: a painted page brought to life. Two canvases laid over a painting (an <img> or a backdrop) draw its life (`ambientPaint.ts`):
// the first, the parts of the painting that move (the hearth's flame licks, the herbs and banners sway), redrawn over the picture
// where they are; the second, at a css pixel a pixel, the light (the candles gutter, the hearth breathes, embers and dust drift),
// screened over everything under it so it brightens as light does. The painting itself is never redrawn: only what moves is.
//
// Every layer shares one loop, which runs only while a layer is on the screen and the page is in sight: a layer scrolled away,
// on a page that is shut, or in a hidden tab costs nothing. With reduced motion asked for, a layer is drawn once, its lights lit at
// rest, and nothing moves; on a battery saver it draws at most thirty frames a second, with half the particles. A layer made `still`
// (HEROES-STILL) is always drawn as with reduced motion: once, at rest.

import { motionPlan, placeIn, type Fit, type MotionPlan } from './ambient';
import { LifePainter, type Place } from './ambientPaint';
import type { SceneLife } from './ambientScenes';
import { loadImage } from './loadImage';
import { onSettings, saverOn } from '../settings';
import { FrameGate } from '../coolRules';

export type { Fit };

const reducedQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
const layers = new Set<AmbientLayer>();
let raf = 0;
/** While every layer on the screen is on a hidden page, the loop only looks again a few times a second. */
let idle = 0;
const gate = new FrameGate();
let saver = false;
let hooked = false;
/** Listen to the settings, the device and the page (once, when the first layer is made: the settings module may still be loading
 *  while this one is first read). */
function hook(): void {
  if (hooked) return;
  hooked = true;
  saver = saverOn();
  onSettings(() => {
    saver = saverOn();
    wake();
  });
  reducedQuery?.addEventListener?.('change', () => {
    for (const l of layers) l.paintStill();
    wake();
  });
  document.addEventListener('visibilitychange', () => wake());
}

const plan = (): MotionPlan => motionPlan({ reduced: !!reducedQuery?.matches, saver, hidden: typeof document !== 'undefined' && document.hidden });

/** Start the shared loop if a layer is showing and things may move; it stops itself when none is. */
function wake(): void {
  if (raf || idle || !plan().run || ![...layers].some((l) => l.showing)) return;
  gate.reset();
  raf = requestAnimationFrame(tick);
}
function tick(now: number): void {
  raf = 0;
  const p = plan();
  const shown = [...layers].filter((l) => l.showing);
  if (!p.run || !shown.length) return;
  const live = shown.filter((l) => l.visible(now));
  if (!live.length) {
    idle = window.setTimeout(() => {
      idle = 0;
      wake();
    }, 300);
    return;
  }
  raf = requestAnimationFrame(tick);
  if (!gate.pass(now, p.fps)) return;
  for (const l of live) l.paint(now / 1000, p);
}

export class AmbientLayer {
  /** The layer: lay it just over the painting, under whatever stands in the scene. */
  readonly root = document.createElement('div');
  private base = document.createElement('canvas');
  private light = document.createElement('canvas');
  private g = this.base.getContext('2d')!;
  private gl = this.light.getContext('2d')!;
  private painter: LifePainter;
  private lit: LifePainter;
  private img: HTMLImageElement | null = null;
  private place: Place | null = null;
  /** On the screen (and laid out), as the page's observer last said. */
  showing = false;
  private inView = false;
  /** Whether it has been on a page at all (a layer made with a card that is later thrown away goes when the card does). */
  private placed = false;
  get gone(): boolean {
    return this.placed && !this.root.isConnected;
  }
  private seen = new IntersectionObserver((e) => {
    this.inView = e.some((x) => x.isIntersecting);
    this.placed ||= this.root.isConnected;
    if (this.placed && !this.root.isConnected) return this.dispose();
    this.showing = !this.still && this.inView && !!this.place;
    if (this.inView) this.paintStill();
    wake();
  });
  private sized = new ResizeObserver(() => this.layout());

  constructor(
    life: SceneLife,
    url: string,
    private fit: Fit = { fit: 'fill' },
    cls = '',
    /** HEROES-STILL: a layer that never moves: its light is painted at rest, as with reduced motion, and it never joins the loop (the
     *  Heroes tab's tavern: the owner, "the heroes overview screens don't need a moving animation behind the art"). */
    private readonly still = false,
  ) {
    hook();
    // (layers whose cards have been thrown away go now)
    for (const l of layers) if (l.gone) l.dispose();
    this.painter = new LifePainter(life);
    this.lit = new LifePainter(life, false, true);
    this.root.className = `ambLayer${cls ? ` ${cls}` : ''}`;
    this.root.setAttribute('aria-hidden', 'true');
    this.base.className = 'ambBase';
    this.light.className = 'ambLight';
    this.root.append(this.base, this.light);
    void loadImage(url).then((im) => {
      this.img = im;
      this.layout();
    }).catch(() => undefined);
    this.seen.observe(this.root);
    this.sized.observe(this.root);
    layers.add(this);
  }

  private vis = { at: -1e9, on: true };
  /** Whether it can be seen: an observer counts a page hidden by `visibility` (the home's pages, all but the one on show) as on the
   *  screen, so that is asked of the page itself, a few times a second. */
  visible(now: number): boolean {
    if (now - this.vis.at > 300) {
      const r = this.root as HTMLElement & { checkVisibility?: (o: object) => boolean };
      this.vis = { at: now, on: r.checkVisibility ? r.checkVisibility({ visibilityProperty: true, opacityProperty: true }) : true };
    }
    return this.vis.on;
  }

  /** Stop for good (the page that held it is gone). */
  dispose(): void {
    this.seen.disconnect();
    this.sized.disconnect();
    layers.delete(this);
    this.root.remove();
  }

  private layout(): void {
    const im = this.img;
    this.placed ||= this.root.isConnected;
    const w = this.root.clientWidth;
    const h = this.root.clientHeight;
    if (!im || !w || !h) return;
    // (the moving parts at up to two device pixels a css pixel, sharp as the painting under them; the soft light at one)
    const k = Math.min(2, window.devicePixelRatio || 1);
    const size = (c: HTMLCanvasElement, k: number) => {
      const cw = Math.round(w * k);
      const ch = Math.round(h * k);
      if (c.width !== cw || c.height !== ch) {
        c.width = cw;
        c.height = ch;
      }
    };
    size(this.base, k);
    size(this.light, 1);
    this.place = placeIn(this.base.width, this.base.height, im.naturalWidth, im.naturalHeight, this.fit);
    this.painter.layout(im, im.naturalWidth, im.naturalHeight, this.place);
    this.lit.layout(im, im.naturalWidth, im.naturalHeight, placeIn(w, h, im.naturalWidth, im.naturalHeight, this.fit));
    this.showing = !this.still && this.inView;
    this.paintStill();
    wake();
  }

  /** One frame (the shared loop calls it). */
  paint(t: number, p: MotionPlan): void {
    if (!this.img || !this.place) return;
    const g = this.g;
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.imageSmoothingEnabled = true;
    g.clearRect(0, 0, this.base.width, this.base.height);
    this.painter.regions(g, t, p);
    this.painter.smoke(g, t, p);
    const gl = this.gl;
    gl.globalCompositeOperation = 'source-over';
    gl.globalAlpha = 1;
    gl.clearRect(0, 0, this.light.width, this.light.height);
    this.lit.lights(gl, t, p);
  }

  /** The picture as it stands (lit, at rest): drawn whenever the layer is laid out or comes into view, and the only frame with
   *  reduced motion. */
  paintStill(): void {
    const p = plan();
    this.paint(performance.now() / 1000, p.run && !this.still ? p : { ...p, run: false });
  }
}
