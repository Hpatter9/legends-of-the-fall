// INTRO-ROLLCALL: the film, drawn a frame at a time on a 720x1280 canvas (docs/notes/intro-rollcall.md).
// `draw(g)` draws frame g, and every frame is a function of g alone (the "random" is seeded), so a render is the same
// every time. render.mjs steps it in Chromium. 24 frames a second at 160 beats a minute: a beat is 9 frames, a bar 36.
//
// The grammar, held all through: a figure never drifts. It holds a pose, snaps to another, smears, and hits. What
// moves between the holds are cuts, shapes and type. Every hero's blow makes the cut to whoever comes next.
'use strict';

const W = 720, H = 1280, BEAT = 9, BAR = 36;
const ART = '/out/intro-rollcall/art/';
// (the page shows a film cropped to the phone: on 393x852 only the middle 590 px of the 720 are seen, so words stay inside)
const SAFE_L = 78, SAFE_R = 642, SAFE_W = SAFE_R - SAFE_L;

const NAME_FONT = '"Alegreya Sans"';
const LOGO_FONT = '"Cinzel Decorative"';

/** A seeded random: the same numbers for the same seed, every render. */
function rng(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (arr, k) => arr[Math.max(0, Math.min(arr.length - 1, k))];

// ---------------------------------------------------------------- pictures
const IMG = {};
const TINT = {};
function loadAll(names) {
  return Promise.all(names.map((n) => new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => { IMG[n] = im; res(); };
    im.onerror = () => rej(new Error('missing ' + n));
    im.src = ART + n + '.png';
  })));
}
/** A picture's shape filled with one flat colour (kept once made). */
function tint(name, colour) {
  const key = name + '|' + colour;
  if (TINT[key]) return TINT[key];
  const im = IMG[name];
  const c = new OffscreenCanvas(im.width, im.height);
  const x = c.getContext('2d');
  x.drawImage(im, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = colour;
  x.fillRect(0, 0, c.width, c.height);
  return (TINT[key] = c);
}
/** Draws a picture standing on (cx, foot): its bottom middle there, scaled and turned about its feet. */
function stand(ctx, pic, cx, foot, o = {}) {
  const { s = 1, sx = 1, sy = 1, rot = 0, flip = false, alpha = 1 } = o;
  ctx.save();
  ctx.translate(cx, foot);
  ctx.rotate(rot * Math.PI / 180);
  ctx.scale(s * sx * (flip ? -1 : 1), s * sy);
  ctx.globalAlpha = alpha;
  ctx.drawImage(pic, -pic.width / 2, -pic.height);
  ctx.restore();
}

// ---------------------------------------------------------------- shapes
/** Speed lines: thin ink wedges pointing at (cx, cy) from outside the frame. `seed` changes to make them boil. */
function burstLines(ctx, cx, cy, seed, colour, o = {}) {
  const { n = 46, inner = 360, jitter = 220, width = 0.028, alpha = 1 } = o;
  const r = rng(seed);
  ctx.save();
  ctx.fillStyle = colour;
  ctx.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const a = (i + r() * 0.9) / n * Math.PI * 2;
    const w = width * (0.35 + r() * 1.3);
    const r0 = inner + r() * jitter;
    const R = 1700;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a - w) * R, cy + Math.sin(a - w) * R);
    ctx.lineTo(cx + Math.cos(a + w) * R, cy + Math.sin(a + w) * R);
    ctx.fill();
  }
  ctx.restore();
}
/** Speed lines all one way (deg), as streaks across the frame. */
function streaks(ctx, deg, seed, colour, o = {}) {
  const { n = 34, alpha = 1, minLen = 200, maxLen = 900, thick = 16 } = o;
  const r = rng(seed);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(deg * Math.PI / 180);
  ctx.fillStyle = colour;
  ctx.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const y = (r() - 0.5) * 1700;
    const len = minLen + r() * (maxLen - minLen);
    const x = (r() - 0.5) * 1700 - len / 2;
    const t = 1.5 + r() * thick;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + len, y - t / 2); ctx.lineTo(x + len, y + t / 2);
    ctx.fill();
  }
  ctx.restore();
}
/** A band of halftone dots, growing along (dx, dy) from nothing to full. Made once per look. */
const HALF = {};
function halftone(colour, deg, key) {
  const k = key + colour + deg;
  if (HALF[k]) return HALF[k];
  const c = new OffscreenCanvas(W, H);
  const x = c.getContext('2d');
  x.fillStyle = colour;
  const step = 22;
  const a = deg * Math.PI / 180;
  const ux = Math.cos(a), uy = Math.sin(a);
  for (let j = -2; j < H / step + 2; j++) {
    for (let i = -2; i < W / step + 2; i++) {
      const px = i * step + (j % 2 ? step / 2 : 0), py = j * step * 0.86;
      const t = ((px - W / 2) * ux + (py - H / 2) * uy) / 760 + 0.5;
      const rad = Math.max(0, Math.min(1, t)) ** 1.3 * step * 0.62;
      if (rad < 0.7) continue;
      x.beginPath(); x.arc(px, py, rad, 0, 7); x.fill();
    }
  }
  return (HALF[k] = c);
}
/** A slab: a straight band right across the frame, through (cx, cy) at `deg`, `w` thick. */
function slab(ctx, cx, cy, deg, w, colour) {
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(deg * Math.PI / 180);
  ctx.fillStyle = colour;
  ctx.fillRect(-1800, -w / 2, 3600, w);
  ctx.restore();
}
/** An ink splash: a blob with spikes, flat. */
function splash(ctx, cx, cy, radius, seed, colour, spikes = 22) {
  const r = rng(seed);
  ctx.save();
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const a = i / (spikes * 2) * Math.PI * 2;
    const rr = radius * (i % 2 ? 0.55 + r() * 0.2 : 0.95 + r() * 1.1);
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.fill();
  for (let i = 0; i < 16; i++) {
    const a = r() * 7, d = radius * (1.3 + r() * 1.4);
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 4 + r() * radius * 0.07, 0, 7); ctx.fill();
  }
  ctx.restore();
}
/** A star of sharp points (an impact). */
function star(ctx, cx, cy, r0, r1, points, seed, colour) {
  const r = rng(seed);
  ctx.save(); ctx.fillStyle = colour; ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i + 0.3) / (points * 2) * Math.PI * 2;
    const rr = i % 2 ? r0 * (0.8 + r() * 0.3) : r1 * (0.65 + r() * 0.6);
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.fill(); ctx.restore();
}

