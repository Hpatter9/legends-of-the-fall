// SHADOW-PLAY: the paper puppets. A figure is one black outline (cut by make.py from a painting's alpha) split at its joints:
// each part is the outline inside a polygon plus a disc at its pivot, the body the outline without the polygon but with the
// disc, so a part turns on its joint and the black stays whole. A part may be cloth: drawn in strips, each a little later than
// the last, so it waves from where it is held.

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
  // (`patch`: black put back into the body where a part taken out left a hole)
  if (rig.patch) b.fill(new Path2D(rig.patch));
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
