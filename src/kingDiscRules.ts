// KING-DISC (docs/notes/combat-king-art.md; the owner: "I want the kings to float on a blue glowy magic disc. It hovers over the field
// behind the heroes' starting line, then follows the heroes as they move to the next spot ... like the ice one is dripping snow as it
// floats, leaving a trail of frost as it moves. They need to pulse with magical aura"). The disc in place of the dais, looks only. Pure
// rules, so the tests can hold them: how high it hovers and how it bobs, how its aura breathes (brighter for a cast and a revive), where it
// heads and how it glides there (behind its spot, or behind the marching party), and when it sheds its trail. `render/kingField.ts` draws it.

/** How high the disc's top hovers over the ground under it (world px), and how far it bobs up and down, and in how long. */
export const HOVER = 16;
export const BOB = 3;
export const BOB_MS = 2600;
/** The disc's width on the field (world px): about the dais's, a little wider than the king's cape. */
export const DISC_W = 74;
/** The disc's turning loop: ms a frame of its sheet (16 frames: an eighth of a turn of its runes, seamless). */
export const DISC_FRAME_MS = 120;

/** The disc's bob at the page's time `ms` (world px, up is negative); reduced motion holds it still. */
export const bobAt = (ms: number, still: boolean): number => (still ? 0 : -BOB * Math.sin((ms / BOB_MS) * Math.PI * 2));

/** The disc's sheet frame at `ms` (reduced motion: the first, still). */
export const discFrame = (ms: number, frames: number, still: boolean): number => (still ? 0 : Math.floor(ms / DISC_FRAME_MS) % Math.max(1, frames));

/** Its aura's breath: a slow beat (`PULSE_MS`), brighter for a cast and during a revive or the party's rise; reduced motion a steady glow. */
export const PULSE_MS = 2200;
export function auraAt(ms: number, pose: string, still: boolean): number {
  const lift = pose === 'cast' ? 0.45 : pose === 'revive' || pose === 'rise' ? 0.35 : 0;
  if (still) return 0.55 + lift;
  return 0.42 + 0.18 * (0.5 + 0.5 * Math.sin((ms / PULSE_MS) * Math.PI * 2)) + lift;
}

/** Where the disc heads while the party marches: `FOLLOW_BACK` world px behind the party's rear (`ChainView.partyFeet`: its middle across,
 *  its nearest hero's feet), so it never stands in front of a hero. */
export const FOLLOW_BACK = 64;
export const followSpot = (party: { x: number; y: number }): { x: number; y: number } => ({ x: party.x, y: party.y + FOLLOW_BACK });

/** One frame of the glide towards `to` (`dt` ms): eased, no faster than `GLIDE_MAX` world px a second, so it drifts after the party
 *  rather than jumping; reduced motion goes at once. Returns the new place and how fast it went (px a second). */
export const GLIDE_MS = 380;
export const GLIDE_MAX = 260;
export function glide(at: { x: number; y: number }, to: { x: number; y: number }, dt: number, still: boolean): { x: number; y: number; speed: number } {
  if (still || dt <= 0) return { x: to.x, y: to.y, speed: 0 };
  const dx = to.x - at.x;
  const dy = to.y - at.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.25) return { x: to.x, y: to.y, speed: 0 };
  const k = 1 - Math.exp(-dt / GLIDE_MS);
  const step = Math.min(d * k, (GLIDE_MAX * dt) / 1000);
  return { x: at.x + (dx / d) * step, y: at.y + (dy / d) * step, speed: (step * 1000) / dt };
}

/** The trail: a shed speck left every `TRAIL_EVERY` ms while the disc moves faster than `TRAIL_SPEED` px a second, each living `TRAIL_MS`;
 *  at most `TRAIL_MAX` at once (light on the frame); none for reduced motion. */
export const TRAIL_EVERY = 45;
export const TRAIL_SPEED = 20;
export const TRAIL_MS = 1100;
export const TRAIL_MAX = 26;
export const sheds = (speed: number, sinceLast: number, live: number, still: boolean): boolean => !still && speed > TRAIL_SPEED && sinceLast >= TRAIL_EVERY && live < TRAIL_MAX;
