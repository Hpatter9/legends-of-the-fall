// RUNE-FLOAT (docs/notes/rune-float.md): the run's runes float over the bench bar instead of sitting on a rune bench of their own. Pure rules
// the page and the tests share: each kind's ghost-flame colour, where a rune's stones stand (one stone a level, a small cluster turning
// together), where each rune sits over the bar, how the runes a hero wears circle it, which colour lights its feet, what a drop of a held
// rune does, and the words of its preview. No DOM, no Pixi. The rules of runes themselves are `sim/runes.ts`, untouched.

import { SOCKETS, areTwins, canMerge, runeTargets, runeText, slotsOf, whereRune, RUNE_NAMES, type Rune, type RuneKind, type RuneState } from './sim/runes';
import { heroName } from './sim/heroNames';

/** Each kind's ghost-flame colour (the Blender strips are rendered in these: `tools/blender-fx/runes/runes.py` `KINDS`): six hues round the
 *  wheel. */
export const RUNE_FLAME: Readonly<Record<RuneKind, string>> = {
  ember: '#ff5420',
  hawk: '#ffb814',
  gale: '#73ff33',
  bulwark: '#29ebc7',
  wellspring: '#3899ff',
  arcana: '#8c47ff',
};

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
/** "Ember II". */
export const shortRune = (r: Pick<Rune, 'kind' | 'lv'>): string => `${RUNE_NAMES[r.kind]} ${ROMAN[r.lv]}`;

// ---- the stones ----

/** The spin: frames in a kind's strip and ms a frame (a turn in under two seconds). A rune's stones start at different frames so a cluster
 *  does not turn in step like one stone. */
export const SPIN_FRAMES = 16;
export const SPIN_MS = 110;
/** A cluster's turn about its middle: one turn in this many ms. */
export const CLUSTER_TURN_MS = 7000;

/** The spin's frame at `ms`, offset by `phase` frames; reduced motion holds the face-on frame. */
export function spinFrame(ms: number, phase: number, still: boolean, frames = SPIN_FRAMES, msPer = SPIN_MS): number {
  if (still) return 0;
  return (((Math.floor(ms / msPer) + phase) % frames) + frames) % frames;
}

/** One stone of a rune: its offset from the rune's middle (as a share of the rune's size: x across, y down), its size (a share of the
 *  rune's), how bright (the stones at the back of a turning cluster dimmer), whether it stands in front, and its spin phase. */
export interface Stone {
  x: number;
  y: number;
  s: number;
  a: number;
  front: boolean;
  phase: number;
}

/** A stone's size by the rune's level: one stone alone fills the rune's room; a cluster's are smaller, so five still fit. */
export const STONE_SIZE: readonly number[] = [0, 0.9, 0.6, 0.55, 0.52, 0.5];
/** The radius of a cluster's ring (a share of the rune's size), and how flat it is seen (the ring is seen from a little above). */
export const CLUSTER_R: readonly number[] = [0, 0, 0.2, 0.22, 0.24, 0.25];
export const CLUSTER_FLAT = 0.5;

/** The stones of a rune of level `lv` (one a level: a glance tells the level), turned `turn` radians about its middle: on a small ring seen
 *  from a little above, the ones at the back smaller and dimmer. Level I is one stone, still in the middle. */
export function clusterStones(lv: number, turn: number): Stone[] {
  const n = Math.max(1, Math.min(5, Math.floor(lv)));
  if (n === 1) return [{ x: 0, y: 0, s: STONE_SIZE[1], a: 1, front: true, phase: 0 }];
  const r = CLUSTER_R[n];
  const out: Stone[] = [];
  for (let j = 0; j < n; j++) {
    const ang = turn + (j / n) * Math.PI * 2;
    const depth = Math.sin(ang);
    out.push({ x: Math.cos(ang) * r, y: depth * r * CLUSTER_FLAT, s: STONE_SIZE[n] * (0.9 + 0.1 * depth), a: 0.78 + 0.22 * depth, front: depth >= 0, phase: (j * 5) % SPIN_FRAMES });
  }
  // (back to front, so the front stones are drawn over)
  return out.sort((p, q) => p.y - q.y);
}