// ---------------------------------------------------------------- type
function fitSize(ctx, text, font, weight, style, max, width) {
  ctx.font = `${style} ${weight} 100px ${font}`;
  const w = ctx.measureText(text).width;
  return Math.min(max, 100 * width / w);
}
/** Big slanted type with an ink edge and a hard shadow, centred on (cx, baseline y). */
function bigType(ctx, text, cx, y, o = {}) {
  const { size = 160, fill = '#fff', ink = '#0b0b10', edge = 16, shadow = 10, rot = -6, font = NAME_FONT, weight = 900, style = 'italic', scale = 1, spacing = 0, shadowColour = null } = o;
  ctx.save();
  ctx.translate(cx, y); ctx.rotate(rot * Math.PI / 180); ctx.scale(scale, scale);
  ctx.font = `${style} ${weight} ${size}px ${font}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  if (spacing) ctx.letterSpacing = spacing + 'px';
  ctx.lineJoin = 'miter'; ctx.miterLimit = 2.5;
  if (shadow) {
    ctx.fillStyle = shadowColour ?? ink; ctx.strokeStyle = shadowColour ?? ink; ctx.lineWidth = edge;
    ctx.strokeText(text, shadow, shadow); ctx.fillText(text, shadow, shadow);
  }
  if (edge) { ctx.strokeStyle = ink; ctx.lineWidth = edge; ctx.strokeText(text, 0, 0); }
  ctx.fillStyle = fill; ctx.fillText(text, 0, 0);
  ctx.restore();
}
/** A hero's title on a slanted black bar. */
function titleBar(ctx, text, cx, y, o = {}) {
  const { rot = -6, fill = '#fff', bar = '#0b0b10', size = 34, reveal = 1 } = o;
  ctx.save();
  ctx.translate(cx, y); ctx.rotate(rot * Math.PI / 180);
  ctx.font = `700 ${size}px ${NAME_FONT}`;
  ctx.letterSpacing = '3px';
  const tw = Math.min(SAFE_W - 30, ctx.measureText(text.toUpperCase()).width);
  const bw = tw + 44, bh = size + 22;
  ctx.beginPath(); ctx.rect(-bw / 2, -bh / 2 - 4, bw * reveal, bh + 8); ctx.clip();
  ctx.fillStyle = bar;
  ctx.beginPath(); ctx.moveTo(-bw / 2 + 12, -bh / 2); ctx.lineTo(bw / 2, -bh / 2); ctx.lineTo(bw / 2 - 12, bh / 2); ctx.lineTo(-bw / 2, bh / 2); ctx.fill();
  ctx.fillStyle = fill; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text.toUpperCase(), 0, 2, tw);
  ctx.restore();
}

// ---------------------------------------------------------------- the heroes
// Each hero: a colour world of their own, where they stand, their words, how they arrive and how they strike.
const HEROES = {
  knight: {
    glint: [262, 800], name: 'KWAME', title: 'Shield of the Dawn', bg: '#1c3fae', bg2: '#122a80', hot: '#ffd23a', pale: '#3559cf', shade: '#0b1b57',
    x: 372, foot: 1262, slabDeg: -24, halfDeg: 60, lines: [400, 500], enter: 'invert', letterX: 150, letterY: 640,
  },
  samurai: {
    glint: [505, 690], name: 'KENJI', title: 'Sword of the Eastern Sea', bg: '#c41832', bg2: '#8e0b22', hot: '#ffffff', pale: '#e0344c', shade: '#5c0616',
    x: 352, foot: 1270, slabDeg: 32, halfDeg: 120, lines: [330, 560], enter: 'ink', letterX: 560, letterY: 560,
  },
  archer: {
    glint: [590, 420], name: 'NATSU', title: 'Eye of the High Crags', bg: '#f2b820', bg2: '#e58a12', hot: '#15131d', pale: '#ffd45a', shade: '#a55a06',
    x: 350, foot: 1268, slabDeg: -58, halfDeg: 20, lines: [380, 470], enter: 'card', letterX: 140, letterY: 620, typeInk: '#fff6da',
  },
  lightningMage: {
    glint: [262, 190], name: 'MALIA', title: 'Herald of the Storm', bg: '#5a2bc4', bg2: '#3a1690', hot: '#ffe94a', pale: '#7a4be0', shade: '#220a5e',
    x: 362, foot: 1262, slabDeg: 70, halfDeg: -60, lines: [360, 420], enter: 'bolt', letterX: 580, letterY: 660,
  },
  barbarian: {
    glint: [520, 250], name: 'EIRIK', title: 'Red Axe of the North', bg: '#1fa8a0', bg2: '#0f7f86', hot: '#ff3b2f', pale: '#52c9bd', shade: '#085058',
    x: 360, foot: 1262, slabDeg: -12, halfDeg: 100, lines: [360, 520], enter: 'lines', letterX: 140, letterY: 600, typeInk: '#fff',
  },
  minotaur: {
    glint: [300, 1030], name: 'ASTERION', title: 'Horn of the Labyrinth', bg: '#2f9a3a', bg2: '#1c7430', hot: '#ffd23a', pale: '#58bd52', shade: '#0e4a1e',
    x: 360, foot: 1250, slabDeg: 18, halfDeg: -110, lines: [360, 600], enter: 'invert', letterX: 570, letterY: 600,
  },
  lancer: {
    glint: [560, 260], name: 'BATAAR', title: 'Thunder of the Steppe', bg: '#f0641e', bg2: '#c8420e', hot: '#ffffff', pale: '#ff8a44', shade: '#7c2404',
    x: 366, foot: 1256, slabDeg: -8, halfDeg: 170, lines: [360, 560], enter: 'gallop', letterX: 150, letterY: 600,
  },
  kunoichi: {
    glint: [150, 880], name: 'AYAME', title: 'Smoke on the Rooftops', bg: '#e8e4f0', bg2: '#c9c2dc', hot: '#e8173a', pale: '#f6f3fb', shade: '#8d84a8',
    x: 356, foot: 1268, slabDeg: 44, halfDeg: 40, lines: [360, 520], enter: 'ink', letterX: 560, letterY: 620, lineInk: '#15131d',
  },
};
const INK = '#0b0b10';

/** A hero's colour world, with nobody in it. `boil` picks the speed lines' draw. */
function world(ctx, h, boil) {
  ctx.fillStyle = h.bg; ctx.fillRect(0, 0, W, H);
  slab(ctx, W / 2 + 60, H / 2 - 40, h.slabDeg, 520, h.bg2);
  ctx.drawImage(halftone(h.pale, h.halfDeg, 'w'), 0, 0);
  // (the giant first letter, behind everything)
  ctx.save();
  ctx.font = `900 1050px ${LOGO_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = h.pale; ctx.globalAlpha = 0.55;
  ctx.translate(h.letterX, h.letterY); ctx.rotate(-8 * Math.PI / 180);
  ctx.fillText(h.name[0], 0, 0);
  ctx.restore();
  burstLines(ctx, h.lines[0], h.lines[1], 100 + boil, h.lineInk ?? h.shade, { n: 40, inner: 520, jitter: 260, alpha: 0.9 });
}
/** The hero in the frame: a hard flat shadow, then the figure. */
function body(ctx, id, h, o = {}) {
  const { dx = 0, dy = 0, s = 1, rot = 0, sx = 1, sy = 1, mode = 'full', colour = INK, shadow = true } = o;
  const pic = IMG[id];
  if (mode === 'full') {
    if (shadow) stand(ctx, tint(id, h.shade), h.x + dx + 26, h.foot + dy + 18, { s, rot, sx, sy });
    stand(ctx, pic, h.x + dx, h.foot + dy, { s, rot, sx, sy });
  } else {
    stand(ctx, tint(id, colour), h.x + dx, h.foot + dy, { s, rot, sx, sy });
  }
}
/** A hero's name and title, as they stand through the hold. `k` is the frames since they landed (the name pops, the title wipes on). */
function words(ctx, h, k) {
  const size = fitSize(ctx, h.name, NAME_FONT, 900, 'italic', 215, SAFE_W - 40);
  const pop = k < 0 ? 0 : pick([1.3, 1.08, 1], k);
  if (pop) bigType(ctx, h.name, W / 2, 1090, { size, fill: h.hot, ink: h.typeInk && h.hot === '#15131d' ? h.typeInk : INK, scale: pop, shadowColour: h.shade });
  if (k >= 7) titleBar(ctx, h.title, W / 2 + 8, 1158, { reveal: pick([0.5, 0.9, 1], k - 7) });
}

/** A glint: a four-pointed star of light on a blade or a shield's rim, for a few frames. */
function glint(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(0.3);
  for (const [c, m] of [[INK, 1.18], ['#fff', 1]]) {
    ctx.fillStyle = c; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = (i % 2 ? 13 : i % 4 ? 90 : 150) * s * m; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.fill();
  }
  ctx.restore();
}

/** How each hero arrives, on the bar's first two frames: an impact frame of their own. */
function arrive(ctx, id, h, f) {
  const sil = (colour, o = {}) => body(ctx, id, h, { mode: 'flat', colour, ...o });
  switch (h.enter) {
    case 'invert': // the colours turned inside out
      ctx.fillStyle = h.hot; ctx.fillRect(0, 0, W, H);
      burstLines(ctx, h.x, 620, 7 + f, '#fff', { n: 30, inner: 420, alpha: 0.9 });
      sil(INK, { s: f ? 1.04 : 1.1 });
      break;
    case 'ink': // ink thrown on white
      ctx.fillStyle = '#fbf8f0'; ctx.fillRect(0, 0, W, H);
      splash(ctx, h.x + 20, 640, f ? 330 : 270, 31, INK);
      sil(h.bg, { s: f ? 1.04 : 1.1 });
      break;
    case 'card': // the name alone, as big as the frame
      ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
      slab(ctx, W / 2, H / 2, -12, 560, h.bg);
      bigType(ctx, h.name, W / 2, 760, { size: 330, fill: INK, edge: 0, shadow: 0, rot: -12 });
      if (f) sil(INK, { s: 1.06 });
      break;
    case 'bolt': // a bolt down a black frame
      ctx.fillStyle = '#0d0820'; ctx.fillRect(0, 0, W, H);
      bolt(ctx, boltPath(5, h.x + 60), f ? 34 : 60, h.hot, '#fff');
      sil(f ? '#fff' : h.pale, { s: f ? 1.04 : 1.1 });
      break;
    case 'lines': // black, with the lines rushing in
      ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
      burstLines(ctx, h.x, 600, 3 + f, h.hot, { n: 60, inner: f ? 330 : 420, width: 0.04 });
      sil(f ? '#fff' : h.bg, { s: f ? 1.04 : 1.1 });
      break;
    case 'gallop': // he rides in: the rider's shape streaked across
      ctx.fillStyle = h.bg2; ctx.fillRect(0, 0, W, H);
      streaks(ctx, 0, 11 + f, '#fff', { n: 40 });
      stand(ctx, tint('pose-lancer-gallop', INK), f ? 300 : 60, 900, { s: 1.15 });
      break;
  }
}

/** A hero's bar up to the cut: frames -1 (waiting, as a shape) to 27 (the blow), and 28 for what the blow leaves standing. */
function heroScene(ctx, id, f) {
  const h = HEROES[id];
  if (f < 0) { // waiting behind the last cut: the world, and the hero as an ink shape
    world(ctx, h, 0);
    body(ctx, id, h, { mode: 'flat', colour: h.shade });
    return;
  }
  if (f < 2) { arrive(ctx, id, h, f); return; }
  const boil = Math.floor(f / 3);
  if (f < 18) { // the hold: one strong pose; the name lands on the bar's first beat, the title and a glint of steel on its second
    world(ctx, h, boil);
    body(ctx, id, h, { s: pick([1.06, 1.02, 1], f - 2) });
    if (f >= 9 && f < 14) glint(ctx, h.glint[0], h.glint[1], pick([1, 1.5, 1.1, 0.7, 0.35], f - 9));
    words(ctx, h, f - 2);
    return;
  }
  ACT[id](ctx, h, f, boil);
}

// ---------------------------------------------------------------- each hero's blow (frames 20 to 27, and 28: what it leaves)
/** The bolt's path down the frame: a seeded zigzag through x. */
function boltPath(seed, x0, top = -20, bottom = H + 20, sway = 150) {
  const r = rng(seed);
  const pts = [];
  const n = 9;
  for (let i = 0; i <= n; i++) pts.push([x0 + (i === 0 || i === n ? 0 : (r() - 0.5) * 2 * sway) + (i % 2 ? 40 : -40), top + (bottom - top) * i / n]);
  return pts;
}
function bolt(ctx, pts, width, colour, core) {
  ctx.save();
  ctx.lineJoin = 'miter'; ctx.lineCap = 'butt'; ctx.miterLimit = 8;
  const path = () => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); };
  path(); ctx.strokeStyle = INK; ctx.lineWidth = width + 18; ctx.stroke();
  path(); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke();
  path(); ctx.strokeStyle = core; ctx.lineWidth = width * 0.36; ctx.stroke();
  ctx.restore();
}
/** A smear: the figure's shape repeated back along the way it came, flat. */
function smear(ctx, id, h, from, to, colours, o = {}) {
  const n = colours.length;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1 || 1);
    body(ctx, id, h, { mode: 'flat', colour: colours[i], dx: from[0] + (to[0] - from[0]) * t, dy: from[1] + (to[1] - from[1]) * t, ...o });
  }
}
/** A crescent of a cut (a blade's arc), flat with an ink edge. */
function crescent(ctx, cx, cy, r, a0, a1, thick, colour) {
  ctx.save();
  ctx.translate(cx, cy);
  const d = (x) => x * Math.PI / 180;
  ctx.beginPath();
  ctx.arc(0, 0, r, d(a0), d(a1));
  ctx.arc(-thick * 0.55, thick * 0.2, r - thick * 0.15, d(a1), d(a0), true);
  ctx.closePath();
  ctx.lineJoin = 'miter'; ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.stroke();
  ctx.fillStyle = colour; ctx.fill();
  ctx.restore();
}
/** A drawn arrow: a long ink shaft, a head, fletching, flying right, its point at (x, y). */
function arrow(ctx, x, y, o = {}) {
  const { len = 430, colour = '#fff', edge = INK, s = 1 } = o;
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-74, -26); ctx.lineTo(-60, -7); ctx.lineTo(-len + 70, -7);
    ctx.lineTo(-len + 40, -30); ctx.lineTo(-len - 10, -30); ctx.lineTo(-len + 22, 0); ctx.lineTo(-len - 10, 30); ctx.lineTo(-len + 40, 30); ctx.lineTo(-len + 70, 7);
    ctx.lineTo(-60, 7); ctx.lineTo(-74, 26); ctx.closePath();
  };
  shape(); ctx.lineJoin = 'miter'; ctx.strokeStyle = edge; ctx.lineWidth = 14; ctx.stroke();
  shape(); ctx.fillStyle = colour; ctx.fill();
  ctx.restore();
}

