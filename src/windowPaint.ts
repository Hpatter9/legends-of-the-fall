// HERO-WINDOWS: lays one window on a canvas: the glass inside its arch, the arch's stone lit by it, and the rank's metal round it.
import { ARCH, HOLE, type RankLook } from './heroWindowRules';

export type Pic = HTMLImageElement | ImageBitmap | HTMLCanvasElement;

/** The opening's outline, as a path at (`x`, `y`), `s` canvas px an arch unit, drawn in by `inset` arch units. */
export function holePath(g: CanvasRenderingContext2D | Path2D, x: number, y: number, s: number, inset = 0): void {
  const r = ARCH.r - inset;
  const sy = ARCH.spring;
  const half = (ARCH.cr - ARCH.cl) / 2;
  const up = Math.acos(half / r);
  const X = (v: number) => x + v * s;
  const Y = (v: number) => y + v * s;
  g.moveTo(X(ARCH.left + inset), Y(ARCH.foot));
  g.lineTo(X(ARCH.left + inset), Y(sy));
  g.arc(X(ARCH.cr), Y(sy), r * s, Math.PI, Math.PI + up);
  g.arc(X(ARCH.cl), Y(sy), r * s, -up, 0);
  g.lineTo(X(ARCH.right - inset), Y(ARCH.foot));
}

// (on the page, or in `glassWorker.ts`, where there is no document)
const canvasOf = (w: number, h: number): HTMLCanvasElement => {
  const [W, H] = [Math.max(1, Math.round(w)), Math.max(1, Math.round(h))];
  return typeof document === 'undefined' ? (new OffscreenCanvas(W, H) as unknown as HTMLCanvasElement) : Object.assign(document.createElement('canvas'), { width: W, height: H });
};

/** A window's light: its glass made very small and soft, laid on the stone round it and moved by the page's life. */
export function glowOf(glass: Pic): HTMLCanvasElement {
  const a = canvasOf(10, 14);
  const g = a.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(glass, 0, 0, 10, 14);
  const b = canvasOf(40, 56);
  const h = b.getContext('2d')!;
  h.imageSmoothingQuality = 'high';
  h.drawImage(a, 0, 0, 40, 56);
  // (soft to nothing at its edges, so it never shows a side)
  h.globalCompositeOperation = 'destination-in';
  h.setTransform(20, 0, 0, 28, 20, 28);
  const f = h.createRadialGradient(0, 0, 0.1, 0, 0, 1);
  f.addColorStop(0, '#000');
  f.addColorStop(0.55, '#000a');
  f.addColorStop(1, '#0000');
  h.fillStyle = f;
  h.fillRect(-1, -1, 2, 2);
  return b;
}

/** A window whole in its arch, as a picture of its own: `s` canvas px an arch unit, widened by `kx`. No `glass`: night in the opening. */
export function layBody(s: number, kx: number, glass: Pic | null, arch: Pic, look: RankLook, dark: boolean, glow: Pic | null): HTMLCanvasElement {
  const w = ARCH.w * s;
  const body = canvasOf(Math.ceil(w * kx), Math.ceil(ARCH.h * s));
  const g = body.getContext('2d')!;
  // (its width a whole number of px, so two side by side share an edge)
  g.scale(body.width / w, 1);
  const [x, y] = [0, 0];
  g.imageSmoothingQuality = 'high';
  // the glass, a little past the opening's edge so no gap shows
  g.save();
  g.beginPath();
  holePath(g, x, y, s, -2);
  g.clip();
  if (glass) g.drawImage(glass, x + (HOLE.x - 2) * s, y + (HOLE.y - 2) * s, (HOLE.w + 4) * s, (HOLE.h + 4) * s);
  else {
    g.fillStyle = '#0c1420';
    g.fillRect(x, y, w, ARCH.h * s);
  }
  // (the reveal's own shadow, cast on the glass by the stone at its head and sides)
  g.strokeStyle = 'rgb(4 6 12 / .07)';
  for (let i = 1; i <= 7; i++) {
    g.lineWidth = i * 5 * s;
    g.beginPath();
    holePath(g, x, y, s, 0);
    g.stroke();
  }
  if (!dark && glow) {
    // the bright glass's bloom
    g.globalCompositeOperation = 'screen';
    g.globalAlpha = 0.16 * look.light;
    g.drawImage(glow, x + HOLE.x * s, y + HOLE.y * s, HOLE.w * s, HOLE.h * s);
  }
  g.restore();
  // the stone, and the window's colours on it
  const st = canvasOf(Math.ceil(w), Math.ceil(ARCH.h * s));
  const q = st.getContext('2d')!;
  q.imageSmoothingQuality = 'high';
  q.drawImage(arch, 0, 0, w, ARCH.h * s);
  q.globalCompositeOperation = 'source-atop';
  q.fillStyle = dark ? 'rgb(8 12 24 / .5)' : 'rgb(10 12 22 / .16)';
  q.fillRect(0, 0, st.width, st.height);
  if (!dark && glow) {
    q.globalCompositeOperation = 'color-dodge';
    q.globalAlpha = 0.5 * look.light;
    q.drawImage(glow, -0.12 * w, -0.05 * w, w * 1.24, ARCH.h * s * 1.12);
    q.globalCompositeOperation = 'destination-in';
    q.globalAlpha = 1;
    q.drawImage(arch, 0, 0, w, ARCH.h * s);
  }
  g.drawImage(st, x, y);
  if (look.rim && !dark) layRim(g, x, y, s, look);
  return body;
}

