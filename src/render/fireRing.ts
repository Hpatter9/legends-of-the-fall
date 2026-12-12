// OVERLOOK-FIRE (docs/notes/overlook-fire.md): the party round the campfire in the middle of the Battle Overlook's ledge, in the
// scene's pixels (the painted overlook is stretched over the whole scene, so a share of the scene is a share of the picture). Where
// the fire stands, the ring of spots round it for one to five heroes (some behind the fire facing us, some at its sides facing in, the
// front ones with their backs to us), how big each is drawn by its depth, Duchess's patch of ground beside the ring, and the boxes the
// ring keeps clear of (the "Enemy below" plate, the Trial, Daily and Council buttons). Plain sums: no Pixi, no DOM.

/** Where the fire stands: across, the scene's middle; down, a share of the scene (on the ledge's flat rock, its back half). */
export const FIRE_AT = { x: 0.5, y: 0.755 };

/** The ring the heroes stand on: its half-width a share of the scene's width (held between `min` and `max` px) and its depth over
 *  its width (the ledge is seen from above at a slant, about as the fire's own ring of stones is, `campfire.py`'s TILT). */
export const RING = { share: 0.27, min: 88, max: 110, depth: 0.44 };

/** A hero's spot by its angle round the fire, in degrees: 0 is to the fire's right, 90 nearest us, -90 behind it. One to five
 *  heroes, the first (the party's leader) behind the fire facing us across it, a little to its left (the smoke leans off to the right,
 *  `camp.ts`); the front ones stand off the fire's middle, so it shows between them. */
export const RING_ANGLES: readonly (readonly number[])[] = [
  [],
  [-100],
  [-160, -20],
  [-100, 165, 15],
  [-140, -40, 125, 55],
  [-100, -158, -25, 125, 55],
];

/** A hero straight behind the fire stands this much further back than the ring (so the flame, about 53 px tall, reaches no higher
 *  than their knees and their face shows over it). */
export const BACK_ROOM = 1.4;

/** Drawn this much bigger at the front of the ring and smaller at its back (a share of the figure, at the ring's nearest and farthest). */
export const DEPTH_SIZE = 0.08;

export interface RingSpot {
  /** Its feet (scene px). */
  x: number;
  y: number;
  /** Which way it faces: towards the fire across (1: to the right). */
  face: 1 | -1;
  /** 'front' shows the hero's face (the sheet as it is), 'back' its back (its view from behind, where it has one). */
  view: 'front' | 'back';
  /** How big it is drawn, by its depth (1 at the ring's middle row). */
  scale: number;
  /** Its angle round the fire (degrees). */
  angle: number;
}

/** The fire's place on the ground (the middle of its ring of stones), scene px. */
export function fireAt(w: number, h: number): { x: number; y: number } {
  return { x: Math.round(w * FIRE_AT.x), y: Math.round(h * FIRE_AT.y) };
}

/** The ring's half-width and half-depth for a scene `w` across. */
export function ringSize(w: number): { rx: number; ry: number } {
  const rx = Math.round(Math.max(RING.min, Math.min(RING.max, w * RING.share)));
  return { rx, ry: Math.round(rx * RING.depth) };
}