const ACT = {
  // Kwame: draws the shield back, drives it forward, and the frame breaks on it
  knight(ctx, h, f, boil) {
    if (f < 24) { world(ctx, h, boil); body(ctx, 'knight', h, { dx: -70, rot: -6, sx: 0.95 }); streaks(ctx, 0, 33, '#fff', { n: 6, alpha: 0.9 }); words(ctx, h, 9); return; }
    if (f < 27) {
      world(ctx, h, boil);
      const k = f - 24;
      smear(ctx, 'knight', h, [-70, 0], [pick([20, 60, 84], k), 0], [h.shade, h.pale, h.hot], { s: 1.1 });
      body(ctx, 'knight', h, { dx: pick([30, 70, 96], k), s: 1.12, shadow: false });
      streaks(ctx, 0, 40 + k, '#fff', { n: 14, alpha: 0.9 });
      words(ctx, h, 9);
      return;
    }
    if (f === 27) { // the blow: gold, and the knight a black shape behind his shield's flash
      ctx.fillStyle = h.hot; ctx.fillRect(0, 0, W, H);
      star(ctx, 500, 620, 250, 900, 13, 4, '#fff');
      body(ctx, 'knight', h, { mode: 'flat', colour: INK, dx: 96, s: 1.12 });
      star(ctx, 520, 640, 60, 240, 9, 9, '#fff');
      return;
    }
    world(ctx, h, 8); body(ctx, 'knight', h, { dx: 96, s: 1.12 }); words(ctx, h, 9);
  },
  // Kenji: sinks, and is gone across the frame; one white line is left where he passed
  samurai(ctx, h, f, boil) {
    if (f < 24) { world(ctx, h, boil); body(ctx, 'samurai', h, { dy: 26, sy: 0.955, sx: 1.03, dx: -30 }); words(ctx, h, 9); return; }
    if (f < 27) {
      const k = f - 24;
      world(ctx, h, boil);
      smear(ctx, 'samurai', h, [-30, 20], [pick([180, 420, 700], k), pick([-40, -120, -220], k)], [h.shade, h.bg2, h.pale, INK], { sx: 1.18 });
      slashLine(ctx, pick([0.45, 0.8, 1], k), '#fff', 16);
      words(ctx, h, 9);
      return;
    }
    if (f === 27) { // the blow: black, one line, and the swordsman small at the end of it
      ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
      slashLine(ctx, 1, '#fff', 26);
      stand(ctx, tint('pose-samurai-draw', h.bg), 470, 1180, { s: 0.74 });
      return;
    }
    world(ctx, h, 8); body(ctx, 'samurai', h, { dx: -30 }); words(ctx, h, 9);
  },
  // Natsu: leans into the draw, looses, and the camera goes with the arrow
  archer(ctx, h, f, boil) {
    if (f < 24) { world(ctx, h, boil); body(ctx, 'archer', h, { dx: -34, rot: -3.5 }); words(ctx, h, 9); return; }
    if (f < 27) {
      const k = f - 24;
      world(ctx, h, boil);
      body(ctx, 'archer', h, { dx: 14, rot: 2 });
      streaks(ctx, 0, 60 + k, INK, { n: 20, alpha: 0.9, thick: 10 });
      arrow(ctx, pick([520, 760, 1180], k), 560, { colour: '#fff', len: pick([430, 620, 760], k) });
      words(ctx, h, 9);
      return;
    }
    if (f === 27) { // the loose: only the arrow, the world gone to lines
      ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
      streaks(ctx, 0, 71, h.bg, { n: 70, thick: 30, minLen: 400, maxLen: 1400 });
      arrow(ctx, 560, 560, { colour: '#fff', edge: INK, s: 1.2 });
      return;
    }
    world(ctx, h, 8); body(ctx, 'archer', h, { dx: 14, rot: 2 }); words(ctx, h, 9);
  },
  // Malia: lifts the staff, the sky goes dark, and the bolt comes down through everything
  lightningMage(ctx, h, f, boil) {
    if (f < 24) {
      ctx.fillStyle = '#160a3a'; ctx.fillRect(0, 0, W, H);
      slab(ctx, W / 2 + 60, H / 2 - 40, h.slabDeg, 520, '#0d0624');
      burstLines(ctx, 250, 240, 200 + boil, h.bg, { n: 40, inner: 380 });
      body(ctx, 'lightningMage', h, { dy: -26, s: 1.03 }); words(ctx, h, 9);
      return;
    }
    const path = boltPath(12, 330);
    if (f < 27) {
      const k = f - 24;
      ctx.fillStyle = '#160a3a'; ctx.fillRect(0, 0, W, H);
      burstLines(ctx, 250, 240, 210 + k, h.bg, { n: 40, inner: 380 });
      body(ctx, 'lightningMage', h, { dy: -26, s: 1.03, shadow: false });
      bolt(ctx, path.slice(0, pick([4, 7, 10], k)), 30, h.hot, '#fff');
      words(ctx, h, 9);
      return;
    }
    if (f === 27) { // the strike: the frame's colours struck out
      ctx.fillStyle = '#fffbe0'; ctx.fillRect(0, 0, W, H);
      body(ctx, 'lightningMage', h, { mode: 'flat', colour: INK, dy: -26, s: 1.03 });
      bolt(ctx, path, 54, h.hot, '#fff');
      return;
    }
    ctx.fillStyle = '#160a3a'; ctx.fillRect(0, 0, W, H);
    burstLines(ctx, 250, 240, 212, h.bg, { n: 40, inner: 380 });
    body(ctx, 'lightningMage', h, { dy: -26, s: 1.03, shadow: false }); words(ctx, h, 9);
  },
  // Eirik: leaps out of the top of the frame and comes down axe first
  barbarian(ctx, h, f, boil) {
    if (f < 22) { world(ctx, h, boil); body(ctx, 'barbarian', h, { dy: 30, sy: 0.94, sx: 1.04 }); words(ctx, h, 9); return; }
    if (f < 24) { // gone up: only streaks where he stood
      world(ctx, h, boil);
      smear(ctx, 'barbarian', h, [0, 0], [0, -520], [h.shade, h.bg2, h.pale], { sy: 1.2, sx: 0.9 });
      streaks(ctx, 90, 80 + f, '#fff', { n: 16 });
      words(ctx, h, 9);
      return;
    }
    if (f < 27) { // the leap, as a shape against the sky, falling
      const k = f - 24;
      ctx.fillStyle = h.hot; ctx.fillRect(0, 0, W, H);
      streaks(ctx, 90, 90 + k, '#fff', { n: 44, thick: 26, minLen: 400, maxLen: 1300 });
      stand(ctx, tint('pose-barbarian-leap', INK), 360, pick([560, 800, 1060], k), { s: pick([0.7, 0.9, 1.1], k) });
      return;
    }
    if (f === 27) { // the axe lands: white, and the crack starts
      ctx.fillStyle = '#fbf8f0'; ctx.fillRect(0, 0, W, H);
      splash(ctx, 360, 1040, 260, 77, INK, 18);
      stand(ctx, tint('pose-barbarian-leap', h.hot), 360, 1150, { s: 1.15 });
      crackLine(ctx, 1, INK, 16);
      return;
    }
    world(ctx, h, 8); words(ctx, h, 9);
  },
  // Asterion: lowers his horns, and charges straight down the lens until he is all there is
  minotaur(ctx, h, f, boil) {
    if (f < 24) {
      world(ctx, h, boil); body(ctx, 'minotaur', h, { dy: 22, sy: 0.95, sx: 1.05 });
      if (f >= 22) streaks(ctx, 0, 30 + f, '#fff', { n: 10, alpha: 0.9 });
      words(ctx, h, 9);
      return;
    }
    const k = f - 24;
    if (k < 3) {
      world(ctx, h, boil);
      burstLines(ctx, 360, 640, 300 + k, '#fff', { n: 50, inner: pick([520, 600, 700], k), width: 0.04 });
      if (k < 2) body(ctx, 'minotaur', h, { s: pick([1.35, 1.9], k), dy: pick([150, 520], k), shadow: false });
      else body(ctx, 'minotaur', h, { mode: 'flat', colour: INK, s: 2.7, dy: 1150 });
      return;
    }
    // (frame 27 on: black, his red eyes the last of him, and something else stands up in the dark)
    ctx.fillStyle = '#08070b'; ctx.fillRect(0, 0, W, H);
    if (f === 27) {
      burstLines(ctx, 360, 600, 310, h.bg, { n: 60, inner: 560, width: 0.03 });
      for (const sx of [-1, 1]) { ctx.fillStyle = '#ff2a1a'; ctx.beginPath(); ctx.moveTo(360 + sx * 60, 590); ctx.lineTo(360 + sx * 230, 520); ctx.lineTo(360 + sx * 190, 620); ctx.fill(); }
    }
  },
  // Bataar: the horse goes up on its hind legs, comes down running, and is across the frame
  lancer(ctx, h, f, boil) {
    if (f < 24) { world(ctx, h, boil); body(ctx, 'lancer', h, { rot: -7, dy: -16, dx: -20 }); words(ctx, h, 9); return; }
    if (f < 27) {
      const k = f - 24;
      world(ctx, h, boil);
      streaks(ctx, 0, 120 + k, '#fff', { n: 26 });
      smear(ctx, 'lancer', h, [-20, 0], [pick([120, 330, 640], k), 0], [h.shade, h.bg2, h.pale, INK], { sx: 1.08 });
      words(ctx, h, 9);
      return;
    }
    if (f === 27) { // the charge: white, the rider a shape at full stretch
      ctx.fillStyle = '#fbf8f0'; ctx.fillRect(0, 0, W, H);
      streaks(ctx, 0, 131, h.bg, { n: 60, thick: 30, minLen: 400, maxLen: 1400 });
      stand(ctx, tint('pose-lancer-gallop', INK), 380, 900, { s: 1.12 });
      return;
    }
    world(ctx, h, 8); words(ctx, h, 9);
  },
  // Ayame: drops low, three blades leave her hand, and smoke takes the frame
  kunoichi(ctx, h, f, boil) {
    if (f < 24) { world(ctx, h, boil); body(ctx, 'kunoichi', h, { dy: 24, sy: 0.95, dx: 20, rot: 3 }); words(ctx, h, 9); return; }
    const knives = (k, colour) => {
      for (let i = 0; i < 3; i++) {
        ctx.save(); ctx.translate(420, 640); ctx.rotate((-150 - i * 16) * Math.PI / 180);
        const d = pick([140, 420, 820], k);
        ctx.beginPath(); ctx.moveTo(d + 150, 0); ctx.lineTo(d - 60, -13); ctx.lineTo(d - 420, 0); ctx.lineTo(d - 60, 13); ctx.closePath();
        ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineJoin = 'miter'; ctx.stroke(); ctx.fillStyle = colour; ctx.fill();
        ctx.restore();
      }
    };
    if (f < 27) {
      const k = f - 24;
      world(ctx, h, boil);
      body(ctx, 'kunoichi', h, { dx: -30, rot: -4, s: 1.04 });
      knives(k, '#fff');
      words(ctx, h, 9);
      return;
    }
    if (f === 27) {
      ctx.fillStyle = h.hot; ctx.fillRect(0, 0, W, H);
      slab(ctx, W / 2, H / 2, -62, 420, INK);
      body(ctx, 'kunoichi', h, { mode: 'flat', colour: '#fff', dx: -30, rot: -4, s: 1.04 });
      knives(2, '#fff');
      return;
    }
    world(ctx, h, 8); body(ctx, 'kunoichi', h, { dx: -30, rot: -4, s: 1.04 }); words(ctx, h, 9);
  },
};

