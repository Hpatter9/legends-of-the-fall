// EIDOLON-SHADOW: Aurelan, the Lion of Dawn. His glass is a rose window of night whose panes open one after another, out from where the sun is; and as
// he is light, everything that stands throws a shadow, long while he is low, and it swings and shortens as he rises. Each of his films is one unbroken
// take, from dark into morning. The surprise: the hill they climb in the dark is him; and his mane is the sunrise.
import { GLASSES } from './gl.js';
import { summoner } from './hall.js';
import { W, H, PI, sat, lerp, seg, io, out, inn, sm, back, rnd, wob, key, far, mid, near, glow, img, tex, camSet, camAll, toScreen, poly, ember, halo, block, flame, figure, frameOf, rig, drawRig } from './kit.js';

GLASSES.aurelan = `
uniform vec2 uSun; uniform float uDawn, uRay, uSpan, uStar;
void main(){
  vec2 g = world(); float px = 1.0/uCam.z; vec2 d = g - uSun; float r = length(d), a = atan(d.x, -d.y);        // (the seam of the wheel is straight down, under the hill)
  float K = 15.0, rr = log(r/uCell + 1.0)*3.1; vec2 q = vec2(a/6.28318*K, rr); vec2 id; vec3 v = voro(q, 0.30, id); float sc = min((r + uCell)/3.1, r*6.28318/K + 6.0); float bd = v.z*sc; float cy = v.y; float r1 = h1(id + 3.7), r2 = h1(id + 11.3), r3 = h1(id + 23.1);
  // (each pane opens in its turn)
  float open = smoothstep(0.0, 0.16, uDawn*(1.0 + uSpan + 0.35) - cy/9.0*uSpan - 0.35*r1); float ripe = smoothstep(0.0, 0.9, uDawn*(1.0 + uSpan) - cy/9.0*uSpan);
  vec3 night = r1 < 0.4 ? vec3(0.020, 0.060, 0.075) : r1 < 0.75 ? vec3(0.035, 0.040, 0.085) : vec3(0.060, 0.035, 0.070); night *= 1.15 + 1.5*r2;
  float h = clamp(cy/8.6, 0.0, 1.0); vec3 day = h < 0.30 ? mix(vec3(1.0, 0.93, 0.70), vec3(1.0, 0.72, 0.28), h/0.30) : h < 0.52 ? mix(vec3(1.0, 0.72, 0.28), vec3(0.96, 0.36, 0.36), (h - 0.30)/0.22) : h < 0.74 ? mix(vec3(0.96, 0.36, 0.36), vec3(0.62, 0.36, 0.56), (h - 0.52)/0.22) : mix(vec3(0.62, 0.36, 0.56), vec3(0.13, 0.50, 0.56), (h - 0.74)/0.26);
  if(r3 > 0.86) day = mix(day, vec3(0.20, 0.62, 0.62), 0.7); else if(r3 < 0.10) day = mix(day, vec3(1.0, 0.90, 0.72), 0.6); day *= 0.72 + 0.5*r2;
  float tx = (0.78 + 0.28*vn(g*0.02 + id*3.0) + 0.08*vn(g*vec2(0.3)))*mix(0.62, 1.0, smoothstep(0.0, sc*0.22, bd)); vec3 L = lights(g);
  float ray = 0.55 + 0.9*pow(vn(vec2((a + 0.03*uTime)*7.0, 3.0)), 2.0)*uRay + 0.5*uRay*pow(vn(vec2((a - 0.05*uTime)*17.0, 9.0)), 3.0);
  vec3 c = mix(night*(0.55 + L), day*ray*(0.32 + 1.0*ripe)*(0.5 + 0.75*L), open)*tx; c += day*open*(1.0 - ripe)*0.35*tx;      // (a pane is brightest as it opens)
  // (stars, in the panes still shut)
  vec2 si = floor(g/30.0); vec2 sf = fract(g/30.0) - 0.5 - (h2(si)*0.7 - 0.35); float st = step(0.90, h1(si + 5.0))*smoothstep(0.07, 0.0, length(sf))*(0.5 + 0.5*sin(uTime*(1.0 + 3.0*h1(si)) + 20.0*h1(si + 2.0))); c += vec3(0.75, 0.88, 1.0)*st*(1.0 - open)*uStar;
  // (gold leaf for the leading: thin, and it takes the light)
  float w = uLead*(0.7 + 0.5*clamp(r/900.0, 0.0, 1.0)); c *= smoothstep(w*0.35, w*1.4, bd); float line = smoothstep(w*1.0 + px, w*0.3, bd); c += line*mix(vec3(0.10, 0.12, 0.13), vec3(1.0, 0.74, 0.32), open)*(0.10 + 0.55*open*(0.4 + 0.6*ripe));
  // (the sun itself)
  float s = r/uLightR; c += vec3(1.0, 0.86, 0.55)*uDawn*exp(-s*s*9.0)*0.9;
  o = vec4(c, 1.0);
}`;

const SUN = [1, 0.80, 0.42], LAMP = [1, 0.62, 0.24], ROSE = [1, 0.42, 0.46];
let gwenR, minhR; const tmp = new OffscreenCanvas(W, H).getContext('2d');

// ---- light on the ground, and the shadows in it -------------------------------------------------------------------------------------------------------

