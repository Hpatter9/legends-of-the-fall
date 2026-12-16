import { Container, MeshRope, Point, Rectangle, Texture } from 'pixi.js';
import url from '../art/fx/painted-command.webp';
import { loadImage } from './loadImage';
import { keepReady } from './texReady';
import { centred } from './paintedFields';
import { fraction } from './elementRules';
import { COMMANDS, commandPose, lifePoint, lifeThread, orbit, STORM_LIFT, type Command } from './commandRules';
import type { UnitSprite } from './unitView';
import { AURA_MOTES } from './movePaints';
import { TW } from './iso';

const cell = 128;
const names = [...COMMANDS, 'guardian', 'cloud', 'feather', 'stream', 'ring', 'petal', 'star'] as const;
const art = {} as Record<typeof names[number], Texture>;
let loading: Promise<void> | undefined;

export function loadPaintedCommand(): Promise<void> {
  return loading ??= loadImage(url).then(image => {
    const source = Texture.from(image).source;
    source.style.scaleMode = 'linear';
    // (PAINTED-MAGIC merge, WAVE-DELAY: handed to the graphics card ahead of a fight and held there while it is on, so its first cast
    //  never waits for the upload: `texReady.ts`)
    keepReady('painted-command', source);
    names.forEach((name, i) => {
      art[name] = new Texture({ source, frame: new Rectangle(i % 4 * cell, Math.floor(i / 4) * cell, cell, cell) });
    });
  });
}

const size: Record<Command, number> = {
  drain: 94, charm: 69, snare: 95, foresight: 78, haste: 69,
  rally: 87, warcry: 69, cleanse: 103, wolves: 103,
};

/** A short entrance behind each recipient. Follow the body while it walks, but keep
 * the artwork in world pixels even on a summon that is still growing to full size. */
