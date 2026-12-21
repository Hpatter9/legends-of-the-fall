// The raid screens' "juice" (the owner's ask: a much flashier battle UI): the pure rules behind battle/juice.ts, kept
// free of Pixi and the DOM so they can be tested. Shake as trauma that decays, kill and combo callouts, how a banner
// slides in and out, how a health bar's ghost drains after a blow.

/** Trauma added by a blow: its share of the target's health (a kill and a big blow shake hardest). */
export function traumaFor(share: number, kill = false, ult = false): number {
  return Math.min(1, 0.12 + share * 0.9 + (kill ? 0.25 : 0) + (ult ? 0.45 : 0));
}
/** Trauma fades by `TRAUMA_FADE` a second. */
export const TRAUMA_FADE = 1.6;
/** How far (px) the screen shakes at full trauma; the shake goes as trauma squared. */
export const SHAKE_PX = 14;
export const shakeOf = (trauma: number) => trauma * trauma * SHAKE_PX;
/**
 * OWNER-LIST D ("Too much screen shake. Maybe remove it completely to see how it feels"): the ONE switch for every screen shake in the
 * game, off for now. Every picture that would be shaken asks here first (`screenShakes`): the fight's board (blows, falls, ultimates,
 * king's spells, slams, boss entrances and big blows, an Eidolon's rumbles and steps: all of them the fight's trauma, and the small
 * directed thud of a crit or a backstab), the board layer of an Eidolon's call (`eidolonCall.ts` `shakeBoard`), and the films played
 * in-engine (a shot's `shake` and `rumble` effects and its `shake` camera move, in `sceneView.ts`, `paintedView.ts` and `cineShots.ts`).
 * The trauma is still counted and still fades, so nothing that is timed beside a shake moves; only the picture stays where it is. The
 * flashes, the hit-stop, the sparks and the sound are not shakes and are untouched. To bring the shake back, set this to true; to bring
 * it back gentler, lower `SHAKE_GAIN` as well.
 */
export const SCREEN_SHAKE: boolean = false;
/** How strong a shake is once `SCREEN_SHAKE` is on, as a share of what it was (1: as it was; 0.5: half as far). */
export const SHAKE_GAIN = 1;
/** Whether a picture may be shaken: the switch on, and the screen not kept still (`calm`: reduced motion, or Settings' own switch). */
export const screenShakes = (calm = false, on: boolean = SCREEN_SHAKE): boolean => on && !calm;
/** How far (px) a picture moves for a shake that would move it `px`: nothing with the switch off or the screen kept still. */
export const shakeBy = (px: number, calm = false, on: boolean = SCREEN_SHAKE): number => (screenShakes(calm, on) ? px * SHAKE_GAIN : 0);
export const fadeTrauma = (trauma: number, dt: number) => Math.max(0, trauma - TRAUMA_FADE * dt);

/** Kills within this many seconds of the last count toward a multi-kill. */
export const MULTI_WINDOW = 2.2;
/** The callout for kills in a row (null for one). */
export function killCallout(n: number): string | null {
  if (n < 2) return null;
  if (n === 2) return 'DOUBLE KILL!';
  if (n === 3) return 'TRIPLE KILL!';
  if (n === 4) return 'QUAD KILL!';
  return n < 7 ? 'RAMPAGE!' : 'UNSTOPPABLE!';
}

/** Blows on the raiders within this many seconds of each other keep a combo going; the town's own hurt breaks it. */
export const COMBO_WINDOW = 3;
/** A combo is shown from this many blows. */
export const COMBO_FROM = 3;
export function comboText(n: number): string | null {
  return n >= COMBO_FROM ? `${n} HIT COMBO${n >= 10 ? '!!' : n >= 6 ? '!' : ''}` : null;
}

/** A blow this big a share of the target's health is a heavy one: bigger number, gold, a burst. */
export const HEAVY_SHARE = 0.3;

/** A banner's motion at `t` seconds of `life`: slid in from the right with a punch of scale, held, slid out left. */
export function bannerMotion(t: number, life: number): { x: number; scale: number; alpha: number } {
  const IN = 0.28, OUT = 0.35;
  if (t < IN) {
    const p = t / IN;
    const e = 1 - (1 - p) ** 3;
    return { x: 1 - e, scale: 1.35 - 0.35 * e, alpha: p };
  }
  if (t > life - OUT) {
    const p = Math.min(1, (t - (life - OUT)) / OUT);
    return { x: -p * p, scale: 1, alpha: 1 - p };
  }
  // (a slow breath while it's held)
  return { x: 0, scale: 1 + Math.sin((t - IN) * 7) * 0.02, alpha: 1 };
}

/** How a number pops: big at first, settling to 1. */
export const popScale = (t: number) => (t < 0.12 ? 1.9 - (t / 0.12) * 0.7 : t < 0.3 ? 1.2 - ((t - 0.12) / 0.18) * 0.2 : 1);

/** A health bar's ghost (the health just lost, shown in white): it holds `GHOST_HOLD` seconds, then drains. */
export const GHOST_HOLD = 0.35;
export const GHOST_DRAIN = 1.4;
export function ghostStep(ghost: number, value: number, held: number, dt: number): number {
  if (value >= ghost) return value;
  if (held < GHOST_HOLD) return ghost;
  return Math.max(value, ghost - GHOST_DRAIN * dt);
}
