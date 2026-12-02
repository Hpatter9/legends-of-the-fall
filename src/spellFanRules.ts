// THUMB-HUD (docs/notes/thumb-hud.md): the king's spell button low in the fight's corner and the fan of spell nodes that bursts out of it,
// kept free of Pixi and the DOM so a test can read it. The owner: "Reaching up across the screen to cast isn't a good method. Maybe it'll
// be a button to open spells, with the spells shooting off of it into their own spell nodes that you click on to cast from there, or tap
// and drag out." Everything is in screen px (client px), from the button's centre.

/** The button's width and height (a thumb target, a little larger than the War Horn's 56). */
export const BUTTON = 60;
/** A spell node's width and height. */
export const NODE = 50;
/** The least room between two nodes' edges along the arc. */
export const NODE_GAP = 8;
/** The arc's least radius (button centre to node centre), so the nodes clear the button however few there are. */
export const MIN_RADIUS = 100;
/** Where the arc starts and ends, in degrees (0 points right, 90 straight up), for a button in the bottom-left corner: from just past
 *  straight up round to a little above level, so the lowest node clears the Auto switch under it. Mirrored for a right-hand button. */
export const ARC_FROM = 92;
export const ARC_TO = 22;
/** How near a node's centre a finger counts as on it while dragging out (more than half a node: a finger, not a mouse). */
export const NODE_HIT = 34;
/** The box beside the button on the panel's edge, under the arc, where THUMB-HUD's Auto spells switch stood (KING-FIRST 6: the switch went
 *  with hand casting; `fanLayout` still keeps the nodes clear of it). */
export const AUTO_W = 40;
export const AUTO_H = 40;
/** How far from the screen's edges a node keeps. */
export const EDGE = 6;

/** A node's place: its centre, and the angle it sits at (degrees). */
export interface FanNode {
  x: number;
  y: number;
  angle: number;
}

/** The fan for `n` nodes round a button centred at (cx, cy) in a screen `w` x `h`: each node's centre on one arc, evenly spread from
 *  `ARC_FROM` to `ARC_TO` (a lone node sits half way), at the least radius at which neighbours keep `NODE_GAP` between them, and the Auto
 *  switch's box. `side` is the corner the button is in: `left` fans up and to the right, `right` up and to the left. Nodes are kept on the
 *  screen. */
export function fanLayout(n: number, cx: number, cy: number, w: number, h: number, side: 'left' | 'right' = 'left'): { nodes: FanNode[]; radius: number; auto: { x: number; y: number; w: number; h: number } } {
  const span = ARC_FROM - ARC_TO;
  const step = n > 1 ? span / (n - 1) : 0;
  // (the chord between two neighbours must hold a node and the gap: chord = 2 r sin(step / 2))
  const need = n > 1 ? (NODE + NODE_GAP) / (2 * Math.sin((step * Math.PI) / 360)) : 0;
  const radius = Math.max(MIN_RADIUS, need);
  const flip = side === 'right' ? -1 : 1;
  const half = NODE / 2;
  const nodes: FanNode[] = [];
  for (let i = 0; i < n; i++) {
    const angle = n > 1 ? ARC_FROM - step * i : (ARC_FROM + ARC_TO) / 2;
    const a = (angle * Math.PI) / 180;
    const x = cx + flip * radius * Math.cos(a);
    const y = cy - radius * Math.sin(a);
    nodes.push({ x: clamp(x, half + EDGE, w - half - EDGE), y: clamp(y, half + EDGE, h - half - EDGE), angle });
  }
  // (the switch sits beside the button, its foot level with the button's, along the panel's edge)
  const ax = side === 'right' ? cx - BUTTON / 2 - 6 - AUTO_W : cx + BUTTON / 2 + 6;
  const ay = cy + BUTTON / 2 - AUTO_H - 2;
  return { nodes, radius, auto: { x: ax, y: ay, w: AUTO_W, h: AUTO_H } };
}

/** The node a finger at (x, y) is on: the nearest whose centre is within `hit`, or -1. */
export function nodeUnder(nodes: readonly { x: number; y: number }[], x: number, y: number, hit = NODE_HIT): number {
  let best = -1;
  let near = hit;
  nodes.forEach((p, i) => {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d <= near) {
      near = d;
      best = i;
    }
  });
  return best;
}

/** Each node's delay into the burst (ms), the first out first; none for reduced motion, where the nodes simply appear. */
export function burstDelay(i: number, reduced: boolean): number {
  return reduced ? 0 : i * 40;
}

/** What a finger let go at the end of a press that began on the button does: `toggle` (a tap: the fan opens, or shuts if it was open),
 *  `arm` (let go on a node that wants a target: it is chosen and waits for a tap on the board), `cast` (let go on a node that needs no
 *  target, or on the board with a spell picked on the way: cast there), `cancel` (let go anywhere else with a spell picked: it is put
 *  back), or `keep` (moved, but nothing picked: the fan stays as it is). */
export type FanRelease = 'toggle' | 'arm' | 'cast' | 'cancel' | 'keep';

/** KING-FIRST 6 (the director's call): what a drag from the button picks as the finger passes over a node. Passing over a node only
 *  lights it; a spell over the whole field is never carried (it casts only when let go on its own node), so the spell carried to the board
 *  is the last node passed that wants a tile, or the one before. `node`: the spell under the finger (null: none, or one it cannot pay for). */
export function dragPick(picked: string | null, node: string | null, fieldWide: boolean): string | null {
  return node && !fieldWide ? node : picked;
}

export function fanRelease(o: { moved: boolean; overNode: boolean; nodeNeedsTarget: boolean; picked: boolean; overBoard: boolean }): FanRelease {
  if (!o.moved) return 'toggle';
  if (o.overNode) return o.nodeNeedsTarget ? 'arm' : 'cast';
  if (!o.picked) return 'keep';
  return o.overBoard ? 'cast' : 'cancel';
}

/** THUMB-HUD: the fight's pace while the fan is open or a spell waits for its tile: slower, so a spell can be aimed without the fight
 *  running off (the renderer's own clock only: the sim's rules and its ticks are untouched). KING-FIRST 6: a quarter, the owner-approved
 *  design's figure (THUMB-HUD had a half), now that every spell is cast by hand; Settings' "Pause while aiming" stops it instead. */
export const AIM_RATE = 0.25;
/** How long the pace takes to ease to its new rate (ms). */
export const AIM_EASE_MS = 220;

/** The pace a frame of `dt` ms later, easing from `now` toward the rate the fan asks for (`aiming`: open or a spell chosen; `pause`: the
 *  player's "Pause while aiming", the fight held still while aiming). */
export function aimRate(now: number, aiming: boolean, dt: number, pause = false): number {
  const want = aiming ? (pause ? 0 : AIM_RATE) : 1;
  const k = Math.min(1, Math.max(0, dt) / AIM_EASE_MS);
  const next = now + (want - now) * k;
  return Math.abs(next - want) < 0.01 ? want : next;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