export function paintedCommand(id: Command, host: UnitSprite, index: number, still: boolean, saver: boolean, rich: boolean) {
  const view = host.underLayer().addChild(new Container());
  view.visible = false;
  const motion = !still && rich;
  const width = size[id] * (rich ? 1 : 0.68);
  const ringCount = id === 'warcry' ? motion && !saver ? 3 : 1 : id === 'rally' || id === 'cleanse' ? 1 : 0;
  const rings = Array.from({ length: ringCount }, () => centred(view, art.ring, 96));
  const main = centred(view, art[id], width);
  const wing = id === 'haste' ? centred(view, art.haste, width) : undefined;
  const motif = id === 'charm' || id === 'drain' || id === 'rally' ? art.petal :
    id === 'haste' || id === 'cleanse' ? art.feather : id === 'snare' ? art.snare : art.star;
  const count = !motion || id === 'snare' ? 0 : saver ? 2 : 7;
  const flecks = Array.from({ length: count }, (_, i) => centred(view, motif, 9 + (i * 7) % 11));
  const echoes = id === 'charm' && motion ? Array.from({ length: saver ? 1 : 3 }, (_, i) => centred(view, art.charm, 20 + i * 5)) : [];
  const delay = still ? 0 : id === 'wolves' ? index * 115 : Math.min(index, 4) * 38;
  const height = host.tall;
  let age = 0;
  return { view, step(dt: number) {
    age += dt;
    const t = age - delay;
    if (t <= 0) return true;
    const { p, rise, alpha, done } = commandPose(id, t, !motion);
    if (done) return false;
    view.visible = true;
    view.alpha = alpha;
    view.scale.set(1 / Math.max(0.25, host.root.scale.x));
    const wave = motion ? Math.sin(t / 110) : 0;
    const lift = motion ? p : 0.4;
    const k = width / cell;
    switch (id) {
      case 'drain': {
        const r = motion ? Math.sin(Math.PI * Math.sqrt(p)) : 1;
        main.y = -height * 0.5;
        main.rotation = motion ? 3.5 * p : 0;
        main.scale.set(k * (0.42 + 0.68 * r));
        break;
      }
      case 'charm':
        main.position.set(10 * wave, -height + 12 - 36 * rise - 10 * lift);
        main.scale.set(k * rise * (motion ? 0.55 + 0.45 * Math.abs(Math.cos(t / 95)) : 1), k * rise);
        main.rotation = wave * 0.17;
        echoes.forEach((sprite, i) => {
          const angle = 2.1 * i + t / 250;
          sprite.position.set(43 * Math.cos(angle), -15 - 61 * p + Math.sin(angle) * 14);
          sprite.rotation = Math.sin(angle) * 0.57;
          sprite.scale.x = sprite.scale.y * (0.24 + 0.76 * Math.abs(Math.sin(i + t / 80)));
        });
        break;
      case 'snare':
        main.anchor.y = 0.89;
        main.scale.set(k * (0.76 + rise * 0.24), k * rise * (1 + wave * 0.025) * (motion ? fraction((1 - p) * 5) : 1));
        break;
      case 'foresight':
        main.y = -height - 24 * rise - 3 * wave;
        main.scale.set(k * rise, k * rise * (motion ? fraction((1 - p) * 6) : 1));
        break;
      case 'haste':
        for (const [i, sp] of [main, wing!].entries()) {
          const side = i ? 1 : -1;
          sp.anchor.x = 0.9;
          sp.position.set(side * 6, -height * 0.55 - 7 * lift);
          sp.rotation = side * (0.6 - rise * 0.95 + wave * 0.13);
          sp.scale.set(-side * k * rise, k * 0.78);
        }
        break;
      case 'rally':
        main.anchor.set(0.14, 0.92);
        main.position.set(-20, 4);
        main.scale.set(k * (0.32 + 0.68 * rise + 0.055 * wave), k * rise * 1.18);
        main.skew.y = wave * 0.09;
        break;
      case 'warcry':
        main.position.set(-9, -height * 0.78 - 30 * rise);
        main.scale.set(k * rise);
        main.rotation = 0.5 * (1 - rise) - 0.08 * wave;
        break;
      case 'cleanse':
        main.anchor.y = 0.9;
        main.y = 5 - lift * 11;
        main.scale.set(k * rise, k * (0.48 + 0.52 * rise));
        break;
      case 'wolves':
        main.scale.set((index % 2 ? -1 : 1) * k * rise, k * rise);
        main.y = -14 - 34 * rise - 33 * lift;
        main.alpha = 1 - lift * 0.43;
        break;
    }
    rings.forEach((ring, i) => {
      const q = motion ? fraction((t - 130 * i) / 580) : 0.6;
      const d = 42 + q * (id === 'warcry' ? 142 : 95);
      ring.scale.set(d / cell, d * 0.81 / cell);
      ring.y = id === 'warcry' ? -height * 0.38 - 18 * q : 0;
      ring.alpha = Math.sin(Math.PI * q) * 0.86;
    });
    flecks.forEach((sp, i) => {
      const q = fraction((p - i * 0.042) * 1.45);
      const side = i % 2 ? 1 : -1;
      const a = i * 2.4 + q * 3;
      sp.alpha = Math.sin(Math.PI * q);
      sp.rotation = side * q * 3 + i;
      if (id === 'drain') sp.position.set(56 * (1 - q) * Math.cos(a), -height / 2 + 43 * (1 - q) * Math.sin(a));
      else if (id === 'warcry') sp.position.set(8 + 52 * Math.sin(a) * q, -height - 34 - 37 * q);
      else sp.position.set(side * (17 + i * 3 + 9 * Math.cos(a)), -6 - q * (65 + 6 * i));
    });
    return true;
  } };
}

/** The victim's position survives a lethal hit. The far end follows the living recipient. */
export function drainFlight(layer: Container, source: UnitSprite, target: UnitSprite, still: boolean, saver: boolean) {
  const view = layer.addChild(new Container());
  const x = source.x, y = source.y - source.tall * 0.5;
  view.position.set(x, y);
  view.visible = false;
  const points = Array.from({ length: still ? 0 : saver ? 10 : 19 }, () => new Point());
  const stream = still ? undefined : view.addChild(new MeshRope({ texture: art.stream, points }));
  const scale = 0.59;
  if (stream) {
    stream.scale.set(scale);
    const geometry = stream.geometry;
    stream.once('destroyed', () => geometry.destroy());
  }
  const spark = centred(view, art.star, 42);
  const motes = Array.from({ length: still ? 0 : saver ? 3 : 10 }, (_, i) => centred(view, art.petal, 11 + i % 3 * 4));
  let t = 0;
  return { view, step(dt: number) {
    t += dt;
    if (t >= 910 || target.root.destroyed) return false;
    const dx = target.x - x, dy = target.y - target.tall * 0.45 - y;
    const { head, tail } = lifeThread(t);
    const phase = t / 135;
    view.visible = true;
    if (stream) {
      stream.visible = head - tail > 0.01 && Math.hypot(dx, dy) > 4;
      if (stream.visible) points.forEach((point, i) => {
        const p = tail + (head - tail) * i / (points.length - 1);
        const at = lifePoint(p, dx, dy, phase);
        point.set(at.x / scale, at.y / scale);
      });
    }
    const lead = lifePoint(still ? 1 : head, dx, dy, phase);
    spark.position.set(lead.x, lead.y);
    spark.alpha = fraction(t / 90) * fraction((860 - t) / 320);
    if (!still) {
      spark.rotation = phase;
      spark.scale.set((25 + 30 * fraction((t - 360) / 140)) / cell);
      motes.forEach((sp, i) => {
        const p = fraction((t - 33 * i) / 565);
        const at = lifePoint(p, dx, dy, phase);
        const r = 17 * Math.sin(p * Math.PI);
        sp.position.set(at.x + r * Math.sin(phase + i), at.y + r * Math.cos(i * 2.4 + phase));
        sp.rotation = i + 5 * p;
        sp.alpha = fraction(p * 8) * fraction((1 - p) * 5);
      });
    }
    return true;
  } };
}