/** The spots of `n` heroes round the fire (the party's order: the first is the leader's), for a scene `w` x `h`. */
export function ringSpots(n: number, w: number, h: number): RingSpot[] {
  const f = fireAt(w, h);
  const { rx, ry } = ringSize(w);
  const angles = RING_ANGLES[Math.max(0, Math.min(5, n))];
  return angles.map((angle, i) => {
    const r = (angle * Math.PI) / 180;
    const x = Math.round(f.x + rx * Math.cos(r));
    const near = Math.sin(r);
    // (the one straight behind the fire faces the way the leader's sheet does, to the right; the rest face in towards it)
    const face: 1 | -1 = Math.abs(x - f.x) < 4 ? (i % 2 ? -1 : 1) : x < f.x ? 1 : -1;
    const back = near < -0.8 ? BACK_ROOM : 1;
    return { x, y: Math.round(f.y + ry * near * back), face, view: near > 0.3 ? 'back' : 'front', scale: 1 + DEPTH_SIZE * near * back, angle };
  });
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A hero's box on the screen from its spot: about the figure's body (the heroes' figures are cut 46 px tall: `camp.ts`). */
export const HERO_BOX = { half: 15, tall: 50 };
export function heroBox(s: Pick<RingSpot, 'x' | 'y' | 'scale'>): Box {
  const half = HERO_BOX.half * s.scale;
  const tall = HERO_BOX.tall * s.scale;
  return { x: s.x - half, y: s.y - tall, w: half * 2, h: tall };
}

/** What the ring keeps clear of, in the scene's pixels: the army's plate low in the middle (`camp.ts` `layPlate`: never higher than
 *  the scene's foot less 120, about 64 tall, 10 over the foot, about 230 across), and the column of buttons at the right edge (the
 *  Daily, the Weekly Trial over it and the Dark Council over that, `overlookLayout` `places.daily`: 56 wide, 8 from the edge). */
export function keepClear(w: number, h: number): { plate: Box; buttons: Box } {
  return {
    plate: { x: w / 2 - 118, y: h - 80, w: 236, h: 80 },
    buttons: { x: w - 66, y: h - 12 - 3 * 56 - 2 * 14, w: 66, h: 3 * 56 + 2 * 14 + 12 },
  };
}

/** Duchess's patch: a strip on the left of the ledge, where the old fire was, between the war table's crates and the ring (her feet's
 *  line and its two ends). */
export function duchessGround(w: number, h: number): { y: number; min: number; max: number } {
  // (her feet above the earned chests' box, `overlookLayout` `stash`: 114 over the scene's foot)
  return { y: Math.min(Math.round(h * 0.795), h - 118), min: Math.round(w * 0.08), max: Math.round(w * 0.17) };
}

/** Two boxes overlap. */
export const overlaps = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** How the firelight falls on a hero at `spot` from the fire at `f`: which side of the body is lit (1: the right) and how strongly
 *  (a hero behind the fire faces it, lit full on; one in front shows us the dark side of its back, only an edge lit). */
export function litSide(spot: Pick<RingSpot, 'x' | 'y'>, f: { x: number; y: number }): { side: 1 | -1 | 0; power: number } {
  const dx = f.x - spot.x;
  const side: 1 | -1 | 0 = Math.abs(dx) < 4 ? 0 : dx > 0 ? 1 : -1;
  // (behind the fire: 1; level with it: 0.7; in front: 0.35)
  const power = spot.y < f.y - 4 ? 1 : spot.y > f.y + 4 ? 0.35 : 0.7;
  return { side, power };
}

/** A shadow's length on the ground, in the figure's heights (the fire is low, so the shadows are long). */
export const SHADOW_LONG = 1.9;

/** How much wider than the light itself the pool's size and the shadows' length swing with the flicker (the light swings about 22%
 *  either way; the pool and the shadows half again as much, so two moments are told apart on the ground). */
export const FLICK_REACH = 1.6;

/** The way a hero's shadow falls: straight away from the fire along the ground (a unit step on the screen), and how long it is (a share
 *  of the figure's height): longer the nearer the hero stands to the fire's low light, swaying a little as the flame stands taller and
 *  shorter (`flick` around 1: the light's flicker). */
export function shadowOf(spot: Pick<RingSpot, 'x' | 'y'>, f: { x: number; y: number }, flick = 1, sway = 0): { dx: number; dy: number; long: number } {
  let dx = spot.x - f.x;
  // (the ground is seen at a slant: a step back on it is shorter on the screen than a step across, so the shadow's own direction
  //  is found on the ground, turned by the sway, and squashed back)
  let dy = (spot.y - f.y) / RING.depth;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;
  const c = Math.cos(sway);
  const s = Math.sin(sway);
  const gx = dx * c - dy * s;
  const gy = dx * s + dy * c;
  const sx = gx;
  const sy = gy * RING.depth;
  const k = Math.hypot(sx, sy) || 1;
  // (as long on the ground as SHADOW_LONG figures, shorter on the screen as it falls back or forward; a flame standing taller throws a
  //  shorter shadow)
  return { dx: sx / k, dy: sy / k, long: SHADOW_LONG * k * (2 - flick) };
}
