import { Container, MeshRope, Point, Sprite } from 'pixi.js';
import { blinkBend, blinkPose, miragePose } from './illusionRules';
import { centred, fieldFrames } from './paintedFields';
import type { UnitSprite } from './unitView';

/** A real teleport is instantaneous. The trailing light traces the hop after the hero lands. */
export function paintedBlink(host: UnitSprite, from: [number, number], to: [number, number],
  overlay: Container, landing: Container, still: boolean, saver: boolean) {
  const [vortex, stream, gate, glint] = fieldFrames('blink');
  const view = overlay.addChild(new Container());
  const [x, y] = from, dx = to[0] - x, dy = to[1] - y;
  const d = Math.hypot(dx, dy), lift = host.tall * 0.45;
  const size = Math.max(76, Math.min(114, host.tall * 1.7));
  const exit = centred(landing, gate, size * 0.89, size);
  exit.position.set(to[0], to[1] - size * 0.39);
  exit.alpha = 0;
  const entrance = centred(view, vortex, size * 0.8);
  entrance.position.set(x, y - lift);
  const ghost = still ? undefined : view.addChild(host.afterimage());
  if (ghost) ghost.position.set(x, y);
  // Point coordinates are in the rope's local space. Its thickness comes from the texture.
  const scale = Math.min(0.72, d / 150);
  const points = Array.from({ length: saver ? 9 : 19 }, () => new Point());
  const rope = still || d < 8 ? undefined : view.addChild(new MeshRope({ texture: stream, points }));
  if (rope) {
    rope.scale.set(scale);
    rope.visible = false;
    const geometry = rope.geometry;
    rope.once('destroyed', () => geometry.destroy());
  }
  const stars = Array.from({ length: rope ? saver ? 3 : 11 : 0 }, (_, i) => centred(view, glint, i ? 9 + i % 4 * 3 : 39));
  for (const star of stars) star.alpha = 0;
  let age = 0, gateAge = 0;
  return [
    { view: exit, step(dt: number) {
      // The gate stays on the tile behind the arriving fighter.
      gateAge += dt;
      const pose = blinkPose(gateAge, still);
      exit.alpha = pose.destination;
      return !pose.done;
    } },
    { view, step(dt: number) {
      age += dt;
      const pose = blinkPose(age, still);
      if (pose.done) return false;
      entrance.alpha = pose.source;
      if (ghost) {
        entrance.rotation = -age * 0.005;
        entrance.scale.set(size * 0.8 * Math.max(0, 1 - age / 455) / vortex.width);
        ghost.alpha = Math.max(0, 0.82 - age / 380);
        ghost.x = x + dx * 0.12 * Math.min(1, age / 300);
      }
      if (rope) {
        rope.visible = pose.head > pose.tail;
        rope.alpha = pose.ribbon;
        if (rope.visible) for (let i = 0; i < points.length; i++) {
          const t = pose.tail + (pose.head - pose.tail) * i / (points.length - 1);
          points[i].set((x + dx * t) / scale, (y - lift + dy * t - blinkBend(t, d)) / scale);
        }
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i], t = i ? i / stars.length : pose.head;
          const drift = Math.min(1, Math.max(0, (age - 225 * t) / 410));
          const side = i % 2 ? -1 : 1;
          s.position.set(x + dx * t + side * drift * 13, y - lift + dy * t - blinkBend(t, d) - 38 * drift + 46 * drift * drift * side);
          s.rotation = side * drift * 2;
          s.alpha = i ? (t <= pose.head ? 1 - drift : 0) : pose.ribbon;
        }
      }
      return true;
    } },
  ];
}

/** A mirror behind the decoy catches its reflection, then breaks apart over the summoning tile. */
export function paintedMirage(host: UnitSprite, index: number, still: boolean, saver: boolean) {
  const [ring, glass, broken, shard] = fieldFrames('mirage');
  const view = host.underLayer().addChild(new Container());
  view.visible = false;
  const ripple = centred(view, ring, 63, 47);
  const mirror = centred(view, glass, 70, 80);
  const shards = still ? undefined : centred(view, broken, 71, 82);
  const chips = Array.from({ length: still ? 0 : saver ? 2 : 6 }, (_, i) => centred(view, shard, 10 + i % 3 * 4));
  const echoes: Sprite[] = [];
  let age = 0;
  return { view, step(dt: number) {
    age += dt;
    const pose = miragePose(age, index, still);
    if (pose.done || !host.unit.alive) return false;
    view.visible = true;
    view.scale.set(1 / (host.root.scale.x || 1));
    ripple.alpha = pose.ripple;
    mirror.y = -32 + (still ? 0 : 16 * (1 - pose.emerge));
    mirror.alpha = pose.mirror;
    if (shards) {
      shards.y = -32;
      shards.alpha = pose.pieces;
      // Wait for the newly summoned body to have an animation frame before copying it.
      if (pose.split > 0 && !echoes.length && !saver) {
        for (const colour of [0x66edff, 0xff66de]) {
          const copy = view.addChild(host.afterimage());
          copy.tint = colour;
          copy.blendMode = 'add';
          echoes.push(copy);
        }
      }
      echoes.forEach((copy, i) => {
        copy.alpha = 0.6 * pose.split;
        copy.x = (i ? 1 : -1) * 15 * pose.split;
      });
      for (let i = 0; i < chips.length; i++) {
        const chip = chips[i], side = i % 2 ? 1 : -1;
        const t = Math.max(0, Math.min(1, (pose.t - 405 - i * 16) / 485));
        chip.x = side * (9 + t * (17 + i * 2));
        chip.y = -48 + i * 5 - 52 * t + 87 * t * t;
        chip.rotation = side * (t * 4 + i);
        chip.alpha = Math.sin(t * Math.PI);
      }
    }
    return true;
  } };
}
