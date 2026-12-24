// The aura a hero wears at combat tiers 2 and 3: a hero keeps its own colours, and its class trait (`traitsOf(kind)[1]`,
// not its origin) picks the aura's style. Combat tier 2 wears a light aura; combat tier 3 a
// bigger, brighter one with more parts.
//
// The art seam: this table names each step's parts (`ground`, `shell`, `rise`, `halo`, `orbit`, `motes`, `trail`...)
// and says where and how they sit; the frames of a part come only from the aura atlas, by the part's key
// (`<class>.<step>.<part>`, `auraKey`), through `auraArt.ts`. AURAS-BLENDER: the atlas is rendered in Blender, every
// class's parts in its own shapes and colours (`tools/blender-fx/auras/build.py`; `docs/notes/auras-blender.md`).
//
// Pure data and rules: no Pixi, no DOM.

import { traitsOf } from '../sim/traits';

/** Where a part sits round the hero.
 *  ground: flat under the feet; wrap: one behind the body's middle; rise: rings rising from the feet;
 *  halo: flat over the head; orbit: a few circling the body (dimmer behind it); motes: a few placed round the body,
 *  each on its own beat; trail: speed lines streaming back from the body. */
export type AuraPlace = 'ground' | 'wrap' | 'rise' | 'halo' | 'orbit' | 'motes' | 'trail';

export interface AuraPart {
  /** The part's name within its step (unique there): with the class and step, its key in the atlas. */
  role: string;
  /** Its key in the aura atlas (`auraKey`); set when the table is built. */
  key: string;
  place: AuraPlace;
  /** How many (orbit, motes, trail); 1 for the rest. */
  count?: number;
  /** Size, as a share of the hero's height (a frame is square). */
  size: number;
  alpha: number;
  /** Ms a frame shows. */
  frameMs: number;
  /** In front of the body (otherwise behind it). */
  front?: boolean;
  /** Added light (glows) rather than painted over. */
  add?: boolean;
  /** BATTLE-FX: drawn from the painted effects' sheet by this clip, not from the aura atlas (its `key` is then only its name). */
  brush?: 'auraFrenzy' | 'auraRally' | 'auraRegen' | 'auraSlow' | 'auraBanner' | 'auraHaste' | 'auraShield' | 'auraTrail';
  /** Dropped on battery saver. */
  extra?: boolean;
  /** A ground part drawn as a ring seen from above (squashed flat), rather than a ring already drawn flat. */
  ring?: boolean;
  /** Motes that stand on the ground (flames, smoke) rather than float round the body. */
  low?: boolean;
  /** Orbiting pieces turned along their path (arcs, blades). */
  turn?: boolean;
  /** A plain (white) strip's colour: a level's rings, a summon's ring, a higher grade's glow. */
  tint?: number;
}

export interface AuraStyle {
  /** The class trait it is for. */
  trait: string;
  /** A short name for the notes and the mock-up. */
  name: string;
  /** The aura's colour: the soft glow behind the body, and the rim round it. */
  colour: number;
  /** The parts of each step (index 1 and 2; 0 is none). */
  steps: readonly [readonly AuraPart[], readonly AuraPart[], readonly AuraPart[]];
}

/** A part's key in the aura atlas. */
export const auraKey = (trait: string, step: number, role: string): string => `${trait}.${step}.${role}`;

const p = (role: string, place: AuraPlace, size: number, alpha: number, more: Partial<AuraPart> = {}): AuraPart => ({ role, key: '', place, size, alpha, frameMs: 130, ...more });

/** AURAS-BLENDER: the parts every class wears, the same at heart for each. Step 1, the light aura: the ring on the ground under
 *  the feet, a faint shell behind the body and the wisps rising at its rim. Step 2, the strong one: a fuller ring, a shimmering shell behind the body (hollow
 *  where the body stands, and added light), more wisps and a few motes at the sides. None of it is in front of the body: the
 *  ring lies under the feet, the rest stands behind and shows round the edges (the owner's rule: an effect never hides a hero).
 *  What is light (the shell, the motes, a halo, what circles or streams) is added to what is behind it; the ring and the wisps
 *  are laid over it with their own soft edges, so they read on pale ground as well as dark. */
