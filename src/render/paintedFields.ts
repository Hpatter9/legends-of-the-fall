import { Container, Rectangle, Sprite, Texture } from 'pixi.js';
import url from '../art/fx/painted-fields.webp';
import { loadImage } from './loadImage';
import { keepReady } from './texReady';
import { commandPicture } from './paintedCommand';
import type { UnitSprite } from './unitView';
import { DISSOLVE, FIELD_ROWS, mistPose, type SolidWall, WALL_RELEASE, wallPose, wingsPose } from './paintedFieldRules';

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

/** Both frames stand on the same point on their own tile. Blend the loop across its seam. */
export function poisonMist(x: number, y: number, phase: number, live: () => boolean,
  dim: () => number, still: boolean, saver: boolean) {
  const frames = strips.get('poison')!;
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
    const pose = mistPose(age, ending, phase, still, saver);
    base.texture = frames[pose.frame];
    if (next) {
      next.texture = frames[(pose.frame + 1) % 4];
      next.alpha = pose.mix;
      // Keep the mist as thick halfway through the blend.
      base.alpha = Math.min(1, (1 - pose.mix) * 1.55);
    }
    view.alpha = dim() * pose.alpha;
    view.scale.set(61 / CELL, 54 * pose.height / CELL);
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
  const glint = still || saver ? undefined : view.addChild(new Sprite(commandPicture('star')));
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

/** Keep the opening at the fallen unit's feet. The wings travel with the
 * returning fighter, on the layer behind its body and health bar. */
export function paintedWings(host: UnitSprite, ground: Container, x: number, y: number,
  still: boolean, saver: boolean) {
  const [circle, closed, open, mote] = strips.get('resurrect')!;
  const ring = ground.addChild(new Sprite(circle));
  ring.anchor.set(0.5);
  ring.position.set(x, y);
  ring.alpha = 0;
  let groundAge = 0;
  const opening = { view: ring, step(dt: number) {
    groundAge += dt;
    const pose = wingsPose(groundAge, still);
    if (groundAge > 0 && !pose.ring) return false;
    ring.alpha = pose.ring;
    const width = 92 * (still ? 1 : 0.58 + 0.42 * Math.min(1, groundAge / 210));
    ring.scale.set(width / CELL, width * 0.72 / CELL);
    return true;
  } };

  const view = host.underLayer().addChild(new Container());
  view.visible = false;
  const first = still ? undefined : view.addChild(new Sprite(closed));
  const crown = view.addChild(new Sprite(open));
  first?.anchor.set(0.5, 0.82);
  crown.anchor.set(0.5, 0.69);
  const motes = Array.from({ length: still ? 0 : saver ? 2 : 8 }, () => {
    const sp = view.addChild(new Sprite(mote));
    sp.anchor.set(0.5);
    return sp;
  });
  let age = 0;
  const aura = { view, step(dt: number) {
    age += dt;
    const pose = wingsPose(age, still);
    if (pose.done || !host.unit.alive) return false;
    const { lift } = pose;
    view.visible = true;
    view.scale.set(1 / (host.root.scale.x || 1));
    const size = Math.max(115, Math.min(157, host.tall * 2.35));
    const anchor = -lift * Math.min(34, host.tall * 0.54);
    if (first) {
      first.y = anchor;
      first.scale.set(size * (0.34 + 0.4 * lift) / CELL);
      first.alpha = (1 - pose.open) * pose.alpha;
    }
    crown.y = anchor;
    crown.scale.set(size * (0.72 + 0.28 * lift) / CELL, size * lift * 0.81 / CELL);
    crown.alpha = pose.open * pose.alpha;
    // Gilded feathers arc out and flutter down.
    for (let i = 0; i < motes.length; i++) {
      const sp = motes[i], side = i % 2 ? -1 : 1;
      const p = Math.min(1, Math.max(0, (age - 190 - i * 47) / 740));
      const wave = Math.sin(6 * p + i);
      sp.alpha = Math.sin(Math.PI * p) * pose.alpha;
      sp.scale.set((13 + i % 3 * 4) / CELL);
      sp.x = side * (22 + p * 54 + wave * 5);
      sp.y = -41 - 42 * Math.sin(Math.PI * p) + 30 * p;
      sp.rotation = side * (wave * 0.6 + p * 2);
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
