// KING-CASTS (docs/notes/king-casts.md; the owner: the kings' spells "all look the same, a laser streak from the king to the target"; they
// want them varied, so no two kings feel alike). How each spell leaves the king and reaches its target, looks only: the sim, its damage and
// its timing are untouched. Pure rules, so the tests can hold them: each spell's way of travelling, chosen by its school and, where the spell
// has an identity of its own (a wall, a shield, a pull, a summoning), by the spell (`CAST_LOOKS`); each ruler's flourish (its sigil on the
// disc, its gesture, its tint and its personal touch, `RULER_STYLE`); and where a piece is at a moment of its flight (`lobAt`, `weaveAt`,
// `swarmAt`, `fallFrom`...). `render/kingCast.ts` draws them from the painted pieces (`tools/battle-fx/paint.py`).

import type { SpellId } from './sim/spells';

/** The painted pieces (`src/art/fx/king-casts/elements.webp`, a row each, in this order), and the tall ones (`beams.webp`). */
export const PIECES = ['fireball', 'burst', 'shard', 'ring', 'vine', 'glint', 'wisp', 'flare', 'dome', 'vortex', 'spear', 'gust', 'orb'] as const;
export type Piece = (typeof PIECES)[number] | 'bolt' | 'pillar';
/** The pieces that loop (the rest play one life). */
export const LOOPS: ReadonlySet<Piece> = new Set<Piece>(['fireball', 'glint', 'wisp', 'vortex', 'spear', 'orb']);

/** How a spell travels. None of them is a straight streak of light from the hand:
 *  - `lob`: thrown on an arc, a trail behind it, bursting where it lands (a fireball);
 *  - `drop`: formed over the target, then dropped onto it (ice shards);
 *  - `sky`: struck down from the sky onto the target, the king only raising a hand (a forked bolt, a pillar of light);
 *  - `run`: racing out from the disc along the ground, bursting up under the target (vines);
 *  - `fall`: a small fall of glints streaking down at an angle (stars);
 *  - `swarm`: a swarm curling out from the king and closing on the target (soul wisps);
 *  - `fly`: thrown straight and fast (a spear, a shield, a dart);
 *  - `weave`: weaving its way there like a snake (a fang of light);
 *  - `sweep`: run along the spell's row or column, striking as it passes;
 *  - `wall`: risen out of the ground tile by tile across the spell's three tiles;
 *  - `ward`: a shell of light rising round each one it guards;
 *  - `swirl`: a whirl on the ground, drawing in;
 *  - `gust`: a gust blowing through;
 *  - `shout`: a ring rolling out from the disc, and a ring under each one it reaches. */
export type Way = 'lob' | 'drop' | 'sky' | 'run' | 'fall' | 'swarm' | 'fly' | 'weave' | 'sweep' | 'wall' | 'ward' | 'swirl' | 'gust' | 'shout';

/** The king's schools (`sim/schools.ts`: the ruler leading each), and each school's own colour (0xRRGGBB). */
export type School = 'steel' | 'fire' | 'sun' | 'ice' | 'storm' | 'thorns' | 'stars' | 'death';
export const SCHOOL_COLOUR: Record<School, number> = {
  steel: 0xdfe6ee,
  fire: 0xff8a2a,
  sun: 0xffd25a,
  ice: 0xa6e0ff,
  storm: 0x9fdcff,
  thorns: 0x86d860,
  stars: 0xcbb8ff,
  death: 0xa6f0b4,
};

/** A spell's look: how it travels (`way`), the piece that travels and the one that lands (`impact`, with its colour: a frost ring, a holy
 *  ring), how many (`n`: shards over a 3x3, bolts over the foes), where it goes (`to`: the tapped tile, or for a spell over the whole field
 *  the foes or the heroes it reaches, or the field round the king), its colour (`tint`, else its school's) and, for a sweep or a wall, the
 *  line it runs. */
export interface CastLook {
  school: School;
  way: Way;
  piece: Piece;
  impact: Piece;
  impactTint?: number;
  tint?: number;
  n: number;
  to: 'tile' | 'foes' | 'allies' | 'field';
  /** Bigger than the rest (a meteor, the grand spells). */
  big?: boolean;
}