const light = (...own: AuraPart[]): AuraPart[] => [p('ground', 'ground', 1.15, 1), p('shell', 'wrap', 1.3, 0.65, { add: true }), p('rise', 'rise', 1.7, 1), ...own];
const strong = (low: boolean, ...own: AuraPart[]): AuraPart[] => [
  p('ground', 'ground', 1.35, 1),
  p('shell', 'wrap', 1.5, 1, { add: true }),
  p('rise', 'rise', 1.9, 1),
  ...own,
  p('motes', 'motes', 0.7, 1, { count: 3, extra: true, add: true, ...(low ? { low: true } : {}) }),
];

/** Every class trait's aura: its name, its colour and its own pieces beyond the shared ones. The frames are rendered in Blender,
 *  each class's in its own shapes (`tools/blender-fx/auras/build.py`, `RECIPES`): the Guardian's six-sided seal and shafts of
 *  light, the Beast's burning ring and tongues of flame, the Assassin's dark pool and smoke. */
const TABLE: Record<string, AuraStyle> = {
  guardian: { trait: 'guardian', name: 'Golden ward', colour: 0xffd24a, steps: [[], light(), strong(false)] },
  bulwark: { trait: 'bulwark', name: 'Bronze bastion', colour: 0xf0b860, steps: [[], light(), strong(false, p('ground2', 'ground', 1.7, 0.8, { add: true }))] },
  blade: { trait: 'blade', name: 'Crimson edge', colour: 0xe0304a, steps: [[], light(), strong(false, p('orbit', 'orbit', 0.42, 0.95, { count: 2, add: true, frameMs: 100, turn: true }))] },
  marksman: { trait: 'marksman', name: 'Wind wisps', colour: 0xdbe8f4, steps: [[], light(p('trail', 'trail', 0.6, 0.8, { count: 2, add: true })), strong(false, p('trail', 'trail', 0.7, 0.9, { count: 3, add: true }))] },
  gunner: { trait: 'gunner', name: 'Gunsmoke and sparks', colour: 0xf2d35a, steps: [[], light(), strong(false, p('sparks', 'rise', 1.8, 1, { extra: true, add: true }))] },
  caster: { trait: 'caster', name: 'Arcane seal and runes', colour: 0xb06cff, steps: [[], light(p('orbit', 'orbit', 0.3, 0.95, { count: 2, add: true })), strong(false, p('orbit', 'orbit', 0.34, 1, { count: 3, add: true }))] },
  arcanist: { trait: 'arcanist', name: 'Starlit sigil', colour: 0x7a86ff, steps: [[], light(), strong(false, p('halo', 'halo', 0.55, 0.95, { add: true }))] },
  support: { trait: 'support', name: 'Radiance and halo', colour: 0xfff0b8, steps: [[], light(p('halo', 'halo', 0.45, 0.9, { add: true })), strong(false, p('halo', 'halo', 0.55, 1, { add: true }))] },
  beast: { trait: 'beast', name: 'Feral flame', colour: 0xff6a2a, steps: [[], light(), strong(true, p('embers', 'rise', 1.8, 1, { extra: true, add: true }))] },
  assassin: { trait: 'assassin', name: 'Shadow smoke', colour: 0x6a46a8, steps: [[], light(), strong(true)] },
  trickster: { trait: 'trickster', name: 'Moonlit mist', colour: 0xc6d2ff, steps: [[], light(), strong(false, p('stars', 'rise', 1.8, 1, { extra: true, add: true }))] },
  warden: { trait: 'warden', name: 'Living green', colour: 0x6cd060, steps: [[], light(), strong(false, p('sparks', 'rise', 1.8, 1, { extra: true, add: true }))] },
  vanguard: { trait: 'vanguard', name: 'Heat of the charge', colour: 0xffa040, steps: [[], light(p('trail', 'trail', 0.6, 0.85, { count: 2, add: true })), strong(true, p('trail', 'trail', 0.7, 0.9, { count: 3, add: true }))] },
};

/** Every class trait's aura, each part given its atlas key. */
export const AURAS: Readonly<Record<string, AuraStyle>> = Object.fromEntries(
  Object.entries(TABLE).map(([id, a]) => [id, { ...a, steps: a.steps.map((parts, step) => parts.map((x) => ({ ...x, key: auraKey(id, step, x.role) }))) as unknown as AuraStyle['steps'] }]),
);

