// STATUS-FX: how each of the eleven ailments shows on a fighter (docs/notes/status-fx.md). Each ailment is a few named
// parts (`<ailment>.<part>`), placed round the body like the awakened auras' parts (`auraStyles.ts`): a ring or pool on
// the ground, a layer behind the body, one in front, a halo over the head, motes round it, a burst (the shatter), and
// the chip's icon over the head. A part's frames come only from the atlas (`statusArt.ts`: src/art/fx/status/atlas.png
// and atlas.json): the pack's strips today (tools/status-fx/status-sheets.py), painted sheets later
// (tools/status-fx/import-status-art.py, docs/notes/status-fx-art-brief.md), with no code change.
// Pure data and rules: no Pixi, no DOM.

import { AILMENT_KEYS, type AilmentKey } from '../sim/ailmentKeys';
import type { Unit } from '../sim/battle';
import { OVER_FIGHTER_STATUS_ALPHA } from './overFighter';

export type { AilmentKey };
export const AILMENTS: readonly AilmentKey[] = AILMENT_KEYS;

/** The fields of a fighter its ailments are read from (a `Unit` has them all). */
export type AilmentSource = Pick<Unit, 'alive' | 'ail' | 'dot' | 'stunUntil' | 'slowUntil' | 'weakUntil'>;

/** The ailments a fighter shows at time `t`, the latest first: its list, and a hold, slow or weakening set the old way (a timer with no
 *  entry: a kit or a test that wrote the field, or the ailments switched off). */
export function shownAilments(u: AilmentSource, t: number): AilmentKey[] {
  if (!u.alive) return [];
  const out: AilmentKey[] = [];
  const list = u.ail ?? [];
  for (let i = list.length - 1; i >= 0; i--) if (list[i].until > t && !out.includes(list[i].kind)) out.push(list[i].kind);
  if (u.dot && u.dot.until > t && !out.includes(u.dot.kind)) out.push(u.dot.kind);
  if (u.stunUntil !== undefined && u.stunUntil > t && !out.includes('stun') && !out.includes('freeze')) out.push('stun');
  if (u.slowUntil !== undefined && u.slowUntil > t && !out.includes('chill')) out.push('chill');
  if (u.weakUntil !== undefined && u.weakUntil > t && !out.includes('weak')) out.push('weak');
  return out;
}

/** Where a part sits: flat under the feet, behind the body, in front of it, over the head, dotted round it, a one-off
 *  burst (the shatter), or the chip's icon. */
export type StatusPlace = 'ground' | 'back' | 'front' | 'halo' | 'motes' | 'burst' | 'icon';

export interface StatusPart {
  place: StatusPlace;
  /** Size relative to the fighter's height (the icon: px across inside its chip). */
  size: number;
  /** Where its centre sits up the body: 0 at the feet, 1 at the head. */
  at: number;
  alpha: number;
  frameMs: number;
  /** Motes: how many, each on its own beat round the body. */
  n?: number;
  /** A colour the part is tinted (only where the placeholder strip is the wrong colour). */
  tint?: number;
  /** Left out on battery saver. */
  saver?: boolean;
  /** BLIND-ART: laid on the fighter's eyes (`eyesOf` its sheet, in place of `at`), sized and placed on its own height (not its size
   *  twice over, as the other parts are under a big fighter's scaled root). */
  head?: boolean;
  /** BLIND-ART: drawn as light (added, at its own alpha: not thinned as the other parts over the body are). */
  light?: boolean;
}

/** BLIND-ART: where each sheet's eyes are, as a share of its figure's height from the feet (read off the idle frames); most stand at
 *  `EYES_AT`. A bird-headed or bare-skulled figure carries its eyes higher; a horned or spiked helm puts the figure's top well over them. */
export const EYES_AT = 0.8;
export const EYES: Readonly<Record<string, number>> = {
  hk_orc_warlord: 0.74,
  hk_orc_brute: 0.78,
  hk_demon_lord: 0.78,
  karasu_tengu: 0.9,
  skeleton_warrior: 0.9,
  skeleton_archer: 0.88,
  skeleton_spearman: 0.86,
};
export const eyesOf = (sheet: string | undefined): number => (sheet && EYES[sheet]) || EYES_AT;

export interface StatusStyle {
  name: string;
  /** The fighter's own tint while it holds (absent: none). */
  tint?: number;
  /** The chip's rim. */
  rim: number;
  /** The colour of the damage numbers it deals (only the ailments that deal damage). */
  number?: number;
  parts: Partial<Record<StatusPlace, StatusPart>>;
}

const icon = (frameMs = 120, tint?: number): StatusPart => ({ place: 'icon', size: 11, at: 0, alpha: 1, frameMs, tint });

