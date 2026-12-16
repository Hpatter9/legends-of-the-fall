import { Container, Rectangle, Sprite, Texture } from 'pixi.js';
import url from '../art/fx/painted-fields.webp';
import { loadImage } from './loadImage';
import { keepReady } from './texReady';
import { DISSOLVE, FIELD_ROWS, risingPose, type RisingSpell, WALL_RELEASE, wallPose, type SolidWall, alongRay, hazardPose, rayArrival, wardPose, type Hazard, type Point, type Ray, type Ward } from './paintedFieldRules';
import type { At } from '../sim/board';
import type { Particles } from './particles';
import type { UnitSprite } from './unitView';

const CELL = 128;
const strips = new Map<typeof FIELD_ROWS[number], Texture[]>();
let loading: Promise<void> | undefined;

export function loadPaintedFields(): Promise<void> {
  return loading ??= loadImage(url).then(image => {
    const source = Texture.from(image).source;
    source.style.scaleMode = 'linear';
    // (PAINTED-MAGIC merge, WAVE-DELAY: handed to the graphics card ahead of a fight and held there while it is on, so its first cast
    //  never waits for the upload: `texReady.ts`)
    keepReady('painted-fields', source);
    FIELD_ROWS.forEach((name, row) => {
      strips.set(name, Array.from({ length: 4 }, (_, i) => new Texture({
        source, frame: new Rectangle(i * CELL, row * CELL, CELL, CELL),
      })));
    });
  });
}

// The final two cells are the source and contact stars. The moving rays occupy the first pair.
export function rayStar(pool: Particles, id: Ray, x: number, y: number, delay: number, width: number, still: boolean): void {
  const frames = [strips.get('rays')![id === 'sunbeam' ? 2 : 3]];
  const scale = width / CELL;
  const pose = { frames, x, y, scale, half: width / 2, delay, prio: true };
  if (!still) pool.spawn({ ...pose, life: 115, bare: true, scale: scale * 0.55, grow: scale * 0.006 });
  pool.spawn({ ...pose, life: 335, alpha: still ? 0.85 : 0.7, grow: still ? 0 : scale * 0.001 });
}

/** One moving head per continuous line. The tip travels through the projected tile centres.
 * Aim along the last few tiles so steps in the ground don't make the tail swivel abruptly. */
export function rayFlight(id: Ray, tiles: At[], points: Point[], pool: Particles, still: boolean, narrow: boolean) {
  const solar = id === 'sunbeam';
  const start = rayArrival(id, tiles[0], still);
  const end = rayArrival(id, tiles[tiles.length - 1], still);
  const width = narrow ? 44 : 66;
  rayStar(pool, id, ...points[0], Math.max(0, start - 75), width, still);
  if (points.length === 1) return;
  rayStar(pool, id, ...points[points.length - 1], end, width * 1.22, still);
  if (still) return;

  // Stagger little fragments along the trail, alternating which side they peel off.
  const sparks = [strips.get('rays')![solar ? 2 : 3]];
  if (!narrow && pool.density === 1) for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i], side = i % 2 ? -1 : 1;
    pool.spawn({ frames: sparks, x, y, delay: rayArrival(id, tiles[i], false), scale: (10 + i % 3 * 3) / CELL,
      vx: side * 0.04, vy: -0.08 - (i % 3) * 0.025, gravity: 0.00036, life: 365, spin: side * 0.004 });
  }
  const view = new Sprite(strips.get('rays')![solar ? 0 : 1]);
  view.anchor.set(solar ? 0.78 : 0.91, 0.53);
  view.visible = false;
  let age = 0;
  return { view, step(dt: number) {
    age += dt;
    if (age < start) return true;
    if (age >= end + 115) return false;
    const at = (age - start) * (points.length - 1) / (end - start);
    const [x, y] = alongRay(points, at);
    const [bx, by] = alongRay(points, at - 4);
    const [fx, fy] = alongRay(points, at + 0.6);
    view.visible = true;
    view.position.set(x, y);
    view.rotation = Math.atan2(fy - by, fx - bx);
    const fade = Math.min(1, (end + 115 - age) / 115);
    const length = Math.min(1, 0.22 + at / 4);
    view.scale.set((solar ? 190 : 212) * length * fade / CELL, (narrow ? 50 : solar ? 91 : 128) / CELL);
    view.alpha = fade;
    return true;
  } };
}

/** Keep the protection on the recipient through movement. Stop when that particular shield
 * breaks, expires or is replaced, and leave the existing status wisps and bar intact. */