const L = (school: School, way: Way, piece: Piece, impact: Piece, more: Partial<CastLook> = {}): CastLook => ({ school, way, piece, impact, n: 1, to: 'tile', ...more });

/** Every spell's look. A school's attacks travel its own way (fire lobbed, ice dropped, storm struck from the sky, thorns run along the ground,
 *  stars fallen, death swarming, steel thrown, the sun weaving and beaming); its heals come down as a pillar of light; a wall, a shield, a
 *  pull, a gust, a cry and a summoning each look like what they are. */
export const CAST_LOOKS: Record<SpellId, CastLook> = {
  // (Steel, the Iron Stag's: thrown, shields and cries)
  shieldBash: L('steel', 'fly', 'dome', 'flare'),
  shield: L('steel', 'ward', 'glint', 'dome'),
  rally: L('steel', 'shout', 'ring', 'ring', { to: 'allies', n: 5, impactTint: 0xffd27a }),
  spearThrow: L('steel', 'fly', 'spear', 'flare'),
  warcry: L('steel', 'shout', 'ring', 'ring', { to: 'allies', n: 5, impactTint: 0xff9a5a }),
  pikeWall: L('steel', 'wall', 'glint', 'spear'),
  bulwark: L('steel', 'ward', 'glint', 'dome', { to: 'allies', n: 5 }),
  quake: L('steel', 'shout', 'ring', 'burst', { to: 'foes', n: 5, impactTint: 0xc8a070, tint: 0xc8a070, big: true }),
  ironSkin: L('steel', 'ward', 'glint', 'dome', { to: 'allies', tint: 0xb8c4d4 }),
  unbroken: L('steel', 'shout', 'ring', 'dome', { to: 'allies', n: 5, impactTint: 0xffe08a, big: true }),
  // (Fire, the Ash Empress's and the Ember Sovereign's: lobbed on an arc, bursting)
  ember: L('fire', 'lob', 'fireball', 'burst'),
  hearthfire: L('fire', 'sky', 'pillar', 'ring', { tint: 0xffa860, impactTint: 0xffb070 }),
  meteor: L('fire', 'lob', 'fireball', 'burst', { big: true }),
  cinders: L('fire', 'lob', 'fireball', 'burst', { n: 4 }),
  firewall: L('fire', 'wall', 'fireball', 'burst'),
  flameLeap: L('fire', 'lob', 'fireball', 'burst', { big: true }),
  phoenix: L('fire', 'sky', 'pillar', 'burst', { tint: 0xff9a40 }),
  inferno: L('fire', 'lob', 'fireball', 'burst', { n: 3, big: true }),
  heatHaze: L('fire', 'ward', 'fireball', 'dome', { tint: 0xffb070 }),
  starfall: L('fire', 'lob', 'fireball', 'burst', { n: 5 }),
  // (Sun, the Sun Viper's: a mote weaving like a snake, beams and pillars of light)
  sunspark: L('sun', 'weave', 'glint', 'flare'),
  heal: L('sun', 'sky', 'pillar', 'ring', { tint: 0xfff0b0, impactTint: 0x9dff9a }),
  venom: L('sun', 'weave', 'glint', 'flare', { tint: 0xb8f060 }),
  viperStrike: L('sun', 'weave', 'glint', 'flare', { n: 2 }),
  lance: L('sun', 'sweep', 'pillar', 'flare'),
  cleanse: L('sun', 'sky', 'pillar', 'ring', { tint: 0xffffff }),
  radiance: L('sun', 'sky', 'pillar', 'ring', { to: 'allies', n: 5, impactTint: 0x9dff9a }),
  smite: L('sun', 'sky', 'bolt', 'flare', { tint: 0xfff0a0, big: true }),
  sunbeam: L('sun', 'sweep', 'pillar', 'flare'),
  dawn: L('sun', 'sky', 'pillar', 'ring', { to: 'allies', n: 5, big: true }),
  // (Ice, the Frost Witch's: shards formed over the target and dropped, a frost ring)
  iceShard: L('ice', 'drop', 'shard', 'ring'),
  frostArmour: L('ice', 'ward', 'shard', 'dome'),
  frost: L('ice', 'drop', 'shard', 'ring', { n: 3 }),
  hail: L('ice', 'drop', 'shard', 'ring', { n: 5 }),
  shatter: L('ice', 'drop', 'shard', 'flare', { n: 3 }),
  icewall: L('ice', 'wall', 'glint', 'shard'),
  mendingFrost: L('ice', 'sky', 'pillar', 'ring', { tint: 0xc8f0ff }),
  deepfreeze: L('ice', 'drop', 'shard', 'ring', { big: true }),
  glacier: L('ice', 'sweep', 'shard', 'ring'),
  absoluteZero: L('ice', 'drop', 'shard', 'ring', { to: 'foes', n: 6, big: true }),
  // (Storm, the Storm Corsair's: a forked bolt down from the sky, the king only raising a hand)
  spark: L('storm', 'sky', 'bolt', 'flare'),
  squall: L('storm', 'sky', 'pillar', 'ring', { tint: 0x8fd8ff }),
  chain: L('storm', 'sky', 'bolt', 'flare', { n: 3 }),
  staticShock: L('storm', 'sky', 'bolt', 'orb', { n: 3 }),
  thunderclap: L('storm', 'sky', 'bolt', 'ring', { to: 'foes', n: 5 }),
  gale: L('storm', 'gust', 'gust', 'gust'),
  seaSpray: L('storm', 'ward', 'orb', 'dome', { to: 'allies', n: 5, tint: 0x8fe8ff }),
  ballLightning: L('storm', 'sweep', 'orb', 'flare'),
  haste: L('storm', 'gust', 'gust', 'ring', { tint: 0xd8f4ff }),
  eyeOfStorm: L('storm', 'sky', 'bolt', 'ring', { to: 'foes', n: 6, big: true }),
  // (Thorns, the Rose Duchess's: vines racing out along the ground and bursting up under the target)
  thornDart: L('thorns', 'fly', 'spear', 'vine', { tint: 0x9ce070 }),
  rosewater: L('thorns', 'sky', 'pillar', 'ring', { tint: 0xffa0c0 }),
  hex: L('thorns', 'swirl', 'vortex', 'vortex', { tint: 0xd070ff }),
  briarLash: L('thorns', 'sweep', 'vine', 'vine'),
  poison: L('thorns', 'run', 'vine', 'vortex', { impactTint: 0x9cf060 }),
  snare: L('thorns', 'run', 'vine', 'vine', { n: 3 }),
  thornMantle: L('thorns', 'ward', 'vine', 'dome'),
  wilt: L('thorns', 'run', 'vine', 'vine'),
  charm: L('thorns', 'weave', 'glint', 'vortex', { tint: 0xff90c0 }),
  gardensDue: L('thorns', 'run', 'vine', 'vine', { to: 'foes', n: 5, big: true }),
  // (Stars, the Moon Oracle's and the Starlit Empress's: a fall of glints streaking down at an angle)
  moonbeam: L('stars', 'sky', 'pillar', 'flare', { tint: 0xd8ccff }),
  renewal: L('stars', 'sky', 'pillar', 'ring', { tint: 0xe0d4ff }),
  mirage: L('stars', 'swirl', 'glint', 'vortex', { n: 2 }),
  fallingStar: L('stars', 'fall', 'glint', 'flare', { n: 3 }),
  gravityWell: L('stars', 'swirl', 'vortex', 'vortex', { big: true }),
  blink: L('stars', 'fall', 'glint', 'flare'),
  foresight: L('stars', 'ward', 'glint', 'dome'),
  comet: L('stars', 'sweep', 'glint', 'flare', { big: true }),
  timeSlip: L('stars', 'shout', 'ring', 'ring', { to: 'allies', n: 5 }),
  eclipse: L('stars', 'swirl', 'vortex', 'vortex', { to: 'foes', n: 5, tint: 0x8060c0 }),
  // (Death, the Gilded Necromancer's: soul wisps curling out from the king and closing in)
  graveBolt: L('death', 'swarm', 'wisp', 'flare', { n: 3 }),
  drain: L('death', 'swarm', 'wisp', 'flare', { n: 4 }),
  bonewall: L('death', 'wall', 'wisp', 'shard', { impactTint: 0xf0e6cc }),
  boneSpear: L('death', 'sweep', 'shard', 'flare', { tint: 0xf0e6cc }),
  wolves: L('death', 'swirl', 'wisp', 'vortex', { n: 2 }),
  deathMark: L('death', 'swarm', 'wisp', 'flare', { n: 5 }),
  resurrect: L('death', 'sky', 'pillar', 'ring', { tint: 0xd8ffe0 }),
  corpseBurst: L('death', 'swarm', 'wisp', 'burst', { n: 4, impactTint: 0x9cf080 }),
  raisedead: L('death', 'swirl', 'wisp', 'vortex', { n: 2 }),
  armyOfDead: L('death', 'swirl', 'wisp', 'vortex', { n: 3, big: true }),
};