/** Kenji's line: from the frame's lower left to its upper right. `t` is how much of it is drawn. */
const SLASH = { x0: -40, y0: 1010, x1: 760, y1: 330 };
function slashLine(ctx, t, colour, width) {
  const { x0, y0, x1, y1 } = SLASH;
  const mx = x0 + (x1 - x0) * t, my = y0 + (y1 - y0) * t;
  const nx = -(y1 - y0), ny = x1 - x0, nl = Math.hypot(nx, ny);
  const ox = nx / nl * width / 2, oy = ny / nl * width / 2;
  ctx.save(); ctx.fillStyle = colour;
  // (a blade's stroke: thin at both ends, thick in the middle)
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo((x0 + mx) / 2 + ox, (y0 + my) / 2 + oy); ctx.lineTo(mx, my); ctx.lineTo((x0 + mx) / 2 - ox, (y0 + my) / 2 - oy); ctx.fill();
  ctx.restore();
}
/** Eirik's crack: a jagged line from the top of the frame to the bottom. */
const CRACK = (() => {
  const r = rng(41); const pts = [[360, -10]];
  for (let i = 1; i < 12; i++) pts.push([360 + (r() - 0.5) * 190 + (i % 2 ? 46 : -46), i * H / 11.5]);
  pts.push([340, H + 10]);
  return pts;
})();
function crackLine(ctx, t, colour, width) {
  ctx.save(); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineJoin = 'miter'; ctx.miterLimit = 10;
  // (it climbs from where the axe fell)
  const n = Math.max(2, Math.round(CRACK.length * t));
  ctx.beginPath(); CRACK.slice(CRACK.length - n).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- the cuts: each blow opens the frame its own way
const SNAP = {};
/** A still of a scene, kept: `fn(ctx)` draws it once. */
function snap(key, fn) {
  if (SNAP[key]) return SNAP[key];
  const c = new OffscreenCanvas(W, H);
  fn(c.getContext('2d'));
  return (SNAP[key] = c);
}

const CUT = {
  // Kwame: the frame breaks from the shield into shards that fly off
  knight(ctx, A, B, k) {
    ctx.drawImage(B, 0, 0);
    const cx = 520, cy = 640;
    const r = rng(17);
    const n = 11;
    const ang = [], mid = [];
    for (let i = 0; i < n; i++) { ang.push((i + r() * 0.7) / n * Math.PI * 2); mid.push(150 + r() * 230); }
    const P = (a, d) => [cx + Math.cos(a) * d, cy + Math.sin(a) * d];
    const pieces = [];
    for (let i = 0; i < n; i++) {
      const a0 = ang[i], a1 = ang[(i + 1) % n] + (i === n - 1 ? Math.PI * 2 : 0);
      const m0 = mid[i], m1 = mid[(i + 1) % n];
      pieces.push({ poly: [[cx, cy], P(a0, m0), P(a1, m1)], a: (a0 + a1) / 2, d: 120, spin: (r() - 0.5) * 9, v: 0.75 + r() * 0.5 });
      pieces.push({ poly: [P(a0, m0), P(a0, 1700), P(a1, 1700), P(a1, m1)], a: (a0 + a1) / 2, d: 600, spin: (r() - 0.5) * 5, v: 0.9 + r() * 0.6 });
    }
    const go = pick([0, 12, 36, 80, 150, 250, 390, 580], k);
    for (const p of pieces) {
      const ox = Math.cos(p.a) * go * p.v, oy = Math.sin(p.a) * go * p.v + (k > 2 ? (k - 2) ** 2 * 6 : 0);
      const px = cx + Math.cos(p.a) * p.d, py = cy + Math.sin(p.a) * p.d;
      ctx.save();
      ctx.translate(px + ox, py + oy); ctx.rotate(p.spin * k * Math.PI / 180); ctx.scale(1 - k * 0.045, 1 - k * 0.045); ctx.translate(-px, -py);
      ctx.beginPath(); p.poly.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
      ctx.save(); ctx.clip(); ctx.drawImage(A, 0, 0); ctx.restore();
      ctx.lineJoin = 'miter'; ctx.strokeStyle = k < 2 ? '#fff' : INK; ctx.lineWidth = k < 2 ? 8 : 7; ctx.stroke();
      ctx.restore();
    }
  },
  // Kenji: the frame is cut along his line, and the two halves slide apart along it
  samurai(ctx, A, B, k) {
    ctx.drawImage(B, 0, 0);
    const { x0, y0, x1, y1 } = SLASH;
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
    const go = pick([0, 0, 24, 70, 150, 270, 430, 640], k);
    // (each half goes off across the cut, and a little along it)
    const mx = (side) => (-uy * 0.85 + ux * 0.5) * go * side, my = (side) => (ux * 0.85 + uy * 0.5) * go * side;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(mx(side), my(side));
      ctx.beginPath();
      ctx.moveTo(x0 - ux * 2000, y0 - uy * 2000); ctx.lineTo(x1 + ux * 2000, y1 + uy * 2000);
      // (the half on this side of the line: far out along its normal)
      ctx.lineTo(x1 + ux * 2000 - uy * 3000 * side, y1 + uy * 2000 + ux * 3000 * side); ctx.lineTo(x0 - ux * 2000 - uy * 3000 * side, y0 - uy * 2000 + ux * 3000 * side);
      ctx.closePath();
      ctx.save(); ctx.clip(); ctx.drawImage(A, 0, 0); ctx.restore();
      ctx.restore();
    }
    // (the cut itself: white while it holds, then an ink edge on each half)
    ctx.save(); ctx.strokeStyle = k < 2 ? '#fff' : INK; ctx.lineWidth = k < 2 ? 14 : 9;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x0 - ux * 2000 + mx(side), y0 - uy * 2000 + my(side)); ctx.lineTo(x1 + ux * 2000 + mx(side), y1 + uy * 2000 + my(side)); ctx.stroke(); }
    ctx.restore();
  },
  // Natsu: the camera goes with the arrow, out of her frame and into the next
  archer(ctx, A, B, k) {
    const h = HEROES.archer;
    const ax = pick([0, -260, -700], k), bx = pick([720, 720, 720, 720, 720, 430, 120, 0], k);
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
    if (k >= 2 && k <= 5) { // between the two: nothing but the lines and the arrow
      slab(ctx, W / 2, 560, 0, 520, k < 4 ? h.bg : '#0d1a2a');
      streaks(ctx, 0, 150 + k, k < 4 ? h.bg : '#8fd8ff', { n: 80, thick: 26, minLen: 500, maxLen: 1500 });
    }
    if (k < 3) ctx.drawImage(A, ax, 0);
    if (k >= 5) ctx.drawImage(B, bx, 0);
    if (k < 3 || k >= 5) streaks(ctx, 0, 160 + k, '#fff', { n: 18, alpha: 0.85 });
    arrow(ctx, pick([600, 590, 580, 570, 560, 560, 560, 560], k), 560, { colour: '#fff', s: 1.1 });
  },
  // Malia: the bolt burns the frame away from its own path outwards
  lightningMage(ctx, A, B, k) {
    ctx.drawImage(A, 0, 0);
    const path = boltPath(12, 330);
    const half = pick([26, 70, 140, 240, 360, 500, 660, 900], k);
    const r = rng(300 + k);
    const left = path.map(([x, y], i) => [x - half * (0.75 + r() * 0.5) - (i % 2 ? 30 : 0), y]);
    const right = path.map(([x, y], i) => [x + half * (0.75 + r() * 0.5) + (i % 2 ? 0 : 30), y]);
    const edge = () => {
      ctx.beginPath();
      left.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      right.slice().reverse().forEach((p) => ctx.lineTo(p[0], p[1]));
      ctx.closePath();
    };
    ctx.save(); ctx.lineJoin = 'miter'; ctx.miterLimit = 6;
    edge(); ctx.strokeStyle = INK; ctx.lineWidth = 46; ctx.stroke();
    edge(); ctx.strokeStyle = HEROES.lightningMage.hot; ctx.lineWidth = 30; ctx.stroke();
    edge(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 10; ctx.stroke();
    edge(); ctx.clip(); ctx.drawImage(B, 0, 0);
    ctx.restore();
    if (k < 2) bolt(ctx, path, pick([40, 22], k), HEROES.lightningMage.hot, '#fff');
  },
  // Eirik: the crack runs up the frame, and the two slabs fall away from each other
  barbarian(ctx, A, B, k) {
    ctx.drawImage(B, 0, 0);
    const rot = pick([0, 0, 2, 6, 13, 24, 40, 62], k), drop = pick([0, 0, 8, 34, 100, 220, 420, 760], k);
    for (const side of [-1, 1]) {
      ctx.save();
      const px = side < 0 ? 0 : W, py = H;
      ctx.translate(px, py + drop); ctx.rotate(side * rot * Math.PI / 180); ctx.translate(-px, -py);
      ctx.beginPath();
      CRACK.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.lineTo(side < 0 ? -900 : W + 900, H + 10); ctx.lineTo(side < 0 ? -900 : W + 900, -10); ctx.closePath();
      ctx.save(); ctx.clip(); ctx.drawImage(A, 0, 0); ctx.restore();
      ctx.lineJoin = 'miter'; ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.stroke();
      ctx.restore();
    }
    if (k < 2) crackLine(ctx, 1, k ? INK : '#fff', k ? 14 : 22);
  },
  // Bataar: he rides across, and the next frame's colour comes in on his heels
  lancer(ctx, A, B, k) {
    ctx.drawImage(A, 0, 0);
    const x = pick([-150, 60, 270, 480, 690, 900, 1120, 1400], k);
    const r = rng(500 + k);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(-10, -10);
    for (let y = -10; y <= H + 10; y += 26) { ctx.lineTo(x - 130 - r() * 260, y); ctx.lineTo(x - 40 + r() * 120, y + 13); }
    ctx.lineTo(-10, H + 10); ctx.closePath();
    ctx.save(); ctx.clip(); ctx.drawImage(B, 0, 0); ctx.restore();
    ctx.restore();
    streaks(ctx, 0, 520 + k, '#fff', { n: 16, alpha: 0.9 });
    stand(ctx, tint('pose-lancer-gallop', INK), x, 900, { s: 1.12 });
  },
  // Ayame: smoke, in flat puffs, until the frame is dark
  kunoichi(ctx, A, B, k) {
    ctx.drawImage(A, 0, 0);
    const r = rng(77);
    const tones = ['#f3f0f8', '#b9b1cf', '#5c5478', '#1b1826', '#0a0a0e'];
    const puffs = [];
    for (let i = 0; i < 46; i++) puffs.push({ x: r() * W, y: 300 + r() * 900 - i * 6, start: Math.floor(i / 7), tone: Math.min(4, Math.floor(i / 9)), big: 150 + r() * 170 });
    for (const p of puffs) {
      const age = k - p.start;
      if (age < 0) continue;
      const rad = p.big * pick([0.35, 0.75, 1, 1.15, 1.25, 1.32, 1.38, 1.42], age);
      ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 7);
      ctx.fillStyle = tones[p.tone]; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
    }
    if (k >= 7) { ctx.fillStyle = '#0a0a0e'; ctx.fillRect(0, 0, W, H); }
  },
};

