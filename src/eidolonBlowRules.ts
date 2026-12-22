// EIDOLON-RESTAGE (docs/notes/eidolon-restage.md): the blow a call's film comes back to. The film (`eidolonShadowRules.ts`) ends in its element
// from edge to edge, going from left to right; the board comes back dark behind it, the camera already close on the foes struck, the element
// still pouring over them; they are thrown along it; the numbers land once it has passed; the ground burns on and cools as the light
// returns. Each Eidolon's numbers are a `BlowSpec`; the camera, the throw, the numbers' places and the dark are worked out here. Pure: no DOM,
// no Pixi, so the tests read it. `render/blowView.ts` draws it.

export interface P {
  x: number;
  y: number;
}

/** When it all happens, ms from the strike in full (a short call plays the same quicker). */
export interface BlowBeats {
  /** The film's last picture has torn away: the river alone is left. */
  TORN: number;
  /** The held beat, the foes in the air: when, and how long (real ms, inside the blow's own length). */
  HOLD: number;
  HOLD_MS: number;
  /** The river's root leaves the left edge, and its end has gone off the right. */
  SPENT: number;
  PASSED: number;
  /** The camera goes back to the fight's own frame. */
  BACK: number;
  /** The light and the HUD come back. */
  LIGHT: number;
  /** The fight runs again (`SHADOW_AFTER.full`). */
  END: number;
}
export interface BlowSpec {
  beats: BlowBeats;
  /** The river: how tall it is on the screen (a share of its height) and how far over the foes' feet its middle runs (tiles' heights). */
  tall: number;
  over: number;
  /** How far a foe is thrown, and how high (px of the screen). */
  out: number;
  up: number;
}
export const BLOWS: Readonly<Record<string, BlowSpec>> = {
  askel: { beats: { TORN: 300, HOLD: 300, HOLD_MS: 110, SPENT: 560, PASSED: 860, BACK: 1230, LIGHT: 1250, END: 1700 }, tall: 0.3, over: 0.7, out: 58, up: 62 },
};
/** How long the page's result waits for a blow that ended the fight to be seen (ms after the fight's end): its whole length. */
export const blowSeenMs = (id: string, pace: number): number => Math.round((BLOWS[id]?.beats.END ?? 0) * pace);

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const seg = (t: number, a: number, b: number): number => (b <= a ? (t >= a ? 1 : 0) : clamp((t - a) / (b - a)));
export const easeOut = (k: number): number => 1 - (1 - k) ** 3;
export const easeIn = (k: number): number => k * k * k;
export const easeInOut = (k: number): number => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** The scene's own time at `ms` after the strike: it stands still through the held beat, then makes up nothing (the beats after it are laid
 *  with the hold already in them). */
export const heldAt = (b: BlowBeats, ms: number): number => (ms < b.HOLD ? ms : ms < b.HOLD + b.HOLD_MS ? b.HOLD : ms);
/** The time a foe has been in the air is the scene's less the hold it hung through. */
export const flown = (b: BlowBeats, t: number, from: number): number => t - from - (t > b.HOLD && from < b.HOLD ? Math.min(b.HOLD_MS, t - b.HOLD) : 0);

/** A camera: the point looked at, how close, and where on the screen that point stands (shares). */
export interface Cam {
  x: number;
  y: number;
  zoom: number;
  ax: number;
  ay: number;
}
/** A camera as a scale and a shift of the whole picture. */
export const camFrame = (c: Cam, W: number, H: number): { zoom: number; tx: number; ty: number } => ({ zoom: c.zoom, tx: W * c.ax - c.x * c.zoom, ty: H * c.ay - c.y * c.zoom });

