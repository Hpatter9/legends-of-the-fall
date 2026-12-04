// CALM-IDLES (docs/notes/calm-idles.md): how every hero's idle plays, wherever it plays (the Hero Field, the board's deploy and fight,
// the party line, the summoning, the rank-up card and the codex, the Calamity's map). The owner: "some of the characters' idles need to
// be calmed down and more uniform ... Their weapons disappear or show up in other hands. They should just be standing there: breathing,
// blinking, and maybe looking around."
//
// - **One tempo** for the cast: every hero idle steps a frame every `IDLE_MS`, each hero a little out of step with the others.
// - **The restless idles** (`tools/calm-idles/audit.py`, `calmIdleData.ts`: a weapon that vanishes or changes hands, a big swing of the
//   pose) play only their steady frames, their usual pose held alone where only it is steady, and breathe in code: a small squash and
//   stretch about the feet on a slow cycle (`breath`), each hero at its own phase so a crowd does not breathe as one.
// - **Reduced motion** holds the first steady frame, and no breath.
// Pure: no Pixi, no DOM, no clock of its own.
import { CALM_IDLE } from './calmIdleData';

/** Every hero idle's frame time (ms): one tempo for the cast. */
export const IDLE_MS = 200;
/** The breath's cycle (ms) and depth (the share the figure grows taller at the top of the breath; it narrows by `BREATH_WIDTH` of that). */
export const BREATH_MS = 3600;
export const BREATH_AMP = 0.015;
export const BREATH_WIDTH = 0.4;

/** Whether a sheet's idle is on the calmed list. */
export const calmed = (sheet: string): boolean => Object.prototype.hasOwnProperty.call(CALM_IDLE, sheet);

/** The steady frames of a sheet's idle (every frame for an idle not on the list), as indices into its idle row. */
export function steadyFrames(sheet: string, count: number): readonly number[] {
  const list = calmed(sheet) ? CALM_IDLE[sheet].filter((i) => i < count) : [];
  return list.length ? list : Array.from({ length: Math.max(1, count) }, (_, i) => i);
}

/** A hero's place in the cycle (0 to 1), fixed by a key of its own (its kind, its unit id, its place in a row). */
export function phaseOf(key: string | number): number {
  const s = String(key);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

/** The idle frame to draw now (an index into the sheet's idle row of `count` frames). */
export function idleFrameAt(sheet: string, count: number, ms: number, key: string | number, reduced: boolean): number {
  const frames = steadyFrames(sheet, count);
  if (reduced || frames.length === 1) return frames[0];
  const step = Math.floor(ms / IDLE_MS + phaseOf(key) * frames.length);
  return frames[((step % frames.length) + frames.length) % frames.length];
}

/** The breath now: the figure's scale across and up, about its feet (1 and 1 for an idle not on the list, or with motion reduced). */
export function breath(sheet: string, ms: number, key: string | number, reduced: boolean): { sx: number; sy: number } {
  if (reduced || !calmed(sheet)) return { sx: 1, sy: 1 };
  const s = Math.sin(2 * Math.PI * (ms / BREATH_MS + phaseOf(key)));
  return { sx: 1 - BREATH_AMP * BREATH_WIDTH * s, sy: 1 + BREATH_AMP * s };
}
