// All widths are world pixels. The frost wave follows the spell's actual footprint. Other
// spells follow their spellfx events so a jump or single-target spell always lands on its victim.
import type { SpellId } from '../sim/spells';
import type { Element, Missile } from './fxRules';
import { BODY } from './onFighterRules';

export const MAGIC_ROWS = ['bolt', 'ice', 'leaves', 'arc', 'rift', 'sun', 'venom', 'flame', 'spark'] as const;
export type MagicShape = Exclude<typeof MAGIC_ROWS[number], 'arc'>;
export interface MagicHit {
  shape: MagicShape;
  width: number;
  ms: number;
}

export const MAGIC_SPELL: Readonly<Partial<Record<SpellId, MagicHit>>> = {
  chain: { shape: 'bolt', width: 126, ms: 460 },
  thunderclap: { shape: 'spark', width: 90, ms: 410 },
  frost: { shape: 'ice', width: 86, ms: 600 },
  deepfreeze: { shape: 'ice', width: 108, ms: 780 },
  shatter: { shape: 'ice', width: 78, ms: 350 },
  heal: { shape: 'leaves', width: 83, ms: 740 },
  renewal: { shape: 'leaves', width: 96, ms: 940 },
  hex: { shape: 'rift', width: 95, ms: 690 },
  smite: { shape: 'sun', width: 130, ms: 530 },
  venom: { shape: 'venom', width: 97, ms: 670 },
};

const ORB_HIT: Partial<Record<Element, MagicShape>> = {
  fire: 'flame', ice: 'ice', lightning: 'spark', light: 'sun', dark: 'rift', poison: 'venom',
};

export function frostWave(distance: number, still: boolean, saver: boolean) {
  // Smaller peripheral fans leave the figures in front of them legible.
  const centre = MAGIC_SPELL.frost!;
  if (distance && (still || (saver && distance > 1))) return;
  return { ...centre, width: centre.width - 18 * distance, delay: distance * 68 };
}

export function orbHit(m: Missile, share: number, splash: boolean): MagicHit | undefined {
  const shape = m.look === 'orb' ? ORB_HIT[m.el] : undefined;
  if (!shape) return;
  const width = (splash ? 32 : 46) + Math.min(22, 65 * share);
  return { shape, width, ms: 310 };
}

/** Only the first two poses may cross the fighter, for at most the usual flash.
 * Once the flash ends the third and fourth poses break up at their own rate. */
export function magicTiming(ms: number, still: boolean) {
  const flash = still ? 0 : Math.min(BODY.FLASH_MS, ms / 2);
  return { flash, tail: still ? Math.min(ms, 360) : ms - flash };
}

/** Follow the order of actual contacts. Only the first victim gets a cloud.
 * The fork leaves just before the next spark, with no stagger for reduced motion. */
export function chainStep(index: number, still: boolean) {
  const delay = still ? 0 : Math.min(index, 5) * 80;
  const hit: MagicHit = index === 0 ? MAGIC_SPELL.chain! : { shape: 'spark', width: Math.max(52, 86 - index * 8), ms: 320 };
  return { hit, delay, arcDelay: Math.max(0, delay - 42) };
}