export function paintedWard(id: Ward, host: UnitSprite, live: () => boolean, still: boolean) {
  const frames = strips.get(id)!;
  const view = new Sprite(frames[0]);
  view.anchor.set(0.5, 0.82);
  view.alpha = 0;
  host.underLayer().addChild(view);
  let age = 0, ending = 0;
  return { view, step(dt: number) {
    age += dt;
    if (ending || !live()) ending += dt;
    if (ending >= DISSOLVE) return false;
    const pose = wardPose(age, ending, still);
    view.texture = frames[pose.frame];
    view.alpha = pose.alpha;
    const width = Math.max(64, Math.min(105, host.tall * 1.46));
    view.scale.set(width / CELL / (host.root.scale.x || 1));
    return true;
  } };
}

/** Both frames stand on the same point on their own tile. Blend the loop across its seam. */
export function paintedHazard(id: Hazard, x: number, y: number, phase: number, live: () => boolean,
  dim: () => number, still: boolean, saver: boolean) {
  const frames = strips.get(id)!;
  const view = new Container();
  const base = view.addChild(new Sprite(frames[0]));
  const next = still || saver ? undefined : view.addChild(new Sprite(frames[1]));
  base.anchor.set(0.5, 0.82);
  next?.anchor.set(0.5, 0.82);
  view.position.set(x, y);
  view.alpha = 0;
  let age = 0, ending = 0;
  return { view, step(dt: number) {
    age += dt;
    if (ending || !live()) ending += dt;
    if (ending >= DISSOLVE) return false;
    const pose = hazardPose(id, age, ending, phase, still, saver);
    base.texture = frames[pose.frame];
    if (next) {
      next.texture = frames[(pose.frame + 1) % 4];
      next.alpha = pose.mix;
      // Keep the hot core luminous halfway through the blend.
      base.alpha = Math.min(1, (1 - pose.mix) * 1.55);
    }
    view.alpha = dim() * pose.alpha;
    view.scale.set(61 / CELL, (id === 'firewall' ? 74 : 54) * pose.height / CELL);
    return true;
  } };
}

// Reveal the crest upward through the rubble, keeping its painted proportions. All tiles
// share these texture windows. The full-height frame always uses the entire original cell.
const crests = new Map<Texture, Texture[]>();
function risingFrames(full: Texture): Texture[] {
  const cached = crests.get(full);
  if (cached) return cached;
  const { x, y } = full.frame;
  const frames = Array.from({ length: 32 }, (_, n) => n === 31 ? full : new Texture({
    source: full.source, frame: new Rectangle(x, y, CELL, 4 * (n + 1)),
  }));
  crests.set(full, frames);
  return frames;
}

export function paintedWall(id: SolidWall, x: number, y: number, offset: number, mirror: boolean,
  live: () => boolean, still: boolean, saver: boolean) {
  const ice = id === 'icewall';
  const art = strips.get(id)!;
  const frames = risingFrames(art[ice ? 1 + Math.abs(offset) % 2 : offset === 0 ? 1 : 2]);
  const view = new Container();
  view.position.set(x, y);
  if (mirror) view.scale.x = -1;
  const body = view.addChild(new Sprite(frames[31]));
  body.anchor.set(0.5, 1);
  body.scale.set(50 / CELL, (offset === 0 ? 60 : 52) / CELL);
  body.y = 8;
  const base = view.addChild(new Sprite(art[0]));
  base.anchor.set(0.5, 0.75);
  base.scale.set(50 / CELL, 34 / CELL);
  base.y = 3;
  const glint = still || saver ? undefined : view.addChild(new Sprite(strips.get('rays')![3]));
  if (glint) {
    glint.anchor.set(0.5);
    glint.blendMode = 'add';
    glint.tint = ice ? 0x9eefff : 0xf381ff;
  }
  view.visible = false;
  const chips: Sprite[] = [];
  let age = 0, ending = 0;
  return { view, step(dt: number) {
    age += dt;
    if (ending || !live()) ending += dt;
    if (ending >= WALL_RELEASE || (still && ending >= 185)) return false;
    view.visible = true;
    const pose = wallPose(ice, offset, age, ending, still);
    body.texture = frames[Math.max(0, Math.ceil(32 * pose.height) - 1)];
    body.alpha = pose.solid;
    base.alpha = pose.base * (still ? pose.solid : 1);
    if (glint) {
      // A brief glint moves from the crack to the crest. On release it flashes at the fracture.
      glint.alpha = pose.flash;
      glint.position.set(0, ending ? -19 : -32 * pose.height);
      glint.scale.set((24 + 29 * pose.flash) / CELL);
    }
    if (!ending || still) return true;
    if (!chips.length) {
      const count = saver ? 2 : ice ? 6 : 4;
      for (let i = 0; i < count; i++) {
        const chip = view.addChild(new Sprite(art[3]));
        chip.anchor.set(0.5);
        chip.scale.set((10 + (i * 5 + Math.abs(offset)) % 9) / CELL);
        chips.push(chip);
      }
    }
    // Fragments tumble from different heights, land on their tile and fade into the rubble.
    for (let i = 0; i < chips.length; i++) {
      const side = i % 2 ? 1 : -1;
      const t = Math.min(1, ending / (340 + (i * 73) % 175));
      const lift = ice ? 25 : 10;
      const start = 14 + (i * 13 + Math.abs(offset) * 5) % 24;
      chipPose(chips[i], t, side, i, lift, start);
    }
    return true;
  } };
}