/** Lay a window made by `layBody` on a page, its left top at (`x`, `y`), and its colours (`glow`; none for a dark one) on the sill and the
 *  stone under it. */
export function layWindow(g: CanvasRenderingContext2D, x: number, y: number, s: number, kx: number, body: Pic, light: number, glow: Pic | null): void {
  // (on whole px: copied as it is, never drawn again at another size)
  g.drawImage(body, Math.round(x), Math.round(y));
  if (!glow) return;
  const w = ARCH.w * s * kx;
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.36 * light;
  g.drawImage(glow, 0, 22, 40, 34, x - w * 0.02, y + (ARCH.foot - 7) * s, w * 1.04, 92 * s);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
}

/** A candle's flame, its foot at (`x`, `y`), `r` its half height, moving with `t` (0: still). */
export function candleFlame(g: CanvasRenderingContext2D, x: number, y: number, r: number, t: number): void {
  const f = t ? 0.88 + 0.08 * Math.sin(t / 97) + 0.06 * Math.sin(t / 41 + 1) : 0.95;
  const lean = t ? Math.sin(t / 310) * 0.16 + Math.sin(t / 127) * 0.08 : 0;
  g.save();
  g.translate(x, y);
  g.globalCompositeOperation = 'lighter';
  const halo = g.createRadialGradient(0, -r, 0, 0, -r, r * 5.5);
  halo.addColorStop(0, `rgb(255 190 90 / ${0.34 * f})`);
  halo.addColorStop(1, 'rgb(255 150 50 / 0)');
  g.fillStyle = halo;
  g.fillRect(-r * 6, -r * 7, r * 12, r * 12);
  g.globalCompositeOperation = 'source-over';
  const tear = (k: number, c: string) => {
    const h = r * 2.5 * f * k;
    const b = r * 0.55 * k;
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(lean * h, -h);
    g.quadraticCurveTo(b * 1.25 + lean * h * 0.4, -h * 0.42, b * 0.75, -b * 0.35);
    g.quadraticCurveTo(0, b * 0.6, -b * 0.75, -b * 0.35);
    g.quadraticCurveTo(-b * 1.25 + lean * h * 0.4, -h * 0.42, lean * h, -h);
    g.fill();
  };
  tear(1, '#ff9a2ecc');
  tear(0.78, '#ffc95a');
  tear(0.5, '#fff6d8');
  g.restore();
}

/** The rank's metal, set round the opening in the stone: a dark seat, the metal, its light along the inner edge, and its bosses. */
function layRim(g: CanvasRenderingContext2D, x: number, y: number, s: number, look: RankLook): void {
  const [lo, mid, hi] = look.rim!;
  const line = (inset: number, w: number, c: string | CanvasGradient) => {
    g.beginPath();
    holePath(g, x, y, s, inset);
    g.lineWidth = w * s;
    g.strokeStyle = c;
    g.stroke();
  };
  g.lineJoin = 'round';
  // (the metal catches the light in bands down its length)
  const m = g.createLinearGradient(x, y + ARCH.top * s, x + ARCH.w * s * 0.5, y + ARCH.foot * s);
  [mid, hi, mid, lo, mid, hi, mid, lo].forEach((c, i, all) => m.addColorStop(i / (all.length - 1), c));
  line(-5, 17, '#0a0806cc');
  line(-5, 12.5, lo);
  line(-5, 9.5, m);
  line(-7.5, 2, hi);
  line(-1, 1.6, '#0008');
  if (!look.bosses) return;
  const boss = (bx: number, by: number, r: number) => {
    const X = x + bx * s;
    const Y = y + by * s;
    const R = r * s;
    const c = g.createRadialGradient(X - R * 0.3, Y - R * 0.35, R * 0.05, X, Y, R);
    c.addColorStop(0, '#fff');
    c.addColorStop(0.35, look.rays ? '#bfe6ff' : '#ff9a8a');
    c.addColorStop(1, look.rays ? '#2a63b8' : '#8a1020');
    g.fillStyle = lo;
    g.beginPath();
    g.arc(X, Y, R * 1.75, 0, 7);
    g.fill();
    g.fillStyle = mid;
    g.beginPath();
    g.arc(X, Y, R * 1.5, 0, 7);
    g.fill();
    g.fillStyle = c;
    g.beginPath();
    g.arc(X, Y, R, 0, 7);
    g.fill();
  };
  boss(ARCH.w / 2, ARCH.top - 5, 9);
  boss(ARCH.left - 5, ARCH.spring, 7);
  boss(ARCH.right + 5, ARCH.spring, 7);
}