/** The class a hero's aura falls back to when its class has no aura (none today): the golden shield. */
export const FALLBACK_AURA = 'guardian';
/** A foe a cinematic shows awakened (the Orc Warlord rising) has no class: it wears the feral flame. */
export const FOE_AURA = 'beast';

/** A hero's aura style, by its class trait (a foe's: the feral flame). */
export function auraOf(kind: string): AuraStyle {
  const traits = traitsOf(kind);
  if (!traits.length) return AURAS[FOE_AURA];
  return AURAS[traits[1] ?? ''] ?? AURAS[FALLBACK_AURA];
}

/** The parts a hero wears at an awakened step (none below 1), without the extras on battery saver. */
export function auraParts(kind: string, step: number, saver = false): readonly AuraPart[] {
  const s = Math.max(0, Math.min(2, step));
  const parts = auraOf(kind).steps[s];
  return saver ? parts.filter((x) => !x.extra) : parts;
}

/** Every part's atlas key, in order (what an atlas must hold: the pack's today, a painted one later). */
export const AURA_KEYS: readonly string[] = Object.values(AURAS).flatMap((a) => a.steps.flatMap((s) => s.map((x) => x.key)));

/** AURAS-BLENDER, the plain strips: white in the atlas and given their colour here (`tint`). They took the place of ellipses and
 *  stars drawn in code: the rings a hero of a deep level stands in, the ring under a summon that says whose it is, and the glow and
 *  rising motes of a fighter of a higher combat grade that has no class aura (a summon). */
export const PLAIN_KEYS: readonly string[] = ['plain.ring1', 'plain.ring2', 'plain.ring3', 'plain.mark', 'plain.shell', 'plain.rise'];
const plain = (role: string, place: AuraPlace, size: number, alpha: number, tint: number, more: Partial<AuraPart> = {}): AuraPart => ({ ...p(role, place, size, alpha, more), key: `plain.${role}`, tint });

/** The rings a hero past a deep milestone stands in (`badgeOf`), `rings` hoops of the badge's colour, set wide of its class's own
 *  ring; with `halo`, a faint glow of that colour behind the body. */
export function levelParts(rings: number, halo: boolean, colour: number): AuraPart[] {
  if (rings <= 0) return [];
  return [plain(`ring${Math.min(3, rings)}`, 'ground', 1.55 + rings * 0.1, 0.9, colour), ...(halo ? [plain('shell', 'wrap', 1.2, 0.35, colour, { add: true })] : [])];
}

/** The ring under a summon, in its caller's colour. */
export const markParts = (colour: number): AuraPart[] => [plain('mark', 'ground', 0.95, 0.9, colour)];

/** A fighter of combat grade 2 and up with no class aura (a summon): a glow of the colour behind its body, and from grade 3 motes
 *  of it rising at its sides. Behind the body, as every aura is: the stars this replaced rose in front of it. */
export function gradeParts(grade: number, colour: number, saver = false): AuraPart[] {
  if (grade < 2) return [];
  return [plain('shell', 'wrap', 1.35, grade > 3 ? 0.8 : grade > 2 ? 0.65 : 0.5, colour, { add: true }), ...(grade > 2 && !saver ? [plain('rise', 'rise', 1.7, 1, colour, { add: true, extra: true })] : [])];
}

/** The colour of a raised guard's light: pale gold. */
export const GUARD_COLOUR = 0xf2e2a8;
/** A raised guard: two hoops of pale gold on the ground at the feet and a shell of that light behind the body, for as long as the
 *  guard is up. (It was one painted ring laid behind the body's middle.) */
export const guardParts = (): AuraPart[] => [plain('ring2', 'ground', 1.25, 0.95, GUARD_COLOUR), plain('shell', 'wrap', 1.45, 0.85, GUARD_COLOUR, { add: true })];

