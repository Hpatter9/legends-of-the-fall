// Geometry and timing of the king's beams, protective spells and persistent hazards.
import { SPELL_LAY } from './blenderFxRules';
import type { Wall } from '../sim/toolkit/walls';
import type { At } from '../sim/board';

export type Ray = 'sunbeam' | 'lance';
export type Ward = 'shield' | 'bulwark';
export type Hazard = 'poison' | 'firewall';
export const FIELD_ROWS = ['shield', 'bulwark', 'poison', 'firewall', 'rays', 'icewall', 'bonewall', 'resurrect', 'raisedead', 'blink', 'mirage', 'quake', 'gale'] as const;
export const DISSOLVE = 290;

/** spellTiles returns tiles in travel order. Start a new trail at a gap or a new Sunbeam row. */
export function rayPaths(id: Ray, tiles: readonly At[]): At[][] {
  const paths: At[][] = [];
  for (const tile of tiles) {
    const path = paths.at(-1);
    const prev = path?.at(-1);
    if (path && prev && (id === 'sunbeam'
      ? prev.v === tile.v && prev.u + 1 === tile.u
      : prev.u === tile.u && prev.v + 1 === tile.v)) path.push(tile);
    else paths.push([tile]);
  }
  return paths;
}

export function rayArrival(id: Ray, tile: At, still: boolean): number {
  return still ? 0 : 75 + (id === 'sunbeam' ? tile.u : tile.v) * SPELL_LAY[id]!.step!;
}

export type Point = [number, number];

/** Fractional tile index along a projected path, including changes of elevation. */
export function alongRay(points: readonly Point[], index: number): Point {
  const t = Math.max(0, Math.min(points.length - 1, index));
  const i = Math.floor(t), a = points[i], b = points[i + 1] ?? a;
  return [a[0] + (b[0] - a[0]) * (t - i), a[1] + (b[1] - a[1]) * (t - i)];
}

export function wardPose(age: number, ending: number, still: boolean) {
  const frame = still ? 2 : ending > 0 ? 3 : age < 85 ? 0 : age < 190 ? 1 : 2;
  const settle = Math.max(0, Math.min(1, (age - 480) / 300));
  const alpha = Math.min(1, age / 85) * (1 - 0.57 * settle) * Math.max(0, 1 - ending / DISSOLVE);
  return { frame, alpha };
}

export function hazardPose(id: Hazard, age: number, ending: number, phase: number, still: boolean, saver: boolean) {
  const fire = id === 'firewall';
  const cycle = phase + (still ? 0 : age / ((fire ? 115 : 245) * (saver ? 2 : 1)));
  const frame = Math.floor(cycle) % 4;
  const mix = still || saver ? 0 : cycle % 1;
  const rise = Math.min(1, age / (fire ? 175 : 320));
  const fade = Math.max(0, 1 - ending / DISSOLVE);
  return { frame, mix, alpha: rise * fade, height: still ? 1 : (0.4 + 0.6 * rise) * (0.35 + 0.65 * fade) };
}

export type SolidWall = 'icewall' | 'bonewall';
export const WALL_RELEASE = 530;

/** Select one keystone among the segments actually laid, even at a board edge or with gaps.
 * The sim raises all tiles in a cast with one expiry. Never borrow another caster's wall. */
export function wallOffset(walls: readonly Wall[], tile: Wall, width: number): number {
  const row = Math.floor(tile.i / width);
  const group = walls.filter(w => w.kind === tile.kind && w.by === tile.by && w.until === tile.until &&
    Math.floor(w.i / width) === row).sort((a, b) => a.i - b.i);
  return tile.i - group[Math.floor(group.length / 2)].i;
}

/** The crack opens immediately, then the solid pieces rise centre first. As soon as a
 * tile is walkable again the solid silhouette falls away, leaving only short-lived chips. */
export function wallPose(ice: boolean, offset: number, age: number, ending: number, still: boolean) {
  const clamp = (n: number) => Math.max(0, Math.min(1, n));
  const t = age - (still ? 0 : 45 * Math.abs(offset));
  const rise = still ? 1 : 1 - (1 - clamp((t - 42) / (ice ? 245 : 325))) ** 2;
  const fall = clamp(ending / (ice ? 120 : 185));
  const height = still ? 1 : rise * (1 - fall * fall);
  const base = clamp(age / 60) * (1 - clamp((ending - 80) / 390));
  const flash = still ? 0 : ending ? 1 - clamp(ending / 180) : 1 - clamp(Math.abs(t - 145) / 145);
  return { height, base, solid: clamp(age / 80) * (1 - fall), flash };
}

export type RisingSpell = 'resurrect' | 'raisedead';

/** Open the circle immediately, even when several spirits rise. Stagger only the flames.
 * The open wings hold through the end of the hero's 720 ms get-up animation. */
export function risingPose(id: RisingSpell, age: number, index: number, still: boolean) {
  const holy = id === 'resurrect';
  const t = age - (still || holy ? 0 : Math.min(index, 2) * 75);
  const ramp = (value: number) => Math.max(0, Math.min(1, value));
  const span = still ? 760 : holy ? 1300 : 1090;
  const ring = ramp(age / 90) * ramp((span * 0.78 - age) / 300);
  const lift = still ? 1 : 1 - (1 - ramp(t / (holy ? 500 : 440))) ** 2;
  const open = still ? 1 : ramp((t - (holy ? 180 : 135)) / 160);
  const alpha = ramp(t / 130) * ramp((span - t) / (still ? 220 : 440));
  return { t, ring, lift, open, alpha, done: t >= span };
}