/** The field lit from beyond it: `top(x)` the ground's edge; `k` how bright; warm at the far edge, falling off towards us. */
export function field(top, x0, x1, deep, k, col = [255, 190, 104]) { if (k <= 0) return; const g = glow, y = top((x0 + x1) / 2), G = g.createLinearGradient(0, y, 0, y + deep); G.addColorStop(0, `rgba(${col},${0.62 * k})`); G.addColorStop(0.18, `rgba(${col},${0.34 * k})`); G.addColorStop(1, `rgba(${col[0]},${Math.round(col[1] * 0.6)},${Math.round(col[2] * 0.7)},0)`); g.save(); g.fillStyle = G; g.beginPath(); g.moveTo(x0, y + deep); for (let x = x0; x <= x1; x += 24) g.lineTo(x, top(x) + 2); g.lineTo(x1, y + deep); g.fill(); g.restore(); }
/** A shadow thrown towards us over the lit field: `draw(ctx)` draws the thing standing at (0, 0); `dx` how far it leans, `len` how long, for its height. */
export function shade(x, y, dx, len, k, draw) { if (k <= 0) return; const g = glow; g.save(); g.transform(1, 0, -dx, -len, x, y); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = Math.min(1, k); g.fillStyle = g.strokeStyle = '#000'; draw(g); g.restore(); }
/** Only what a lamp shows of a picture's light: its light within `R` of (lx, ly), in the world of plane `c`. */
function byLamp(c, name, o, lx, ly, R, k) { if (k <= 0) return; const li = img[name + '-light'], t = tmp; t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, W, H); t.setTransform(c.getTransform()); t.save(); t.translate(o.x, o.y); t.rotate(o.rot ?? 0); t.scale(o.s * (o.flip ? -1 : 1), o.s); t.translate(-o.foot[0], -o.foot[1]); t.drawImage(li, 0, 0); t.restore(); t.globalCompositeOperation = 'destination-in'; const G = t.createRadialGradient(lx, ly, 0, lx, ly, R); G.addColorStop(0, `rgba(0,0,0,${k})`); G.addColorStop(0.45, `rgba(0,0,0,${0.6 * k})`); G.addColorStop(1, 'rgba(0,0,0,0)'); t.fillStyle = G; t.beginPath(); t.arc(lx, ly, R, 0, 7); t.fill(); t.globalCompositeOperation = 'source-over'; glow.save(); glow.setTransform(1, 0, 0, 1, 0, 0); glow.drawImage(tmp.canvas, 0, 0); glow.restore(); }

// ---- the cast ---------------------------------------------------------------------------------------------------------------------------------------------

/** A lantern on its ring: a cage of iron and the flame in it. */
function lamp(c, x, y, s, t, k, sway = 0, sd = 0) { c.save(); c.translate(x, y); c.rotate(sway); c.scale(s, s); c.lineWidth = 3.4; c.beginPath(); c.arc(0, 6, 9, 0, 7); c.stroke(); poly(c, [[-13, 20], [13, 20], [19, 30], [-19, 30]]); c.fill(); c.fillRect(-17, 72, 34, 7); for (const q of [-15, 0, 15]) c.fillRect(q - 1.6, 28, 3.2, 46); c.restore(); if (k <= 0) return; const X = x - Math.sin(sway) * 54 * s, Y = y + Math.cos(sway) * 54 * s; flame(glow, X, Y + 17 * s, 19 * s, 44 * s, t, sd, k); halo(glow, X, Y, 150 * s, LAMP, 0.55 * k); halo(glow, X, Y, 40 * s, SUN, 0.6 * k); }
/** Gwen: her skirt over her boots, her braid, and the lamp in her hand. `walk` her stride's place (0 when she stands), `lift` the lamp's height. */
function gwen(c, t, o) {
  const st = o.walk ? Math.sin(o.walk) : 0, y = o.y - (o.walk ? 7 * o.s * 5 * Math.abs(Math.cos(o.walk)) : 0), f = o.flip ? -1 : 1, g = { ...o, y, foot: [340, 1752], lit: 0, parts: { a: { rot: 0.26 * st }, b: { rot: -0.26 * st } } }; const p = drawRig(c, gwenR, g);
  const br = (ctx) => { ctx.lineCap = 'round'; const [ax, ay] = p('body', [440, 250]), sw = 26 * o.s * wob(t * 1.4) - 60 * o.s * (o.wind ?? 0) * f; for (let i = 0; i < 9; i++) { const u = i / 8; ctx.beginPath(); ctx.arc(ax + f * 0 + (f < 0 ? -1 : 1) * 46 * o.s * Math.sin(u * 2.2) + sw * u, ay + 470 * o.s * u, (34 - 15 * u) * o.s, 0, 7); ctx.fill(); } }; br(c); block((q) => { q.setTransform(c.getTransform()); br(q); });
  const [hx, hy] = p('body', [150, 560]); return { hand: [hx, hy - (o.lift ?? 0)], lift: o.lift ?? 0, shoulder: p('body', [330, 480]) };
}
const gwenShade = (s, flip) => (g) => { g.scale(s * (flip ? -1 : 1), s); g.translate(-340, -1752); g.drawImage(img.gwen, 0, 0); };
/** Her arm, drawn out to the lamp when it is lifted. */
function arm(c, from, to, w) { for (const q of [c, null]) { const d = (g) => { g.lineCap = 'round'; g.lineWidth = w; g.beginPath(); g.moveTo(...from); g.quadraticCurveTo((from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + w * 0.8, ...to); g.stroke(); }; if (q) d(q); else block((g) => { g.setTransform(c.getTransform()); d(g); }); } }
/** The Lion's head and shoulders. `open` his eyes, `lit` his mane, `crown` whether it shows. */
export function lion(c, t, o) {
  figure(c, 'lion', { foot: [1300, 240], ...o }); const at = (x, y) => { const a = o.rot ?? 0, X = (x - 1300) * o.s * (o.flip ? -1 : 1), Y = (y - 240) * o.s; return [o.x + X * Math.cos(a) - Y * Math.sin(a), o.y + X * Math.sin(a) + Y * Math.cos(a)]; };
  const g = glow; g.save(); g.setTransform(c.getTransform()); for (const [x, y, rx, ry, a] of [[1362, 628, 62, 40, 0.12], [1626, 652, 34, 40, 0.1]]) { const [ex, ey] = at(x, y), k = o.open ?? 1; g.save(); g.translate(ex, ey); g.rotate((o.rot ?? 0) + a); g.scale(o.s, o.s); if (k < 1) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(0, 0, rx * 1.15, ry * 1.2, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; if (k > 0.02) { g.fillStyle = '#fff6da'; g.beginPath(); g.ellipse(0, 0, rx * 0.8, ry * 0.75 * k, 0, 0, 7); g.fill(); } else { g.strokeStyle = `rgba(255,205,120,${0.55 * (o.lid ?? 1)})`; g.lineWidth = 5; g.beginPath(); g.moveTo(-rx * 0.85, -4); g.quadraticCurveTo(0, ry * 0.7, rx * 0.85, -2); g.stroke(); } } g.restore(); if (k > 0) halo(g, ex, ey, 170 * o.s * (0.6 + 0.6 * k), SUN, 0.75 * k); } g.restore(); return at;
}
/** The rays of the crown, turning. */
export function rays(x, y, r, t, k, n = 18) { if (k <= 0) return; const g = glow; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const a = -PI / 2 + (i - (n - 1) / 2) * (PI * 1.25 / n) + 0.05 * Math.sin(t * 0.7 + i), l = r * (0.55 + 0.45 * Math.sin(i * 2.4 + t * 0.9) ** 2), w = 0.018 + 0.02 * rnd(i), G = g.createRadialGradient(x, y, r * 0.05, x, y, l); G.addColorStop(0, `rgba(255,226,150,${0.5 * k})`); G.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = G; g.beginPath(); g.moveTo(x, y); g.arc(x, y, l, a - w, a + w); g.closePath(); g.fill(); } g.restore(); }
/** Motes in the light. */
export function motes(t, cx, cy, w, h, n, k) { for (let i = 0; i < n; i++) { const x = cx + ((rnd(i) + t * 0.012 * (0.5 + rnd(i + 3))) % 1 - 0.5) * w, y = cy + ((rnd(i + 7) - t * 0.02 * (0.4 + rnd(i + 1))) % 1 + 1) % 1 * h - h / 2; ember(glow, x, y, w * 0.004 * (0.6 + rnd(i + 2)), SUN, k * (0.4 + 0.6 * Math.sin(t * 1.5 + i) ** 2)); } }

