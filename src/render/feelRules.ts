// BATTLE-SENSE (docs/notes/battle-sense.md): what makes a blow feel like one, as plain numbers: how a painted clip passes from one picture
// to the next, how long the fight holds on a great blow, how the struck squash and light up, and how a foe falls by what felled it.
// Looks only: nothing here is read by the fight's own rules. No Pixi and no DOM, so the tests can read it.

import type { DecalName } from './boardLifeRules';
import type { Element } from './fxRules';

/** Each part, on or off. (The film tool lays one part beside its absence by naming those to leave out: `window.__feelOff`.) */
export type Feel = 'smooth' | 'freeze' | 'react' | 'deaths' | 'marks' | 'light' | 'ults';
const FEEL: Record<Feel, boolean> = { smooth: true, freeze: true, react: true, deaths: true, marks: true, light: true, ults: true };
export const feels = (part: Feel): boolean => FEEL[part] && !(globalThis as { __feelOff?: string[] }).__feelOff?.includes(part);

const clamp = (n: number, a = 0, z = 1): number => Math.max(a, Math.min(z, n));
const ease = (k: number): number => k * k * (3 - 2 * k);

/* ------------------------------------------------------------------ smoother clips */

/** A clip whose pictures are quicker than this is left to step: the eye joins them already, and two at once would only blur. */
export const BLEND_FROM_MS = 38;
/** The share of a picture's time it stands alone before the next begins to come up through it. */
const ALONE = 0.25;

/** How strongly this picture and the next are drawn, `k` (0 to 1) of the way through this one. The next comes up over it before it goes, so
 *  the pair never thins to nothing between two pictures. */
export function blend(k: number): { now: number; next: number } {
  const p = clamp((k - ALONE) / (1 - ALONE));
  return { now: 1 - ease(clamp((p - 0.5) * 2)), next: ease(clamp(p * 1.6)) };
}

/** How strongly a whole clip is drawn at `k` of its life: full, then away softly over its last part, so it never blinks out. */
export const softOut = (k: number, over = 0.3): number => ease(clamp((1 - k) / over));

/** A burst goes on opening through all its life, quickly and then slowly, instead of standing at one size: its scale at `k`. */
export const swell = (k: number): number => 0.9 + 0.16 * (1 - (1 - clamp(k)) ** 3);

/* ------------------------------------------------------------------ the held beat */

/** The least time between two long holds, ms: a crowd of great blows must not make the fight stutter. */
export const HOLD_GAP_MS = 650;
/** How long the fight takes to come back to its own speed once a hold ends, ms. */
export const HOLD_EASE_MS = 90;

/** How long the fight holds on a blow that takes `share` of the struck's health (ms). Small blows none; a great one up to 110. */
export function holdMs(share: number, killed: boolean, heavy: boolean, boss: boolean): number {
  if (killed && boss) return 110;
  if (share < (heavy ? 0.12 : 0.22)) return 0;
  return Math.round(clamp(45 + share * 90 + (killed ? 15 : 0), 0, 110));
}

/** The fight's pace `ms` after a hold has ended: from nearly still back to its own. */
export const paceAfter = (ms: number): number => 0.02 + 0.98 * ease(clamp(ms / HOLD_EASE_MS));

/* ------------------------------------------------------------------ the struck */

/** How long the struck's flash and its squash last, ms of the fight's clock (so a hold keeps them at their height). */
export const FLASH_MS = 130;
export const SQUASH_MS = 300;

/** How hard a blow of `share` of its health tells on the struck (0 to 1): a scratch hardly, a third of its health in full. */
export const force = (share: number, heavy: boolean): number => clamp(0.22 + share * 2 + (heavy ? 0.25 : 0));

/** How bright the struck's flash is. */
export const flashAt = (ms: number, f: number): number => (ms < 0 || ms >= FLASH_MS ? 0 : (0.35 + 0.6 * f) * (1 - ease(ms / FLASH_MS)));

/** The struck's body: pressed down and out as the blow lands, then up and in, then still, its feet where they were; and leaning from the blow. */
export function squash(ms: number, f: number): { x: number; y: number; lean: number } {
  if (ms < 0 || ms >= SQUASH_MS) return { x: 1, y: 1, lean: 0 };
  const k = f * Math.exp(-ms / 85) * Math.cos((ms / 150) * Math.PI) * (1 - ms / SQUASH_MS);
  return { x: 1 + 0.2 * k, y: 1 - 0.22 * k, lean: 0.16 * f * Math.exp(-ms / 110) * (1 - ms / SQUASH_MS) };
}