/** AURA-REFRESH (docs/notes/aura-refresh.md; the owner: "the haste aura needs to change ... any auras with that look need to change to
 *  something more like our other auras and effects"): the buffs a fighter wears, and the slow, as small auras at its feet, rendered in
 *  Blender with the class auras (`tools/blender-fx/auras/build.py`, the `status-<buff>` strips). They took the place of the wisps of
 *  smoke that circled a fighter (and passed in front of it) over a pool, of haste's gold dust and of a slow's ice puffs. Each is a ring
 *  on the ground smaller than a class aura's (so it sits inside it when both are on) and one rising piece behind the body, in its own
 *  colour and shape: haste's wind sweeping round the feet with speed lines streaming back, the shield's six-sided ward and its
 *  curved walls, the rally's triangle and low flames, the banner's square seal and shafts of gold, the frenzy's jagged star and ragged red
 *  flames, regen's beads and rising leaves, the slow's dial of twelve and ice at the feet. BATTLE-FX: what rises is painted (`brush`), in place
 *  of the rendered pieces, which were small frames stretched soft with their light added; the rings are the rendered ones. What turns fast is quick (haste), slow is slow. */
export type StatusAura = 'haste' | 'shield' | 'rally' | 'banner' | 'frenzy' | 'regen' | 'slow';

/** Each status aura's colour (the rendered strips' own; for the notes and the tests). */
export const STATUS_AURA_COLOUR: Readonly<Record<StatusAura, number>> = {
  haste: 0x2ccfff, shield: 0x7cc0ff, rally: 0xff7428, banner: 0xffd24a, frenzy: 0xff2440, regen: 0x58f080, slow: 0xc4dcff,
};

/** A status aura's ground ring, as a share of the fighter's height: under a class aura's light ring (1.15) and strong one (1.35). */
export const STATUS_GROUND = 1.08;
const sp = (k: StatusAura, role: string, place: AuraPlace, size: number, alpha: number, more: Partial<AuraPart> = {}): AuraPart => ({ ...p(role, place, size, alpha, more), key: `status-${k}.${role}` });
const ring = (k: StatusAura, frameMs: number): AuraPart => sp(k, 'ground', 'ground', STATUS_GROUND, 1, { frameMs });

/** Every status aura's parts. Nothing is in front of the body. */
export const STATUS_AURAS: Readonly<Record<StatusAura, readonly AuraPart[]>> = {
  haste: [ring('haste', 60), sp('haste', 'sweep', 'rise', 1.9, 1, { brush: 'auraHaste', frameMs: 55 }), sp('haste', 'trail', 'trail', 0.8, 1, { count: 2, brush: 'auraTrail', extra: true, frameMs: 60 })],
  shield: [ring('shield', 150), sp('shield', 'dome', 'wrap', 1.45, 0.9, { brush: 'auraShield', frameMs: 150 })],
  rally: [ring('rally', 110), sp('rally', 'flames', 'rise', 1.85, 1, { brush: 'auraRally', frameMs: 100 })],
  banner: [ring('banner', 140), sp('banner', 'rays', 'rise', 1.9, 1, { brush: 'auraBanner', frameMs: 120 })],
  frenzy: [ring('frenzy', 85), sp('frenzy', 'flames', 'rise', 1.9, 1, { brush: 'auraFrenzy', frameMs: 90 })],
  regen: [ring('regen', 160), sp('regen', 'leaves', 'rise', 1.9, 1, { brush: 'auraRegen', frameMs: 150 })],
  slow: [ring('slow', 280), sp('slow', 'frost', 'rise', 1.8, 1, { brush: 'auraSlow', frameMs: 260 })],
};

/** Every status aura's atlas keys (what the atlas must hold): the rings; what rises is painted. */
export const STATUS_AURA_KEYS: readonly string[] = Object.values(STATUS_AURAS).flatMap((parts) => parts.filter((x) => !x.brush).map((x) => x.key));

/** The parts a status aura is drawn with: all of them; without the extras on battery saver; for reduced motion only its ring, held
 *  still (the caller holds the frame). */
export function statusParts(k: StatusAura, saver = false, calm = false): readonly AuraPart[] {
  const parts = STATUS_AURAS[k];
  if (calm) return parts.filter((x) => x.place === 'ground');
  return saver ? parts.filter((x) => !x.extra) : parts;
}

/** How much smaller each further status aura on one fighter is drawn than the one before it, so their rings sit one inside the next. */
export const STATUS_NEST = 0.84;