// ---------------------------------------------------------------- the warlords: black, one colour, off the bar
const LORDS = {
  lichKing: { the: 'THE', name: 'LICH KING', hot: '#96e1ff', dim: '#0d1a2a', x: 400, foot: 1290, enter: 'card' },
  demonLord: { the: 'THE', name: 'DEMON LORD', hot: '#ff4628', dim: '#2a0806', x: 330, foot: 1290, enter: 'rise' },
  orcWarlord: { the: 'THE', name: 'ORC WARLORD', hot: '#bee650', dim: '#16210a', x: 390, foot: 1290, enter: 'ink' },
};
function lordScene(ctx, id, f) {
  const L = LORDS[id];
  const pic = IMG[id];
  const bg = '#0a0a0e';
  if (f < 0) { // waiting: black on black
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    stand(ctx, tint(id, L.dim), L.x, L.foot);
    return;
  }
  if (f < 2) {
    if (L.enter === 'card') { ctx.fillStyle = L.hot; ctx.fillRect(0, 0, W, H); stand(ctx, tint(id, bg), L.x, L.foot, { s: f ? 1.03 : 1.08 }); }
    if (L.enter === 'rise') { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); burstLines(ctx, L.x, 520, 700 + f, L.dim, { n: 50, inner: 300, width: 0.05 }); stand(ctx, tint(id, L.hot), L.x, L.foot, { s: f ? 1.03 : 1.08 }); }
    if (L.enter === 'ink') { ctx.fillStyle = '#fbf8f0'; ctx.fillRect(0, 0, W, H); splash(ctx, L.x, 600, f ? 380 : 300, 91, bg); stand(ctx, tint(id, bg), L.x, L.foot, { s: f ? 1.03 : 1.08 }); }
    return;
  }
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  slab(ctx, W / 2, 520, id === 'demonLord' ? 28 : -28, 460, L.dim);
  // (a rain of scratches, boiling: the only thing that moves)
  const r = rng(900 + Math.floor(f / 2));
  ctx.strokeStyle = L.hot; ctx.globalAlpha = 0.5; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, l = 60 + r() * 200; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - l * 0.18, y + l); ctx.stroke(); }
  ctx.globalAlpha = 1;
  stand(ctx, pic, L.x, L.foot, { s: pick([1.04, 1], f - 2) });
  const size = fitSize(ctx, L.name, LOGO_FONT, 900, 'normal', 120, SAFE_W - 10);
  const pop = pick([1.25, 1.06, 1], f - 2);
  bigType(ctx, L.the, W / 2, 1010, { size: 44, font: LOGO_FONT, style: 'normal', weight: 700, fill: '#fff', edge: 8, shadow: 0, rot: 0, spacing: 14, scale: pop });
  bigType(ctx, L.name, W / 2, 1010 + size * 0.98, { size, font: LOGO_FONT, style: 'normal', fill: L.hot, edge: 14, shadow: 7, rot: 0, scale: pop, ink: '#000', shadowColour: L.dim });
}