export const G0 = { uCell: 130, uLead: 3.4, uTint: [1, 1, 1], uLight: [360, 500], uLightR: 620, uLightI: 0, uAmb: 0.5, uLightCol: [1, 0.86, 0.6], uSun: [360, 700], uDawn: 0, uRay: 0.8, uSpan: 1.4, uStar: 1 };
export const C0 = { uDusk: [0.9, 1.1, 1.5], uWarp: 0, uFarTint: [0.012, 0.022, 0.030], uEdge: [0.05, 0.035, 0.015], uHaze: 0.45, uShaft: 0.6, uFlashCol: [1, 0.86, 0.55] };

// ---- 1. The Late Dawn ---------------------------------------------------------------------------------------------------------------------------------------

function prologue(t, G, C) {
  const breathe = Math.sin(t * 2 * PI / 4.2), rise = io(seg(t, 8.9, 12.2)), dawn = seg(t, 9.6, 14.6), D = 1 - Math.pow(1 - dawn, 1.6);
  // (him: the hill; then up out of the ground)
  const S = 1.15, L = { x: lerp(1560, 1330, rise), y: lerp(652, -170, rise) + 7 * breathe * (1 - rise), s: S, rot: lerp(0.06, 0, rise) }; const crest = (x) => L.y + Math.max(0, L.x - x) * 0.66 + 26 * Math.sin(x * 0.011) * sat((L.x - x) / 300), Y = 1000, ground = (x) => Y + 7 * Math.sin(x * 0.006), way = (x) => Math.min(ground(x), t < 8.9 ? crest(x) + 40 : 1e4);
  // (her: under the lamps; up the hill; and off it, fast)
  const gx = key(t, [[0, 330], [0.9, 420, (x) => x], [3.3, 452, sm], [7.1, 1470, (x) => 0.12 * x + 0.88 * sm(x)], [8.75, 1476], [9.0, 1450], [10.5, 960, sm], [17, 960]]), moving = (t > 0.05 && t < 0.9) || (t > 3.5 && t < 7.0) || (t > 8.95 && t < 10.45), back_ = t > 8.8, gy = t < 8.9 ? way(gx) : lerp(way(1470), ground(gx), out(seg(t, 8.9, 10.2)));
  const cam = [key(t, [[0, 420], [3.4, 470, sm], [7.1, 1420, sm], [8.4, 1520, sm], [12.2, 1235, io], [17, 1235]]), key(t, [[0, 690], [3.4, 690], [7.1, 600, sm], [8.4, 770, sm], [12.2, 470, io], [17, 455]]), key(t, [[0, 1.0], [3.4, 1.0], [7.1, 1.0, sm], [8.4, 0.92, sm], [12.2, 0.50, io], [17, 0.475, sm]]), 0]; const rum = seg(t, 8.8, 9.2) * (1 - seg(t, 10.8, 12)); cam[0] += 7 * rum * Math.sin(t * 57); cam[1] += 7 * rum * Math.sin(t * 71); camAll(cam, 1);
  const sun = [L.x + 20, L.y + 330]; Object.assign(G, { uTexA: tex.plains, uCam: cam, uSun: sun, uDawn: D, uCell: lerp(150, 210, rise), uLead: lerp(3.2, 5.6, rise), uSpan: 1.5, uLightR: 900, uAmb: 0.5, uStar: 1, uRay: 0.9 });
  Object.assign(C, { uLightS: toScreen(cam, sun), uShaft: 0.5 + 1.0 * D, uHaze: 0.35 + 0.35 * D, uFlash: 0.12 * Math.exp(-2.2 * Math.abs(t - 12.3)) });
  // (the field takes the light first; the shadows are cut from it)
  const day = sat(D * 1.5), low = lerp(3.4, 0.9, D); 
  rays(L.x, L.y + 120, 1500, t, 0.55 * D);
  lion(mid, t, { ...L, open: t < 8.25 ? 0 : key(t, [[8.25, 0], [8.55, 0.55], [8.75, 0.2], [9.2, 1]]), lid: sat(1 - Math.hypot(gx - 1476, 0) / 420), lit: lerp(0, 1.05, seg(t, 9.0, 11.5)) }); mid.fillStyle = '#000'; mid.beginPath(); mid.moveTo(-1500, 4000); for (let x = -1500; x <= 4000; x += 24) mid.lineTo(x, ground(x)); mid.lineTo(4000, 4000); mid.fill(); block((g) => { g.beginPath(); g.moveTo(-1500, 4000); for (let x = -1500; x <= 4000; x += 24) g.lineTo(x, ground(x)); g.lineTo(4000, 4000); g.fill(); }); field(ground, -700, 3000, 1300, day);
  // (the lane's lamps: out, one after another, from the far end to her; and lit again by the morning)
  const P = [[-20, 1.15], [215, 1.75], [505, 2.45], [2050, 1.3]]; for (const [i, [x, off]] of P.entries()) { const gy0 = ground(x), on = t < off ? 1 : Math.max(0, 1 - (t - off) * 6); const post = (c) => { c.lineWidth = 9; c.beginPath(); c.moveTo(x, 6); c.lineTo(x, -330); c.quadraticCurveTo(x, -386, x + 44, -378); c.stroke(); }; mid.save(); mid.translate(0, gy0); post(mid); mid.restore(); shade(0, gy0, (x - sun[0]) * -0.0002, low, day * 0.9, post); lamp(mid, x + 46, gy0 - 380, 1.0, t, on, 0.05 * wob(t + i), i * 3); if (t > off && t < off + 1.6) { const u = (t - off) / 1.6; for (let j = 0; j < 4; j++) halo(glow, x + 46 + 14 * Math.sin(u * 5 + j), gy0 - 340 - 120 * u - j * 14, 18 + 22 * u, [0.4, 0.45, 0.5], 0.22 * (1 - u)); } }
  // (her, her lamp, and what it shows of the hill: gold hair)
  const lift = 150 * io(seg(t, 2.7, 3.2)) * (1 - io(seg(t, 3.4, 4.0))) + 60 * io(seg(t, 6.9, 7.3)) * (1 - io(seg(t, 7.5, 8.0))) - 0 * back_, s = 0.2, flip = !(t > 8.9 && t < 10.5), w = moving ? (t < 1 ? t * 8 : t < 7.1 ? gx * 0.035 : t * 17) : 0; const h = { x: gx, y: gy + 4, s, flip, walk: w, wind: back_ ? 1 : 0.2 * breathe }; shade(gx, ground(gx), (gx - sun[0]) * 0.0012, low, day, gwenShade(s, flip));
  const p = gwen(mid, t, h), lx = p.hand[0] + (flip ? 1 : -1) * 6, ly = p.hand[1] - lift; if (lift > 4) arm(mid, p.shoulder, [lx, ly], 15); const lk = 1 - seg(t, 7.55, 7.75); lamp(mid, lx, ly, 0.62, t, lk, 0.22 * Math.sin(w * 0.5) + 0.1 * wob(t * 2) + 0.18 * breathe * seg(t, 6.6, 7.4), 2);
  if (t < 10.5) byLamp(mid, 'lion-fur', { ...L, foot: [1300, 240] }, lx, ly + 40, 300 + 90 * seg(t, 7.0, 8.0), 0.95 * seg(gx, 860, 1200) * Math.min(1, lk));
  // (grass on the near edge; motes)
  for (let i = 0; i < 90; i++) { const x = -300 + i * 38 + 20 * rnd(i), y = ground(x) + 4, a = 0.1 * wob(t * 1.6, i) + 0.25 * rum, hh = 14 + 26 * rnd(i + 4); mid.lineWidth = 2.6; mid.beginPath(); mid.moveTo(x, y + 6); mid.quadraticCurveTo(x, y - hh * 0.6, x + hh * (a + 0.4 * (rnd(i + 2) - 0.5)), y - hh); mid.stroke(); } if (t > 12.5) for (let i = 0; i < 15; i++) { // (and birds, up from behind him, for the first time in weeks)
    const u = t - 12.5 - 0.11 * i - 0.3 * rnd(i); if (u < 0) continue; const x = 860 + 52 * i + u * (90 * (rnd(i + 1) - 0.35)), y = -90 - 175 * u - 70 * rnd(i + 2) * u, f = Math.sin(t * 16 + i * 2), z = 24 + 12 * rnd(i + 3), bird = (c) => { c.lineWidth = 9; c.beginPath(); c.moveTo(x - z * 1.5, y - z * f); c.quadraticCurveTo(x - z * 0.6, y - z * 0.5 * f - 5, x, y); c.quadraticCurveTo(x + z * 0.6, y - z * 0.5 * f - 5, x + z * 1.5, y - z * f); c.stroke(); }; bird(mid); block(bird); }
  if (D > 0.1) motes(t, 1235, 400, 1700, 1500, 40, 0.8 * D);
}

