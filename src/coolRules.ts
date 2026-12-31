// COOL-RUN (docs/notes/cool-run.md): the rules that keep a phone cool and its battery long. A player's Galaxy S21 (a 120 Hz screen
// at a device pixel ratio of about 3) ran hot: the board was drawn 120 times a second at three device pixels to a CSS pixel, and the
// painted menus' own loops ran at the screen's rate too. Here: how many frames a second each loop may draw, the resolution the
// canvases are drawn at, a gate that holds a loop to its rate on any screen (60, 90, 120 or 144 Hz), and the automatic cool mode (a
// phone whose frames run long for a sustained stretch, or whose battery is low, takes the battery saver's numbers by itself). Pure:
// the tests read it; `cool.ts` and the loops use it.

/** The frames a second a loop draws: the full rate (never the screen's 120), the battery saver's, a paused fight's, a still screen's. */
export const FPS = { full: 60, saver: 30, paused: 12, still: 12 } as const;

/** The most device pixels to a CSS pixel the canvases are drawn at. HERO-HIRES (docs/notes/hero-hires.md): 3 on the full setting, the
 *  device's own ratio on most phones, so a hero's sheet pixel is never dropped (at 2 a sheet pixel got 0.82 of a canvas pixel, and the
 *  canvas was stretched 1.5x to the screen); the battery saver, and the automatic cool mode with it, keep 1.5. */
export const RES = { full: 3, saver: 1.5 } as const;

/** HERO-HIRES: how the browser stretches a canvas drawn at `res` to a screen of `dpr` device pixels a CSS pixel: by whole pixels
 *  (none, or the saver's 2x on a ratio-3 phone) it stays pixelated and crisp; by a part of one it is smoothed, as uneven nearest pixels
 *  look worse than a slight softness. */
export const stageRendering = (dpr: number, res: number): 'pixelated' | 'auto' => {
  const k = (Number.isFinite(dpr) && dpr > 0 ? dpr : 1) / res;
  return Math.abs(k - Math.round(k)) < 0.01 ? 'pixelated' : 'auto';
};

/** The resolution a canvas is drawn at, from the device's pixel ratio and the battery saver (never under 1, never over the device's). */
export const stageRes = (dpr: number, saver: boolean): number => {
  const d = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  return Math.max(1, Math.min(d, saver ? RES.saver : RES.full));
};

/** What the main board's loop is doing, for its rate. */
export interface StageAsk {
  /** The page is hidden (the phone locked, another app): nothing is drawn at all. */
  hidden: boolean;
  /** PHONE-PACE: a page nothing shows through stands over the whole board (a new game's king's pick, its chapel): nothing is drawn. */
  behind?: boolean;
  /** The fight is paused: it stands still, so a few frames are plenty. */
  paused: boolean;
  /** The board is covered by a screen of its own and nothing on it moves (not in a fight). */
  still: boolean;
  /** The battery saver, the player's or the automatic one. */
  saver: boolean;
}

/** The frames a second the main board is drawn at (0: not drawn). */
export function stageFps(a: StageAsk): number {
  if (a.hidden || a.behind) return 0;
  if (a.paused) return FPS.paused;
  if (a.still) return FPS.still;
  return a.saver ? FPS.saver : FPS.full;
}

/** A frame's time early enough to still count as on the beat (a screen's frames jitter by a millisecond or so). */
const SLACK_MS = 1.5;

/** The gate's sum: given when the last frame was let through (`at`, on the beat), the time now and the rate, whether this frame is
 *  drawn and when the next beat is counted from. The beat carries on from where it was, so a 90 Hz screen held to 60 draws two
 *  frames in three, not one in two; a stall of more than two beats starts the beat again from now. `fps` 0 or less: every frame. */
