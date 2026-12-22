// INTRO-SHADOW: the paper puppets. A figure is one black outline (cut by prep.py from a painting's alpha) split at its joints:
// each part is the outline inside a polygon plus a disc at its pivot, the body the outline without the polygon but with the
// disc, so a part turns on its joint and the black stays whole. A part may be cloth: drawn in strips, each a little later than
// the last, so it waves from where it is held.

export const RIGS = {
  lich: { foot: [512, 1500], parts: {
    head: { poly: [[430, 0], [640, 0], [650, 250], [600, 275], [480, 275], [430, 220]], pivot: [545, 262], r: 55 },
    staff: { poly: [[700, 0], [1010, 0], [1010, 1210], [850, 1210], [760, 640], [700, 560], [690, 400]], pivot: [745, 470], r: 70 },
    sleeve: { poly: [[40, 400], [300, 290], [372, 400], [330, 700], [240, 900], [40, 900]], pivot: [300, 350], r: 85 },
  }, eyes: [[553, 160], [586, 163]], eyePart: 'head' },
  demon: { foot: [512, 1500], parts: {
    head: { poly: [[385, 0], [665, 0], [670, 250], [600, 300], [470, 300], [385, 250]], pivot: [535, 288], r: 60 },
    wingL: { poly: [[0, 0], [375, 0], [385, 110], [345, 330], [300, 700], [0, 780]], pivot: [335, 340], r: 90 },
    wingR: { poly: [[680, 40], [1024, 40], [1024, 820], [760, 780], [690, 420]], pivot: [700, 340], r: 90 },
  }, eyes: [[578, 176], [611, 179]], eyePart: 'head' },
  mino: { foot: [512, 1500], parts: {
    head: { poly: [[250, 0], [650, 0], [650, 230], [600, 300], [380, 300], [260, 210]], pivot: [480, 288], r: 80 },
    axe: { poly: [[655, 30], [1024, 30], [1024, 640], [900, 1130], [690, 1130], [660, 640], [700, 520], [655, 300]], pivot: [745, 520], r: 75 },
  }, eyes: [[476, 170], [514, 173]], eyePart: 'head' },
  // (the king's painting faces us, so his head is a profile drawn for the window: crown, brow, nose and a long beard, turned to his letter; it stands
  // 82 above the painted one, clear of the cloak's collar: `lift`)
  king: { foot: [480, 10], lift: 82, drawn: { head: `M 434 128 L 416 122 L 402 34 L 442 72 L 462 12 L 492 66 L 522 4 L 542 64 L 580 24 L 576 76 L 612 46 L 600 124 L 586 130
    L 588 142 C 599 146 604 154 599 162 C 610 176 636 194 641 206 C 642 216 628 218 612 217 C 618 224 628 228 627 234 C 624 239 618 241 617 245
    C 644 268 650 308 628 354 C 614 380 596 396 580 404 C 554 388 532 362 520 340 L 440 382 C 398 362 380 302 398 246 C 408 210 428 176 434 128 Z` }, parts: {
    head: { poly: [[372, 0], [600, 0], [600, 190], [560, 232], [420, 232], [372, 180]], pivot: [484, 218], r: 52 },
    arm: { poly: [[650, 40], [1010, 40], [1010, 330], [720, 430], [610, 350], [640, 200]], pivot: [648, 300], r: 74 },
  } },
  archer: { foot: [320, 930], parts: {
    head: { poly: [[185, 0], [352, 0], [352, 185], [300, 215], [215, 215], [180, 150]], pivot: [265, 205], r: 34 },
    hair: { poly: [[352, 105], [640, 105], [640, 440], [430, 440], [352, 270]], pivot: [345, 190], r: 30, wave: { amp: 9, len: 150, speed: 2.4, axis: 'x' } },
    arm: { poly: [[40, 40], [185, 40], [190, 160], [215, 215], [150, 250], [50, 200]], pivot: [185, 215], r: 32 },
  } },
  wizard: { foot: [320, 930], parts: {
    head: { poly: [[165, 20], [490, 20], [490, 205], [360, 232], [250, 232], [165, 200]], pivot: [305, 228], r: 36 },
    staff: { poly: [[20, 0], [130, 0], [262, 215], [262, 330], [150, 345], [60, 200]], pivot: [248, 280], r: 36 },
    arm: { poly: [[372, 180], [640, 180], [640, 345], [400, 350], [372, 300]], pivot: [385, 275], r: 36 },
    robe: { poly: [[0, 470], [640, 470], [640, 800], [0, 800]], pivot: [320, 470], r: 0, keep: true, wave: { amp: 4, len: 240, speed: 1.6, axis: 'y' } },
  } },
  harpooner: { foot: [320, 930], parts: {
    head: { poly: [[250, 0], [392, 0], [392, 118], [250, 118]], pivot: [320, 122], r: 34 },
    harpoon: { poly: [[90, 0], [196, 0], [200, 215], [232, 300], [175, 352], [178, 925], [108, 925]], pivot: [200, 215], r: 40 },
  } },
  reaver: { foot: [320, 930], parts: {
    head: { poly: [[225, 0], [420, 0], [420, 150], [360, 168], [270, 168], [225, 130]], pivot: [318, 160], r: 40 },
    anchor: { poly: [[0, 120], [150, 120], [178, 150], [175, 300], [168, 600], [285, 715], [285, 790], [238, 792], [168, 765], [150, 925], [0, 925]], pivot: [150, 185], r: 46 },
  } },
  banneret: { foot: [320, 930], parts: {
    head: { poly: [[232, 125], [338, 125], [338, 240], [232, 240]], pivot: [285, 242], r: 26 },
    flag: { poly: [[0, 0], [527, 0], [505, 160], [400, 158], [338, 122], [232, 122], [160, 290], [0, 300]], pivot: [520, 80], r: 0, keep: false,
      wave: { amp: 13, len: 260, speed: 2.8, axis: 'x', dir: -1 } },
  } },
};