/** A ruler's own flourish on every cast: its sigil laid on its disc (a glyph of its own, `sigils.webp`), its gesture, how its casts are tinted
 *  (towards its colour), and its personal touch (`touch`: the specks its disc sheds, `trails.webp`, thrown off each cast and its landing). */
export type Gesture = 'raise' | 'thrust' | 'sweep';
export interface RulerStyle {
  gesture: Gesture;
  /** Its palette (0xRRGGBB): the sigil, the edge round what it casts, and the tint's pull. */
  colour: number;
  /** What its touch is, in words (the note's table). */
  touch: string;
}
export const RULER_STYLE: Record<string, RulerStyle> = {
  iron_stag: { gesture: 'thrust', colour: 0xffa040, touch: 'forge sparks' },
  ash_empress: { gesture: 'thrust', colour: 0xff5a30, touch: 'ash and cinders' },
  ember_sovereign: { gesture: 'sweep', colour: 0xff7a1f, touch: 'cinders' },
  sun_viper: { gesture: 'sweep', colour: 0xffc83a, touch: 'gold scales glinting' },
  frost_witch: { gesture: 'raise', colour: 0x9fd4ff, touch: 'snow' },
  storm_corsair: { gesture: 'thrust', colour: 0x65c9e8, touch: 'sea spray' },
  rose_duchess: { gesture: 'sweep', colour: 0xf5609a, touch: 'petals' },
  moon_oracle: { gesture: 'raise', colour: 0xc8b4ff, touch: 'a crescent glow' },
  starlit_empress: { gesture: 'raise', colour: 0x9fb4ff, touch: 'stardust' },
  gilded_necromancer: { gesture: 'sweep', colour: 0x80e038, touch: 'green wisps' },
};
export const styleOf = (ruler: string): RulerStyle => RULER_STYLE[ruler] ?? RULER_STYLE.iron_stag;