/** What colour the struck lights up in: near white, warmed or cooled by what struck it. */
export const FLASH_TINT: Record<Element | 'blade', number> = {
  blade: 0xffffff, fire: 0xffd0a0, ice: 0xc0e8ff, lightning: 0xe8e0ff, light: 0xfff4c8, dark: 0xd8b0ff, forest: 0xd8ffc0, poison: 0xd0ffa0, earth: 0xffe8c8, wind: 0xe8fff8, blood: 0xffc8c8,
};

/* ------------------------------------------------------------------ how a foe falls */

/** The stuff of each ailment that bites. */
export const AIL_STUFF: Readonly<Record<string, Element>> = { burn: 'fire', poison: 'poison', curse: 'dark', shock: 'lightning', bleed: 'blood', shatter: 'ice', chill: 'ice', freeze: 'ice' };

/** How it was felled: burnt to ash, frozen and shattered, struck by lightning, taken by the dark, gone to light, melted, or thrown down by a
 *  great blow. Anything else falls as its own kind does (`deathKind`). */
export type Fell = 'ash' | 'shatter' | 'jolt' | 'drain' | 'light' | 'melt' | 'hurl';
const FELL: Partial<Record<Element, Fell>> = { fire: 'ash', ice: 'shatter', lightning: 'jolt', dark: 'drain', light: 'light', poison: 'melt', forest: 'melt' };

/** How a foe falls to `el` (none: a plain blade or arrow). A great plain blow hurls it; a boss keeps its own fall. */
export function fellBy(el: Element | undefined, share: number, heavy: boolean, boss: boolean): Fell | undefined {
  if (boss) return undefined;
  const own = el && FELL[el];
  if (own) return own;
  return heavy && share >= 0.2 ? 'hurl' : undefined;
}

export interface FallPose { sx: number; sy: number; dx: number; lift: number; rot: number; alpha: number; tint: number; k: number; /** Light laid over the body, 0 to 1, and its colour. */ glow: number; glowTint: number; /** The dead row is held on its first picture (it falls standing). */ stands: boolean }

/** How long each takes from the blow to nothing left, ms. */
export const FALL_MS: Record<Fell, number> = { ash: 950, shatter: 640, jolt: 900, drain: 820, light: 900, melt: 1050, hurl: 1100 };

/** The body of one felled so, `ms` after. `still`: reduced motion (its colour and its fading only). */
export function fallPose(how: Fell, ms: number, still = false): FallPose {
  const k = clamp(ms / FALL_MS[how]);
  const p: FallPose = { sx: 1, sy: 1, dx: 0, lift: 0, rot: 0, alpha: 1, tint: 0xffffff, k: 0, glow: 0, glowTint: 0xffffff, stands: false };
  switch (how) {
    case 'ash':
      Object.assign(p, { tint: 0x1a0d08, k: ease(clamp(k / 0.4)), glow: 0.75 * (1 - ease(clamp(k / 0.65))), glowTint: 0xff7a20, sy: 1 - 0.32 * ease(clamp((k - 0.45) / 0.55)), alpha: 1 - ease(clamp((k - 0.5) / 0.5)), stands: true });
      break;
    case 'shatter':
      // (frozen where it stands, held, and then gone at once as the pieces fly: the pieces are the page's)
      Object.assign(p, { tint: 0x8cd0ff, k: ease(clamp(k / 0.12)), glow: 0.35, glowTint: 0x70c0ff, alpha: k < SHATTER_AT ? 1 : 0, stands: true });
      break;
    case 'jolt':
      Object.assign(p, { tint: 0x14121c, k: ease(clamp(k / 0.3)), glow: k < 0.42 ? (Math.floor(ms / 55) % 2 ? 0.1 : 0.95) : 0, glowTint: 0xc8d0ff, dx: k < 0.42 ? (Math.floor(ms / 40) % 2 ? 1.6 : -1.6) : 0, alpha: 1 - ease(clamp((k - 0.6) / 0.4)), stands: k < 0.42 });
      break;
    case 'drain':
      Object.assign(p, { tint: 0x2a1040, k: ease(clamp(k / 0.35)), glow: 0.4 * (1 - k), glowTint: 0x9040ff, sx: 1 - 0.75 * ease(clamp((k - 0.2) / 0.8)), sy: 1 + 0.35 * ease(clamp((k - 0.2) / 0.8)), lift: 10 * ease(k), alpha: 1 - ease(clamp((k - 0.45) / 0.55)), stands: true });
      break;
    case 'light':
      Object.assign(p, { tint: 0xfff0b0, k: 0.6, glow: 0.4 + 0.6 * ease(clamp(k / 0.4)), glowTint: 0xffe9a0, lift: 14 * ease(k), alpha: 1 - ease(clamp((k - 0.3) / 0.7)), stands: true });
      break;
    case 'melt':
      Object.assign(p, { tint: 0x8ed03a, k: 0.8 * ease(clamp(k / 0.3)), glow: 0.32 * ease(clamp(k / 0.2)), glowTint: 0x7cc02c, sx: 1 + 0.45 * ease(k), sy: 1 - 0.82 * ease(k), alpha: 1 - ease(clamp((k - 0.65) / 0.35)), stands: true });
      break;
    case 'hurl': {
      const f = clamp(ms / 420);
      Object.assign(p, { dx: 26 * (1 - (1 - f) ** 2), lift: 15 * Math.sin(Math.PI * f), rot: 0.9 * Math.sin(Math.PI * f), alpha: 1 - ease(clamp((k - 0.65) / 0.35)) });
      break;
    }
  }
  if (still) Object.assign(p, { sx: 1, sy: 1, dx: 0, lift: 0, rot: 0, glow: 0 });
  return p;
}
/** When, of its fall, the frozen body breaks. */
export const SHATTER_AT = 0.45;

