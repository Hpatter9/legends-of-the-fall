// RAVENS stage 2 (docs/design/ravens.md, docs/notes/ravens-2.md): the Rookery's draw as a flight of ravens, as data. The king's seal
// pressed into wax at the keep, a raven a pull flying out over the war table's map to its hero's land (`heroRegion`), and back one
// after another with the replies, in `drawOrder`'s order (the heroes who answer last, carrying their tokens); now and then an outrider
// lost on the way, a line and nothing more. The draw is made and saved before any of this; the flight only tells it. Pure: no Pixi, no
// DOM, no clock of its own (the view asks for a moment by its time since the seal).

import type { Pull } from './sim/meta';
import { KEEP_AT, MAP } from './warTableRules';
import { heroRegion, regionAt, REGION_ON_MAP } from './ravenShared';
import { HERO_LETTERS, letterOf, letterStage, lostRavenLine, type LetterStage } from './ravenLetters';
import { drawOrder } from './render/summonRules';
import type { Area } from './sim/board';

/** The seal pressed (ms from the draw): it falls, presses and glows; the first raven leaves as it settles. */
export const SEAL_MS = 900;
/** A raven's flight out to its land, and the gap between one leaving and the next. */
export const OUT_MS = 1100;
export const OUT_GAP = 90;
/** The pause over the lands before the first comes home. */
export const OVER_MS = 200;
/** A raven's flight home, and the gap between one landing and the next. */
export const BACK_MS = 1000;
export const BACK_GAP = 220;
/** How long the last reply rests before the answers (or the end). */
export const REST_MS = 500;
/** With reduced motion: no flight; the seal, then every reply at once. */
export const CALM_AT = 300;

/** One raven of a draw: the pull it carries (`idx` in the draw, -1 for the lost outrider), where it flies, and its times. */
export interface Raven {
  idx: number;
  kind: string;
  /** Its land's region on the map (world px). */
  to: [number, number];
  outAt: number;
  /** When it lands home with its reply (Infinity for the lost one). */
  homeAt: number;
  /** A hero answering: this raven carries its token home. */
  token: boolean;
}

export interface FlightPlan {
  ravens: Raven[];
  /** The pulls in the order their replies land (the indices of the draw). */
  order: number[];
  /** The lost outrider's line and when it is told, or null. */
  lost: { land: Area; line: string; at: number } | null;
  /** When the last reply has landed and rested: the answers' reveals start (or the draw ends). */
  doneAt: number;
}

/** A small, steady hash (FNV-1a) of a string. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/** Whether a draw tells of a lost raven, and over which land: a draw of ten, about one in three, by a hash of what it drew and how many
 *  draws came before (`salt`: the save's pull count), never `Math.random`. Flavour only (the owner's call): the outrider is a raven more
 *  than the draw's, and every pull's reply still comes home, so the draw pays exactly as it did. */
export function lostOf(got: readonly Pick<Pull, 'kind'>[], salt: number): Area | null {
  if (got.length < 10) return null;
  const h = hash(`${got.map((p) => p.kind).join(',')}#${salt}`);
  if (h % 3 !== 0) return null;
  const kind = got[(h >>> 8) % got.length].kind;
  return HERO_LETTERS[kind]?.land ?? null;
}

/** The flight of a draw: each raven's land and times, the order the replies land in, the lost outrider. `lost` from `lostOf`. */
export function flightPlan(got: readonly Pick<Pull, 'kind' | 'isNew'>[], lost: Area | null, reduced = false): FlightPlan {
  const o = drawOrder(got);
  const order = [...o.cards, ...o.heroes];
  const n = got.length;
  if (reduced) {
    const ravens = got.map((p, idx) => ({ idx, kind: p.kind, to: heroRegion(p.kind), outAt: 0, homeAt: CALM_AT, token: p.isNew }));
    return { ravens, order, lost: lost ? { land: lost, line: lostRavenLine(lost), at: CALM_AT } : null, doneAt: CALM_AT + REST_MS };
  }
  const outs = n + (lost ? 1 : 0);
  const backFrom = SEAL_MS + (outs - 1) * OUT_GAP + OUT_MS + OVER_MS;
  const homeOf = new Map(order.map((idx, j) => [idx, backFrom + j * BACK_GAP + BACK_MS]));
  const ravens: Raven[] = got.map((p, idx) => ({ idx, kind: p.kind, to: heroRegion(p.kind), outAt: SEAL_MS + idx * OUT_GAP, homeAt: homeOf.get(idx)!, token: p.isNew }));
  const last = backFrom + (n - 1) * BACK_GAP + BACK_MS;
  let lostAt: FlightPlan['lost'] = null;
  if (lost) {
    ravens.push({ idx: -1, kind: '', to: regionAt(lost), outAt: SEAL_MS + n * OUT_GAP, homeAt: Infinity, token: false });
    // (told among the replies, as the ravens home are half in)
    lostAt = { land: lost, line: lostRavenLine(lost), at: backFrom + Math.floor(n / 2) * BACK_GAP + BACK_MS - BACK_GAP / 2 };
  }
  return { ravens, order, lost: lostAt, doneAt: last + REST_MS };
}

/** The replies landed by `t` (ms since the seal), in the order they landed. */
export const landedBy = (plan: FlightPlan, t: number): number[] =>
  plan.order.filter((idx) => plan.ravens.find((r) => r.idx === idx)!.homeAt <= t);

/** How far the lost outrider gets before it is gone (a share of its way out). */
export const LOST_AT = 0.62;

/** Where a raven is at `t` (ms since the seal): on the map (world px), its heading and whether it faces left, how much it shows; null
 *  when it is not in the air (before it leaves, at its land between flights, and home). A raven flies a curved path, out on one side
 *  and home on the other. */
