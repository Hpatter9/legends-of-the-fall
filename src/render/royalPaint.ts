// KF-SPELLS (docs/notes/kf-spells.md): the owner's paintings of the 45 newer royal spells, drawn (the rules are `royalPaintRules.ts`). One sheet a
// school (`fx/royal/<school>.webp`), kept ready for a fight whose king has a spell of it and let go otherwise (`texReady.ts`), at rest at the camp
// (`restArt.ts`). Until a sheet has loaded, `royalReady` says no and the caller keeps its plainer look.
import { type Container, Rectangle, Sprite, Texture } from 'pixi.js';
import { loadImage } from './loadImage';
import { canRest, resting, wakeOne } from './restArt';
import { keepReady, touchKept } from './texReady';
import { TW } from './iso';
import type { School } from '../kingCastRules';
import type { UnitSprite } from './unitView';
import { GROUND_LINE, overBody, ROYAL_CELL, ROYAL_LOOKS, ROYAL_ROWS, royalSheet, royalStage, schoolOf, strikePop, type Royal } from './royalPaintRules';

const STRIPS = new Map<Royal, Texture[]>();
let loading: Promise<void> | undefined;

/** Each school's sheet, fetched and decoded off the page's own thread where the browser can (as `spellArt.ts` does). */
export function loadRoyalPaint(): Promise<void> {
  return (loading ??= Promise.all(
    (Object.keys(ROYAL_ROWS) as School[]).map(async (school) => {
      try {
        const url = `fx/royal/${school}.webp`;
        let img: ImageBitmap | HTMLImageElement;
        let file: Blob | undefined;
        try {
          const res = await fetch(url);
          if (!res.ok) throw new Error(`${url}: ${res.status}`);
          file = await res.blob();
          img = await createImageBitmap(file);
        } catch {
          img = await loadImage(url);
          file = undefined;
        }
        const { source } = Texture.from(img);
        source.style.scaleMode = 'linear';
        keepReady(royalSheet(school), source);
        if (file && 'close' in img) canRest(royalSheet(school), source, file, img);
        ROYAL_ROWS[school].forEach((id, row) => {
          STRIPS.set(id, Array.from({ length: 4 }, (_, i) => new Texture({ source, frame: new Rectangle(i * ROYAL_CELL, row * ROYAL_CELL, ROYAL_CELL, ROYAL_CELL) })));
        });
      } catch (err) {
        console.warn(`the royal spells' ${school} sheet did not load`, err);
      }
    }),
  ).then(() => undefined));
}

/** A spell's four stages (none before its sheet has loaded, or while it wakes from its rest). */
export function royalFrames(id: Royal): readonly Texture[] {
  const frames = STRIPS.get(id);
  if (!frames) return [];
  const sheet = royalSheet(schoolOf(id));
  if (resting(sheet)) return wakeOne(sheet), [];
  touchKept(sheet);
  return frames;
}
export const royalReady = (id: Royal): boolean => royalFrames(id).length > 0;

/** Where a picture stands, and the layers it is drawn on: `under` whole for its whole life, `over` as thinly as a fighter's body allows after its
 *  first flash (`overBody`), or whole where its middle is clear (`front`). */
export interface RoyalPlace {
  x: number;
  y: number;
  under?: Container;
  over?: Container;
  front?: boolean;
  /** The fighter it goes with, and whether `under` is that fighter's own layer. */
  host?: UnitSprite;
}
export interface RoyalPiece {
  /** Its lead before the strike and how long it waits first (ms), and its size against its own. */
  lead: number;
  delay?: number;
  size?: number;
  mirror?: boolean;
  /** Laid along the ground, turned to the board's two ways. */
  flat?: boolean;
  /** From the strike on alone (a burst where something arrives). */
  burst?: boolean;
  still: boolean;
}
type Item = { view: { readonly destroyed: boolean; destroy(o?: { children?: boolean }): void }; step(dt: number): boolean };