// ---------------------------------------------------------------- the cold open
function openScene(ctx, f) {
  const card = (lines, k, fill, o = {}) => {
    const pop = pick([1.28, 1.07, 1], k);
    const size = Math.min(...lines.map((t) => fitSize(ctx, t, NAME_FONT, 900, 'normal', 330, SAFE_W)));
    lines.forEach((t, i) => bigType(ctx, t, W / 2, 640 + (i - (lines.length - 1) / 2) * size * 0.86 + size * 0.34, { size, fill, edge: 0, shadow: 0, rot: 0, style: 'normal', scale: pop, ...o }));
  };
  if (f < 36) { // the first stroke
    ctx.fillStyle = '#08070b'; ctx.fillRect(0, 0, W, H);
    card(['NINE', 'ARMIES.'], f, '#f4efe6');
    return;
  }
  if (f < 54) { // the second: one bar of gold across the black
    ctx.fillStyle = '#08070b'; ctx.fillRect(0, 0, W, H);
    slab(ctx, W / 2, 640, -8, pick([900, 600, 520], f - 36), '#ffc928');
    card(['ONE', 'KEEP.'], f - 36, '#08070b', { rot: -8 });
    return;
  }
  // the third: turned inside out, and the lines begin to gather
  const k = f - 54;
  ctx.fillStyle = '#f4efe6'; ctx.fillRect(0, 0, W, H);
  if (k >= 9) burstLines(ctx, W / 2, 640, 20 + Math.floor(k / 2), '#08070b', { n: 60, inner: pick([640, 560, 480, 420, 380], Math.floor((k - 9) / 2)), width: 0.035 });
  card(['WHO', 'STANDS?'], k, '#c41832', { edge: 0 });
}

