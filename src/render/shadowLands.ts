// SHADOW-SCENES (docs/notes/shadow-scenes.md): the paper land of each window: what stands on its horizon, the ground the figures walk on, and
// something near at the picture's edges, all cut from black paper in code (a land's shapes are drawn as the films draw theirs; its colours are
// its painting's, in the glass). Each is drawn once a land onto a canvas.

import type { Shape } from './shadowRules';

type G = CanvasRenderingContext2D;
const rnd = (seed: number): (() => number) => {
  let s = seed * 9301 + 49297;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
};
const poly = (g: G, p: readonly (readonly [number, number])[]): void => {
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
/** Rolling ground from `y`, `amp` high, along the whole width. */
function ground(g: G, w: number, h: number, y: number, amp: number, seed: number, step = 14): void {
  g.beginPath();
  g.moveTo(0, h);
  for (let x = 0; x <= w + step; x += step) g.lineTo(x, y + amp * (Math.sin(x * 0.006 + seed) * 0.6 + Math.sin(x * 0.017 + seed * 2) * 0.3 + Math.sin(x * 0.051 + seed * 5) * 0.1));
  g.lineTo(w, h);
  g.closePath();
  g.fill();
}
function branch(g: G, x: number, y: number, len: number, a: number, w: number, r: () => number, depth: number): void {
  const x2 = x + Math.cos(a) * len;
  const y2 = y + Math.sin(a) * len;
  g.lineWidth = Math.max(1, w);
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + Math.cos(a + 0.25) * len * 0.5, y + Math.sin(a + 0.25) * len * 0.5, x2, y2);
  g.stroke();
  if (depth <= 0) return;
  const n = depth > 2 ? 3 : 2;
  for (let i = 0; i < n; i++) branch(g, x + (x2 - x) * (0.55 + 0.45 * r()), y + (y2 - y) * (0.55 + 0.45 * r()), len * (0.55 + 0.2 * r()), a + (r() - 0.5) * 1.7, w * 0.55, r, depth - 1);
}
const pine = (g: G, x: number, y: number, h: number): void => {
  for (let i = 0; i < 6; i++) {
    const t = i / 6;
    const w = h * (0.07 + 0.2 * t);
    poly(g, [[x, y - h * (1 - t * 0.86)], [x + w, y - h * (0.74 - t * 0.74)], [x + w * 0.45, y - h * (0.76 - t * 0.74)], [x - w * 0.45, y - h * (0.76 - t * 0.74)], [x - w, y - h * (0.74 - t * 0.74)]]);
  }
  g.fillRect(x - h * 0.02, y - h * 0.1, h * 0.04, h * 0.14);
};
const palm = (g: G, x: number, y: number, h: number, lean: number): void => {
  g.lineCap = 'round';
  g.lineWidth = h * 0.045;
  const tx = x + lean * h;
  const ty = y - h;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + lean * h * 0.2, y - h * 0.6, tx, ty);
  g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI + (i / 7) * Math.PI;
    const l = h * (0.4 + 0.08 * Math.sin(i * 3));
    g.beginPath();
    g.moveTo(tx, ty);
    g.quadraticCurveTo(tx + Math.cos(a) * l * 0.6, ty + Math.sin(a) * l * 0.55 - h * 0.06, tx + Math.cos(a) * l, ty + Math.sin(a) * l * 0.35 + h * 0.16);
    g.quadraticCurveTo(tx + Math.cos(a) * l * 0.55, ty + Math.sin(a) * l * 0.35 + h * 0.02, tx, ty + h * 0.03);
    g.fill();
  }
};
const grave = (g: G, x: number, y: number, h: number, kind: number, tilt: number): void => {
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  const w = h * 0.56;
  if (kind === 0) {
    g.beginPath();
    g.moveTo(-w / 2, h * 0.1);
    g.lineTo(-w / 2, -h * 0.65);
    g.arc(0, -h * 0.65, w / 2, Math.PI, 0);
    g.lineTo(w / 2, h * 0.1);
    g.fill();
  } else {
    g.fillRect(-h * 0.08, -h * 1.1, h * 0.16, h * 1.2);
    g.fillRect(-h * 0.32, -h * 0.84, h * 0.64, h * 0.15);
    if (kind === 2) {
      g.lineWidth = h * 0.06;
      g.beginPath();
      g.arc(0, -h * 0.76, h * 0.22, 0, 7);
      g.stroke();
    }
  }
  g.restore();
};
const column = (g: G, x: number, y: number, h: number, w: number, broken: boolean): void => {
  g.fillRect(x - w / 2, y - h, w, h + 4);
  g.fillRect(x - w * 0.8, y - h * 0.05, w * 1.6, h * 0.06);
  if (broken) poly(g, [[x - w / 2, y - h], [x - w * 0.2, y - h - w * 0.7], [x + w * 0.1, y - h - w * 0.2], [x + w / 2, y - h - w * 0.5], [x + w / 2, y - h + 2]]);
  else {
    g.fillRect(x - w * 0.8, y - h, w * 1.6, h * 0.05);
    g.fillRect(x - w, y - h - h * 0.03, w * 2, h * 0.035);
  }
};
const torii = (g: G, x: number, y: number, h: number): void => {
  const w = h * 0.95;
  poly(g, [[x - w * 0.36, y - h * 0.9], [x - w * 0.28, y - h * 0.9], [x - w * 0.3, y + 4], [x - w * 0.42, y + 4]]);
  poly(g, [[x + w * 0.28, y - h * 0.9], [x + w * 0.36, y - h * 0.9], [x + w * 0.42, y + 4], [x + w * 0.3, y + 4]]);
  g.fillRect(x - w * 0.42, y - h * 0.72, w * 0.84, h * 0.07);
  g.beginPath();
  g.moveTo(x - w * 0.62, y - h * 1.06);
  g.quadraticCurveTo(x, y - h * 0.92, x + w * 0.62, y - h * 1.06);
  g.lineTo(x + w * 0.56, y - h * 0.9);
  g.quadraticCurveTo(x, y - h * 0.8, x - w * 0.56, y - h * 0.9);
  g.fill();
  g.fillRect(x - w * 0.04, y - h * 0.9, w * 0.08, h * 0.2);
};
const tent = (g: G, x: number, y: number, h: number): void => {
  poly(g, [[x, y - h], [x + h * 0.7, y + 4], [x - h * 0.7, y + 4]]);
  g.lineWidth = h * 0.05;
  g.beginPath();
  g.moveTo(x - h * 0.1, y - h * 1.18);
  g.lineTo(x + h * 0.06, y - h * 0.9);
  g.moveTo(x + h * 0.1, y - h * 1.18);
  g.lineTo(x - h * 0.06, y - h * 0.9);
  g.stroke();
};
const banner = (g: G, x: number, y: number, h: number, s: number): void => {
  g.fillRect(x - h * 0.012, y - h, h * 0.024, h + 4);
  poly(g, [[x, y - h * 0.97], [x + s * h * 0.3, y - h * 0.94], [x + s * h * 0.22, y - h * 0.82], [x + s * h * 0.32, y - h * 0.66], [x, y - h * 0.7]]);
};
const crystal = (g: G, x: number, y: number, h: number, a: number): void => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  const w = h * 0.17;
  poly(g, [[0, -h], [w, -h * 0.74], [w * 0.8, h * 0.1], [-w * 0.8, h * 0.1], [-w, -h * 0.66]]);
  g.restore();
};