// A refresh extends the existing orbit or cloud. Release every part on the same clock.
function sustained(view: Container, live: () => boolean, onGone: () => void, draw: (t: number) => void) {
  view.visible = false;
  let t = 0, fade = 0;
  return { view, step(dt: number) {
    t += dt;
    fade = live() ? 0 : fade + dt;
    if (fade >= 330) {
      onGone();
      return false;
    }
    view.visible = true;
    view.alpha = fraction(t / 150) * (1 - fade / 330);
    draw(t);
    return true;
  } };
}

export function stormCloud(layer: Container, centre: () => [number, number], live: () => boolean,
  onGone: () => void, still: boolean, saver: boolean) {
  const view = layer.addChild(new Container());
  const fringe = saver || still ? [] : [-1, 1].map(() => centred(view, art.cloud, 80, 61));
  const cloud = centred(view, art.cloud, 136, 107);
  const glow = centred(view, art.star, 47);
  glow.tint = 0x90ccff;
  glow.blendMode = 'add';
  return sustained(view, live, onGone, t => {
    const [x, y] = centre();
    view.position.set(x, y - STORM_LIFT);
    const p = still ? 1 : fraction(t / 320);
    const lift = still ? 0 : Math.sin(t / 415);
    cloud.scale.x = (99 + p * 37) / cell;
    cloud.y = lift * 3;
    fringe.forEach((piece, i) => {
      piece.alpha = 0.76;
      piece.position.set((i ? 1 : -1) * (50 * p + lift * 6), 6 * Math.cos(t / 460 + i));
    });
    glow.position.set(0, 19);
    glow.alpha = still ? 0.42 : 0.3 + 0.36 * (1 + Math.cos(t / 159));
  });
}

/** Draw far spirits behind the Cleric and the near ones low, in front of her feet. */
export function spiritGuardians(layer: Container, host: UnitSprite, live: () => boolean,
  onGone: () => void, still: boolean, saver: boolean) {
  const own = AURA_MOTES['spirit-guardians'];
  const count = saver ? own.saver : own.n;
  const view = layer.addChild(new Container());
  const back = host.underLayer().addChild(new Container());
  back.visible = false;
  view.once('destroyed', () => { if (!back.destroyed) back.destroy({ children: true }); });
  const spirits = Array.from({ length: count }, () => {
    const group = view.addChild(new Container());
    const tail = Array.from({ length: still ? 0 : saver ? 1 : 4 }, (_, i) => centred(group, art.feather, 14 - 2 * i));
    const body = centred(group, art.guardian, 93, 92);
    return { group, body, tail };
  });
  return sustained(view, () => !back.destroyed && live(), onGone, t => {
    if (back.destroyed) return;
    view.position.set(host.x, host.y);
    back.visible = true;
    back.scale.set(1 / Math.max(0.25, host.root.scale.x));
    back.alpha = view.alpha;
    const r = own.r * TW * (still ? 1 : 0.48 + 0.52 * fraction(t / 390));
    spirits.forEach(({ group, body, tail }, i) => {
      const a = orbit(t, i, count, own.turn, still);
      const parent = a.z < 0 ? back : view;
      if (group.parent !== parent) parent.addChild(group);
      const wave = still ? 0 : Math.sin(i * 2 + t / 195);
      group.position.set(r * a.x, -own.lift + a.z * r * 0.48 + wave * 5);
      group.scale.set(a.side * a.scale, a.scale);
      body.rotation = a.side * a.x * 0.32 + wave * 0.065;
      tail.forEach((sp, j) => {
        const p = (t / 950 + j * 0.25 + i * 0.66) % 1;
        sp.alpha = 0.85 * Math.sin(Math.PI * p);
        sp.position.set(-19 - p * 43, 8 + 19 * p + 5 * Math.sin(p * 7));
        sp.rotation = -1 + p * 4;
      });
    });
  });
}

export const commandPicture = (key: typeof names[number]) => art[key];