// ---------------------------------------------------------------- the roster's burst
const BURST = ['paladin', 'kitsune', 'wizard', 'gunslinger', 'reaper', 'druid', 'werewolf', 'cleric', 'dreadPirate', 'timeWitch',
  'ranger', 'siegeBot', 'priestess', 'vampireLord', 'gorgon', 'ninjaMonk', 'dragoon', 'sage', 'mummy', 'seraph'];
const BURST_NAMES = { paladin: 'KARIM', kitsune: 'KOHAKU', wizard: 'RAVI', gunslinger: 'MAEVE', reaper: 'VESPER', druid: 'ISLA', werewolf: 'VUK', cleric: 'SELAM', dreadPirate: 'HARROW', timeWitch: 'ADAEZE',
  ranger: 'INTI', siegeBot: 'BASTION', priestess: 'LINNEA', vampireLord: 'VLADISLAV', gorgon: 'XANTHE', ninjaMonk: 'JIRO', dragoon: 'TIZIRI', sage: 'SEYDOU', mummy: 'SENEB', seraph: 'GABRIELA' };
const BURST_LEN = [4, 4, 4, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2];
function burstScene(ctx, f) {
  let i = 0, t = f;
  while (i < BURST_LEN.length - 1 && t >= BURST_LEN[i]) { t -= BURST_LEN[i]; i++; }
  const id = BURST[i];
  // (one ground for all of them, so only the figure changes: quick, without the frame flashing)
  ctx.fillStyle = '#15122b'; ctx.fillRect(0, 0, W, H);
  slab(ctx, W / 2, 600, -18, 640, '#ffc928');
  ctx.drawImage(halftone('#ffe27a', 70, 'b'), 0, 0);
  burstLines(ctx, W / 2, 620, 40 + Math.floor(f / 3), '#15122b', { n: 44, inner: 560, alpha: 1 });
  const pic = IMG['b-' + id];
  stand(ctx, tint('b-' + id, '#15122b'), W / 2 + 22, 1196, { s: t === 0 ? 1.05 : 1 });
  stand(ctx, pic, W / 2, 1180, { s: t === 0 ? 1.05 : 1 });
  // the count, climbing to the whole roster
  const count = Math.min(70, Math.round(8 + (i + 1) * 62 / BURST_LEN.length));
  bigType(ctx, String(count), W / 2, 250, { size: 230, fill: '#fff', rot: -6, shadowColour: '#000' });
  titleBar(ctx, 'heroes', W / 2 + 10, 300, { size: 40 });
  const size = fitSize(ctx, BURST_NAMES[id], NAME_FONT, 900, 'italic', 120, SAFE_W - 60);
  bigType(ctx, BURST_NAMES[id], W / 2, 1200, { size, fill: '#ffc928', rot: -6, edge: 14, shadow: 8, shadowColour: '#000' });
}

