// SCENES-ALIVE stage 1 (docs/notes/scenes-alive.md): the painted films' paintings alive in code, no generated loop needed. Each figure
// breathes (its painting warped, the feet planted, the chest and shoulders rising most), its loose edges sway (cloth, hair and capes
// found from its outline) and a light breathes on it; the figures drift a little against the land; the air of the land and of the figures in
// it (snow round the Frost Witch, mist in the swamp) fills each panel. Pure: the numbers, the body found in a painting, the air and mist.
// `figureLife.ts` draws it; a generated loop (`aliveLoopRules.ts`) takes a painting's place where there is one.

import type { Weather } from '../sim/sceneKit';
import type { FigKey } from './paintedRules';

/** The breath: a slow rise and fall (s a breath), how far the chest rises (share of the figure's height), how much it widens (share
 *  of its width at the chest) and how much the light on the figure swells with it. */
export const BREATH_S = 4.2;
export const BREATH_RISE = 0.0065;
export const BREATH_WIDEN = 0.006;
export const BREATH_LIGHT = 0.025;
/** The sway of the loose edges: a slower wave, its reach (share of the width) and how many waves run down the figure. */
export const SWAY_S = 3.3;
export const SWAY_REACH = 0.0055;
export const SWAY_WAVES = 1.3;
/** The figures' drift against the land (share of the panel), a slow figure of eight, so a still shot has depth too. */
export const DRIFT_S = 11;
export const DRIFT = 0.004;
/** The figures are drawn at most this many times a second (the breath is slow; COOL-RUN's caps hold above it), at this share of the
 *  stage's resolution (the paintings are soft; measured with tools/scenes-alive/perf.mjs). */
export const LIFE_FPS = 20;
export const LIFE_RES = 0.75;

/** Where a figure's breath is in its cycle (0 out, 1 in), eased as a breath is: in quickly, out slowly. */
export function breathAt(t: number, phase = 0): number {
  const u = (((t + phase * BREATH_S) / BREATH_S) % 1 + 1) % 1;
  // (in over the first 40%, out over the rest)
  return u < 0.4 ? 0.5 - 0.5 * Math.cos((u / 0.4) * Math.PI) : 0.5 + 0.5 * Math.cos(((u - 0.4) / 0.6) * Math.PI);
}

/** A steady phase for a figure (0..1), so two figures in a panel do not breathe together. */
export function phaseOf(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

/** The drift of the figures against the land at time t (shares of the panel). */
export function driftAt(t: number): { x: number; y: number } {
  const a = (t / DRIFT_S) * Math.PI * 2;
  return { x: Math.sin(a) * DRIFT, y: Math.sin(a * 2) * DRIFT * 0.4 };
}

/** The body in a painting, from the width of its opaque part on each row (top to bottom): where the figure starts and ends (shares of
 *  the height), whether it is a bust (cut off at the foot of the picture, so nothing is planted), and the chest's height. */
export interface Body {
  top: number;
  bottom: number;
  bust: boolean;
  chest: number;
}
export function bodyOf(rows: readonly number[], width: number): Body {
  const n = rows.length;
  let top = 0;
  while (top < n - 1 && rows[top] < width * 0.02) top++;
  let bottom = n - 1;
  while (bottom > top && rows[bottom] < width * 0.02) bottom--;
  const bust = bottom >= n - 2 && rows[n - 1] >= width * 0.25;
  const t = top / n;
  const b = (bottom + 1) / n;
  return { top: t, bottom: b, bust, chest: t + (b - t) * (bust ? 0.62 : 0.3) };
}

/** The air of a land, where a shot names none: what drifts in it. */
const LAND_AIR: Readonly<Record<string, Weather>> = {
  forest: 'leaves',
  autumn: 'leaves',
  swamp: 'motes',
  snow: 'snow',
  volcano: 'embers',
  forge: 'embers',
  warcamp: 'embers',
  desert: 'dust',
  oasis: 'dust',
  plains: 'motes',
  highlands: 'motes',
  ruins: 'dust',
  graveyard: 'ash',
  dungeon: 'dust',
  crystal: 'motes',
  shrine: 'motes',
  temple: 'motes',
  'place:sanctum': 'motes',
  'place:throneHall': 'motes',
  'place:lastKeep': 'snow',
};
/** Figures who bring their own air with them (the Frost Witch's winter). */
const FIG_AIR: Readonly<Partial<Record<string, Weather>>> = {
  'giver:kWitch': 'snow',
};

/** The air of a panel: the shot's own, else the air of a figure in it who brings their own, else the land's. */
export function airOf(shot: Weather | undefined, land: string, figs: readonly FigKey[], ruler: string): Weather {
  if (shot && shot !== 'none') return shot;
  for (const f of figs) {
    const w = f === 'king' ? (ruler === 'frost_witch' ? 'snow' : undefined) : FIG_AIR[f];
    if (w) return w;
  }
  return LAND_AIR[land] ?? 'motes';
}

/** The mist that drifts low over a land (its colour), or none. */
const MIST: Readonly<Record<string, string>> = {
  forest: '200,215,190',
  swamp: '170,200,170',
  graveyard: '180,200,210',
  snow: '225,235,250',
  shrine: '230,220,240',
  temple: '230,220,200',
  ruins: '210,200,185',
  dungeon: '150,160,175',
  crystal: '200,210,255',
  highlands: '220,225,235',
  'place:lastKeep': '225,235,250',
};
export const mistOf = (land: string): string | null => MIST[land] ?? null;
