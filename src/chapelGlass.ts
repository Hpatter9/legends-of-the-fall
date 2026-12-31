// THE DARK CHAPEL (docs/notes/dark-chapel.md): the nine windows of the first pick, each drawn twice as leaded glass (dark, and alight) with the
// Heroes page's own glass (`render/glassGl.ts`, `windowPaint.ts`), and shown anywhere between the two. A window is drawn once; the glass's
// canvas is let go when the nine are done, and nothing here runs at rest. The glass is drawn apart from the page's thread, as the Heroes page's
// is (`glassWorker.ts`; PHONE-PACE), so a tap is answered while they come; where that cannot be had, here, one a frame.

import { faceBox, faceUrl } from './heroFaceRules';
import { ARCH, HOLE, cropOf, fillOrder, panesOf, rankLook, rgbOf } from './heroWindowRules';
import { WINDOW_DATA } from './heroWindowsData';
import type { GlassAsk, GlassReply } from './glassWorker';
import { GlassGl } from './render/glassGl';
import { loadImage } from './render/loadImage';
import { glowOf, holePath, layBody, layWindow, type Pic } from './windowPaint';

/** Points across a window's filling (its height follows the opening's shape). */
const FILL_W = 45;
const ARCH_URL = 'ui/hero-windows/arch.webp';

export interface ChapelWindow {
  dark: HTMLCanvasElement;
  lit: HTMLCanvasElement;
  order: Float32Array;
}

const canvasOf = (w: number, h: number): HTMLCanvasElement => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

/** How long the drawing apart is waited for before the page draws the windows itself. */
const FAR_WAIT_MS = 6000;

/** The windows drawn apart from the page's thread, each asked for by its number: null for one that cannot be had so, and for every one after it. */
function drawApart(): { ask(a: Omit<GlassAsk, 'sig' | 'gen'>): Promise<{ body: ImageBitmap; glow: ImageBitmap } | null>; end(): void } | null {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') return null;
  let w: Worker | null;
  try {
    w = new Worker('glass.js');
  } catch {
    return null;
  }
  const waiting = new Map<string, (r: { body: ImageBitmap; glow: ImageBitmap } | null) => void>();
  let n = 0;
  let quiet = 0;
  const end = () => {
    clearTimeout(quiet);
    w?.terminate();
    w = null;
    for (const f of waiting.values()) f(null);
    waiting.clear();
  };
  // (one that has fallen silent with windows still asked of it is not waited for)
  const heard = () => {
    clearTimeout(quiet);
    if (waiting.size) quiet = window.setTimeout(end, FAR_WAIT_MS);
  };
  w.onerror = end;
  w.onmessage = (e: MessageEvent<GlassReply>) => {
    const { sig, body, glow, fault } = e.data;
    waiting.get(sig)?.(body && glow ? { body, glow } : null);
    waiting.delete(sig);
    if (fault === 'gl') end();
    else heard();
  };
  return {
    ask: (a) =>
      new Promise((ok) => {
        if (!w) return ok(null);
        const sig = String(n++);
        waiting.set(sig, ok);
        w.postMessage({ sig, gen: 0, ...a } satisfies GlassAsk);
        if (waiting.size === 1) heard();
      }),
    end,
  };
}