/** One painting through its stages where it is put: its foot stays on the same point from first to last. Reduced motion holds its strike. */
export function royalPiece(id: Royal, at: RoyalPlace, o: RoyalPiece): Item {
  const look = ROYAL_LOOKS[id];
  const frames = royalFrames(id);
  const foot = look.foot ?? GROUND_LINE;
  const made: { a: Sprite; b: Sprite; over: boolean }[] = [];
  const lay = (layer: Container | undefined, over: boolean): void => {
    if (!layer) return;
    const [a, b] = [new Sprite(frames[0]), new Sprite(frames[0])];
    for (const sp of [a, b]) {
      sp.visible = false;
      if (over) sp.zIndex = 9998;
      layer.addChild(sp);
    }
    made.push({ a, b, over });
  };
  lay(at.under, false);
  lay(at.over, true);
  const lead = o.burst || o.still ? 0 : o.lead;
  const wait = (o.delay ?? 0) + (o.burst && !o.still ? o.lead : 0) + (o.still && o.lead > 200 ? o.lead : 0);
  const base = (look.w * TW * (o.size ?? 1)) / ROYAL_CELL;
  let t = -wait;
  const destroy = (): void => {
    for (const m of made) for (const sp of [m.a, m.b]) if (!sp.destroyed) sp.destroy();
  };
  return {
    view: { get destroyed() { return made.every((m) => m.a.destroyed); }, destroy },
    step(dt) {
      t += dt;
      if (t < 0) return true;
      const st = o.still ? (t < 420 ? { i: look.hit as number, mix: 0, alpha: Math.min(1, (420 - t) / 160) } : null) : royalStage(t, look.hit, lead, look.ms);
      if (!st) return false;
      const since = t - lead;
      const [hx, hy] = at.host && !at.host.root.destroyed ? [at.host.x, at.host.y] : [at.x, at.y];
      const size = base * (o.still ? 1 : strikePop(since));
      // (a bolt flies in head first until it strikes: from its spark to the fighter's body)
      const fly = look.flight && since < 0 && !o.still ? look.flight : undefined;
      const k = fly ? Math.max(0, (t - lead / 2) / (lead / 2)) : 1;
      const [ox, oy] = fly ? [fly.from[0] * TW * (1 - k), fly.from[1] * TW * (1 - k) - (at.host?.tall ?? 40) * 0.42] : [0, 0];
      const [ax, ay] = fly ? (st.i ? fly.head : [0.5, 0.6]) : look.lay === 'flat' ? [0.5, 0.5] : look.aimed ? [0.17, 0.86] : [look.mid ?? 0.5, foot];
      for (const { a, b, over } of made) {
        if (a.destroyed) continue;
        const inside = !over && at.host && a.parent === at.host.underLayer();
        const s = inside ? 1 / (at.host!.root.scale.x || 1) : 1;
        const thin = over && !at.front ? (at.under ? overBody(since) : 1) : 1;
        for (const [sp, i, alpha] of [[a, st.i, 1 - st.mix * st.mix], [b, Math.min(3, st.i + 1), st.mix]] as const) {
          sp.visible = alpha > 0.01;
          if (!sp.visible) continue;
          sp.texture = frames[i];
          sp.anchor.set(ax, ay);
          sp.position.set((inside ? ox : hx + ox) * (inside ? s : 1), (inside ? oy : hy + oy) * (inside ? s : 1));
          sp.scale.set(size * s * (o.mirror ? -1 : 1), size * s);
          sp.alpha = alpha * st.alpha * thin;
          // (turned to the board's two ways and laid down: a turn of an eighth, then half its height)
          if (look.lay === 'flat') sp.setFromMatrix(sp.localTransform.clone().identity().rotate(Math.PI / 4).scale(size, size * 0.5).translate(hx, hy));
        }
      }
      return true;
    },
  };
}

/** A thing rolling along its line: its second stage carried along `points`, head first, `from` to `to` ms from now; it bursts where it ends. */
export function royalRoll(id: Royal, points: readonly (readonly [number, number])[], from: number, ms: number, layer: Container, o: { head?: readonly [number, number]; turn?: boolean; rise?: number; still: boolean }): Item | undefined {
  const frames = royalFrames(id);
  if (o.still || points.length < 2 || !frames.length) return undefined;
  const look = ROYAL_LOOKS[id];
  const sp = new Sprite(frames[1]);
  sp.visible = false;
  sp.zIndex = 9998;
  sp.anchor.set(...(o.head ?? [0.5, look.foot ?? 0.6]));
  layer.addChild(sp);
  const [x0, y0] = points[0];
  const [x1, y1] = points[points.length - 1];
  const right = x1 >= x0;
  let t = -from;
  return {
    view: sp,
    step(dt) {
      t += dt;
      if (t < 0) return true;
      if (t >= ms + 90) return false;
      const at = Math.min(1, t / ms) * (points.length - 1);
      const i = Math.min(points.length - 2, Math.floor(at));
      const [ax, ay] = points[i];
      const [bx, by] = points[i + 1];
      sp.visible = true;
      sp.position.set(ax + (bx - ax) * (at - i), ay + (by - ay) * (at - i) - (o.rise ?? 0));
      const size = (look.w * TW) / ROYAL_CELL;
      if (id === 'comet') {
        // (painted falling to the left at a slant of about 25 degrees: turned round to go right, and to the line's own slant)
        sp.scale.set(right ? -size : size, size);
        sp.rotation = (right ? 1 : -1) * (Math.atan2(y1 - y0, Math.abs(x1 - x0)) - 0.42);
      } else if (o.turn) {
        sp.scale.set(size, right ? size : -size);
        sp.rotation = Math.atan2(y1 - y0, x1 - x0);
      } else {
        sp.scale.set(size);
        sp.rotation = 0;
      }
      sp.alpha = Math.min(1, t / 40) * Math.min(1, (ms + 90 - t) / 90);
      return true;
    },
  };
}

/** A pike wall's tile: the pikes break the earth and rise, stand while the wall does, and sink as it goes. Behind whoever stands before it. */
export function royalWall(x: number, y: number, layer: Container, live: () => boolean, still: boolean, late: number): Item {
  const frames = royalFrames('pikeWall');
  const size = (ROYAL_LOOKS.pikeWall.w * TW) / ROYAL_CELL;
  const sp = layer.addChild(new Sprite(frames[0]));
  sp.anchor.set(0.5, 0.82);
  sp.position.set(x, y + 4);
  sp.scale.set(size);
  sp.visible = false;
  let t = -late;
  let gone = 0;
  return {
    view: sp,
    step(dt) {
      t += dt;
      if (t < 0) return true;
      if (gone || !live()) gone += dt;
      if (gone > 420) return false;
      sp.visible = true;
      sp.texture = frames[gone ? 3 : still || t >= 120 ? 2 : t >= 60 ? 1 : 0];
      sp.scale.y = size * (gone || still ? 1 : t >= 120 ? strikePop(t - 120) : 1);
      sp.alpha = gone ? 1 - gone / 420 : 1;
      return true;
    },
  };
}
