// EIDOLON-HORN (docs/notes/eidolon-horn.md): the War Horn's fan, which Eidolon answers. The owner: the horn chooses its Eidolon the way
// the king's spell fan chooses a spell (THUMB-HUD, `spellFanRules.ts`). A tap on the full horn holds the fight on the page's clock, dims
// the screen and glides the horn to the middle; the bound Eidolons burst out of it in a ring, each a node with its portrait, name and one
// line of what it does. A tap on a node calls it; a tap anywhere else, or on the horn, puts the fan away and the horn stays full.
//
// Pure: no Pixi, no DOM. Everything is in screen px (client px). `hornFan.ts` draws it; `eidolonCall.ts` opens it from the horn.

import { eidolons } from './sim/eidolons';

/** A node's box: the portrait over the name and the line. */
export const FAN_NODE = { w: 100, h: 112 };
/** The portrait's size in a node. */
export const PORTRAIT = 56;
/** The horn's size at the fan's middle (a little larger than in its corner). */
export const FAN_HORN = 76;
/** The ring's radius, horn's centre to a node's centre: six nodes keep clear of each other at 360 px wide. */
export const RING_R = 132;
/** How far from the screen's edges a node keeps. */
export const EDGE = 4;

/** How long the horn takes to glide to the middle, each node's delay into the burst, a pick's flare before the fan closes, and the
 *  close (ms). */
export const GLIDE_MS = 260;
export const BURST_STEP_MS = 45;
export const FLARE_MS = 420;
export const CLOSE_MS = 200;
/** How long after the fan opens its nodes' sheets begin to be fetched and decoded: once the burst has played. */
export const WARM_AFTER_MS = 520;
/** EIDOLON-HORN: how long a pick waits behind the horn's flourish for its pictures to be decoded before the call goes ahead anyway. */
export const READY_WAIT_MS = 1500;

/** One line of what each Eidolon's call does, short enough for a node. The Eidolon builder keeps these with the calls' effects. */
export const NODE_LINES: Record<string, string> = {
  askel: 'Foes burn and are weakened',
  nivra: 'Freezes every foe',
  aurelan: 'Blinds foes; heals heroes half',
  voltara: 'Stuns foes, then slows them',
  gorm: 'Heroes guarded and shielded',
  vaelkhar: 'The hardest strike of all',
  duchess: 'Mends heroes, raises one',
};

/** A node's one line. */
export const nodeLine = (id: string): string => NODE_LINES[id] ?? '';

/** A node: the Eidolon, whether it is the one lit first (the default), and why it cannot answer now (unset: it can). */
export interface HornNode {
  id: string;
  on: boolean;
  why?: string;
}

/** The fan's nodes: every bound Eidolon in the game's order (`eidolons`), one alone still a fan of one. `chosen` is the one chosen at the
 *  camp (the default, lit first); `trialOf` the Eidolon whose own trial this fight is (it cannot answer against itself: greyed). When the
 *  chosen one cannot answer, the first that can is lit. `walking`: Duchess is on the field already (her Old Road walked again), so the horn cannot call her. */
export function fanNodes(bound: readonly string[], chosen?: string, trialOf?: string, walking = false): HornNode[] {
  const nodes: HornNode[] = eidolons().filter((e) => bound.includes(e.id)).map((e) => ({ id: e.id, on: false, ...(e.id === trialOf ? { why: 'This is its own trial' } : walking && e.id === 'duchess' ? { why: 'She is here already' } : {}) }));
  const lit = nodes.find((n) => n.id === chosen && !n.why) ?? nodes.find((n) => !n.why);
  if (lit) lit.on = true;
  return nodes;
}

/** The node the fan lights first and the one a pick falls back on: the default, or none when nothing can answer. */
export const defaultPick = (nodes: readonly HornNode[]): string | null => nodes.find((n) => n.on && !n.why)?.id ?? null;

/** Where the horn glides to: the middle of the screen, a little above, so the ring sits clear of the hero rows. */
export function glideTo(w: number, h: number): { x: number; y: number } {
  return { x: w / 2, y: Math.round(h * 0.44) };
}

/** Each node's centre in a ring of `n` round the horn at (cx, cy): evenly spaced from the top, clockwise (one alone straight up; two
 *  side by side), kept on a `w` x `h` screen. */
export function ringLayout(n: number, cx: number, cy: number, w: number, h: number): { x: number; y: number }[] {
  // (DUCHESS-EIDOLON: seven nodes do not clear each other on one ring at 360 px wide: one over the horn, three down each side)
  if (n === 7) {
    const dx = Math.min(RING_R, w / 2 - FAN_NODE.w / 2 - EDGE);
    const dy = FAN_NODE.h + EDGE;
    return [[0, -RING_R - 24], [dx, -dy], [dx, 0], [dx, dy], [-dx, dy], [-dx, 0], [-dx, -dy]].map(([x, y]) => ({ x: clamp(cx + x, FAN_NODE.w / 2 + EDGE, w - FAN_NODE.w / 2 - EDGE), y: clamp(cy + y, FAN_NODE.h / 2 + EDGE, h - FAN_NODE.h / 2 - EDGE) }));
  }
  const out: { x: number; y: number }[] = [];
  const start = n === 2 ? 0 : -90;
  for (let i = 0; i < n; i++) {
    const a = ((start + (360 / Math.max(1, n)) * i) * Math.PI) / 180;
    const x = cx + RING_R * Math.cos(a);
    const y = cy + RING_R * Math.sin(a);
    out.push({ x: clamp(x, FAN_NODE.w / 2 + EDGE, w - FAN_NODE.w / 2 - EDGE), y: clamp(y, FAN_NODE.h / 2 + EDGE, h - FAN_NODE.h / 2 - EDGE) });
  }
  return out;
}

/** Each node's delay into the burst (ms): one after another round the ring; none for reduced motion, where the fan simply appears. */
export const burstDelay = (i: number, reduced: boolean): number => (reduced ? 0 : GLIDE_MS * 0.6 + i * BURST_STEP_MS);

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