// ---- 2. The Dawn Hill -------------------------------------------------------------------------------------------------------------------------------------

/** Minh, with the lamp hung from the spear on his shoulder. Hands back where the lamp hangs. */
function minh(c, t, o) { const st = o.walk ? Math.sin(o.walk) : 0, y = o.y - (o.walk ? 10 * o.s * 4 * Math.abs(Math.cos(o.walk)) : 0); const p = drawRig(c, minhR, { ...o, y, foot: [330, 1905], lit: 0, parts: { a: { rot: 0.34 * st + (o.brace ?? 0) * 0.30 }, b: { rot: -0.34 * st - (o.brace ?? 0) * 0.34 } } }); return p('body', [742, 330]); }
const minhShade = (s, flip, rot = 0) => (g) => { g.rotate(rot); g.scale(s * (flip ? -1 : 1), s); g.translate(-330, -1905); g.drawImage(img.minh, 0, 0); };
/** A lance of the dawn, come down out of the sun into the hill: `u` since it struck. */
function lance(x, y, u, sd) { const g = glow; if (u < -0.22 || u > 1.6) return; const k = u < 0 ? 1 : Math.exp(-2.4 * u), q = u < 0 ? 1 + u / 0.22 : 1, a = -0.92, L = 1500, tx = x + Math.cos(a) * L * (1 - q), ty = y + Math.sin(a) * L * (1 - q); g.save(); g.translate(tx, ty); g.rotate(a - PI); const w = 17 * (0.5 + 0.5 * k); const G = g.createLinearGradient(0, 0, -1000, 0); G.addColorStop(0, `rgba(255,248,220,${k})`); G.addColorStop(0.25, `rgba(255,206,110,${0.75 * k})`); G.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = G; poly(g, [[0, 0], [-70, -w], [-1000, -w * 0.4], [-1000, w * 0.4], [-70, w]]); g.fill(); g.restore(); if (u >= 0) { halo(g, x, y, 260, SUN, 0.9 * k); for (let i = 0; i < 16; i++) { const b = -PI * rnd(sd + i), v = 260 + 380 * rnd(sd + i * 2); ember(g, x + Math.cos(b) * v * u, y + Math.sin(b) * v * u + 520 * u * u, 13, SUN, k); } } }

