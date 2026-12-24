import { Container, Rectangle, Texture } from 'pixi.js';
import url from '../art/fx/painted-command.webp';
import { loadImage } from './loadImage';
import { keepReady } from './texReady';
import { centred } from './paintedFields';
import { fraction } from './elementRules';
import { orbit, STORM_LIFT } from './commandRules';
import type { UnitSprite } from './unitView';
import { AURA_MOTES } from './movePaints';
import { TW } from './iso';

const cell = 128;
const names = ['wolves', 'guardian', 'cloud', 'feather', 'ring', 'petal', 'star'] as const;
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