/** The horizon: `far` across the picture's width, its feet at `y`. */
export function drawFar(g: G, w: number, h: number, y: number, shape: Shape, seed: number): void {
  const r = rnd(seed + 3);
  g.fillStyle = g.strokeStyle = '#000';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const u = w / 720;
  const row = (n: number, f: (x: number, i: number) => void): void => {
    for (let i = 0; i < n; i++) f(((i + 0.5 + (r() - 0.5) * 0.6) / n) * w, i);
  };
  switch (shape) {
    case 'pines':
      ground(g, w, h, y, 26 * u, seed);
      row(15, (x) => pine(g, x, y + 8 * u, (130 + r() * 170) * u));
      break;
    case 'bare':
      ground(g, w, h, y, 30 * u, seed);
      row(6, (x) => branch(g, x, y + 10 * u, (90 + r() * 50) * u, -Math.PI / 2 + (r() - 0.5) * 0.3, 9 * u, r, 4));
      break;
    case 'palms':
    case 'dunes':
      ground(g, w, h, y - 24 * u, 60 * u, seed, 10);
      row(3, (x) => palm(g, x, y - 10 * u, (90 + r() * 60) * u, (r() - 0.5) * 0.4));
      break;
    case 'graves':
      ground(g, w, h, y, 34 * u, seed);
      row(11, (x, i) => grave(g, x, y + 4 * u, (44 + r() * 46) * u, i % 3, (r() - 0.5) * 0.4));
      branch(g, w * 0.16, y + 10 * u, 150 * u, -1.4, 15 * u, r, 5);
      break;
    case 'tents':
      ground(g, w, h, y, 18 * u, seed);
      row(6, (x) => tent(g, x, y + 6 * u, (80 + r() * 60) * u));
      row(4, (x, i) => banner(g, x + 40 * u, y, (170 + r() * 80) * u, i % 2 ? 1 : -1));
      row(9, (x) => poly(g, [[x, y + 8 * u], [x + 9 * u, y + 8 * u], [x + 26 * u, y - 52 * u]]));
      break;
    case 'columns':
      ground(g, w, h, y, 12 * u, seed);
      row(7, (x) => column(g, x, y + 4 * u, (150 + r() * 200) * u, 24 * u, r() < 0.5));
      break;
    case 'torii':
      ground(g, w, h, y, 22 * u, seed);
      torii(g, w * 0.3, y + 6 * u, 230 * u);
      torii(g, w * 0.66, y + 2 * u, 130 * u);
      torii(g, w * 0.86, y, 84 * u);
      row(5, (x) => pine(g, x, y + 8 * u, (60 + r() * 50) * u));
      break;
    case 'crystals':
      ground(g, w, h, y, 26 * u, seed);
      row(16, (x) => crystal(g, x, y + 10 * u, (60 + r() * 190) * u, (r() - 0.5) * 0.9));
      break;
    case 'volcano':
      poly(g, [[w * 0.06, h], [w * 0.36, y - 230 * u], [w * 0.42, y - 214 * u], [w * 0.5, y - 236 * u], [w * 0.58, y - 212 * u], [w * 0.64, y - 226 * u], [w * 0.98, h]]);
      ground(g, w, h, y, 30 * u, seed, 9);
      row(8, (x) => poly(g, [[x - 22 * u, y + 12 * u], [x + (r() - 0.5) * 20 * u, y - (30 + r() * 70) * u], [x + 26 * u, y + 12 * u]]));
      break;
    case 'stacks':
      ground(g, w, h, y, 8 * u, seed);
      row(6, (x) => {
        const hh = (170 + r() * 190) * u;
        const ww = (34 + r() * 22) * u;
        poly(g, [[x - ww * 0.4, y - hh], [x + ww * 0.4, y - hh], [x + ww * 0.62, y + 4], [x - ww * 0.62, y + 4]]);
        g.fillRect(x - ww * 0.55, y - hh, ww * 1.1, 12 * u);
      });
      for (const [cx, cr] of [[0.2, 70], [0.78, 96]] as const) {
        g.lineWidth = 17 * u;
        g.beginPath();
        g.arc(cx * w, y - 30 * u, cr * u, 0, 7);
        g.stroke();
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          g.beginPath();
          g.moveTo(cx * w + Math.cos(a) * cr * u, y - 30 * u + Math.sin(a) * cr * u);
          g.lineTo(cx * w + Math.cos(a) * (cr + 18) * u, y - 30 * u + Math.sin(a) * (cr + 18) * u);
          g.stroke();
        }
      }
      break;
    case 'reeds':
      ground(g, w, h, y, 12 * u, seed);
      row(3, (x) => branch(g, x, y + 10 * u, 130 * u, -Math.PI / 2 + (r() - 0.5) * 0.9, 15 * u, r, 4));
      g.lineWidth = 3 * u;
      row(46, (x) => {
        const l = (40 + r() * 90) * u;
        const b = (r() - 0.5) * 34 * u;
        g.beginPath();
        g.moveTo(x, y + 6 * u);
        g.quadraticCurveTo(x, y - l * 0.6, x + b, y - l);
        g.stroke();
        if (r() < 0.4) g.fillRect(x + b - 4 * u, y - l - 4 * u, 8 * u, 24 * u);
      });
      break;
    case 'mill': {
      ground(g, w, h, y, 34 * u, seed);
      const mx = w * 0.74;
      poly(g, [[mx - 26 * u, y - 150 * u], [mx + 26 * u, y - 150 * u], [mx + 42 * u, y + 10 * u], [mx - 42 * u, y + 10 * u]]);
      poly(g, [[mx - 34 * u, y - 148 * u], [mx, y - 190 * u], [mx + 34 * u, y - 148 * u]]);
      for (let i = 0; i < 4; i++) {
        g.save();
        g.translate(mx, y - 150 * u);
        g.rotate(0.4 + (i * Math.PI) / 2);
        g.fillRect(-3 * u, 0, 6 * u, 122 * u);
        g.fillRect(3 * u, 26 * u, 22 * u, 92 * u);
        g.restore();
      }
      for (const x of [0.1, 0.24, 0.42]) poly(g, [[x * w - 40 * u, y + 6 * u], [x * w - 40 * u, y - 30 * u], [x * w, y - 66 * u], [x * w + 40 * u, y - 30 * u], [x * w + 40 * u, y + 6 * u]]);
      break;
    }
    case 'arches':
      // (a hall: three tall arches let the glass through)
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-out';
      for (const [cx, hw, top] of [[0.5, 214, 1010], [0.07, 74, 640], [0.93, 74, 640]] as const) {
        const X = cx * w;
        const W = hw * u;
        const T = y - top * u;
        g.beginPath();
        g.moveTo(X - W, y);
        g.lineTo(X - W, T + W * 1.5);
        g.quadraticCurveTo(X - W, T + W * 0.5, X, T);
        g.quadraticCurveTo(X + W, T + W * 0.5, X + W, T + W * 1.5);
        g.lineTo(X + W, y);
        g.fill();
      }
      g.globalCompositeOperation = 'source-over';
      g.fillRect(0, y - 6 * u, w, h - y + 6 * u);
      break;
    case 'keep':
      // (the keep itself is its painting, stood on this: `shadowStage.ts`)
      ground(g, w, h, y, 40 * u, seed);
      row(12, (x) => pine(g, x, y + 8 * u, (50 + r() * 60) * u));
      break;
    default:
      // (peaks: two ranges, one behind the other)
      for (const [base, up, n] of [[y - 30 * u, 250, 5], [y, 150, 7]] as const) {
        const p: [number, number][] = [[0, h]];
        for (let i = 0; i <= n * 2; i++) p.push([(i / (n * 2)) * w, base - (i % 2 ? up * (0.55 + 0.45 * r()) : up * (0.1 + 0.25 * r())) * u]);
        p.push([w, h]);
        poly(g, p);
      }
      row(8, (x) => pine(g, x, y + 10 * u, (50 + r() * 50) * u));
  }
}