function trial(t, G, C) {
  const R1 = [4.55, 6.0], R2 = [8.1, 10.2], roar = (a) => seg(t, a[0], a[0] + 0.25) * (1 - seg(t, a[1] - 0.5, a[1])), r1 = roar(R1), r2 = roar(R2), gale = Math.max(0.75 * r1, r2), calm = io(seg(t, 10.3, 12.0)), hill = (x) => 1010 - 0.20 * x + 22 * Math.sin(x * 0.006) + 7 * Math.sin(x * 0.03), top = 1530;
  const mx = key(t, [[0, 40], [4.5, 900, (x) => x], [5.0, 880, out], [6.0, 812, sm], [6.5, 850, sm], [6.95, 900], [7.25, 806, out], [8.0, 850, sm], [8.6, 842, out], [10.2, 822], [11.2, 850, sm], [17, 850]]), my = hill(mx) + 6 - 90 * Math.sin(seg(t, 6.98, 7.26) * PI);
  const cam = [key(t, [[0, 330], [4.4, 1230, sm], [6.0, 1200, sm], [7.6, 1060, sm], [9.0, 880, sm], [10.3, 880], [12.2, 1100, io], [17, 1108]]), key(t, [[0, 700], [4.4, 560, sm], [7.6, 610, sm], [9.0, 760, sm], [10.3, 755], [12.2, 640, io], [17, 632]]), key(t, [[0, 0.98], [4.4, 0.60, sm], [6.0, 0.62], [7.6, 0.80, sm], [9.0, 1.65, sm], [10.3, 1.72, sm], [12.2, 0.80, io], [17, 0.78]]), 0]; cam[0] += 9 * gale * Math.sin(t * 61) / cam[2]; cam[1] += 9 * gale * Math.sin(t * 77) / cam[2]; camAll(cam, 1);
  const sun = [lerp(top + 20, 1500, calm), lerp(590, 420, calm)], D = key(t, [[0, 0], [3.2, 0.04], [4.55, 0.10], [4.8, 0.62, out], [6.0, 0.44], [8.0, 0.46], [8.4, 0.60, out], [9.9, 0.58], [10.6, 0.40, sm], [12.6, 0.5, sm], [16, 1.0, sm]]);
  Object.assign(G, { uTexA: tex.plains, uCam: cam, uSun: sun, uDawn: Math.min(1, D), uCell: 190, uLead: 4.6, uSpan: 1.3, uLightR: 760 - 260 * r2, uStar: 1, uRay: 0.8 + 0.35 * gale }); Object.assign(C, { uLightS: toScreen(cam, sun), uShaft: 0.5 + 1.1 * Math.min(1, D) - 0.55 * r2, uHaze: 0.4 + 0.4 * Math.min(1, D) - 0.3 * r2, uFlash: 0.05 * r2 + 0.10 * r1, uFlashCol: [1, 0.84, 0.52] });
  rays(sun[0], sun[1], 1500 + 900 * gale, t, 0.45 * Math.min(1, D) + 0.5 * gale, 22);
  // (the Lion on the crest, small against his own light; he stands, and he roars)
  if (t < 11.0) { const k = 1 - seg(t, 8.7, 9.1), st = seg(t, 3.3, 3.9); if (k > 0) { if (gale > 0.05) figure(mid, 'lion-roar', { x: top - 40, y: hill(top) + 14 - 8 * gale, s: 0.36, foot: [420, 1830], flip: true, rot: -0.06 - 0.03 * Math.sin(t * 40) * gale, lit: 1.1 }); else frameOf(mid, 'lion-walk', 24, t < 3.3 ? 8 : 8 + st * 5, { x: top, y: hill(top) + 10, s: 0.86, flip: true, sy: lerp(0.86, 1, st), foot: [384, 584], alpha: k, lit: 0.5 + 0.6 * st }); } }
  // (his head, come down to the lamp; and his breath on it)
  if (t > 10.6) { const d = io(seg(t, 10.6, 12.4)), b = Math.sin(seg(t, 12.9, 13.9) * PI), X = lerp(1990, 1395, d) - 26 * b, Yy = lerp(-240, 300, d) + 8 * Math.sin(t * 1.1) + 14 * b; lion(mid, t, { x: X, y: Yy, s: 0.46, flip: true, rot: -0.10 - 0.05 * b, open: t > 14.6 && t < 14.85 ? 0.05 : 0.55, lit: 0.95 * sat(d * 1.6) }); }
  // (the hill, and the light on it)
  const land = (g) => { g.beginPath(); g.moveTo(-900, 5000); for (let x = -900; x <= 3600; x += 20) g.lineTo(x, hill(x)); g.lineTo(3600, 5000); g.fill(); }; land(mid); block(land); const day = sat(D * 1.3); field(hill, -500, 3300, 1300, day, r2 > 0.3 ? [255, 224, 160] : [255, 190, 104]);
  // (Minh: up the hill; leaning on the wind; over his lamp)
  const s = 0.17, cover = io(seg(t, 8.2, 8.7)) * (1 - io(seg(t, 10.7, 11.3))), offer = io(seg(t, 11.9, 12.7)), flip = t > 8.15 && t < 10.9, walk = t < 4.5 ? mx * 0.047 : 0, lean = flip ? 0.30 * cover : 0.03 - 0.42 * r1 * (1 + 0.1 * Math.sin(t * 30)) - 0.10 * seg(t, 7.0, 7.2) * (1 - seg(t, 7.4, 7.8)) + 0.10 * offer, o = { x: mx, y: my, s, flip, walk, rot: lean, brace: flip ? 0.4 * cover : r1, sy: 1 - 0.20 * cover };
  shade(mx, hill(mx), (mx - sun[0]) * 0.0016, lerp(2.6, 1.3, calm), day * 1.0, minhShade(s, flip, lean));
  const tip = minh(mid, t, o), fk = key(t, [[0, 1], [4.6, 1], [5.6, 0.30, sm], [6.6, 0.55], [8.1, 0.5], [8.7, 0.20, sm], [9.6, 0.26], [10.6, 0.45, sm], [13.0, 0.5], [13.7, 2.1, out], [15, 1.5, sm]]), under = [mx + 40, my - 74], out_ = [mx + 150, my - 250], lx = cover > 0 || offer > 0 ? lerp(lerp(tip[0], under[0], cover), out_[0], offer) : tip[0], ly = cover > 0 || offer > 0 ? lerp(lerp(tip[1], under[1], cover), out_[1], offer) : tip[1]; if (offer > 0.05) arm(mid, [mx + 20, my - 218], [lx, ly + 4], 11);
  // (in the great roar his own shadow is all the dark there is, and the flame is in it)
  if (cover > 0.05) { const d = (g) => { g.save(); g.setTransform(mid.getTransform()); const G2 = g.createRadialGradient(lx, ly + 24, 10, lx, ly + 24, 120); G2.addColorStop(0, `rgba(0,0,0,${0.95 * cover})`); G2.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G2; g.fillRect(lx - 130, ly - 110, 260, 270); g.restore(); }; block(d); }
  lamp(mid, lx, ly, 0.52, t, fk, (cover > 0.5 ? 0.05 : -0.9 * gale) + 0.12 * wob(t * 2.2) + 0.08 * Math.sin(walk), 2); if (fk > 1) halo(glow, lx, ly + 28, 330, SUN, 0.35 * (fk - 1));
  for (const [T, x] of [[6.45, 1130], [6.95, 985], [7.4, 700]]) lance(x, hill(x), t - T, x);
  if (t > 12.9) { for (let i = 0; i < 12; i++) { const u = t - 12.95 - i * 0.06; if (u > 0 && u < 0.9) halo(glow, lerp(1220, lx + 20, u / 0.9) + 20 * Math.sin(i * 2 + u * 6), lerp(590, ly + 20, u / 0.9) + 16 * Math.sin(i + u * 5), 26 + 30 * u, SUN, 0.30 * (1 - u / 0.9)); } }
  // (the grass takes the wind)
  for (let i = 0; i < 150; i++) { const x = -500 + i * 24 + 12 * rnd(i), y = hill(x) + 3, a = 0.12 * wob(t * 1.6, i) - 1.5 * gale * (0.8 + 0.2 * Math.sin(t * 38 + i)), hh = 14 + 24 * rnd(i + 4); mid.lineWidth = 2.6; mid.beginPath(); mid.moveTo(x, y + 6); mid.quadraticCurveTo(x, y - hh * 0.6, x + hh * (a + 0.4 * (rnd(i + 2) - 0.5)), y - hh * (1 - 0.5 * gale)); mid.stroke(); }
  if (gale > 0.05) for (let i = 0; i < 40; i++) { const q = (t * (1.3 + rnd(i)) + rnd(i + 5)) % 1, x = sun[0] - q * 1700, y = 200 + 760 * rnd(i + 2) - q * 60; glow.strokeStyle = `rgba(255,226,160,${0.5 * gale * Math.sin(q * PI)})`; glow.lineWidth = 2.4; glow.beginPath(); glow.moveTo(x, y); glow.lineTo(x + 110, y + 8); glow.stroke(); }
}