/* ------------------------------------------------------------------ marks left behind */

/** What a landing leaves on its tile: a decal of the land's sheet, its colour, whether it is laid as light (frost, holy light), and the glow it
 *  has at first, which cools in `GLOW_MS`. */
export interface MarkLook { name: DecalName; tint: number; add?: true; glow?: number; smoke?: true }
export const MARK_GLOW_MS = 3000;
export const MARKS: Partial<Record<Element | 'shell' | 'ash', MarkLook>> = {
  fire: { name: 'embers', tint: 0x6e6460, glow: 0xff7a24, smoke: true },
  ash: { name: 'ashPatch', tint: 0xa8a4a0, glow: 0xff6a18, smoke: true },
  ice: { name: 'ashPatch', tint: 0x8fd4ff, add: true, glow: 0xb0e8ff },
  lightning: { name: 'scorch', tint: 0x74747e, glow: 0x88b0ff, smoke: true },
  dark: { name: 'scorch', tint: 0x6a3ab0, glow: 0x8a40ff },
  poison: { name: 'mudSplash', tint: 0x9be04a, glow: 0x6aa020 },
  forest: { name: 'mudSplash', tint: 0x86c04a },
  light: { name: 'scorch', tint: 0xffe08a, add: true, glow: 0xffe9a0 },
  earth: { name: 'cracks', tint: 0xffffff },
  shell: { name: 'cracks', tint: 0xc8b8a8, glow: 0xff8a30, smoke: true },
};
/** The king's spells that strike the ground, by their id. */
export const SPELL_MARKS: ReadonlySet<string> = new Set(['frost', 'deepfreeze', 'smite', 'inferno', 'lance', 'chain']);
/** Whether a landing is great enough to leave one: a scratch leaves nothing, and what fells always does. */
export const marks = (share: number, killed: boolean): boolean => killed || share >= 0.14;

/* ------------------------------------------------------------------ light from spells */

/** How strongly each stuff lights what is round it (a blade and an arrow give none; poison and leaves a little). */
export const SHINE: Partial<Record<Element, number>> = { fire: 1, lightning: 1, light: 0.95, ice: 0.75, dark: 0.7, poison: 0.5, forest: 0.4 };
/** Most lights at once, on a phone and with the battery saver. */
export const LIGHTS = { MOST: 8, SAVER: 3, FLOOR: 0.72 } as const;

/** How bright a light is, `k` of its life: up quickly, then slowly away. */
export const lightAt = (k: number): number => (k <= 0 || k >= 1 ? 0 : k < 0.12 ? ease(k / 0.12) : (1 - (k - 0.12) / 0.88) ** 1.6);

/** How much of a light `r` wide falls on a fighter (dx, dy) from its middle, the ground lying at half its depth. */
export function shareOf(dx: number, dy: number, r: number): number {
  const d = Math.hypot(dx, dy * 1.7) / r;
  return d >= 1 ? 0 : (1 - d) ** 1.3;
}
/** A gathering light: slow, then swift, and out at once with the blow. */
export const growAt = (k: number): number => (k <= 0 || k >= 1 ? 0 : k < 0.87 ? (k / 0.87) ** 1.7 : 1 - ease((k - 0.87) / 0.13));
/** How high one thrown off its feet stands `ms` after, of the `high` it is thrown. */
export const HOP_MS = 420;
export const hop = (ms: number): number => (ms <= 0 || ms >= HOP_MS ? 0 : Math.sin(Math.PI * (ms / HOP_MS) ** 0.8));