/** The ground the figures stand on, black to the picture's foot. */
export function drawGround(g: G, w: number, h: number, y: number, shape: Shape, seed: number): void {
  const u = w / 720;
  const r = rnd(seed + 11);
  g.fillStyle = g.strokeStyle = '#000';
  g.lineCap = 'round';
  const flat = shape === 'arches' || shape === 'stacks' || shape === 'columns';
  ground(g, w, h, y, (flat ? 1 : 7) * u, seed + 4, 8);
  if (flat) return;
  const stones = shape === 'volcano' || shape === 'peaks' || shape === 'crystals' || shape === 'dunes' || shape === 'palms';
  for (let i = 0; i < (stones ? 16 : 60); i++) {
    const x = r() * w;
    const l = (stones ? 8 + r() * 12 : 8 + r() * 20) * u;
    if (stones) poly(g, [[x - l, y + 6 * u], [x - l * 0.4, y - l * 0.6], [x + l * 0.5, y - l * 0.4], [x + l, y + 6 * u]]);
    else {
      g.lineWidth = 2.4 * u;
      g.beginPath();
      g.moveTo(x, y + 6 * u);
      g.quadraticCurveTo(x + 2 * u, y - l * 0.5, x + (r() - 0.4) * 14 * u, y - l);
      g.stroke();
    }
  }
}