/** The cluster's turn at `ms` (reduced motion holds it still, the stones evenly spread). */
export const clusterTurn = (ms: number, still: boolean): number => (still ? -Math.PI / 2 : (ms / CLUSTER_TURN_MS) * Math.PI * 2 - Math.PI / 2);

// ---- over the bar ----

/** A rune's slot over the bar (px, square): its touch target, never under the 44 px tap floor, and the whole of it (a cluster's stones stay
 *  inside it: `clusterStones`). The gap between two slots, and a row's height. */
export const FLOAT_SIZE = 44;
export const FLOAT_GAP = 3;
export const BAND_H = 48;
/** The least room a slot is given: the tap floor (the director's: every rune's touch target 44 px). */
export const FLOAT_MIN = 44;

/** Where each of `n` runes sits over the bar, `width` px wide: each its own slot of `FLOAT_SIZE`, a clear gap between, laid from the left in
 *  the bag's order; when a row will not hold them all (a full bag at 360 wide beside the medallions) they go on in a second row rather than
 *  overlap. The slots' middles (px from the band's left and top), the slot's size and the rows. */
export function bandSlots(n: number, width: number): { x: number[]; y: number[]; size: number; rows: number } {
  const size = FLOAT_SIZE;
  if (n <= 0) return { x: [], y: [], size, rows: 0 };
  const cols = Math.max(1, Math.floor((width + FLOAT_GAP) / (size + FLOAT_GAP)));
  const rows = Math.ceil(n / cols);
  const x = Array.from({ length: n }, (_, i) => size / 2 + (i % cols) * (size + FLOAT_GAP));
  const y = Array.from({ length: n }, (_, i) => BAND_H / 2 + Math.floor(i / cols) * BAND_H);
  return { x, y, size, rows };
}

/** The band shows in a run with runes, on the deploy screen while the player places (not on an auto-replay). */
export const bandShown = (hasRunes: boolean, deploy: boolean, auto: boolean): boolean => hasRunes && deploy && !auto;

/** The runes that arrived since the band was last drawn (the ids not seen before, in the bag): each flies in from the wave card. The first
 *  draw of a run (`seen` null) brings none in. */
export function arrivals(seen: ReadonlySet<number> | null, bag: readonly Rune[]): number[] {
  if (!seen) return [];
  return bag.filter((r) => !seen.has(r.id)).map((r) => r.id);
}
/** RUNE-FLOAT, the drop's show (the owner's ask): the rune pops out of the body of the foe whose fall gave it, hangs there glowing, then floats
 *  up and fades; at the next deploy it rises from the bottom of the screen to its place over the bar. Looks only, never waited on: the
 *  wave's end goes on under it (FREEZE-FIX). The beats (ms): the pop, the hang, the float up. Reduced motion: a short fade in and out. */
export const POP_MS = 320;
export const HANG_MS = 1000;
export const RISE_MS = 800;
export const POP_FADE_MS = 200;
/** How far the rune floats up as it fades (px). */
export const RISE_PX = 110;
/** The show's whole length, with or without motion. */
export const popLength = (still: boolean): number => (still ? POP_FADE_MS * 2 + HANG_MS : POP_MS + HANG_MS + RISE_MS);
/** Where in the show a time is: its offset up (px), its size (a share) and how solid. */
export function popAt(ms: number, still: boolean): { dy: number; s: number; a: number } {
  if (ms < 0) return { dy: 0, s: 0, a: 0 };
  if (still) {
    const a = ms < POP_FADE_MS ? ms / POP_FADE_MS : ms < POP_FADE_MS + HANG_MS ? 1 : Math.max(0, 1 - (ms - POP_FADE_MS - HANG_MS) / POP_FADE_MS);
    return { dy: 0, s: 1, a };
  }
  if (ms < POP_MS) {
    const p = ms / POP_MS;
    // (out of the body with a swell past its size, settling)
    return { dy: -24 * p, s: p < 0.7 ? (p / 0.7) * 1.3 : 1.3 - ((p - 0.7) / 0.3) * 0.3, a: Math.min(1, p * 2) };
  }
  if (ms < POP_MS + HANG_MS) {
    // (hanging, a gentle bob)
    const h = (ms - POP_MS) / HANG_MS;
    return { dy: -24 - Math.sin(h * Math.PI * 2) * 3, s: 1, a: 1 };
  }
  const r = Math.min(1, (ms - POP_MS - HANG_MS) / RISE_MS);
  return { dy: -24 - RISE_PX * (r * r * (3 - 2 * r)), s: 1 - 0.2 * r, a: 1 - r };
}

