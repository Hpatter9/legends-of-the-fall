// THE DARK CHAPEL (docs/notes/dark-chapel.md): the nine windows of the first pick, each drawn twice as leaded glass (dark, and alight) with the
// Heroes page's own glass (`render/glassGl.ts`, `windowPaint.ts`), and shown anywhere between the two. A window is drawn once; the glass's
// canvas is let go when the nine are done, and nothing here runs at rest.

import { faceBox, faceUrl } from './heroFaceRules';
import { ARCH, HOLE, cropOf, fillOrder, panesOf, rankLook, rgbOf } from './heroWindowRules';
import { WINDOW_DATA } from './heroWindowsData';
import { GlassGl } from './render/glassGl';
import { loadImage } from './render/loadImage';
<<<<<<< HEAD
import { glowOf, holePath, layWindow } from './windowPaint';
=======
import { glowOf, holePath, layBody, layWindow } from './windowPaint';
>>>>>>> origin/main

/** Points across a window's filling (its height follows the opening's shape). */
const FILL_W = 45;

export interface ChapelWindow {
  dark: HTMLCanvasElement;
  lit: HTMLCanvasElement;
  order: Float32Array;
}

const canvasOf = (w: number, h: number): HTMLCanvasElement => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

/** Draw the windows one a frame, each handed over (`ready`) as it is done: `s` canvas px an arch unit, widened by `kx`. `live` false stops it. */
export async function drawWindows(kinds: readonly string[], s: number, kx: number, live: () => boolean, ready: (kind: string, w: ChapelWindow) => void): Promise<void> {
  const arch = await loadImage('ui/hero-windows/arch.webp');
  let gl: GlassGl | null = new GlassGl();
  const [w, h] = [Math.round(HOLE.w * s * kx), Math.round(HOLE.h * s)];
  // (all asked for at once, drawn in the order they are laid)
  const asked = kinds.map((k) => Promise.all([loadImage(faceUrl(k, 0)), loadImage(`ui/hero-windows/${k}.webp`)]).catch(() => null));
  for (const [i, kind] of kinds.entries()) {
    const got = await asked[i];
    await new Promise((r) => requestAnimationFrame(r));
    if (!live()) break;
    const d = WINDOW_DATA[kind];
    const face = faceBox(kind, 0);
    if (!got || !d || !face) continue;
    const [art, lead] = got;
    const crop = cropOf(kind, face, false);
    const panes = panesOf(kind, false);
    const look = rankLook(0, 0);
    const picture = (dark: boolean): HTMLCanvasElement => {
      const glass = canvasOf(w, h);
      const g = glass.getContext('2d')!;
      if (gl?.lost) gl = null;
      if (gl?.draw({ art, lead, crop, glass: d.glass.map(rgbOf), panes, lum: d.lum, whole: d.whole, line: 0.0085, metal: look.lead, light: look.light, dark, shape: true }, w, h)) g.drawImage(gl.canvas, 0, 0);
      else {
        // (no glass to be had here: the painting before its class's light, unleaded)
        const f = g.createRadialGradient(w / 2, h * 0.38, 0, w / 2, h * 0.45, h * 0.7);
        (dark ? ['1d2b42', '131d2e', '0a101c'] : d.glass).forEach((c, n) => f.addColorStop(n / 2, `#${c}`));
        g.fillStyle = f;
        g.fillRect(0, 0, w, h);
        if (dark) g.filter = 'brightness(.12)';
        g.drawImage(art, (-crop[0] / crop[2]) * w, (-crop[1] / crop[3]) * h, w / crop[2], h / crop[3]);
      }
      const whole = canvasOf(ARCH.w * s * kx, ARCH.h * s);
<<<<<<< HEAD
      layWindow(whole.getContext('2d')!, 0, 0, s, kx, glass, arch, look, dark, glowOf(glass));
=======
      const glow = glowOf(glass);
      layWindow(whole.getContext('2d')!, 0, 0, s, kx, layBody(s, kx, glass, arch, look, dark, glow), look.light, dark ? null : glow);
>>>>>>> origin/main
      return whole;
    };
    ready(kind, { dark: picture(true), lit: picture(false), order: fillOrder(panes, kind, FILL_W, Math.round((FILL_W * HOLE.h) / HOLE.w)) });
    gl?.forget(art);
    gl?.forget(lead);
  }
  gl?.end();
}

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
  const mask = canvasOf(FILL_W, h);
  const mg = mask.getContext('2d')!;
  const colour = mg.createImageData(FILL_W, h);
  const flare = mg.createImageData(FILL_W, h);
  win.order.forEach((at, i) => {
    const v = Math.max(0, Math.min(1, (k * 1.3 - at) / 0.16));
    colour.data[i * 4 + 3] = v * 255;
    flare.data.set([255, 244, 214, v > 0 ? 190 * Math.max(0, 1 - Math.abs(v - 0.7) / 0.7) : 0], i * 4);
  });
  const hole = [HOLE.x * s * kx, HOLE.y * s, HOLE.w * s * kx, HOLE.h * s] as const;
  const t = canvasOf(win.lit.width, win.lit.height);
  const tg = t.getContext('2d')!;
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