/** Something near at the picture's sides, soft and large: it frames the stage and slides past quicker than it. */
export function drawNear(g: G, w: number, h: number, shape: Shape, seed: number): void {
  const u = w / 720;
  const r = rnd(seed + 23);
  g.fillStyle = g.strokeStyle = '#000';
  g.lineCap = 'round';
  const foot = h * 0.86;
  switch (shape) {
    case 'pines':
      g.fillRect(-34 * u, 0, 66 * u, h);
      g.fillRect(w - 26 * u, 0, 60 * u, h);
      for (let i = 0; i < 9; i++) {
        const left = i % 2 === 0;
        branch(g, left ? 22 * u : w - 16 * u, (60 + i * 74 + r() * 30) * u, (90 + r() * 60) * u, left ? -0.25 - r() * 0.5 : Math.PI + 0.25 + r() * 0.5, 9 * u, r, 3);
      }
      break;
    case 'bare':
      branch(g, -20 * u, foot, 330 * u, -1.35, 46 * u, r, 5);
      branch(g, w + 26 * u, h * 0.3, 210 * u, Math.PI + 0.5, 20 * u, r, 4);
      break;
    case 'palms':
      palm(g, w * 0.02, foot, 560 * u, 0.1);
      break;
    case 'columns':
      column(g, 8 * u, foot, h, 74 * u, false);
      column(g, w - 6 * u, foot, h, 74 * u, false);
      break;
    case 'crystals':
      for (let i = 0; i < 4; i++) {
        crystal(g, (-6 + i * 20) * u, foot, (420 - i * 90) * u, 0.12 + i * 0.16);
        crystal(g, w - (-10 + i * 18) * u, foot, (340 - i * 70) * u, -0.14 - i * 0.16);
      }
      break;
    case 'reeds':
      g.lineWidth = 7 * u;
      for (let i = 0; i < 16; i++) {
        const left = i % 2 === 0;
        const x = left ? r() * 90 * u : w - r() * 80 * u;
        const l = (260 + r() * 260) * u;
        g.beginPath();
        g.moveTo(x, foot);
        g.quadraticCurveTo(x, foot - l * 0.6, x + (left ? 1 : -1) * r() * 90 * u, foot - l);
        g.stroke();
      }
      break;
    default:
  }
}