/** RUNE-FLOAT 2: a dropped rune stays where it fell in the world until the next deploy calls it up to the row: out of the body with its
 *  swell, then hanging over the foe's tile, bobbing gently, for as long as it waits (it never rises and fades on its own any more).
 *  Reduced motion: it fades in and hangs still. */
export function dropHangAt(ms: number, still: boolean): { dy: number; s: number; a: number } {
  if (ms < 0) return { dy: 0, s: 0, a: 0 };
  if (still) return { dy: -24, s: 1, a: Math.min(1, ms / POP_FADE_MS) };
  if (ms < POP_MS) return popAt(ms, false);
  return { dy: -24 - Math.sin(((ms - POP_MS) / HANG_MS) * Math.PI * 2) * 3, s: 1, a: 1 };
}

/** The new runes a wave's settle put in the bag (the ids not there before it), the source foe's place their show starts from. */
export const droppedRunes = (before: ReadonlySet<number>, bag: readonly Rune[]): Rune[] => bag.filter((r) => !before.has(r.id));

/** RUNE-FLOOR: a rune a full bag broke hangs this long (ms) where it fell, then breaks into its gold over `BREAK_FADE_MS`. */
export const BREAK_AT_MS = 1600;
export const BREAK_FADE_MS = 700;
/** How much of a breaking rune is left at `ms` from its fall (1, then down to 0). */
export const breakFade = (ms: number): number => (ms < BREAK_AT_MS ? 1 : Math.max(0, 1 - (ms - BREAK_AT_MS) / BREAK_FADE_MS));

/** RUNE-FLOOR: every rune a wave dropped, each shown falling from the foe (`Run.dropped`): one the bag took rises to its slot, one merged
 *  into a twin rises to the rune it made (which keeps the twin's id), and one a full bag broke for gold hangs, then breaks into its gold
 *  (`breaks`). A run settled before RUNE-FLOOR has no list: the new runes in the bag, as before. */
export function dropsShown(dropped: readonly { id: number; kind: Rune['kind']; lv: number; to: 'bag' | 'merged' | 'broke'; into?: number }[] | undefined, before: ReadonlySet<number>, bag: readonly Rune[]): { rune: Rune; breaks: boolean }[] {
  if (!dropped) return droppedRunes(before, bag).map((rune) => ({ rune, breaks: false }));
  const inBag = new Map(bag.map((r) => [r.id, r]));
  return dropped.map((d) => {
    const id = d.to === 'merged' ? d.into! : d.id;
    const held = inBag.get(id);
    // (a rune a later drop pushed out of a full bag in the same settle breaks too)
    return held && d.to !== 'broke' ? { rune: held, breaks: false } : { rune: { id: d.id, kind: d.kind, lv: Math.max(1, Math.min(5, d.lv)) as Rune['lv'] }, breaks: true };
  });
}

/** The arrival's flight (ms): up from the bottom of the screen, a little arc, landing with a flash. */
export const ARRIVE_MS = 900;
/** Where an arriving rune is along its flight at share `p` (0 to 1): from `a` to `b` on an arc that rises `lift` px over the straight line,
 *  eased out, and its size (a share: it swells mid-flight, settles on landing). */
export function arrivePoint(a: { x: number; y: number }, b: { x: number; y: number }, p: number, lift = 60): { x: number; y: number; s: number } {
  const q = Math.max(0, Math.min(1, p));
  const e = 1 - (1 - q) ** 3;
  return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e - Math.sin(Math.PI * e) * lift, s: 1 + 0.5 * Math.sin(Math.PI * q) };
}

// ---- on a hero ----

/** The ring a hero's runes circle on (stage px at a hero's own scale: across, and how flat), how high over the feet, and one turn's ms. */
export const ORBIT_RX = 30;
export const ORBIT_RY = 10;
export const ORBIT_UP = 30;
export const ORBIT_MS = 6000;
/** A worn stone's size (stage px, a level I stone; a cluster's smaller as over the bar), and the gap along the ring between one rune's stones
 *  (radians): one rune's stones follow each other round in a short train. */