// ---- 3. The binding -----------------------------------------------------------------------------------------------------------------------------------------

/** The sun-crown: beaten gold, spiked like rays. */
function crown(c, x, y, s, k, rot = 0) { const pts = []; const n = 7; for (let i = 0; i <= n * 2; i++) { const u = i / (n * 2), X = lerp(-60, 60, u), h = i % 2 ? 0 : (i === n + (n % 2) || i === n - 1 ? 58 : 34 + 16 * Math.sin(u * PI)); pts.push([X * (1 + h * 0.004), -26 - h + 10 * Math.cos((u - 0.5) * PI)]); } const d = (g) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); poly(g, [[-58, 0], [-60, -24], ...pts, [60, -24], [58, 0], [0, 12]]); }; d(mid); mid.fill(); mid.restore(); const g = glow; d(g); g.lineWidth = 3; g.strokeStyle = `rgba(255,222,140,${0.35 + 0.65 * k})`; g.stroke(); g.fillStyle = `rgba(255,196,90,${0.5 * k})`; g.fill(); g.restore(); halo(g, x, y - 30 * s, 150 * s, SUN, 0.5 * k); }

function binding(t, G, C) {
  const Y = 1000, sunC = [360, 420], lit = seg(t, 3.9, 4.3), go = seg(t, 5.0, 9.4), step = go * 9, near_ = Math.pow(go, 2.3), wipe_ = seg(t, 9.3, 9.75), after = t > 9.75, settle = io(seg(t, 9.75, 12.0));
  const cam = [360, key(t, [[0, 720], [4.0, 690, sm], [9.3, 640, sm], [9.75, 640], [17.4, 636]]), key(t, [[0, 1.22], [4.0, 1.12, sm], [9.3, 1.0, sm], [9.75, 1.0], [12.5, 0.94, sm], [17.4, 0.97, sm]]), 0]; const thud = t > 5 && t < 9.4 ? Math.exp(-6 * ((step % 1) / 9 * 4.4)) * near_ : 0; cam[1] += 12 * thud * Math.sin(t * 60); camAll(cam);
  const D = key(t, [[0, 0], [3.9, 0], [4.4, 0.10, out], [5.0, 0.11], [9.4, 0.60, sm], [12.5, 0.66, sm]]); Object.assign(G, { uTexA: tex.temple, uCam: cam, uSun: sunC, uDawn: D, uCell: 74, uLead: 3.0, uSpan: 1.6, uLightR: 300 + 300 * D, uStar: 0.5, uRay: 0.75, uAmb: 0.6 }); Object.assign(C, { uLightS: toScreen(cam, sunC), uShaft: 0.4 + 0.9 * D, uHaze: 0.4 + 0.4 * D, uFlash: 0.15 * Math.exp(-5 * Math.abs(t - 9.75)) });
  // (the far wall: a rose window, and all else stone)
  const wall = (c) => { c.save(); c.beginPath(); c.rect(-900, -900, 2600, 900 + Y); c.moveTo(sunC[0] + 306, sunC[1]); c.arc(...sunC, 306, 0, 7, true); for (const d of [-1, 1]) for (const q of [0, 1]) { const x = 360 + d * (92 + q * 150); c.moveTo(x - 46, 936); c.lineTo(x + 46, 936); c.lineTo(x + 46, 800); c.quadraticCurveTo(x + 40, 758, x, 738); c.quadraticCurveTo(x - 40, 758, x - 46, 800); c.closePath(); } c.fill('evenodd'); c.restore(); c.lineWidth = 11; c.beginPath(); c.arc(...sunC, 128, 0, 7); c.stroke(); c.lineWidth = 7; for (let i = 0; i < 12; i++) { const a = i * PI / 6; c.beginPath(); c.moveTo(sunC[0] + 128 * Math.cos(a), sunC[1] + 128 * Math.sin(a)); c.lineTo(sunC[0] + 306 * Math.cos(a), sunC[1] + 306 * Math.sin(a)); c.stroke(); } };
  // (him, coming: inside the window first, a mote in the sun; then over its sill)
  const fs = lerp(0.03, 1.06, near_), fy = lerp(sunC[1] + 14, Y + 30, Math.pow(go, 1.7)), inside = go < 0.55, walkO = { x: 360 + 14 * near_ * Math.sin(step * PI), y: fy + 10 * near_ * Math.abs(Math.cos(step * PI)), s: fs, foot: [512, 836], flip: Math.floor(step) % 2 === 1, lit: 1.0, rot: 0.02 * Math.sin(step * PI) };
  const him = () => frameOf(mid, 'lion-turn', 18, 13, walkO); if (go > 0 && !after && inside) { him(); rays(sunC[0], sunC[1], 330, t, 0.6 * D, 24); } wall(mid); block(wall);
  mid.fillRect(-900, Y, 2600, 1600); block((g) => g.fillRect(-900, Y, 2600, 1600)); const fl = () => Y; field(fl, -300, 1020, 520, sat(D * 1.5));
  // (the braziers: cold; then every flame stands up straight)
  for (const d of [-1, 1]) for (const q of [0, 1]) { const x = 360 + d * (222 + q * 160), y = Y + 26 + q * 40, s = 0.9 + 0.25 * q, br = (g) => { poly(g, [[-34, -150], [34, -150], [22, -118], [6, -112], [5, -14], [26, 0], [-26, 0], [-5, -14], [-6, -112], [-22, -118]]); g.fill(); }; const sx = lerp(sunC[0], 360, go); shade(x, y, (x - sx) * 0.0022, lerp(1.2, 2.6, near_), sat(D * 1.6), (g) => { g.scale(s, s); br(g); }); mid.save(); mid.translate(x, y); mid.scale(s, s); br(mid); mid.restore(); block((g) => { g.translate(x, y); g.scale(s, s); br(g); }); const on = seg(t, 4.35 + 0.18 * q, 4.6 + 0.18 * q); if (on > 0) { flame(glow, x, y - 146 * s, 40 * s, (150 + 120 * Math.exp(-3 * Math.max(0, t - 4.6))) * s, t * 0.5, q + d, on); halo(glow, x, y - 200 * s, 170 * s, LAMP, 0.28 * on); } }
  if (go > 0 && !after && !inside) { him(); halo(glow, 360, fy - 620 * fs, 420 * fs, SUN, 0.35); }
  if (after) { // (through his mane: he has lain down by her, his head as high as the window)
    const d = settle, X = lerp(540, 600, d), Yy = lerp(150, 392, d) + 7 * Math.sin(t * 1.3); lion(mid, t, { x: X, y: Yy, s: 0.40, flip: true, rot: -0.05 - 0.05 * d, open: key(t, [[9.75, 1], [11.0, 0.9], [12.2, 0.35, sm], [13.2, 0.3], [13.4, 0.02, out], [13.75, 0.35]]), lit: 1.05 }); const body = (g) => { g.beginPath(); g.moveTo(X - 100, Yy + 420); g.bezierCurveTo(X - 40, Yy + 380, X + 120, Yy + 300, X + 600, Yy + 330); g.lineTo(X + 600, Y + 80); g.lineTo(X - 160, Y + 80); g.bezierCurveTo(X - 260, Y + 80, X - 262, Y + 18, X - 180, Y + 14); g.bezierCurveTo(X - 110, Y + 10, X - 120, Yy + 480, X - 100, Yy + 420); g.fill(); }; body(mid); const fur = (g) => { const q = g.createLinearGradient(0, Yy + 400, 0, Yy + 560); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, '#000'); g.fillStyle = q; body(g); }; block(fur); }
  // (the altar, its three pieces; the crown goes up to him)
  const A = Y + 44, alt = (c) => { c.fillRect(236, A - 130, 248, 24); c.fillRect(256, A - 110, 208, 110); c.fillRect(242, A - 14, 236, 26); }; const gone = after; if (!gone) { shade(360, A, 0, lerp(1.2, 2.8, near_), sat(D * 1.6), (g) => { g.fillRect(-124, -130, 248, 130); }); alt(mid); block(alt); const n1 = seg(t, 0.8, 1.2), n2 = seg(t, 1.6, 2.0); glow.strokeStyle = `rgba(255,214,110,${0.25 + 0.75 * n1})`; glow.lineWidth = 3; glow.beginPath(); glow.moveTo(262, A - 136); for (let i = 0; i <= 20; i++) glow.lineTo(262 + i * 2.6, A - 138 - 16 * Math.sin(i * 0.5) * Math.sin(i / 20 * PI)); glow.stroke(); halo(glow, 288, A - 142, 60, SUN, 0.5 * n1 * (1 - 0.5 * seg(t, 1.4, 2))); crown(mid, 366, A - 132, 0.62, n2 * 0.9); lamp(mid, 440, A - 200, 0.86, t, lit, 0, 3); }
  const up = io(seg(t, 10.2, 11.6)); if (after && up < 1) crown(mid, lerp(330, lerp(540, 600, settle), up), lerp(A - 160, lerp(150, 392, settle) + 10, up) - 60 * Math.sin(up * PI), lerp(0.62, 1.5, up), 1, 0.4 * Math.sin(up * PI));
  if (t > 11.6) halo(glow, 600, 380, 420, SUN, 0.9 * Math.exp(-2.2 * (t - 11.6)));
  // (the Summoner; and Gwen, who has come for her lamp)
  const touch = io(seg(t, 11.4, 12.3)), sx = after ? lerp(216, 262, touch) : 190, pose = t < 3.3 ? 'rest' : t < 4.6 ? 'reach' : t < 9.75 ? (t > 8.2 ? 'shield' : 'rest') : t < 11.2 ? 'rest' : 'reach', sh = (g) => { g.scale(0.34, 0.34); g.translate(-380, -1385); g.drawImage(img['summoner-rest'], 0, 0); }; shade(sx, Y + 60, (sx - 380) * 0.0026, lerp(1.2, 2.6, near_), sat(D * 1.6), sh); summoner(mid, pose, t, { x: sx, y: Y + 60, s: 0.34, rot: 0.02 * touch, stone: 0.55 });
  if (t > 12.4) { const e = seg(t, 12.4, 14.2), gx = lerp(-60, 104, out(e)), w = e < 1 ? t * 8 : 0; shade(gx, Y + 92, (gx - 380) * 0.0022, 1.5, 1, gwenShade(0.17, true)); const p = gwen(mid, t, { x: gx, y: Y + 92, s: 0.17, flip: true, walk: w }); lamp(mid, p.hand[0] + 6, p.hand[1], 0.6, t, seg(t, 14.3, 14.6), 0.1 * Math.sin(w * 0.5), 5); }
  // (into his mane, and out of it)
  if (wipe_ > 0 && !after) { near.globalAlpha = sat(wipe_ * 1.4); near.fillRect(-900, -900, 2600, 3600); near.globalAlpha = 1; } if (after) { const u = seg(t, 9.75, 10.25); if (u < 1) { near.globalAlpha = 1 - u; near.fillRect(-900, -900, 2600, 3600); near.globalAlpha = 1; } } if (D > 0.2) motes(t, 360, 620, 760, 900, 34, 0.9 * D);
}