export const STATUS_STYLES: Record<AilmentKey, StatusStyle> = {
  burn: { name: 'Burning', tint: 0xffc890, rim: 0xff8a2a, number: 0xff9a3c, parts: {
    front: { place: 'front', size: 0.6, at: 0.22, alpha: 0.95, frameMs: 100 },
    motes: { place: 'motes', size: 0.45, at: 0.75, alpha: 0.9, frameMs: 110, n: 2, saver: true },
    icon: icon(),
  } },
  poison: { name: 'Poisoned', tint: 0xcdf2a8, rim: 0x6fd24a, number: 0x8fe05a, parts: {
    back: { place: 'back', size: 1.0, at: 0.35, alpha: 0.8, frameMs: 120 },
    motes: { place: 'motes', size: 0.55, at: 0.65, alpha: 0.95, frameMs: 120, n: 2 },
    icon: icon(),
  } },
  freeze: { name: 'Frozen', tint: 0x9fdcff, rim: 0x7fd4ff, number: 0x9fe6ff, parts: {
    ground: { place: 'ground', size: 1.15, at: 0, alpha: 0.85, frameMs: 130 },
    back: { place: 'back', size: 1.1, at: 0.5, alpha: 0.5, frameMs: 130, saver: true },
    front: { place: 'front', size: 0.8, at: 0.13, alpha: 0.95, frameMs: 130 },
    burst: { place: 'burst', size: 1.1, at: 0.5, alpha: 0.8, frameMs: 70 },
    icon: icon(),
  } },
  bleed: { name: 'Bleeding', tint: 0xffb0b0, rim: 0xe0403a, number: 0xff5a4e, parts: {
    ground: { place: 'ground', size: 0.85, at: 0, alpha: 0.9, frameMs: 130 },
    motes: { place: 'motes', size: 0.6, at: 0.55, alpha: 1, frameMs: 120, n: 2 },
    icon: icon(),
  } },
  chill: { name: 'Chilled', tint: 0xc8ecff, rim: 0x9fd0ff, parts: {
    ground: { place: 'ground', size: 1.05, at: 0, alpha: 0.75, frameMs: 130 },
    motes: { place: 'motes', size: 0.45, at: 0.7, alpha: 0.9, frameMs: 120, n: 2, saver: true },
    icon: icon(),
  } },
  shock: { name: 'Shocked', rim: 0x77cfff, number: 0xfff27a, parts: {
    back: { place: 'back', size: 1.0, at: 0.4, alpha: 0.75, frameMs: 90, saver: true },
    front: { place: 'front', size: 0.65, at: 0.55, alpha: 0.95, frameMs: 80 },
    icon: icon(90),
  } },
  stun: { name: 'Stunned', rim: 0xffe27a, parts: {
    halo: { place: 'halo', size: 0.45, at: 0.93, alpha: 1, frameMs: 110 },
    icon: icon(),
  } },
  weak: { name: 'Weakened', tint: 0xc0b4b4, rim: 0xb07a6a, parts: {
    ground: { place: 'ground', size: 1.0, at: 0, alpha: 0.6, frameMs: 130, saver: true },
    front: { place: 'front', size: 0.75, at: 0.6, alpha: 0.9, frameMs: 120 },
    icon: icon(),
  } },
  curse: { name: 'Cursed', tint: 0xd8b8ff, rim: 0xbb70ff, number: 0xc07aff, parts: {
    ground: { place: 'ground', size: 1.05, at: 0, alpha: 0.85, frameMs: 130 },
    motes: { place: 'motes', size: 0.4, at: 0.6, alpha: 0.7, frameMs: 130, n: 2, saver: true },
    icon: icon(130), // (PIXELLAB-ART: its own violet hexed eye now, not the skull tinted)
  } },
  silence: { name: 'Silenced', rim: 0xcdd5ff, parts: {
    ground: { place: 'ground', size: 0.95, at: 0, alpha: 0.6, frameMs: 130, saver: true },
    halo: { place: 'halo', size: 0.4, at: 0.95, alpha: 1, frameMs: 140 },
    icon: icon(140),
  } },
  fear: { name: 'Feared', tint: 0xd8cce6, rim: 0x8a7aa0, parts: {
    back: { place: 'back', size: 0.95, at: 0.4, alpha: 0.5, frameMs: 130, saver: true },
    halo: { place: 'halo', size: 0.38, at: 0.95, alpha: 1, frameMs: 110 },
    motes: { place: 'motes', size: 0.45, at: 0.85, alpha: 0.95, frameMs: 120, n: 1 },
    icon: icon(110),
  } },
  // (EIDOLON-RIDERS: Aurelan's blind; the owner's painted glare over the eyes and its eye icon, `art-source/eidolon-riders/blind.png`)
  blind: { name: 'Blinded', tint: 0xfff3c8, rim: 0xffe08a, parts: {
    halo: { place: 'halo', size: 0.7, at: EYES_AT, alpha: 1, frameMs: 120, head: true, light: true },
    icon: icon(120),
  } },
};

/** The parts drawn in front of the body (FX-CLEAR): drawn see-through, `OVER_FIGHTER_STATUS_ALPHA` of their own alpha, so the
 *  fighter under them still reads; the ground and back parts, behind it, keep theirs (the shatter's burst is played by `Fx`, which
 *  thins it as any effect over a fighter). */
export const OVER_BODY: readonly StatusPlace[] = ['front', 'halo', 'motes'];
export const partAlpha = (part: StatusPart): number => (OVER_BODY.includes(part.place) && !part.light ? part.alpha * OVER_FIGHTER_STATUS_ALPHA : part.alpha);

/** Every part key the atlas must hold (`<ailment>.<place>`), in the importer's order. */
export const STATUS_KEYS: readonly string[] = AILMENTS.flatMap((a) => Object.keys(STATUS_STYLES[a].parts).map((p) => `${a}.${p}`));
export const statusKey = (a: AilmentKey, place: StatusPlace) => `${a}.${place}`;

/** The colour an "Immune" word takes over a fighter that shrugs an ailment off. */
export const IMMUNE_COLOUR = 0xdde4ea;
/** The colour of a shattered freeze's number. */
export const SHATTER_COLOUR = 0xbff0ff;
/** The most ailments whose body parts are drawn on one fighter at once (the battery saver draws one); the chips show up to four. */
export const maxBodyFx = (saver: boolean) => (saver ? 1 : 2);
export const MAX_CHIPS = 4;