export function gateStep(at: number, now: number, fps: number): { pass: boolean; at: number } {
  if (!(fps > 0) || !Number.isFinite(at)) return { pass: true, at: now };
  const beat = 1000 / fps;
  const d = now - at;
  if (d < 0) return { pass: true, at: now };
  if (d < beat - SLACK_MS) return { pass: false, at };
  return { pass: true, at: d > 2 * beat ? now : at + beat };
}

/** A loop's gate: `pass(now, fps)` says whether to draw this frame. */
export class FrameGate {
  private at = -Infinity;
  pass(now: number, fps: number): boolean {
    const s = gateStep(this.at, now, fps);
    this.at = s.at;
    return s.pass;
  }
  /** The next frame is drawn whatever the time (a loop started again). */
  reset(): void {
    this.at = -Infinity;
  }
}

/** The frames a second a page's own painted loop (the camp, the tavern, the hall, the castle...) draws at. */
export const loopFps = (saver: boolean): number => (saver ? FPS.saver : FPS.full);

/** OVERLOOK-FIRE: a painted menu scene where nothing walks (the Battle Overlook, its party standing round the fire): its fire, smoke,
 *  embers and idles read the same at 30 frames a second as at 60, so it draws 30 (20 on the battery saver). */
export const SCENE_FPS = { rest: 30, saver: 20 } as const;
export const sceneFps = (saver: boolean): number => (saver ? SCENE_FPS.saver : SCENE_FPS.rest);

// ---- the automatic cool mode ----

/** A second of the board's frames, as the cool watch is told it. */
export interface FrameSecond {
  /** Frames drawn in the second. */
  frames: number;
  /** Its longest frame (ms). */
  worst: number;
}

/** The watch's numbers: a second is slow with fewer than `SLOW_SHARE` of the full rate's frames; `HOT_OF` slow seconds in the last
 *  `WINDOW` and the phone is taken to be running hot (throttling). A second with a frame over `STALL_MS` held up (a load, a picture
 *  handed to the graphics card, the page coming back) is not counted either way. */
export const COOL = { SLOW_SHARE: 0.7, WINDOW: 12, HOT_OF: 10, STALL_MS: 400, BATTERY_LOW: 0.2, BATTERY_OK: 0.3 } as const;

export interface CoolState {
  /** The last seconds counted: true for a slow one. */
  seconds: boolean[];
  /** The frames ran long for a sustained stretch: on for the rest of the visit (a phone that has cooled is not flipped back mid-play). */
  hot: boolean;
  /** The battery is low and not charging. */
  battery: boolean;
}

export const coolStart = (): CoolState => ({ seconds: [], hot: false, battery: false });

/** One second of the board at the full rate (its frames and longest frame) counted into the watch. */
export function coolSecond(s: CoolState, sec: FrameSecond, full = FPS.full): CoolState {
  if (s.hot || sec.worst > COOL.STALL_MS) return s;
  const seconds = [...s.seconds, sec.frames < full * COOL.SLOW_SHARE].slice(-COOL.WINDOW);
  const hot = seconds.length >= COOL.WINDOW && seconds.filter(Boolean).length >= COOL.HOT_OF;
  return { ...s, seconds, hot };
}

/** The battery's word (the Battery Status API, where the browser has it): low under 20% and not charging; it stays low until the
 *  phone is charging or past 30%, so a battery at the edge does not flip the mode back and forth. */
export function coolBattery(s: CoolState, level: number, charging: boolean): CoolState {
  const battery = !charging && (s.battery ? level < COOL.BATTERY_OK : level <= COOL.BATTERY_LOW);
  return battery === s.battery ? s : { ...s, battery };
}

/** Whether the automatic cool mode is on. */
export const coolOn = (s: CoolState): boolean => s.hot || s.battery;

/** The one-time note when the cool mode first comes on by itself (the reason in the player's words). */
export const coolNote = (s: CoolState): string =>
  s.battery ? 'Battery low: running cooler for now, as the battery saver does' : 'Your phone is working hard: running cooler for now, as the battery saver does';