export default {
  glass: 'aurelan', ink: '#fff1d2', lands: ['plains', 'temple'], pics: ['lion', 'lion-fur', 'lion-roar', 'lion-walk', 'lion-turn', 'lion-land', 'gwen', 'minh', 'satyr', 'keep', 'summoner-rest', 'summoner-reach', 'summoner-shield'], G0, C0,
  ready: () => { gwenR = rig('gwen', { a: { poly: [[90, 1470], [286, 1470], [286, 1774], [90, 1774]], pivot: [215, 1330] }, b: { poly: [[286, 1470], [600, 1470], [600, 1774], [286, 1774]], pivot: [385, 1330] } }); minhR = rig('minh', { a: { poly: [[0, 1440], [280, 1440], [280, 1920], [0, 1920]], pivot: [150, 1290] }, b: { poly: [[300, 1440], [486, 1440], [486, 1800], [640, 1800], [640, 1920], [300, 1920]], pivot: [400, 1290] } }); },
  films: {
    prologue: { total: 17, draw: prologue, words: [[['The Late Dawn'], 0.3, 2.0, { title: true, y: 236 }], [['At dusk, every lamp goes out.'], 1.5, 3.4], [['The dawn comes later', 'every day.'], 4.1, 6.4], [['He lay down in the dark', 'to wait for one light.'], 9.4, 12.2], [['AURELAN', 'the Lion of Dawn'], 13.6, 16.3, { name: true }]] },
    trial: { total: 17, draw: trial, words: [[['The Dawn Hill'], 0.4, 2.6, { title: true, y: 236 }], [['“A lamp is a small fire.”'], 3.2, 5.2], [['One flame,', 'out of the wind.'], 8.9, 10.6], [['“Still burning.”'], 13.9, 16.2]] },
    binding: { total: 17.4, draw: binding, words: [[['The thread. The crown.', 'The lamp.'], 0.7, 3.4], [['“There was one light,', 'and it did not go out.”'], 5.6, 8.6], [['BOUND', 'The Lion of Dawn has come home.'], 13.3, 16.7, { name: true }]] },
  },
};