/** A rook on the wing, its four beats side by side in a cell each of `s` px, flying to the right. */
export function drawRook(g: G, s: number): void {
  g.fillStyle = '#000';
  [-0.34, -0.1, 0.2, 0.02].forEach((up, i) => {
    g.save();
    g.translate((i + 0.5) * s, s * 0.5);
    g.beginPath();
    g.ellipse(0, 0, s * 0.17, s * 0.055, 0, 0, 7);
    g.fill();
    poly(g, [[-s * 0.14, 0], [-s * 0.3, -s * 0.05], [-s * 0.27, s * 0.05]]);
    poly(g, [[s * 0.13, -s * 0.04], [s * 0.27, s * 0.005], [s * 0.13, s * 0.04]]);
    for (const [back, k] of [[-0.05, 1], [0.05, 0.8]] as const) poly(g, [[s * 0.08, -s * 0.02], [s * (back + 0.02), s * up * 0.75 * k], [s * (back - 0.1), s * up * 1.2 * k], [s * (back - 0.13), s * up * 0.8 * k], [s * (back - 0.17), s * up * 0.72 * k], [-s * 0.11, s * 0.02]]);
    g.restore();
  });
}

/** How many of a letter's lines are written in its last cell, and the shape of a cell. */
export const LETTER_LINES = 7;
/** A sealed letter, its lines written one more in each cell (`w` by `h` px each): black paper, the writing and the seal cut through it. */
export function drawLetter(g: G, w: number, h: number): void {
  for (let i = 0; i <= LETTER_LINES; i++) {
    const r = rnd(5);
    g.save();
    g.translate(i * w, 0);
    g.fillStyle = '#000';
    // (a sheet of parchment, its edges torn, its foot curling)
    g.beginPath();
    for (let k = 0; k <= 22; k++) g.lineTo(w * 0.12 + (k / 22) * w * 0.76, h * 0.07 + (r() - 0.5) * h * 0.012);
    for (let k = 0; k <= 26; k++) g.lineTo(w * (0.88 + 0.02 * Math.sin(k * 0.5)) + (r() - 0.5) * w * 0.016, h * 0.07 + (k / 26) * h * 0.85);
    for (let k = 0; k <= 22; k++) g.lineTo(w * 0.88 - (k / 22) * w * 0.76, h * (0.92 + 0.02 * Math.sin(k * 0.4)) + (r() - 0.5) * h * 0.012);
    for (let k = 0; k <= 26; k++) g.lineTo(w * (0.12 - 0.015 * Math.sin(k * 0.45)) + (r() - 0.5) * w * 0.016, h * 0.92 - (k / 26) * h * 0.85);
    g.fill();
    g.strokeStyle = '#fff';
    g.lineWidth = h * 0.011;
    g.lineCap = 'round';
    for (let k = 0; k < i; k++) {
      const y = h * (0.19 + k * 0.075);
      let x = w * 0.22;
      const end = w * (k === LETTER_LINES - 1 ? 0.5 : 0.78);
      while (x < end) {
        const l = w * (0.04 + r() * 0.09);
        g.beginPath();
        for (let q = 0; q <= 8; q++) g.lineTo(x + (q / 8) * l, y + Math.sin(q * 1.9 + x) * h * 0.009);
        g.stroke();
        x += l + w * 0.035;
      }
    }
    // (the seal, a dragon's ring)
    g.lineWidth = h * 0.012;
    g.beginPath();
    g.arc(w * 0.66, h * 0.81, h * 0.052, 0, 7);
    g.stroke();
    g.fillStyle = '#fff';
    poly(g, [[w * 0.66, h * 0.775], [w * 0.7, h * 0.82], [w * 0.66, h * 0.845], [w * 0.62, h * 0.82]]);
    g.restore();
  }
}
