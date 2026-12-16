import { Container } from 'pixi.js';
import { fraction, galePose, quakePose } from './elementRules';
import { centred, fieldFrames } from './paintedFields';
import type { Point } from './paintedFieldRules';

/** A seam opens under each low-ground victim. Keep the eruption behind the fighter. */
export function paintedQuake(layer: Container, at: Point, seed: number, still: boolean, saver: boolean, rich: boolean) {
  const [seam, fan, stone, dust] = fieldFrames('quake');
  const view = layer.addChild(new Container());
  view.position.set(...at);
  view.visible = false;
  const crack = centred(view, seam, 132, 94);
  crack.rotation = (seed % 5 - 2) * 0.11;
  const burst = rich ? centred(view, fan, 96) : undefined;
  if (burst) burst.anchor.y = 0.84;
  const moving = rich && !still;
  const clouds = Array.from({ length: moving && !saver ? 2 : 0 }, () => centred(view, dust, 70, 60));
  const chips = Array.from({ length: moving ? saver ? 2 : 6 : 0 }, (_, i) => {
    const n = (seed * 13 + i * 17) % 31;
    const side = (i + seed) % 2 ? -1 : 1;
    const sprite = centred(view, stone, 9 + n % 10);
    const apex = 31 + n * 1.45;
    return { sprite, side, apex, reach: 30 + n % 25, duration: Math.sqrt(apex) * 85 };
  });
  let age = 0;
  return { view, step(dt: number) {
    age += dt;
    const t = age - (still ? 0 : seed % 5 * 17);
    const pose = quakePose(t, still);
    if (pose.done) return false;
    view.visible = t > 0;
    crack.alpha = pose.crack;
    crack.scale.set(132 * pose.spread / seam.width, 94 * pose.spread / seam.height);
    if (burst) {
      burst.alpha = pose.burst;
      const p = still ? 1 : fraction((t - 42) / 210);
      burst.scale.set((78 + 24 * p) / fan.width, (32 + 70 * (2 * p - p * p)) / fan.height);
    }
    for (const [i, cloud] of clouds.entries()) {
      const side = i ? 1 : -1, p = fraction((t - 95) / 680);
      cloud.alpha = 0.77 * Math.sin(Math.PI * Math.sqrt(p));
      cloud.scale.x = side * 70 / dust.width;
      cloud.position.set(side * (9 + 50 * p), -7 - p * 10);
    }
    for (const [i, chip] of chips.entries()) {
      const { sprite, side, apex, reach, duration } = chip;
      const p = fraction((t - 75 - 18 * i) / duration);
      sprite.alpha = fraction(p * 7) * fraction((1 - p) * 5);
      sprite.position.set(side * (6 + reach * p), -4 * apex * p * (1 - p));
      sprite.rotation = i + side * p * 5;
    }
    return true;
  } };
}

/** The crest rides the same projected slide as the fighter. Stationary contacts only stir an eddy. */
export function paintedGale(layer: Container, start: Point, end: Point, ms: number, still: boolean, saver: boolean, landing = layer) {
  const [wave, ribbon, eddy, leaf] = fieldFrames('gale');
  const view = layer.addChild(new Container());
  view.position.set(...start);
  view.visible = false;
  const dx = end[0] - start[0], dy = end[1] - start[1];
  const length = Math.hypot(dx, dy), side = dx < 0 ? -1 : 1;
  const angle = Math.atan2(dy * side, dx * side);
  const flight = !still && length > 0;
  const swirl = centred(view, eddy, 89, 59);
  const wake = flight ? centred(view, ribbon, length, 119) : undefined;
  const crest = flight ? centred(view, wave, 100, 89) : undefined;
  if (crest && wake) {
    crest.rotation = wake.rotation = angle;
    crest.scale.x *= side;
  }
  const leaves = Array.from({ length: still ? 0 : saver ? 2 : 7 }, (_, i) => centred(view, leaf, 12 + (i * 5) % 9));
  let t = 0;
  return { view, step(dt: number) {
    t += dt;
    const { head, tail, curl, ring, done } = galePose(t, ms, still);
    if (done) return false;
    // On landing the fighter drops back to its destination's draw order.
    if (t >= ms && view.parent !== landing && !landing.destroyed) landing.addChild(view);
    view.visible = true;
    swirl.alpha = ring * 0.87;
    swirl.position.set(dx * head, dy * head - 6);
    if (!still) {
      const size = 80 + 36 * fraction((t - ms) / 450);
      swirl.scale.set(size / eddy.width, size * 0.66 / eddy.height);
      swirl.rotation = side * (0.22 + 0.16 * Math.sin(t / 110));
    }
    if (wake && crest) {
      const mid = (head + tail) / 2;
      wake.position.set(dx * mid, dy * mid - 23);
      wake.scale.x = side * (length * (head - tail) + 58) / ribbon.width;
      wake.alpha = curl * fraction((1 - tail) * 3);
      crest.position.set(dx * head - side * 21, dy * head - 26);
      crest.alpha = curl;
    }
    for (const [i, sp] of leaves.entries()) {
      const p = fraction((t - 41 * i) / (ms + 490));
      const travel = 1 - (1 - p) ** 3, angle = i * 2.4 + p * 5;
      const radius = (22 + i % 3 * 8) * Math.sin(p * Math.PI);
      sp.alpha = fraction(8 * p) * fraction(4 * (1 - p));
      sp.position.set(dx * travel + side * radius * Math.cos(angle),
        dy * travel - 10 - 37 * Math.sin(Math.PI * p) + radius * Math.sin(angle) + 10 * p);
      sp.rotation = side * (angle + p * 2);
      sp.scale.y = (12 + (i * 5) % 9) * Math.cos(angle * 1.6) / leaf.height;
    }
    return true;
  } };
}
