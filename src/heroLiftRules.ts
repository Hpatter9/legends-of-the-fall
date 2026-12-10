// HERO-LIFT (docs/notes/hero-lift.md): a hero tapped to be inspected, in a fight (HERO-LIVE-STATS) or between waves (DEPLOY-INSPECT),
// is lifted out of the board. The owner: "I want the hero to be enlarged and pulled up to be clearly visible while the rest of the screen
// darkens. With the auras and glyphs still rotating around them. They will hover just above the status menu... Then closing that snaps
// them back down into position." Pure rules (no DOM, no Pixi, no clock of their own): where it hovers and how big, the glide up and the
// snap back, the bob, and what the veil dims. Looks only: the page lifts the hero's own sprite for the frame, never the unit.

/** How much bigger the lifted hero is drawn than on the board (the director: about 2.5 to 3 times). */
export const LIFT_SCALE = 2.7;
/** Never drawn smaller than this lifted, however little room there is (a big hero on a short screen). */
export const LIFT_MIN_SCALE = 1.4;
/** The gap (client px) between the hero's ground ring and the top of the stats panel. */
export const LIFT_GAP = 10;
/** The room (client px) kept clear at the top of the screen, under the top bar. */
export const LIFT_TOP = 56;
/** How much of the hero's own height is drawn above its head (its aura's shell, its glow) and below its feet (the ground ring), as shares
 *  of its height, so neither is cut by the top bar or the panel. */
export const LIFT_ABOVE = 0.28;
export const LIFT_BELOW = 0.12;
/** The glide up (ms) and the snap back down (quicker). */
export const LIFT_IN_MS = 340;
export const LIFT_OUT_MS = 190;
/** Reduced motion: no glide, a short fade in and out instead. */
export const LIFT_FADE_MS = 150;
/** The gentle bob while it hovers: how high (client px) and how long one breath takes (ms). */
export const BOB_PX = 5;
export const BOB_MS = 1800;
/** How dark the veil over the rest of the screen is, fully lifted (the fight's own pause shade, `PAUSE_SHADE`, is 0.5). */
export const VEIL = 0.66;

/** The page's room for the lift, in client px: the screen's width, where the stats panel's top is, and where the free room starts. */
export interface LiftRoom {
  w: number;
  panelTop: number;
  top?: number;
}

/** Where the lifted hero hovers: its feet's place on the screen (client px, before the bob) and its scale over its board scale. `tallPx`
 *  is the hero's height on the screen as it stands on the board. */
export function hoverAt(room: LiftRoom, tallPx: number): { x: number; y: number; scale: number } {
  const top = room.top ?? LIFT_TOP;
  const tall = Math.max(1, tallPx);
  // (the whole of it, shell above and ring below, fits between the free room's top and the panel, the bob too)
  const fit = (room.panelTop - LIFT_GAP - top - BOB_PX) / (tall * (1 + LIFT_ABOVE + LIFT_BELOW));
  const scale = Math.max(LIFT_MIN_SCALE, Math.min(LIFT_SCALE, fit));
  return { x: Math.round(room.w / 2), y: Math.round(room.panelTop - LIFT_GAP - tall * scale * LIFT_BELOW), scale };
}

/** A lift: who (a sprite's id), when it was opened, and, once it is closing, when that began and how far up it was then. */
export interface Lift {
  id: number;
  at: number;
  out: number | null;
  outFrom: number;
}

/** Open a lift for `id` at `now`. */
export const openLift = (id: number, now: number): Lift => ({ id, at: now, out: null, outFrom: 1 });

/** Begin a lift's snap back at `now` (from wherever it has got to); a lift already closing goes on. */
export function closeLift(l: Lift, now: number, reduced: boolean): Lift {
  if (l.out !== null) return l;
  return { ...l, out: now, outFrom: liftAt(l, now, reduced).e };
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
/** A glide up with a small overshoot at the top, so it settles into its hover. */
const easeUp = (t: number) => {
  if (t <= 0 || t >= 1) return t <= 0 ? 0 : 1;
  const c = 1.2;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

/**
 * How far a lift is at `now`: `e` from 0 (on its tile, its board size) to 1 (hovering, lifted), its `alpha`, and whether it is `done`
 * (closed and back down: the page lets it go). Reduced motion: no glide; it is up at once, faded in, and on closing back on its tile at
 * once, faded in there.
 */
export function liftAt(l: Lift, now: number, reduced: boolean): { e: number; alpha: number; done: boolean } {
  if (reduced) {
    if (l.out === null) return { e: 1, alpha: clamp01((now - l.at) / LIFT_FADE_MS), done: false };
    const t = clamp01((now - l.out) / LIFT_FADE_MS);
    return { e: 0, alpha: t, done: t >= 1 };
  }
  if (l.out === null) return { e: easeUp(clamp01((now - l.at) / LIFT_IN_MS)), alpha: 1, done: false };
  const t = clamp01((now - l.out) / LIFT_OUT_MS);
  return { e: l.outFrom * (1 - easeOut(t)), alpha: 1, done: t >= 1 };
}

/** The hover's bob (client px, up is negative): a slow breath, never below the hover point; none with motion reduced. */
export function bobAt(ms: number, reduced: boolean): number {
  if (reduced) return 0;
  return -BOB_PX * (0.5 - 0.5 * Math.cos((ms / BOB_MS) * Math.PI * 2));
}

/** The veil's darkness at a lift's `e` (and `alpha` with motion reduced): never lighter than the fight's own pause shade under it. */
export function veilAt(e: number, alpha: number, reduced: boolean, under = 0): number {
  const k = reduced ? (e > 0 ? alpha : 1 - alpha) : clamp01(e);
  return Math.max(under, VEIL * k);
}

/** Where the lifted hero is drawn: its tile's place blended to the hover's by `e`, and its scale over its board size. */
export function liftPose(tile: { x: number; y: number }, hover: { x: number; y: number; scale: number }, e: number, bob: number): { x: number; y: number; scale: number } {
  return { x: tile.x + (hover.x - tile.x) * e, y: tile.y + (hover.y + bob - tile.y) * e, scale: 1 + (hover.scale - 1) * e };
}

/** What the veil does to each part of the screen while a hero is lifted: dimmed, or kept bright. */
export const LIFT_PARTS = {
  board: 'dim',
  foes: 'dim',
  otherHeroes: 'dim',
  king: 'dim',
  sky: 'dim',
  hud: 'dim',
  liftedHero: 'bright',
  itsAura: 'bright',
  itsRunes: 'bright',
  itsGlow: 'bright',
  statsPanel: 'bright',
} as const;

/** Whether a part of the screen dims under the veil. */
export const dims = (part: keyof typeof LIFT_PARTS): boolean => LIFT_PARTS[part] === 'dim';

/** The page's HUD dimmed by the veil (`heroLift.css`, under `body.heroLift`): everything round the board but the stats panel. */
export const HUD_DIMMED = ['#top', '#hudSpells', '#autoBar', '#bossBar', '#twistBanner', '#runeHover', '#traits', '#traitLine', '#relics', '#benchWrap', '#buttons', '#spellFan', '.ehHorn', '#ultDock'] as const;

/** While a hero is lifted, a tap on the board (the veil, the lifted hero or any other) only closes it. */
export const tapClosesLift = (lifted: boolean): boolean => lifted;