/** The sigils' order in `sigils.webp`. */
export const SIGIL_ORDER = ['iron_stag', 'sun_viper', 'frost_witch', 'ash_empress', 'rose_duchess', 'moon_oracle', 'storm_corsair', 'gilded_necromancer', 'ember_sovereign', 'starlit_empress'];
export const sigilOf = (ruler: string): number => Math.max(0, SIGIL_ORDER.indexOf(ruler));

const ch = (c: number, s: number) => (c >> s) & 255;
const rgb = (r: number, g: number, b: number) => (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
/** `a` mixed towards `b` by `k`. */
export const mix = (a: number, b: number, k: number): number => rgb(ch(a, 16) + (ch(b, 16) - ch(a, 16)) * k, ch(a, 8) + (ch(b, 8) - ch(a, 8)) * k, ch(a, 0) + (ch(b, 0) - ch(a, 0)) * k);

/** How far a cast's colour is pulled towards its ruler's: enough to tell two kings apart, never so far the school is lost. */
export const RULER_PULL = 0.3;
/** A cast's tints from a ruler: the piece's own (pieces painted in their colours, fire, ice and vines, are tinted only a little, towards white
 *  and the ruler: Frost Witch's fire is still fire), and its edge (a glow round what it casts in the ruler's own colour). */
export function castTints(look: CastLook, ruler: string): { piece: number; impact: number; edge: number } {
  const own = look.tint ?? SCHOOL_COLOUR[look.school];
  const r = styleOf(ruler).colour;
  const painted = (p: Piece) => p === 'fireball' || p === 'burst' || p === 'shard' || p === 'vine' || p === 'spear' || p === 'orb';
  const tintFor = (p: Piece, c: number) => (painted(p) ? mix(0xffffff, r, RULER_PULL * 0.6) : mix(c, r, RULER_PULL));
  return { piece: tintFor(look.piece, own), impact: tintFor(look.impact, look.impactTint ?? own), edge: r };
}

/** BATTLE-FX: the older spells whose own strike is drawn on the board (the ice and the bolt at once, the rocks out of the sky): the king's hand is
 *  all that is drawn of the sending, for a piece that flew there would land on top of it. */
export const STRUCK_AT_ONCE: ReadonlySet<SpellId> = new Set<SpellId>(['frost', 'chain', 'heal', 'meteor', 'starfall']);

/** Each way's timing (ms from the release): how long it travels before it lands (`go`), and how long its landing plays (`land`). */
export const WAY_MS: Record<Way, { go: number; land: number }> = {
  lob: { go: 420, land: 420 },
  drop: { go: 460, land: 420 },
  sky: { go: 160, land: 460 },
  run: { go: 380, land: 520 },
  fall: { go: 360, land: 380 },
  swarm: { go: 480, land: 380 },
  fly: { go: 220, land: 360 },
  weave: { go: 400, land: 360 },
  sweep: { go: 520, land: 400 },
  wall: { go: 260, land: 600 },
  ward: { go: 260, land: 600 },
  swirl: { go: 300, land: 700 },
  gust: { go: 340, land: 380 },
  shout: { go: 380, land: 460 },
};
/** A cast's whole life after its release, the longest landing done. */
export const castLife = (look: CastLook): number => WAY_MS[look.way].go + WAY_MS[look.way].land + (look.n - 1) * stagger(look.way) + 80;
/** Several pieces of one cast are not thrown at once: each this long after the one before. */
export const stagger = (way: Way): number => (way === 'sky' ? 90 : way === 'swarm' ? 40 : way === 'drop' || way === 'fall' ? 70 : way === 'wall' ? 110 : 60);

export interface Pt {
  x: number;
  y: number;
}
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 2;
export const easeIn = (x: number) => clamp01(x) ** 2;

/** A lobbed piece at `k` of its flight: on an arc whose height grows with the throw's length (at least `min` px, at most 90). */
export function lobAt(from: Pt, to: Pt, k: number, min = 40): Pt & { angle: number } {
  const k1 = clamp01(k);
  const h = Math.min(90, Math.max(min, Math.hypot(to.x - from.x, to.y - from.y) * 0.28));
  const x = lerp(from.x, to.x, k1);
  const y = lerp(from.y, to.y, k1) - 4 * h * k1 * (1 - k1);
  // (its heading, for the fireball's tail: the arc's slope)
  const dx = to.x - from.x;
  const dy = to.y - from.y - 4 * h * (1 - 2 * k1);
  return { x, y, angle: Math.atan2(dy, dx) };
}

/** A weaving piece at `k`: along the line, swaying from side to side across it (two and a half sways, narrowing as it closes in). */
export function weaveAt(from: Pt, to: Pt, k: number, amp = 18): Pt & { angle: number } {
  const k1 = clamp01(k);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const s = Math.sin(k1 * Math.PI * 5) * amp * (1 - k1);
  return { x: from.x + dx * k1 + nx * s, y: from.y + dy * k1 + ny * s, angle: Math.atan2(dy, dx) + Math.cos(k1 * Math.PI * 5) * 0.6 * (1 - k1) };
}

/** The `i`th wisp of a swarm at `k`: each curls out to its own side of the line first, then closes on the target (a quadratic curve
 *  through a point off to the side, alternating sides and growing wider). */
export function swarmAt(from: Pt, to: Pt, k: number, i: number): Pt & { angle: number } {
  const k1 = easeIn(k) * 0.4 + clamp01(k) * 0.6;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const side = i % 2 === 0 ? 1 : -1;
  const wide = (0.35 + 0.25 * Math.floor(i / 2)) * len * side;
  const c = { x: from.x + dx * 0.4 + (-dy / len) * wide, y: from.y + dy * 0.4 + (dx / len) * wide - 30 };
  const a = (1 - k1) * (1 - k1);
  const b = 2 * (1 - k1) * k1;
  const q = k1 * k1;
  const tx = 2 * (1 - k1) * (c.x - from.x) + 2 * k1 * (to.x - c.x);
  const ty = 2 * (1 - k1) * (c.y - from.y) + 2 * k1 * (to.y - c.y);
  return { x: a * from.x + b * c.x + q * to.x, y: a * from.y + b * c.y + q * to.y, angle: Math.atan2(ty, tx) };
}

/** Where a falling glint starts: up and to the side of its target, so it streaks down at an angle (from the king's side). */
export const fallFrom = (to: Pt, west: boolean, reach = 150): Pt => ({ x: to.x + (west ? 1 : -1) * reach * 0.55, y: to.y - reach });

/** Where a dropped shard hangs while it forms over its target, and where it is at `k` of its whole go (formed over the first part, then
 *  dropped, quickening). */
export const DROP_HANG = 70;
export const DROP_FORM = 0.55;
export function dropAt(to: Pt, k: number): { x: number; y: number; formed: number } {
  if (k < DROP_FORM) return { x: to.x, y: to.y - DROP_HANG, formed: k / DROP_FORM };
  const f = easeIn((k - DROP_FORM) / (1 - DROP_FORM));
  return { x: to.x, y: to.y - DROP_HANG * (1 - f), formed: 1 };
}

/** Points scattered round a target for a cast of `n` pieces over a 3x3 (the first on the target itself), a fixed spread so a cast is the same
 *  each time; `tile` is a tile's width on the screen. */
export function scatter(to: Pt, n: number, tile = 32): Pt[] {
  const ring = [[0, 0], [-0.8, -0.3], [0.8, 0.3], [0.3, -0.6], [-0.4, 0.6], [0.9, -0.5], [-0.9, 0.4]];
  return Array.from({ length: n }, (_, i) => ({ x: to.x + ring[i % ring.length][0] * tile, y: to.y + ring[i % ring.length][1] * tile * 0.5 }));
}

/** The hand's light through the wind-up (the share `p` of the cast, until `release`), by the ruler's gesture: raised overhead, drawn back and
 *  thrust at the target, or swept across from the far side. `west` the way the king faces; offsets from the hand's rest (world px). */
export function gestureAt(g: Gesture, p: number, release: number, west: boolean): { dx: number; dy: number; lean: number } {
  const s = west ? -1 : 1;
  const k = clamp01(p / release);
  const back = 1 - clamp01((p - release) / (1 - release));
  if (g === 'raise') return { dx: s * 4 * k, dy: -26 * easeOut(k) * back, lean: 0 };
  if (g === 'thrust') {
    // (drawn back, then thrust out at the release)
    const fwd = p < release ? -8 * easeIn(k) : 16 * back;
    return { dx: s * fwd, dy: -6 * k * back, lean: (p < release ? -0.04 * k : 0.07 * back) * s };
  }
  // (swept from the far side across to the near)
  const a = p < release ? -1 + 2 * easeOut(k) : 1;
  return { dx: s * 20 * a * (p < release ? 1 : back), dy: -14 * Math.sin(Math.PI * clamp01(k)) * back, lean: 0.05 * s * a * back };
}

/** The sigil on the disc through a cast: grown in over the wind-up, held, and gone after the cast has landed; reduced motion a steady glow
 *  while it lasts. `ms` since the cast; `life` the cast's whole life from its start. */
export function sigilAt(ms: number, life: number, still: boolean): { alpha: number; scale: number; turn: number } {
  if (ms < 0 || ms >= life) return { alpha: 0, scale: 1, turn: 0 };
  if (still) return { alpha: 0.7, scale: 1, turn: 0 };
  const inn = clamp01(ms / 220);
  const out = 1 - clamp01((ms - (life - 320)) / 320);
  return { alpha: 0.9 * inn * out, scale: 0.7 + 0.3 * easeOut(inn), turn: ms / 1400 };
}