export const ORBIT_STONE = 30;
export const ORBIT_TRAIN = 0.5;

/** One stone circling a hero: which worn rune (index) it is of, its place from the hero's feet (stage px, y down), its size, how bright,
 *  whether it passes in front of the hero, and its spin phase. */
export interface OrbitStone {
  rune: number;
  x: number;
  y: number;
  s: number;
  a: number;
  front: boolean;
  phase: number;
}

/** The stones of a hero's worn runes (their levels, in the sockets' order) at `ms`: each rune its level's stones in a train, the runes
 *  spread evenly round the ring, the whole turning slowly. Reduced motion holds them where they are at the start. */
/** RUNE-FLOAT 2: the runes a hero wears spaced evenly round its orbit, 360/n degrees apart (radians, the first at 0). */
export const evenSlots = (n: number): number[] => Array.from({ length: n }, (_, i) => (i / Math.max(1, n)) * Math.PI * 2);
/** How quickly the others glide to their new spacing when a rune is added or taken off (ms to cover about 95% of the way). */
export const SLOT_GLIDE_MS = 500;
/** The orbit's places, eased: each worn rune (by id, in its order) from where it was (`prev`) towards its even place, by the shorter way
 *  round, over `SLOT_GLIDE_MS`; a rune new to the orbit starts at its own place; reduced motion goes straight there. */
export function glideSlots(prev: ReadonlyMap<number, number>, ids: readonly number[], dt: number, still: boolean): Map<number, number> {
  const target = evenSlots(ids.length);
  const k = still ? 1 : 1 - Math.exp((-3 * Math.max(0, dt)) / SLOT_GLIDE_MS);
  const out = new Map<number, number>();
  ids.forEach((id, i) => {
    const was = prev.get(id);
    if (was === undefined) return void out.set(id, target[i]);
    const tau = Math.PI * 2;
    // (the shorter way round)
    const d = ((((target[i] - was) % tau) + tau * 1.5) % tau) - Math.PI;
    const now = Math.abs(d) < 1e-4 ? target[i] : was + d * k;
    out.set(id, ((now % tau) + tau) % tau);
  });
  return out;
}

export function orbitStones(levels: readonly number[], ms: number, still: boolean, slots?: readonly number[]): OrbitStone[] {
  const n = levels.length;
  const turn = still ? 0 : (ms / ORBIT_MS) * Math.PI * 2;
  const out: OrbitStone[] = [];
  levels.forEach((lv, i) => {
    const k = Math.max(1, Math.min(5, Math.floor(lv)));
    for (let j = 0; j < k; j++) {
      const ang = turn + (slots?.[i] ?? (i / n) * Math.PI * 2) + (j - (k - 1) / 2) * ORBIT_TRAIN;
      const depth = Math.sin(ang);
      out.push({ rune: i, x: Math.cos(ang) * ORBIT_RX, y: -ORBIT_UP + depth * ORBIT_RY, s: ORBIT_STONE * STONE_SIZE[k] * (0.88 + 0.12 * depth), a: 0.82 + 0.18 * Math.max(0, depth), front: depth >= 0, phase: (i * 7 + j * 5) % SPIN_FRAMES });
    }
  });
  return out.sort((p, q) => p.y - q.y);
}

/** The colour a hero's feet are lit in: the ghost flame of its strongest rune (the first of the highest level), or none. */
export function feetColour(worn: readonly Rune[] | undefined): string | null {
  if (!worn?.length) return null;
  const best = worn.reduce((p, r) => (r.lv > p.lv ? r : p), worn[0]);
  return RUNE_FLAME[best.kind];
}

// ---- the finger ----

/** Why a rune cannot go on a hero, in the note's words (null when it can). */
export function socketBlock(state: RuneState, id: number, kind: string, kinds: readonly string[]): string | null {
  const at = whereRune(state, id);
  if (!at) return 'That rune is gone';
  if (!kinds.includes(kind)) return `${heroName(kind)} is not on the field`;
  if (at.kind === kind) return `${heroName(kind)} wears it already`;
  // (ONE-RUNE: a hero that carries one always takes another: the old one comes back)
  if (slotsOf(state) > 1 && (state.worn[kind]?.length ?? 0) >= SOCKETS) return `${heroName(kind)}'s three sockets are full: drag one of its runes off first`;
  return null;
}