// ---------------------------------------------------------------- the rush, and the title
function rushScene(ctx, f) {
  const step = Math.floor(f / 3); // six held positions, each nearer
  const gap = pick([520, 400, 290, 190, 100, 30], step);
  // (two grounds, split on a slant: the heroes' gold below and left, the warlords' red above and right)
  ctx.fillStyle = '#b3101e'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(W * 0.5 + 170, -10); ctx.lineTo(W * 0.5 - 170, H + 10); ctx.lineTo(-10, H + 10); ctx.closePath(); ctx.fillStyle = '#ffc928'; ctx.fill(); ctx.restore();
  streaks(ctx, -16, 800 + step, '#fff', { n: 40, thick: 22, minLen: 300, maxLen: 1100, alpha: 0.9 });
  const heroes = [['pose-lancer-gallop', -120, 560, 0.95], ['pose-barbarian-leap', -40, 880, 0.7], ['pose-minotaur-charge', -130, 1210, 0.9], ['pose-samurai-draw', 10, 1010, 0.42]];
  for (const [n, x, y, s] of heroes) stand(ctx, tint(n, '#15122b'), W / 2 - gap / 2 - 150 + x * 0.5 + 60, y, { s });
  const lords = [['s-lichKing', 150, 640, 0.72], ['s-demonLord', 110, 1010, 0.86], ['s-orcWarlord', 180, 1290, 0.62]];
  for (const [n, x, y, s] of lords) stand(ctx, tint(n, '#08070b'), W / 2 + gap / 2 + 60 + x, y, { s, rot: -8 });
  if (f >= 16) { // the clash
    ctx.fillStyle = '#08070b'; ctx.fillRect(0, 0, W, H);
    star(ctx, W / 2, 660, 240, 1500, 16, 5 + f, f === 16 ? '#fff' : '#ffc928');
    star(ctx, W / 2, 660, 90, 420, 11, 9, f === 16 ? '#ffc928' : '#fff');
  }
}
function titleScene(ctx, f) {
  const keep = IMG.keep;
  const drawKeep = () => ctx.drawImage(keep, (W - keep.width) / 2, -10);
  if (f < 2) { // the keep as a black shape on gold
    ctx.fillStyle = '#ffc928'; ctx.fillRect(0, 0, W, H);
    burstLines(ctx, W / 2, 470, 60 + f, '#fff', { n: 44, inner: 300, width: 0.045 });
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.filter = 'grayscale(1) contrast(4)'; drawKeep(); ctx.restore();
    return;
  }
  drawKeep();
  // (the lines stand behind the title; they boil for the first second, then hold)
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  burstLines(ctx, W / 2, 420, 70 + Math.min(8, Math.floor(f / 3)), '#ffb640', { n: 36, inner: 430, jitter: 300, width: 0.03, alpha: 0.5 });
  ctx.restore();
  // (a dark foot for the words)
  const g = ctx.createLinearGradient(0, 760, 0, H);
  g.addColorStop(0, 'rgba(8,7,11,0)'); g.addColorStop(0.35, 'rgba(8,7,11,0.86)'); g.addColorStop(1, 'rgba(8,7,11,0.96)');
  ctx.fillStyle = g; ctx.fillRect(0, 760, W, H - 760);
  const pop = pick([1.32, 1.08, 1], f - 2);
  const big = fitSize(ctx, 'LAST KEEP', LOGO_FONT, 900, 'normal', 130, SAFE_W);
  bigType(ctx, 'LEGENDS OF THE', W / 2, 960, { size: 44, font: LOGO_FONT, style: 'normal', weight: 700, fill: '#fff4d6', edge: 8, shadow: 0, rot: 0, spacing: 8, scale: pop });
  bigType(ctx, 'LAST KEEP', W / 2, 960 + big * 1.02, { size: big, font: LOGO_FONT, style: 'normal', fill: '#ffc928', edge: 16, shadow: 8, rot: 0, scale: pop, ink: '#08070b', shadowColour: '#7a1420' });
  // the second stroke: a rule drawn under the title, from the middle out
  if (f >= BAR) {
    const w = SAFE_W * pick([0.3, 0.75, 1], f - BAR);
    ctx.fillStyle = '#ffc928'; ctx.fillRect(W / 2 - w / 2, 1126, w, 6);
    ctx.fillStyle = '#fff4d6';
    ctx.save(); ctx.translate(W / 2, 1129); ctx.rotate(Math.PI / 4); ctx.fillRect(-11, -11, 22, 22); ctx.restore();
  }
  // embers, on twos: the only life in the hold
  const r = rng(5);
  for (let i = 0; i < 26; i++) {
    const x = r() * W, sp = 3 + r() * 6, y0 = r() * H, s = 3 + r() * 5;
    const y = ((y0 - Math.floor(f / 2) * 2 * sp) % H + H) % H;
    if (y > 900) continue;
    ctx.fillStyle = i % 3 ? '#ffb640' : '#fff4d6';
    ctx.fillRect(Math.round(x + Math.sin(i + Math.floor(f / 2) * 0.4) * 6), Math.round(y), s, s);
  }
}

// ---------------------------------------------------------------- the cut list (in beats; music.mjs holds the same numbers)
const CUTS = [
  { at: 0, kind: 'open' },
  { at: 8, kind: 'hero', id: 'knight' },
  { at: 12, kind: 'hero', id: 'samurai' },
  { at: 16, kind: 'hero', id: 'archer' },
  { at: 20, kind: 'lord', id: 'lichKing' },
  { at: 22, kind: 'hero', id: 'lightningMage' },
  { at: 26, kind: 'hero', id: 'barbarian' },
  { at: 30, kind: 'hero', id: 'minotaur' },
  { at: 34, kind: 'lord', id: 'demonLord' },
  { at: 36, kind: 'hero', id: 'lancer' },
  { at: 40, kind: 'hero', id: 'kunoichi' },
  { at: 44, kind: 'lord', id: 'orcWarlord' },
  { at: 46, kind: 'burst' },
  { at: 52, kind: 'rush' },
  { at: 54, kind: 'title' },
];
const FRAMES = 54 * BEAT + 84;

/** A scene as it waits behind a cut (frame -1 of it). */
function waiting(c) {
  return snap('wait-' + c.id, (x) => (c.kind === 'hero' ? heroScene(x, c.id, -1) : lordScene(x, c.id, -1)));
}
function draw(g) {
  const ctx = document.getElementById('c').getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  let i = CUTS.length - 1;
  while (i > 0 && g < CUTS[i].at * BEAT) i--;
  const c = CUTS[i], f = g - c.at * BEAT, next = CUTS[i + 1];
  switch (c.kind) {
    case 'open': openScene(ctx, f); break;
    case 'hero':
      // (the minotaur's charge is its own cut: he fills the frame himself)
      if (f < 28 || c.id === 'minotaur') { heroScene(ctx, c.id, f); if (c.id === 'minotaur' && f >= 28) minotaurTail(ctx, f - 28); break; }
      CUT[c.id](ctx, snap('after-' + c.id, (x) => heroScene(x, c.id, 28)), waiting(next), f - 28);
      break;
    case 'lord':
      lordScene(ctx, c.id, f);
      if (c.id === 'lichKing') lichArrow(ctx, f);
      break;
    case 'burst': burstScene(ctx, f); break;
    case 'rush': rushScene(ctx, f); break;
    case 'title': titleScene(ctx, f); break;
  }
}
/** After the charge: the dark, and the Demon Lord's shape standing up in it by steps. */
function minotaurTail(ctx, k) {
  const L = LORDS.demonLord;
  ctx.fillStyle = '#08070b'; ctx.fillRect(0, 0, W, H);
  const step = Math.floor(k / 2);
  burstLines(ctx, L.x, 520, 640 + step, L.dim, { n: 50, inner: pick([700, 560, 430, 320], step), width: 0.05 });
  stand(ctx, tint('demonLord', pick(['#120404', '#1c0605', '#2a0806', '#3a0b08'], step)), L.x, L.foot + pick([200, 110, 40, 0], step));
}
/** Natsu's arrow, stopped dead in the Lich King's frame: frozen, then gone to splinters. */
function lichArrow(ctx, f) {
  if (f < 2) { arrow(ctx, 560, 560, { colour: '#0a0a0e', edge: '#0a0a0e', s: 1.1 }); return; }
  if (f < 7) { arrow(ctx, 560, 560, { colour: '#96e1ff', edge: '#000', s: 1.1 }); return; }
  if (f < 11) {
    const k = f - 7; const r = rng(66);
    ctx.fillStyle = '#96e1ff';
    for (let i = 0; i < 16; i++) {
      const x = 90 + r() * 470 + (r() - 0.5) * k * 60, y = 560 + (r() - 0.5) * 60 + k * k * (8 + r() * 14), s = 10 + r() * 22;
      ctx.save(); ctx.translate(x, y); ctx.rotate(r() * 6 + k); ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(0, -s * 0.4); ctx.lineTo(s, 0); ctx.lineTo(0, s * 0.4); ctx.fill(); ctx.restore();
    }
  }
}

window.FRAMES = FRAMES;
window.draw = draw;
window.ready = (async () => {
  const meta = await (await fetch(ART + 'meta.json')).json();
  const need = [...Object.keys(HEROES), ...Object.keys(LORDS), ...Object.keys(LORDS).map((k) => 's-' + k), ...BURST.map((k) => 'b-' + k),
    'pose-samurai-draw', 'pose-barbarian-leap', 'pose-lancer-gallop', 'pose-minotaur-charge', 'keep'];
  for (const n of need) if (!meta[n]) throw new Error('prep.py has not made ' + n);
  await loadAll(need);
  await Promise.all([`italic 900 100px ${NAME_FONT}`, `900 100px ${NAME_FONT}`, `700 100px ${NAME_FONT}`, `900 100px ${LOGO_FONT}`, `700 100px ${LOGO_FONT}`].map((f) => document.fonts.load(f)));
  return true;
})();