const path = (ctx, poly) => { ctx.beginPath(); poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };

/** Cut a rig's body and parts from its outline, once. */
export function buildRig(rig, img) {
  rig.img = img; rig.w = img.width; rig.h = img.height;
  const cv = () => { const c = new OffscreenCanvas(rig.w, rig.h); return [c, c.getContext('2d')]; };
  const [body, b] = cv(); b.drawImage(img, 0, 0);
  for (const part of Object.values(rig.parts)) {
    const [pc, p] = cv();
    p.save(); path(p, part.poly); if (part.r) { p.moveTo(part.pivot[0] + part.r, part.pivot[1]); p.arc(part.pivot[0], part.pivot[1], part.r, 0, 7); }
    p.clip(); p.drawImage(img, 0, 0); p.restore(); part.cv = pc;
    if (part.keep) continue;
    b.save(); b.globalCompositeOperation = 'destination-out'; path(b, part.poly); b.fill(); b.restore();
    if (part.r) { b.save(); b.beginPath(); b.arc(part.pivot[0], part.pivot[1], part.r, 0, 7); b.clip(); b.drawImage(img, 0, 0); b.restore(); }
  }
  // (a part that stays in the body too, cloth that only ripples, is rubbed out of the body where it is drawn rippling)
  for (const part of Object.values(rig.parts)) if (part.keep) { b.save(); b.globalCompositeOperation = 'destination-out'; path(b, part.poly); b.fill(); b.restore(); }
  for (const [name, d] of Object.entries(rig.drawn ?? {})) { const [pc, p] = cv(); p.fill(new Path2D(d)); rig.parts[name].cv = pc; }
  rig.body = body;
  return rig;
}

/** The matrix of a pose: the figure's foot at (x, y), scaled (flip mirrors it), leaning by `rot` and sheared by `skew` about its
 *  foot, squashed by `sy`. */
export function poseMatrix(rig, pose) {
  const s = pose.scale ?? 1;
  return new DOMMatrix().translateSelf(pose.x, pose.y).rotateSelf((pose.rot ?? 0) * 57.2958)
    .multiplySelf(new DOMMatrix([1, 0, Math.tan(pose.skew ?? 0), 1, 0, 0]))
    .scaleSelf(s * (pose.flip ? -1 : 1), s * (pose.sy ?? 1)).translateSelf(-rig.foot[0], -rig.foot[1]);
}

const partMatrix = (m, part, pp) => {
  const [px, py] = part.pivot;
  return m.translate(px + (pp?.dx ?? 0), py + (pp?.dy ?? 0)).rotateSelf((pp?.rot ?? 0) * 57.2958).scaleSelf(pp?.sx ?? 1, pp?.sy ?? 1).translateSelf(-px, -py);
};

/** Draw a puppet (black) in a pose; `pose.parts[name]` turns a part ({rot, dx, dy}). `t` moves its cloth. Returns each part's matrix
 *  (and `body`), for whatever is cut through it. */
export function drawPuppet(ctx, rig, pose, t = 0) {
  const base = ctx.getTransform(); const m = base.multiply(poseMatrix(rig, pose)); const out = { body: m };
  ctx.setTransform(m); ctx.drawImage(rig.body, 0, 0);
  for (const [name, part] of Object.entries(rig.parts)) {
    const pp = pose.parts?.[name]; const pm = partMatrix(m, part, pp); out[name] = pm; ctx.setTransform(pm);
    const wv = part.wave;
    if (!wv) { ctx.drawImage(part.cv, 0, 0); continue; }
    const amp = wv.amp * (pp?.wave ?? 1), ph = t * wv.speed * 2.2;
    if (wv.axis === 'x') {
      for (let x = 0; x < rig.w; x += 4) {
        const d = Math.abs(x - part.pivot[0]); const k = Math.min(1, d / wv.len);
        const dy = amp * k * Math.sin(d * 0.022 * (wv.dir ?? 1) - ph) + amp * 0.4 * k * Math.sin(d * 0.05 - ph * 1.7 + 1);
        ctx.drawImage(part.cv, x, 0, 5, rig.h, x, dy, 5, rig.h);
      }
    } else {
      // (`step`: how tall each strip of the cloth is; `lap`: how far it lies over the next, more for a figure drawn small)
      const st = wv.step ?? 4, lap = wv.lap ?? 1;
      for (let y = 0; y < rig.h; y += st) {
        const d = Math.max(0, y - part.pivot[1]); const k = Math.min(1, d / wv.len);
        const dx = amp * k * Math.sin(d * 0.02 - ph) + amp * 0.4 * k * Math.sin(d * 0.045 - ph * 1.6 + 1);
        ctx.drawImage(part.cv, 0, y, rig.w, st + lap, dx, y, rig.w, st + lap);
      }
    }
  }
  ctx.setTransform(base);
  return out;
}