/** The camera on the foes struck (their feet, page px, and a tile's scale `k`): all of them held with room to be thrown, as close as that allows. */
export function camOn(foes: readonly P[], k: number, W: number, H: number): Cam {
  if (!foes.length) return { x: W / 2, y: H * 0.42, zoom: 1, ax: 0.5, ay: 0.42 };
  const xs = foes.map((p) => p.x), ys = foes.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const zoom = clamp(Math.min((W * 0.84) / (x1 - x0 + 84 * k), (H * 0.46) / (y1 - y0 + 96 * k)), 0.7, 2.1);
  // (a little left of the middle: they are thrown to the right; a little low, for the numbers over them)
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - 18 * k, zoom, ax: 0.44, ay: 0.46 };
}
/** Where it looks at `t`: already there at the cut, drawn slowly closer, and back to the fight's own frame before the light is. */
export function camAt(on: Cam, b: BlowBeats, t: number, W: number, H: number): Cam {
  const close = { ...on, zoom: on.zoom * (1 + 0.05 * seg(t, 0, b.BACK)) };
  const k = easeInOut(seg(t, b.BACK, b.END - 100));
  if (k <= 0) return close;
  return { x: lerp(close.x, W / 2, k), y: lerp(close.y, H / 2, k), zoom: close.zoom * (1 / close.zoom) ** k, ax: lerp(close.ax, 0.5, k), ay: lerp(close.ay, 0.5, k) };
}
/** How dark the board is (0 to 1). */
export const darkAt = (b: BlowBeats, t: number): number => 1 - easeInOut(seg(t, b.LIGHT, b.END));

/** When the river takes each foe (ms): as the tear reaches it, from the left; and when it has left it. */
export const takenAt = (b: BlowBeats, sx: number, W: number): number => b.TORN * (0.13 + 0.57 * clamp(sx / W));
export const passedAt = (b: BlowBeats, sx: number, W: number): number => lerp(b.SPENT, b.PASSED, clamp(sx / W));

/** A foe `ms` after it was taken: `x` and `lift` shares of the spec's throw, `rot` radians. One felled lies where it was thrown; one left standing
 *  is driven back and staggers to its tile. */
export function thrownAt(ms: number, felled: boolean): { x: number; lift: number; rot: number } {
  if (ms <= 0) return { x: 0, lift: 0, rot: 0 };
  const lift = Math.sin(Math.PI * seg(ms, 0, 520)) + (felled ? 0.18 : 0.08) * Math.sin(Math.PI * seg(ms, 520, 720));
  const out = easeOut(seg(ms, 0, 640));
  if (felled) return { x: out, lift, rot: 0.95 * easeOut(seg(ms, 40, 620)) };
  return { x: 0.55 * out * (1 - easeInOut(seg(ms, 700, 1150))), lift: lift * 0.4, rot: 0.42 * Math.sin(Math.PI * seg(ms, 0, 800)) };
}

/** Where the numbers stand on the screen (their feet, px): each over its foe, none on another, all inside the screen, `w` wide each and `h` high. */
export function layNumbers(spots: readonly { x: number; y: number; w: number }[], h: number, W: number, top: number): P[] {
  const out: (P & { w: number })[] = [];
  // (the nearest the bottom first: one in the way of another goes up over it, or beside it where there is no more room above)
  const order = spots.map((_, i) => i).sort((a, b) => spots[b].y - spots[a].y || a - b);
  const at: P[] = spots.map(() => ({ x: 0, y: 0 }));
  for (const i of order) {
    const s = spots[i];
    const x0 = clamp(s.x, s.w / 2 + 8, W - s.w / 2 - 8);
    const free = (x: number, y: number) => y - h >= top && x - s.w / 2 >= 7 && x + s.w / 2 <= W - 7 && !out.some((o) => Math.abs(o.x - x) < (o.w + s.w) / 2 + 4 && Math.abs(o.y - y) < h + 2);
    let best = { x: x0, y: s.y }, far = Infinity;
    // (up first, then aside; below its foe only when there is no room anywhere over it)
    for (let up = -8; up < 20; up++)
      for (let side = 0; side < 27; side++) {
        const x = x0 + (side % 2 ? 1 : -1) * Math.ceil(side / 2) * 26, y = s.y - up * (h * 0.5);
        const d = (up < 0 ? 400 - up * h : up * h * 0.5) + Math.abs(x - x0) * 0.8;
        if (d < far && free(x, y)) {
          far = d;
          best = { x, y };
        }
      }
    out.push({ ...best, w: s.w });
    at[i] = best;
  }
  return at;
}