/** The hero kinds that can take rune `id` now (lit while it is held). */
export function socketKinds(state: RuneState, id: number, kinds: readonly string[]): string[] {
  return runeTargets(state, id, kinds).heroes.filter((k) => !socketBlock(state, id, k, kinds));
}

/** Where a held rune was let go: over another rune (`rune`), over a hero (`kind`), over the band (`band`), or anywhere else. */
export interface DropAt {
  rune?: number;
  kind?: string;
  band?: boolean;
}
/** What a drop does: merge onto a rune, set on a hero, take off a hero into the bag, go home (nothing changes), or be refused with a word. */
export type DropDo = { do: 'merge'; onto: number } | { do: 'set'; kind: string } | { do: 'off' } | { do: 'home' } | { do: 'refuse'; why: string };

/** The drop of rune `id` at `to`. A rune over another merges when they can (one kind and level: RUNE-SAME-KIND), else is
 *  refused; over a hero it is set (or refused, saying why); a worn rune let go over the band comes off into the bag; anywhere else it
 *  floats back to where it was. */
export function dropOf(state: RuneState, id: number, to: DropAt, kinds: readonly string[]): DropDo {
  const at = whereRune(state, id);
  if (!at) return { do: 'home' };
  if (to.rune !== undefined && to.rune !== id) {
    const b = whereRune(state, to.rune)?.rune;
    if (b && canMerge(at.rune, b)) return { do: 'merge', onto: to.rune };
    return { do: 'refuse', why: b ? `${shortRune(at.rune)} and ${shortRune(b)} do not merge: only two runes of one colour and level do` : 'That rune is gone' };
  }
  if (to.kind) {
    if (at.kind === to.kind) return { do: 'home' };
    const why = socketBlock(state, id, to.kind, kinds);
    return why ? { do: 'refuse', why } : { do: 'set', kind: to.kind };
  }
  if (to.band && at.kind) return { do: 'off' };
  return { do: 'home' };
}

// ---- ONE-RUNE: tap a rune, then tap a hero (docs/notes/one-rune.md) ----

/** What a tap on rune `id` over the bar does, rune `held` chosen or none: choose it, put it back down (the chosen one again), or merge the
 *  chosen one into its twin. */
export function tapOf(state: RuneState, held: number | null, id: number): 'choose' | 'down' | 'merge' {
  if (held === id) return 'down';
  const a = held === null ? undefined : whereRune(state, held)?.rune;
  const b = whereRune(state, id)?.rune;
  return a && b && areTwins(a, b) ? 'merge' : 'choose';
}

/** The words shown while a rune is chosen: what it gives, and what to tap. */
export function chosenWords(state: RuneState, id: number): { head: string; line: string } | null {
  const r = whereRune(state, id)?.rune;
  if (!r) return null;
  const twin = state.bag.some((o) => areTwins(r, o));
  const some = Object.values(state.worn).some((l) => l.length > 0);
  return {
    head: `${shortRune(r)}: ${runeText(r)}`,
    line: twin ? 'Tap a hero to give it, or its match to merge' : some && slotsOf(state) === 1 ? 'Tap a hero. Its old rune comes back to you' : 'Tap a hero to give it',
  };
}

/** The mark over a hero while rune `id` is chosen: the rune it would give up (`old`), the level the two would make (`merge`), or free. */
export function giveMark(state: RuneState, id: number, kind: string): { old?: Rune; merge?: number } {
  const r = whereRune(state, id)?.rune;
  const worn = state.worn[kind] ?? [];
  if (slotsOf(state) > 1 || !worn[0]) return {};
  return r && areTwins(r, worn[0]) ? { old: worn[0], merge: worn[0].lv + 1 } : { old: worn[0] };
}

/** The hero a tap at (`x`, `y`) means while a rune is chosen: of those whose body is under the finger, the one whose middle is nearest (heroes
 *  set side by side stand over one another, and the one in front would take every tap). None there: null. */
export function heroTapped(x: number, y: number, heroes: readonly { kind: string; x: number; top: number; foot: number }[]): string | null {
  let best: { kind: string; d: number } | null = null;
  for (const h of heroes) {
    if (Math.abs(x - h.x) > TAP_HALF || y < h.top - 6 || y > h.foot + 12) continue;
    const d = Math.hypot(x - h.x, y - (h.top + h.foot) / 2);
    if (!best || d < best.d) best = { kind: h.kind, d };
  }
  return best?.kind ?? null;
}
/** Half the width a hero's body is given for that tap (px): a finger's 48. */
export const TAP_HALF = 24;