export function ravenAt(r: Raven, t: number): { x: number; y: number; rot: number; flip: boolean; alpha: number } | null {
  const keep: [number, number] = [KEEP_AT[0], KEEP_AT[1]];
  const outEnd = r.outAt + OUT_MS;
  if (t < r.outAt) return null;
  if (t < outEnd) {
    const k = ease((t - r.outAt) / OUT_MS);
    if (r.idx < 0 && k > LOST_AT) return null;
    const p = arc(keep, r.to, k, 1);
    // (the lost one fades out as it nears where it is lost)
    const alpha = r.idx < 0 ? Math.max(0, 1 - Math.max(0, k - LOST_AT + 0.2) / 0.2) : 1;
    return { ...p, alpha };
  }
  const backAt = r.homeAt - BACK_MS;
  if (t < backAt || t >= r.homeAt) return null;
  const k = ease((t - backAt) / BACK_MS);
  return { ...arc(r.to, keep, k, 1), alpha: 1 };
}

const ease = (k: number): number => {
  const c = Math.max(0, Math.min(1, k));
  return c < 0.5 ? 2 * c * c : 1 - (2 - 2 * c) ** 2 / 2;
};

/** A point `k` of the way along a curve from `a` to `b` (bowed to the right of the way, a share of its length), with its heading. */
function arc(a: readonly [number, number], b: readonly [number, number], k: number, side: 1 | -1): { x: number; y: number; rot: number; flip: boolean } {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const bow = 0.22 * side;
  const c = [a[0] + dx / 2 - dy * bow, a[1] + dy / 2 + dx * bow];
  const u = 1 - k;
  const x = u * u * a[0] + 2 * u * k * c[0] + k * k * b[0];
  const y = u * u * a[1] + 2 * u * k * c[1] + k * k * b[1];
  const tx = 2 * u * (c[0] - a[0]) + 2 * k * (b[0] - c[0]);
  const ty = 2 * u * (c[1] - a[1]) + 2 * k * (b[1] - c[1]);
  const flip = tx < 0;
  // (a raven drawn facing right; flying left it is mirrored, and tilted by the heading either way, never upside down)
  const deg = (Math.atan2(ty, tx) * 180) / Math.PI;
  const rot = flip ? (deg > 0 ? deg - 180 : deg + 180) : deg;
  return { x, y, rot: Math.max(-40, Math.min(40, rot)), flip };
}

/** The map laid in a box `w` x `h` (css px): the scale and the screen place of a point of the map's world. The keep is in the middle,
 *  and every land's region inside the box with a margin, as large as that allows. */
export function mapFit(w: number, h: number, margin = 22): { s: number; at: (p: readonly [number, number]) => [number, number]; rect: { x: number; y: number; w: number; h: number } } {
  let dx = 1;
  let dy = 1;
  for (const land of Object.keys(REGION_ON_MAP) as Area[]) {
    const [x, y] = regionAt(land);
    dx = Math.max(dx, Math.abs(x - KEEP_AT[0]));
    dy = Math.max(dy, Math.abs(y - KEEP_AT[1]));
  }
  const s = Math.max(0.05, Math.min((w / 2 - margin) / dx, (h / 2 - margin) / dy));
  const at = (p: readonly [number, number]): [number, number] => [w / 2 + (p[0] - KEEP_AT[0]) * s, h / 2 + (p[1] - KEEP_AT[1]) * s];
  const [x, y] = at([MAP.x, MAP.y]);
  return { s, at, rect: { x, y, w: MAP.w * s, h: MAP.h * s } };
}

/** RAVENS 2c: how much larger than its place over the reports the map is drawn through the seal and the flight, in a stage `w` x `h`:
 *  the whole parchment as large as the stage lets it be, every edge in view (`smallS`: the map's scale over the reports, `mapFit`'s).
 *  Never smaller than its place; 1 with motion reduced, where the replies are in at once. */
export function bigScale(w: number, h: number, smallS: number, reduced = false): number {
  if (reduced || smallS <= 0) return 1;
  return Math.max(1, Math.min(w / MAP.w, h / MAP.h) / smallS);
}

/** A hero's report so far in a draw: its pulls landed, what they gave, and its reply. Several pulls of one hero make one report. */
export interface Report {
  kind: string;
  ravens: number;
  pleas: number;
  oaths: number;
  crowns: number;
  /** Its pleas after its last pull landed, of those needed (pleas only). */
  have?: number;
  need?: number;
  answers: boolean;
  lucky: boolean;
  /** The reply's stage and line (a hero not yet owned or answering; none for a renewed oath). */
  stage?: LetterStage;
  line?: string;
}

/** The reports for the pulls landed (in their landing order), a report a hero, in the order each hero's first raven landed. */
export function reportsOf(got: readonly Pull[], landed: readonly number[]): Report[] {
  const by = new Map<string, Report>();
  for (const idx of landed) {
    const p = got[idx];
    const r = by.get(p.kind) ?? { kind: p.kind, ravens: 0, pleas: 0, oaths: 0, crowns: 0, answers: false, lucky: false };
    r.ravens++;
    r.pleas += p.unlock ?? 0;
    r.oaths += p.isNew ? 0 : p.shards;
    r.crowns += p.crowns ?? 0;
    r.lucky ||= !!p.lucky;
    if (p.isNew) r.answers = true;
    if (p.unlock && p.need) {
      r.have = p.have;
      r.need = p.need;
    }
    // (a plea landed is never ignored: with one in, the reply is at least "read". The ignored line is for a hero's card before any)
    r.stage = r.answers ? 'coming' : r.need ? letterStage(r.have ?? 0, r.need) : undefined;
    r.line = r.stage ? letterOf(p.kind, r.stage) : undefined;
    by.set(p.kind, r);
  }
  return [...by.values()];
}