/** A point of a part (in the outline's own pixels) on the canvas. */
export const at = (m, [x, y]) => { const p = m.transformPoint(new DOMPoint(x, y)); return [p.x, p.y]; };

/** One frame of a strip (a battle sheet's row cut by prep.py), its feet's middle at (x, y). */
export function drawFrame(ctx, strip, n, frame, x, y, scale, flip = false, footY = 0.93) {
  const fw = strip.width / n, fh = strip.height;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale * (flip ? -1 : 1), scale);
  ctx.drawImage(strip, Math.floor(frame) % n * fw, 0, fw, fh, -fw / 2, -fh * footY, fw, fh); ctx.restore();
}

/** A raven of cut paper, seen from the side, flying right: `flap` is its beat's phase. */
export function ravenSide(ctx, x, y, s, ang, flap) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  const up = Math.sin(flap), fold = Math.cos(flap);
  const wing = (k, back) => {
    ctx.save(); ctx.translate(4 + back, -5); ctx.rotate(-0.25 + 0.3 * fold); ctx.scale(1, k);
    ctx.beginPath(); ctx.moveTo(22, 2); ctx.quadraticCurveTo(30, -50, 4, -104);
    ctx.lineTo(-6, -84); ctx.lineTo(-14, -96); ctx.lineTo(-20, -72); ctx.lineTo(-30, -82); ctx.lineTo(-32, -56); ctx.lineTo(-44, -62); ctx.lineTo(-40, -34);
    ctx.lineTo(-52, -34); ctx.quadraticCurveTo(-40, -8, -22, 4); ctx.closePath(); ctx.fill(); ctx.restore();
  };
  wing(up * 0.9 + 0.1, -10);
  ctx.beginPath(); ctx.moveTo(66, 3); ctx.lineTo(46, -4); ctx.quadraticCurveTo(40, -17, 26, -13); ctx.quadraticCurveTo(6, -17, -24, -8);
  ctx.lineTo(-74, -12); ctx.lineTo(-66, -2); ctx.lineTo(-80, 4); ctx.lineTo(-62, 8); ctx.lineTo(-70, 16); ctx.quadraticCurveTo(-30, 14, -8, 14);
  ctx.quadraticCurveTo(22, 15, 40, 6); ctx.lineTo(50, 8); ctx.closePath(); ctx.fill();
  wing(up, 0);
  ctx.restore();
}

/** A raven seen from ahead, coming at us: two wings on a small body, beating. */
export function ravenFront(ctx, x, y, s, tilt, flap) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(s, s);
  const a = 0.75 * Math.sin(flap) - 0.12, bend = 0.5 * Math.cos(flap);
  for (const side of [-1, 1]) {
    ctx.save(); ctx.scale(side, 1); ctx.translate(8, -2); ctx.rotate(-a);
    ctx.beginPath(); ctx.moveTo(-6, -9); ctx.quadraticCurveTo(40, -26, 70, -14 - bend * 10);
    ctx.save(); ctx.translate(70, -14 - bend * 10); ctx.rotate(-bend * 0.9);
    ctx.quadraticCurveTo(40, -12, 78, 2); ctx.lineTo(60, 6); ctx.lineTo(70, 16); ctx.lineTo(50, 14); ctx.lineTo(56, 26); ctx.lineTo(36, 20); ctx.lineTo(38, 32); ctx.lineTo(20, 24);
    ctx.lineTo(18, 34); ctx.lineTo(2, 22); ctx.restore();
    ctx.lineTo(56, 16); ctx.lineTo(40, 22); ctx.lineTo(42, 12); ctx.lineTo(24, 20); ctx.lineTo(22, 10); ctx.quadraticCurveTo(8, 16, -6, 12); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.ellipse(0, 4, 13, 19, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -14, 9.5, 10, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-5, -12); ctx.lineTo(0, 2); ctx.lineTo(5, -12); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-9, 18); ctx.lineTo(-13, 38); ctx.lineTo(-4, 32); ctx.lineTo(0, 42); ctx.lineTo(4, 32); ctx.lineTo(13, 38); ctx.lineTo(9, 18); ctx.fill();
  ctx.restore();
}