/** Where each hero's mark goes (its left and top): over its head, or at its feet or its side, wherever it covers least of the other heroes
 *  and no other mark, inside `lo` to `hi` down the screen and `w` across it. */
export function layMarks(heroes: readonly { x: number; top: number; foot: number; w: number; h: number }[], w: number, lo: number, hi: number): { left: number; top: number }[] {
  const GAP = 3;
  const BODY = 13;
  const over = (a: { l: number; t: number; r: number; b: number }, l: number, t: number, r: number, b: number) => Math.max(0, Math.min(a.r, r) - Math.max(a.l, l)) * Math.max(0, Math.min(a.b, b) - Math.max(a.t, t));
  const laid: { l: number; t: number; r: number; b: number }[] = [];
  return heroes.map((h, i) => {
    const mid = (h.top + h.foot) / 2 - h.h / 2;
    const over2 = h.top - 2 * (h.h + GAP);
    const side = BODY + GAP;
    const tries: [number, number][] = [
      [h.x - h.w / 2, h.top - h.h - GAP], [h.x - h.w / 2, h.foot + GAP], [h.x + side, mid], [h.x - side - h.w, mid],
      [h.x - h.w - GAP, h.top - h.h - GAP], [h.x + GAP, h.top - h.h - GAP], [h.x - h.w / 2, over2], [h.x - h.w / 2, h.foot + h.h + 2 * GAP],
    ];
    let best = { left: 0, top: 0, cost: Infinity };
    tries.forEach(([l0, t0], k) => {
      const l = Math.round(Math.max(4, Math.min(w - h.w - 4, l0)));
      const t = Math.round(Math.max(lo, Math.min(hi - h.h, t0)));
      const a = { l, t, r: l + h.w, b: t + h.h };
      let cost = k * 12;
      for (const m of laid) cost += 100 * over(a, m.l - GAP, m.t - GAP, m.r + GAP, m.b + GAP);
      heroes.forEach((o, j) => (cost += (j === i ? 1 : 3) * over(a, o.x - BODY, o.top, o.x + BODY, o.foot)));
      if (cost < best.cost) best = { left: l, top: t, cost };
    });
    laid.push({ l: best.left, t: best.top, r: best.left + h.w, b: best.top + h.h });
    return { left: best.left, top: best.top };
  });
}

/** What a rune given has done, in words, read from the runes as they were (`was`). */
export function gaveWords(was: RuneState, id: number, kind: string): string {
  const at = whereRune(was, id);
  if (!at) return '';
  const { old, merge } = giveMark(was, id, kind);
  if (merge) return `${heroName(kind)} now carries ${shortRune({ kind: at.rune.kind, lv: merge as Rune['lv'] })}`;
  const now = `${heroName(kind)} carries ${shortRune(at.rune)}`;
  if (!old) return now;
  return at.kind ? `${now}, and ${heroName(at.kind)} ${shortRune(old)}` : `${now}. ${shortRune(old)} is back with your runes`;
}

/** The words of a merge's preview while a held rune is snapped to another: what the two make (the kind of the one it lands on). */
export function runeMergePreview(onto: Pick<Rune, 'kind' | 'lv'>): string {
  return `Merge → ${shortRune({ kind: onto.kind, lv: Math.min(5, onto.lv + 1) as Rune['lv'] })}`;
}

/** Auto merge's count: the heroes' pairs and the runes' twins (both merged by its one tap). */
export const autoMergeCount = (heroPairs: number, runeMerges: number): number => heroPairs + runeMerges;

// ---- RUNE-FLOAT 2: the row over the board ----
// (the owner: the runes float outside the bottom menu, in a row hovering over the board's foot with no box behind them, and feel alive: a
// slow float, a slow turn, flames flickering round each in its colour, and now and then a drop of flame falling from the stone)

/** The row's stones turn slowly: their own sheet (`stones.webp`, rendered without flames) of `HOVER_SPIN_FRAMES` frames, one turn in about
 *  eight seconds. */