function chipPose(chip: Sprite, t: number, side: number, i: number, lift: number, start: number) {
  chip.x = side * (3 + t * (10 + i * 3));
  chip.y = -start * (1 - t) - 4 * lift * t * (1 - t) + side * t * 5;
  chip.rotation = side * (t * 5 + i);
  chip.alpha = Math.min(1, (1 - t) * 3);
}

/** Keep the opening at the fallen unit's feet. The wings or ghostfire travel with the
 * returning fighter, on the layer behind its body and health bar. */
export function paintedRising(id: RisingSpell, host: UnitSprite, ground: Container, x: number, y: number,
  index: number, still: boolean, saver: boolean) {
  const holy = id === 'resurrect';
  const [circle, closed, open, mote] = strips.get(id)!;
  const ring = ground.addChild(new Sprite(circle));
  ring.anchor.set(0.5);
  ring.position.set(x, y);
  ring.alpha = 0;
  let groundAge = 0;
  const opening = { view: ring, step(dt: number) {
    groundAge += dt;
    const pose = risingPose(id, groundAge, index, still);
    if (groundAge > 0 && !pose.ring) return false;
    ring.alpha = pose.ring;
    const width = (holy ? 92 : 68) * (still ? 1 : 0.58 + 0.42 * Math.min(1, groundAge / 210));
    ring.scale.set(width / CELL, width * 0.72 / CELL);
    return true;
  } };

  const view = host.underLayer().addChild(new Container());
  view.visible = false;
  const first = still ? undefined : view.addChild(new Sprite(closed));
  const crown = view.addChild(new Sprite(open));
  first?.anchor.set(0.5, holy ? 0.82 : 0.91);
  crown.anchor.set(0.5, holy ? 0.69 : 0.91);
  const motes = Array.from({ length: still ? 0 : saver ? 2 : holy ? 8 : 4 }, () => {
    const sp = view.addChild(new Sprite(mote));
    sp.anchor.set(0.5);
    return sp;
  });
  let age = 0;
  const aura = { view, step(dt: number) {
    age += dt;
    const pose = risingPose(id, age, index, still);
    if (pose.done || !host.unit.alive) return false;
    const { t, lift } = pose;
    if (t < 0) return true;
    view.visible = true;
    view.scale.set(1 / (host.root.scale.x || 1));
    const size = holy ? Math.max(115, Math.min(157, host.tall * 2.35)) : 78;
    const anchor = holy ? -lift * Math.min(34, host.tall * 0.54) : -lift * 4;
    if (first) {
      first.y = anchor;
      first.scale.set(size * (0.34 + 0.4 * lift) / CELL);
      first.alpha = (1 - pose.open) * pose.alpha;
    }
    crown.y = anchor;
    crown.scale.set(size * (0.72 + 0.28 * lift) / CELL, size * lift * (holy ? 0.81 : 1.07) / CELL);
    crown.alpha = pose.open * pose.alpha;
    // Gilded feathers arc out and flutter down. Ghost lights spiral upwards past the portal.
    for (let i = 0; i < motes.length; i++) {
      const sp = motes[i], side = i % 2 ? -1 : 1;
      const p = Math.min(1, Math.max(0, (t - 190 - i * 47) / (holy ? 740 : 640)));
      const wave = Math.sin(6 * p + i);
      sp.alpha = Math.sin(Math.PI * p) * pose.alpha;
      sp.scale.set((holy ? 13 + i % 3 * 4 : 17 + i % 3 * 5) / CELL);
      sp.x = side * (holy ? 22 + p * 54 + wave * 5 : 22 + wave * 12);
      sp.y = holy ? -41 - 42 * Math.sin(Math.PI * p) + 30 * p : -7 - p * 94;
      sp.rotation = holy ? side * (wave * 0.6 + p * 2) : Math.PI + side * 0.35 * wave;
    }
    return true;
  } };
  return [opening, aura];
}

/** Four cells per row, sharing the same uploaded texture as the other field spells. */
export function fieldFrames(spell: typeof FIELD_ROWS[number]): readonly Texture[] {
  return strips.get(spell)!;
}

export function centred(parent: Container, frame: Texture, width: number, height = width) {
  const sprite = parent.addChild(new Sprite(frame));
  sprite.anchor.set(0.5);
  sprite.scale.set(width / frame.width, height / frame.height);
  return sprite;
}