/** Draw the windows in turn, each handed over (`ready`) as it is done: `s` canvas px an arch unit, widened by `kx`. `live` false stops it. */
export async function drawWindows(kinds: readonly string[], s: number, kx: number, live: () => boolean, ready: (kind: string, w: ChapelWindow) => void): Promise<void> {
  const [w, h] = [Math.round(HOLE.w * s * kx), Math.round(HOLE.h * s)];
  const look = rankLook(0, 0);
  const jobOf = (kind: string) => {
    const d = WINDOW_DATA[kind];
    const face = faceBox(kind, 0);
    return d && face ? { crop: cropOf(kind, face, false), glass: d.glass.map(rgbOf), panes: panesOf(kind, false), lum: d.lum, whole: d.whole, line: 0.0085, metal: look.lead, light: look.light, shape: true } : null;
  };
  const urls = (kind: string) => ({ art: faceUrl(kind, 0), lead: `ui/hero-windows/${kind}.webp` });
  const whole = (body: Pic, glow: Pic | null): HTMLCanvasElement => {
    const c = canvasOf(ARCH.w * s * kx, ARCH.h * s);
    layWindow(c.getContext('2d')!, 0, 0, s, kx, body, look.light, glow);
    return c;
  };
  const hand = (kind: string, job: NonNullable<ReturnType<typeof jobOf>>, dark: HTMLCanvasElement, lit: HTMLCanvasElement) =>
    ready(kind, { dark, lit, order: fillOrder(job.panes, kind, FILL_W, Math.round((FILL_W * HOLE.h) / HOLE.w)) });

  const far = drawApart();
  // (all asked for at once, drawn there in the order they are laid)
  const come = kinds.map((kind) => {
    const job = jobOf(kind);
    if (!far || !job) return null;
    return Promise.all([true, false].map((dark) => far.ask({ ...urls(kind), arch: ARCH_URL, job: { ...job, dark }, w, h, s, kx, look, dark })));
  });
  const left: string[] = [];
  for (const [i, kind] of kinds.entries()) {
    const got = await come[i];
    if (!live()) break;
    const job = jobOf(kind);
    if (!job) continue;
    if (!got?.[0] || !got[1]) {
      left.push(kind);
      continue;
    }
    hand(kind, job, whole(got[0].body, null), whole(got[1].body, got[1].glow));
    for (const p of got) p!.body.close(), p!.glow.close();
  }
  far?.end();
  if (!left.length || !live()) return;

  // here, those that could not be drawn apart
  const arch = await loadImage(ARCH_URL);
  let gl: GlassGl | null = new GlassGl();
  const asked = left.map((k) => Promise.all([loadImage(urls(k).art), loadImage(urls(k).lead)]).catch(() => null));
  for (const [i, kind] of left.entries()) {
    const got = await asked[i];
    await new Promise((r) => requestAnimationFrame(r));
    if (!live()) break;
    const job = jobOf(kind);
    if (!got || !job) continue;
    const [art, lead] = got;
    const picture = (dark: boolean): HTMLCanvasElement => {
      const glass = canvasOf(w, h);
      const g = glass.getContext('2d')!;
      if (gl?.lost) gl = null;
      if (gl?.draw({ ...job, art, lead, dark }, w, h)) g.drawImage(gl.canvas, 0, 0);
      else {
        // (no glass to be had here: the painting before its class's light, unleaded)
        const f = g.createRadialGradient(w / 2, h * 0.38, 0, w / 2, h * 0.45, h * 0.7);
        (dark ? ['1d2b42', '131d2e', '0a101c'] : WINDOW_DATA[kind].glass).forEach((c, n) => f.addColorStop(n / 2, `#${c}`));
        g.fillStyle = f;
        g.fillRect(0, 0, w, h);
        if (dark) g.filter = 'brightness(.12)';
        g.drawImage(art, (-job.crop[0] / job.crop[2]) * w, (-job.crop[1] / job.crop[3]) * h, w / job.crop[2], h / job.crop[3]);
      }
      const glow = glowOf(glass);
      return whole(layBody(s, kx, glass, arch, look, dark, glow), dark ? null : glow);
    };
    hand(kind, job, picture(true), picture(false));
    gl?.forget(art);
    gl?.forget(lead);
  }
  gl?.end();
}

/** What a filling window is put together on, kept from frame to frame: made afresh they were some four pictures a frame to throw away. */
let bench: { mask: HTMLCanvasElement; t: HTMLCanvasElement; colour: ImageData; flare: ImageData } | null = null;
/** Let it go (the page is left). */
export const endBench = (): void => void (bench = null);

/** Show a window at `k` between dark (0) and alight (1) on its own canvas. `fill`: the panes take colour from the middle out, each flaring as it
 *  does, and the stone comes up with them; else the one picture fades into the other. */
export function showWindow(g: CanvasRenderingContext2D, win: ChapelWindow, k: number, fill: boolean, s: number, kx: number): void {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, g.canvas.width, g.canvas.height);
  if (k <= 0 || k >= 1) return void g.drawImage(k <= 0 ? win.dark : win.lit, 0, 0);
  g.drawImage(win.dark, 0, 0);
  g.globalAlpha = fill ? k * k : k;
  g.drawImage(win.lit, 0, 0);
  g.globalAlpha = 1;
  if (!fill) return;
  const h = Math.round(win.order.length / FILL_W);
  if (!bench || bench.mask.height !== h || bench.t.width !== win.lit.width || bench.t.height !== win.lit.height)
    bench = { mask: canvasOf(FILL_W, h), t: canvasOf(win.lit.width, win.lit.height), colour: new ImageData(FILL_W, h), flare: new ImageData(FILL_W, h) };
  const { mask, t, colour, flare } = bench;
  const mg = mask.getContext('2d')!;
  win.order.forEach((at, i) => {
    const v = Math.max(0, Math.min(1, (k * 1.3 - at) / 0.16));
    colour.data[i * 4 + 3] = v * 255;
    flare.data[i * 4] = 255;
    flare.data[i * 4 + 1] = 244;
    flare.data[i * 4 + 2] = 214;
    flare.data[i * 4 + 3] = v > 0 ? 190 * Math.max(0, 1 - Math.abs(v - 0.7) / 0.7) : 0;
  });
  const hole = [HOLE.x * s * kx, HOLE.y * s, HOLE.w * s * kx, HOLE.h * s] as const;
  const tg = t.getContext('2d')!;
  tg.globalCompositeOperation = 'source-over';
  tg.clearRect(0, 0, t.width, t.height);
  tg.imageSmoothingQuality = 'high';
  mg.putImageData(colour, 0, 0);
  tg.drawImage(mask, ...hole);
  tg.globalCompositeOperation = 'source-in';
  tg.drawImage(win.lit, 0, 0);
  // (inside the opening only: its glass not yet filled stays dark under the brightening stone)
  g.save();
  g.scale(kx, 1);
  g.beginPath();
  holePath(g, 0, 0, s, -1);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clip();
  g.drawImage(win.dark, 0, 0);
  g.drawImage(t, 0, 0);
  mg.putImageData(flare, 0, 0);
  g.globalCompositeOperation = 'lighter';
  g.drawImage(mask, ...hole);
  g.restore();
}