export const HOVER_SPIN_FRAMES = 56;
export const HOVER_SPIN_MS = 143;
/** The flames round each rune: their own looping sheet (`flames.webp`), a frame every `FLAME_MS`. */
export const FLAME_FRAMES = 16;
export const FLAME_MS = 70;

/** A small number from a rune's id and a salt, 0 to 1: each rune its own pace and phase. */
const hash01 = (id: number, salt: number): number => {
  const x = Math.sin(id * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** The float: each rune bobs gently up and down (px, up is negative) at its own pace (2.6 to 3.9 s) and phase, so they are never in step;
 *  reduced motion holds it still. */
export const BOB_PX = 3;
export function bobOf(ms: number, id: number, still: boolean): number {
  if (still) return 0;
  const period = 2600 + hash01(id, 1) * 1300;
  return -BOB_PX * Math.sin((ms / period) * Math.PI * 2 + hash01(id, 2) * Math.PI * 2);
}

/** The flame's frame at `ms`, each rune's own phase, and its frames changing at its own moments (so the row's runes never all change on one
 *  frame of the page); reduced motion holds one. */
export const flameFrame = (ms: number, id: number, still: boolean): number => (still ? 3 : (Math.floor((ms + hash01(id, 8) * FLAME_MS) / FLAME_MS) + Math.floor(hash01(id, 3) * FLAME_FRAMES)) % FLAME_FRAMES);

/** The flame's flicker: its size and brightness wavering a little, on two quick beats that never meet and each rune's own; reduced motion a
 *  still, soft flame. */
export function flickerOf(ms: number, id: number, still: boolean): { scale: number; alpha: number } {
  if (still) return { scale: 1, alpha: 0.8 };
  const p = hash01(id, 4) * 10;
  const w = Math.sin(ms / 83 + p) * 0.5 + Math.sin(ms / 131 + p * 1.7) * 0.35 + Math.sin(ms / 47 + p * 2.3) * 0.15;
  return { scale: 1 + 0.06 * w, alpha: 0.82 + 0.14 * w };
}

/** A drop of flame falling from a stone: its place under the rune's middle (px), its length (stretched as it falls) and how bright. */
export interface Drip {
  x: number;
  y: number;
  len: number;
  a: number;
}
/** Each rune lets a drop fall every 1.8 to 2.8 s (its own), each living `DRIP_MS`: never more than `DRIP_MAX` at once. */
export const DRIP_MS = 1100;
export const DRIP_MAX = 2;
export const DRIP_FALL = 34;
/** The drops of a rune at `ms` (none for reduced motion): a few at most, each falling from under the stone, quickening, stretching and
 *  fading out over the board below. */
export function dripsOf(ms: number, id: number, still: boolean): Drip[] {
  if (still) return [];
  const every = 1800 + hash01(id, 5) * 1000;
  const start = hash01(id, 6) * every;
  const out: Drip[] = [];
  const k1 = Math.floor((ms - start) / every);
  for (let k = k1; k > k1 - DRIP_MAX && out.length < DRIP_MAX; k--) {
    const t = (ms - start - k * every) / DRIP_MS;
    if (t < 0 || t >= 1) continue;
    const x = (hash01(id * 31 + k, 7) - 0.5) * 16;
    const f = t * t;
    out.push({ x, y: 10 + DRIP_FALL * f, len: 3 + 9 * t, a: Math.min(1, t * 8) * (1 - t) ** 1.3 });
  }
  return out;
}


// ---- RUNE-MERGE-FLARE: a merged rune flares, then settles ----
// (the owner: "when two runes merge, the new rune flares up to show it happened, then settles back to normal")

/** The flare's length: a burst to its peak and through it (`FLARE_PEAK_MS`), then an ease back to the rune's usual float, turn and flicker. */
export const FLARE_PEAK_MS = 400;
export const FLARE_MS = 1000;
/** A spark of the flare: where it is from the rune's middle (px) and how bright. */
export interface FlareSpark {
  x: number;
  y: number;
  a: number;
}
/** The flare of a rune merged `ms` ago to level `lv`, or null once it has settled: how much bigger it is (`scale`), how bright its flame
 *  (`glow`, 1 its usual), a ring of light rolling outward (radius px, and how bright), and a few sparks thrown out. A higher level flares a
 *  touch bigger. Reduced motion: one brief brighten, no growth, no ring, no sparks. */
export function flareOf(ms: number, lv: number, still: boolean): { scale: number; glow: number; ring: { r: number; a: number } | null; sparks: FlareSpark[] } | null {
  if (ms < 0 || ms >= (still ? 300 : FLARE_MS)) return null;
  if (still) return { scale: 1, glow: 1 + 0.4 * (1 - ms / 300), ring: null, sparks: [] };
  const big = 0.3 + 0.04 * Math.max(0, Math.min(5, lv) - 1);
  let up: number;
  if (ms < FLARE_PEAK_MS) {
    // (up quickly to the peak, held a little through the burst)
    const k = ms / FLARE_PEAK_MS;
    up = k < 0.35 ? 1 - (1 - k / 0.35) ** 3 : 1;
  } else {
    // (eased back over the rest)
    const k = (ms - FLARE_PEAK_MS) / (FLARE_MS - FLARE_PEAK_MS);
    up = 1 - k * k * (3 - 2 * k);
  }
  const rk = Math.min(1, ms / 520);
  const sk = Math.min(1, ms / 620);
  const sparks: FlareSpark[] = sk >= 1 ? [] : Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    const d = 8 + 34 * (1 - (1 - sk) ** 2);
    return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.75 - 10 * sk, a: 1 - sk };
  });
  return { scale: 1 + big * up, glow: 1 + 0.9 * up, ring: rk >= 1 ? null : { r: 14 + 34 * (1 - (1 - rk) ** 2), a: (1 - rk) * 0.9 }, sparks };
}

// ---- DROP-VIEW: a drop kept clear of the page's covers ----

/** A box on the screen (client px). */
export interface Box {
  l: number;
  t: number;
  r: number;
  b: number;
}
/** DROP-VIEW: a hanging drop's half size (its glow reaches about this far round its middle), and the gap it keeps from a cover. */
export const DROP_HALF = 30;
export const DROP_GAP = 6;

const hits = (x: number, y: number, hx: number, hy: number, c: Box): boolean => x + hx > c.l && x - hx < c.r && y + hy > c.t && y - hy < c.b;

/** DROP-VIEW (docs/notes/drop-view.md): where a hanging drop shows, its middle at (x, y): where it is, if no cover (the top bar, the wave's
 *  card, the panel) lies over it and it is on the screen; else the nearest spot clear of them all, found by stepping off each cover it
 *  meets (below, above, to either side) and keeping on the screen. The camera is left alone: only the drop moves, and back again once the
 *  cover has gone. `wide` is how far the drops of one fall reach either side of their middle (they stand side by side): the group is kept
 *  clear as one, so pushed to an edge they never pile on each other. Pure. */
export function clearSpot(x: number, y: number, covers: readonly Box[], w: number, h: number, wide = 0, half = DROP_HALF, gap = DROP_GAP): { x: number; y: number } {
  const hx = half + wide;
  const fit = (p: { x: number; y: number }) => ({ x: Math.max(hx + gap, Math.min(w - hx - gap, p.x)), y: Math.max(half + gap, Math.min(h - half - gap, p.y)) });
  const clear = (p: { x: number; y: number }) => covers.every((c) => !hits(p.x, p.y, hx, half, c));
  const start = fit({ x, y });
  if (clear(start)) return start;
  // (a few rounds: a spot off one cover may sit on another, the card under the bar)
  let ring = [start];
  for (let round = 0; round < 4; round++) {
    const next: { x: number; y: number }[] = [];
    for (const p of ring)
      for (const c of covers) {
        if (!hits(p.x, p.y, hx, half, c)) continue;
        next.push(fit({ x: p.x, y: c.b + half + gap }), fit({ x: p.x, y: c.t - half - gap }), fit({ x: c.l - hx - gap, y: p.y }), fit({ x: c.r + hx + gap, y: p.y }));
      }
    const ok = next.filter(clear).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    if (ok.length) return ok[0];
    ring = next;
  }
  return start;
}

/** DROP-VIEW: a drop's shown place eases towards its clear spot (a share of the way each frame by the time since the last), so a cover
 *  coming or going never makes it jump. */
export const easeTo = (from: number, to: number, ms: number, still: boolean): number => (still ? to : from + (to - from) * Math.min(1, ms / 140));
